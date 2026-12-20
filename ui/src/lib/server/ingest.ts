/**
 * Ingest (web/routers/ingest.py ingest_page, add_files, add_page; web/routers/pipeline.py
 * ingest_context, ingest_submit, ingest_urls_submit): the one place where documents are added.
 * **Where** they go is chosen on the page: the shared project that is active, for kb's editors,
 * through the pipeline; or a space the person may add to, through kb-api as the person, which
 * decides (the pipeline's key reaches no space).
 *
 * The shared forms are the page's own actions (`?/ingest`, `?/urls`), which the gate holds to
 * editors (POST in the pipeline's area). A space's are actions of `spaces/<id>/files` and
 * `spaces/<id>/pages`, as the Python UI posted them, which the gate leaves to kb-api: a person
 * with spaces alone has no role at the platform. A refused one shows Ingest again there.
 *
 * Uploads are read whole (`request.formData()`), as the Python UI read them, and sent on as forms
 * of their own: the pipeline's fields are not the page's (`trusted=auto` is no boolean to it), and
 * nothing the page does not offer (`project`, `external_id`, `skip_index`) reaches it.
 */
import { error, fail } from '@sveltejs/kit';
import type { SpaceTree } from '#lib/api/levels.ts';
import type { Started } from '#lib/api/pipeline.ts';
import { doneText } from '#lib/levels/done.ts';
import { isId } from '#lib/levels/ids.ts';
import { placesOf, sharedPlacesOf, type Place } from '#lib/levels/places.ts';
import { atLeast } from '#lib/nav.ts';
import type { Outcome } from '#lib/pipeline/dashboard.ts';
import { manifestsOf } from '#lib/pipeline/documents.ts';
import * as ingest from '#lib/pipeline/ingest.ts';
import { problemText } from '#lib/problem.ts';
import { UPLOAD } from './api.ts';
import { kbOf, pipelineOf } from './clients.ts';
import { readsShared } from './documents.ts';
import { attempt, back, NOT_FOUND } from './levels.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;

type Answer = { data?: unknown; error?: unknown; response: Response };

/** `?name=` as FastAPI read it: the last one given. */
export function queryOf(url: URL, name: string): string {
	return url.searchParams.getAll(name).at(-1) ?? '';
}

/** A field as FastAPI read it into `str = Form(fallback)`: the last one sent; none, or an empty
 * one, is the fallback. */
function fieldOf(form: FormData, name: string, fallback: string): string {
	const value = form.getAll(name).at(-1);
	return typeof value === 'string' && value !== '' ? value : fallback;
}

/** `bool = Form(False)`: what pydantic takes for yes is yes, anything else no. */
const yes = (form: FormData, name: string) =>
	ingest.formBool(fieldOf(form, name, 'false')) === true;

/**
 * The page. `where`: `shared`, a space's id, or blank: the shared project for kb's editors and
 * up, otherwise the first space the person may add to. The spaces are the levels' and the shared
 * ones, which kb's editors add to. A space they may not add to, or the shared
 * project for someone without a kb role, is no such page. When kb-api refuses the spaces, someone
 * who may add to the shared project still may, with why (`trouble`); anyone else gets the refusal.
 */
export async function ingestPage(
	locals: Locals,
	url: URL,
	where: string,
	supersedes: string
): Promise<ingest.IngestData> {
	const shared = readsShared(locals);
	const role = locals.person?.role ?? null;
	const kb = kbOf(locals);
	let writable: Place[] = [];
	let trouble = '';
	if (locals.person?.levels) {
		const answer = await attempt<SpaceTree>(kb.GET('/v1/spaces'), { everything: true });
		if (answer.ok)
			writable = [...placesOf(answer.data), ...sharedPlacesOf(answer.data)].filter(
				(p) => p.space.may.write
			);
		else if (answer.status === 401 || !shared) error(answer.status, answer.refused.error);
		else trouble = answer.refused.error;
	}
	let place: Place | null = null;
	if (where === 'shared') {
		if (!shared) error(404, NOT_FOUND);
	} else if (where) {
		place = (isId(where) && writable.find((p) => p.id === where)) || error(404, NOT_FOUND);
	} else if (writable.length && !atLeast(role, 'editor')) place = writable[0];
	return {
		done: doneText(url),
		shared,
		editor: atLeast(role, 'editor'),
		place,
		groups: ingest.groupsOf(writable),
		trouble,
		offer: shared ? await sharedOffer(locals, supersedes) : null
	};
}

/** `ingest_context`: the documents a new one may supersede, and the settings its options follow.
 * A pipeline that does not answer, or not with JSON, offers none and the defaults. */
async function sharedOffer(locals: Locals, supersedes: string) {
	const pipeline = pipelineOf(locals);
	const given = ({ data, response }: Answer) => (response.status === 200 ? data : null);
	const [settings, listed] = await Promise.all([
		pipeline.GET('/settings').then(given, () => null),
		pipeline.GET('/documents').then(given, () => null)
	]);
	return {
		documents: ingest.supersedable(manifestsOf(listed)),
		prefill: supersedes,
		today: ingest.today(),
		settings: ingest.settingsShown(settings)
	};
}

// ---- the shared project ------------------------------------------------------------------------

type Which = 'ingest' | 'urls';

const refused = (which: Which, status: number, message: string) =>
	fail(status, { which, message } satisfies Outcome);

/** The job the pipeline queued, or why there is none. */
async function queued(which: Which, call: Promise<Answer>) {
	let answer: Answer;
	try {
		answer = await call;
	} catch {
		return refused(which, 502, 'The pipeline’s answer could not be read.');
	}
	const { data, error: e, response } = answer;
	if (!response.ok)
		return refused(which, response.status, problemText(e, response.status, 'The pipeline'));
	const job = (data as Partial<Started> | null | undefined)?.job_id;
	if (typeof job !== 'string' || !job) return refused(which, 502, 'The pipeline started no job.');
	return { which, job } satisfies Outcome;
}

/** The options both forms share, as the pipeline takes them. */
function options(form: FormData) {
	return {
		doc_type: fieldOf(form, 'doc_type', 'generic'),
		source_version: fieldOf(form, 'source_version', ''),
		llm_convert: fieldOf(form, 'llm_convert', 'auto'),
		validate_language: fieldOf(form, 'validate_language', 'auto'),
		trusted: ingest.trustedOf(fieldOf(form, 'trusted', 'auto'))
	};
}

/** One web page or one file, into the active project (`ingest_type`: `url` or `file`). */
export async function ingestOne(locals: Locals, form: FormData) {
	const pipeline = pipelineOf(locals);
	const { llm_convert, validate_language, ...rest } = options(form);
	const supersedes = fieldOf(form, 'supersedes', '');
	const jsonConvert = ingest.jsonConvertOf(fieldOf(form, 'json_convert', 'true'));
	const file = form.getAll('file').at(-1);
	if (fieldOf(form, 'ingest_type', 'url') === 'file' && file instanceof File) {
		// A picker left empty (the Python UI sent it on, as a file of nothing called "upload").
		if (file.name === '' && file.size === 0) return refused('ingest', 400, 'Choose a file.');
		const sent = new FormData();
		const fields = {
			doc_type: rest.doc_type,
			source_version: rest.source_version,
			supersedes,
			skip_index: 'false',
			json_convert: String(jsonConvert),
			// As they were chosen: the pipeline reads `auto` itself.
			llm_convert,
			validate_language,
			trusted: String(rest.trusted)
		};
		for (const [name, value] of Object.entries(fields)) sent.append(name, value);
		sent.append('file', file, ingest.uploadName(file.name));
		return queued(
			'ingest',
			pipeline.POST('/ingest/file', {
				...UPLOAD,
				body: fields as never,
				bodySerializer: () => sent
			})
		);
	}
	const url = fieldOf(form, 'url', '');
	// The Python UI sent it on, and the pipeline's 422 was shown as its JSON.
	if (url === '') return refused('ingest', 400, 'Enter a URL.');
	return queued(
		'ingest',
		pipeline.POST('/ingest/url', {
			body: {
				url,
				...rest,
				supersedes: supersedes || null,
				skip_index: false,
				json_convert: jsonConvert,
				llm_convert: ingest.triState(llm_convert),
				validate_language: ingest.triState(validate_language)
			}
		})
	);
}

/** Web pages, one a line, as one job. */
export async function ingestMany(locals: Locals, form: FormData) {
	const pipeline = pipelineOf(locals);
	const urls = ingest.urlsOf(fieldOf(form, 'urls_text', ''));
	if (!urls.length) return refused('urls', 400, 'No URLs provided.');
	const { llm_convert, validate_language, ...rest } = options(form);
	return queued(
		'urls',
		pipeline.POST('/ingest/urls', {
			body: {
				urls,
				...rest,
				skip_index: false,
				llm_convert: ingest.triState(llm_convert),
				validate_language: ingest.triState(validate_language)
			}
		})
	);
}

// ---- a space ------------------------------------------------------------------------------------

/** What a space's form shows when kb-api refused it. */
export interface Told {
	error: string;
}

/**
 * Files, or a picked folder's, each sent to kb-api by itself (`mode`: `basic`, or `advanced`,
 * read for entries too; `paths`: of each file, in their order, the folder the page took it from).
 * A file without a name (a browser's, for a picker left empty), and a picked folder's hidden
 * files, are none: the Python UI sent the first on, which kb-api refused for its name. Those kb-api refuses (a
 * name taken, too large, not accepted) are said; anything else ends with its error page. A shared
 * space's are sent with the options its form offers ({@link ingest.sharedOptionsOf}).
 */
export async function addFiles(locals: Locals, spaceId: string, form: FormData) {
	const kb = kbOf(locals);
	const mode = fieldOf(form, 'mode', 'basic') === 'advanced' ? 'advanced' : ('basic' as const);
	const replace = yes(form, 'replace');
	const options = ingest.sharedOptionsOf((name) => fieldOf(form, name, ''));
	const files = form.getAll('files');
	const given = form.getAll('paths').map((p) => (typeof p === 'string' ? p : ''));
	const paths = given.length === files.length ? given : [];
	const chosen = files.flatMap((file, index) =>
		file instanceof File &&
		file.name !== '' &&
		!ingest.hiddenFile(ingest.folderOf(paths, index, file.name), file.name)
			? [{ index, file }]
			: []
	);
	if (!chosen.length) return fail(422, { error: 'Choose files, or a folder.' } satisfies Told);
	const told: { status: number; message: string }[] = [];
	for (const { index, file } of chosen) {
		const path = ingest.folderOf(paths, index, file.name);
		const sent = new FormData();
		sent.append('file', file, file.name);
		sent.append('replace', String(replace));
		sent.append('mode', mode);
		sent.append('path', path);
		for (const [name, value] of Object.entries(options)) sent.append(name, String(value));
		const answer = await attempt(
			kb.POST('/v1/spaces/{space_id}/documents', {
				...UPLOAD,
				params: { path: { space_id: spaceId } },
				body: { file: '', replace, mode, path, ...options },
				bodySerializer: () => sent
			}),
			{ everything: true }
		);
		if (answer.ok) continue;
		if (![409, 413, 422].includes(answer.status)) error(answer.status, answer.refused.error);
		let message = `${file.name}: ${answer.refused.error}`;
		if (answer.refused.code === 'name_taken')
			message += ' Tick “Replace” to put this one in its place.';
		told.push({ status: answer.status, message });
	}
	if (told.length) {
		const lines = told.map((t) => t.message);
		if (told.length < chosen.length)
			lines.push("The others were added: they are in the space's Documents.");
		return fail(told[0].status, { error: lines.join('\n') } satisfies Told);
	}
	back(`/${spaceId}/documents`, mode === 'advanced' ? 'added-advanced' : 'added');
}

/** A web page, read into the space; a shared one's with the options chosen. */
export async function addPage(locals: Locals, spaceId: string, form: FormData) {
	const kb = kbOf(locals);
	const answer = await attempt(
		kb.POST('/v1/spaces/{space_id}/pages', {
			params: { path: { space_id: spaceId } },
			body: {
				url: fieldOf(form, 'url', ''),
				replace: yes(form, 'replace'),
				...ingest.sharedOptionsOf((name) => fieldOf(form, name, ''))
			}
		})
	);
	if (!answer.ok) return fail(answer.status, { error: answer.refused.error } satisfies Told);
	back(`/${spaceId}/documents`, 'added');
}
