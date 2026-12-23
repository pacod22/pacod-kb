/**
 * Ingest (web/routers/ingest.py ingest_page, add_files, add_page): the one place where people add
 * documents, always through kb-api, as the person, which decides. **Where** they go is a space the
 * person may add to: one of the levels', or a shared project's (kb's editors). Its one form takes
 * files, a folder and web pages, with the same reading options in every space, in Basic mode or,
 * where the space's policy has it, Advanced. kb-ui writes no document to the pipeline: what it
 * reads of it here is its settings.
 *
 * The form is the page's own default action (`/pipeline/ingest?where=<space>`), which the gate
 * leaves to kb-api: a person with spaces alone has no role at the platform. A refused one shows
 * Ingest again, the space chosen. A space's own addresses of old (`spaces/<id>/files`, `/pages`)
 * send the browser here.
 *
 * Uploads are read whole (`request.formData()`), as the Python UI read them, and sent on one file
 * a request, with the fields kb-api takes and nothing else.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type { DocumentDetail, SpaceTree } from '#lib/api/levels.ts';
import { doneText } from '#lib/levels/done.ts';
import { isId } from '#lib/levels/ids.ts';
import { placesOf, sharedPlacesOf, type Place } from '#lib/levels/places.ts';
import { atLeast } from '#lib/nav.ts';
import { at } from '#lib/paths.ts';
import * as ingest from '#lib/pipeline/ingest.ts';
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
 * The page. `where`: a space's id, or blank: for kb's editors the shared space of the active
 * project, otherwise the first space the person may add to. A space they may not add to is no
 * such page. `replaces`: a file of theirs to add a new version of, whose space it then is. The
 * shared project's own address of old (`where=shared`) is the page as it opens.
 */
export async function ingestPage(
	locals: Locals,
	url: URL,
	where: string,
	replaces: string
): Promise<ingest.IngestData> {
	if (where === 'shared') redirect(303, at('/pipeline/ingest'));
	const shared = readsShared(locals);
	const kb = kbOf(locals);
	let writable: Place[] = [];
	if (locals.person?.levels || shared) {
		const answer = await attempt<SpaceTree>(kb.GET('/v1/spaces'), { everything: true });
		if (!answer.ok) error(answer.status, answer.refused.error);
		writable = [...placesOf(answer.data), ...sharedPlacesOf(answer.data)].filter(
			(p) => p.space.may.write
		);
	}
	const settings = shared ? await sharedSettings(locals) : null;
	let replacing: ingest.IngestData['replacing'] = null;
	if (replaces) {
		const doc = isId(replaces) ? await replaced(locals, replaces) : null;
		if (!doc || (where && where !== doc.space)) error(404, NOT_FOUND);
		replacing = { id: doc.id, name: doc.name };
		where = doc.space;
	}
	let place: Place | null = null;
	if (where) place = (isId(where) && writable.find((p) => p.id === where)) || error(404, NOT_FOUND);
	else
		place =
			writable.find((p) => p.kind === 'shared' && projectOf(p) === settings?.project) ??
			writable[0] ??
			null;
	return {
		done: doneText(url),
		shared,
		place,
		groups: ingest.groupsOf(writable),
		settings,
		replacing,
		mayTrust: atLeast(locals.person?.role ?? null, 'editor')
	};
}

const projectOf = (place: Place) => ('project' in place.space ? String(place.space.project) : '');

/** The file a new version is for: one the person may change, of its space's own, not a page. */
async function replaced(locals: Locals, id: string): Promise<DocumentDetail | null> {
	const answer = await attempt<DocumentDetail>(
		kbOf(locals).GET('/v1/documents/{document_id}', {
			params: { path: { document_id: id } }
		}),
		{ everything: true }
	);
	if (!answer.ok) {
		if (answer.status === 404) return null;
		error(answer.status, answer.refused.error);
	}
	const doc = answer.data;
	return doc.may_write && !doc.entry && !doc.web ? doc : null;
}

/** What the shared forms say of the pipeline's settings. A pipeline that does not answer, or not
 * with JSON, is its defaults. */
async function sharedSettings(locals: Locals) {
	const given = ({ data, response }: Answer) => (response.status === 200 ? data : null);
	return ingest.settingsShown(
		await pipelineOf(locals)
			.GET('/settings')
			.then(given, () => null)
	);
}

// ---- a space ------------------------------------------------------------------------------------

/** What a space's form shows when kb-api refused it. */
export interface Told {
	error: string;
}

/** The most web pages one form adds. */
export const PAGES_MAX = 200;

/** The space a form adds to: `?where=` of its action, an id; none is no such page. */
export function whereOf(url: URL): string {
	const where = queryOf(url, 'where');
	if (!isId(where)) error(404, NOT_FOUND);
	return where;
}

/**
 * What Ingest's one form adds to a space: files, or a picked folder's, each sent to kb-api by
 * itself, then web pages, one a line, each by itself too, all with the same options
 * ({@link ingest.readingOptionsOf}). `mode`: `basic`, or `advanced`, read for entries too;
 * `paths`: of each file, in their order, the folder the page took it from. A file without a name
 * (a browser's, for a picker left empty), and a picked folder's hidden files, are none: the
 * Python UI sent the first on, which kb-api refused for its name. A file kb-api refuses or fails
 * on is said, and the others go on; only a refusal of the person (401, 403) ends with kb-api's
 * error page, since it would be every file's. A web page kb-api refuses is said, and the others
 * go on; anything else it answers of one ends with its error page. `replaces`: the file, by its
 * id, that the one file chosen is a new version of.
 */
export async function addAll(locals: Locals, spaceId: string, form: FormData) {
	const kb = kbOf(locals);
	const mode = fieldOf(form, 'mode', 'basic') === 'advanced' ? 'advanced' : ('basic' as const);
	const replace = yes(form, 'replace');
	const options = ingest.readingOptionsOf((name) => fieldOf(form, name, ''), mode);
	const replaces = fieldOf(form, 'replaces', '');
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
	const urls = ingest.urlsOf(
		form
			.getAll('url')
			.filter((u) => typeof u === 'string')
			.join('\n')
	);
	if (!chosen.length && !urls.length)
		return fail(422, {
			error: 'Choose files or a folder, or enter web addresses.'
		} satisfies Told);
	if (replaces && (chosen.length !== 1 || urls.length))
		return fail(422, { error: 'A new version is one file.' } satisfies Told);
	if (urls.length > PAGES_MAX)
		return fail(422, { error: `At most ${PAGES_MAX} web pages at a time.` } satisfies Told);
	const told: { status: number; message: string; taken?: string }[] = [];
	const many = chosen.length + urls.length > 1;
	// Those that had failed here, read again in their place (kb-api's `again`).
	let again = 0;
	const readAgain = (data: unknown) => {
		if ((data as { again?: unknown } | null)?.again === true) again += 1;
	};
	for (const { index, file } of chosen) {
		const path = ingest.folderOf(paths, index, file.name);
		const sent = new FormData();
		sent.append('file', file, file.name);
		sent.append('replace', String(replace));
		sent.append('mode', mode);
		sent.append('path', path);
		if (replaces) sent.append('replaces', replaces);
		for (const [name, value] of Object.entries(options)) sent.append(name, String(value));
		let answer;
		try {
			answer = await attempt(
				kb.POST('/v1/spaces/{space_id}/documents', {
					...UPLOAD,
					params: { path: { space_id: spaceId } },
					body: { file: '', replace, mode, path, ...(replaces ? { replaces } : {}), ...options },
					bodySerializer: () => sent
				}),
				{ everything: true }
			);
		} catch (e) {
			// This one file could not be sent (the connection dropped, or its read failed): the
			// others still go.
			told.push({ status: 502, message: `${file.name}: it could not be sent (${reasonOf(e)}).` });
			continue;
		}
		if (answer.ok) {
			readAgain(answer.data);
			continue;
		}
		// Only a refusal that is the person's (not signed in, not allowed) ends the job: it would
		// be the same for every file. Any other is this file's: it is said, and the others go on.
		if ([401, 403].includes(answer.status)) error(answer.status, answer.refused.error);
		let message = `${file.name}: ${answer.refused.error}`;
		if (answer.refused.code === 'name_taken') {
			message += ' Tick “Replace” to put this one in its place.';
			told.push({ status: answer.status, message, taken: file.name });
			continue;
		}
		told.push({ status: answer.status, message });
	}
	for (const url of urls) {
		const answer = await attempt(
			kb.POST('/v1/spaces/{space_id}/pages', {
				params: { path: { space_id: spaceId } },
				body: { url, replace, mode, ...options }
			})
		);
		if (answer.ok) {
			readAgain(answer.data);
			continue;
		}
		let message = many ? `${url}: ${answer.refused.error}` : answer.refused.error;
		if (answer.refused.code === 'name_taken') message += ' Tick “Replace” to read it again.';
		told.push({ status: answer.status, message });
	}
	if (told.length) {
		const refusals = told.length;
		foldTaken(told);
		const lines = told.map((t) => t.message);
		if (again)
			lines.push(
				again === 1
					? 'One that had failed here is read again in its place.'
					: `${again} that had failed here are read again in their place.`
			);
		if (refusals < chosen.length + urls.length)
			lines.push("The others were added: they are in the space's Documents.");
		return fail(told[0].status, { error: lines.join('\n') } satisfies Told);
	}
	const done = mode === 'advanced' ? 'added-advanced' : 'added';
	back(`/${spaceId}/documents`, again ? `${done}-again` : done);
}

/** Past this many, the files whose names are here already are said in one line: a folder picked
 * again, its failed files read again, has the others all here already. */
const TAKEN_EACH = 3;

/** The files refused as here already, past {@link TAKEN_EACH}, folded into one line where the
 * first of them was. */
function foldTaken(told: { status: number; message: string; taken?: string }[]): void {
	const taken = told.filter((t) => t.taken !== undefined);
	if (taken.length <= TAKEN_EACH) return;
	const names = taken.map((t) => t.taken);
	const shown =
		names.slice(0, 10).join(', ') + (names.length > 10 ? ` and ${names.length - 10} more` : '');
	const at = told.indexOf(taken[0]);
	const line = {
		status: taken[0].status,
		message: `${names.length} are here already, and are left as they are: ${shown}. Tick “Replace” to put new versions in their place.`,
		taken: ''
	};
	const others = told.filter((t) => t.taken === undefined);
	told.splice(0, told.length, ...others.slice(0, at), line, ...others.slice(at));
}

/** Why a send failed, in a few words, for the line that names the file. */
function reasonOf(e: unknown): string {
	const cause = (e as { cause?: { code?: unknown } } | null)?.cause?.code;
	return typeof cause === 'string' ? cause : e instanceof Error ? e.message : 'unknown';
}

/**
 * The form of an upload, read. A body that does not parse is told to the person as an upload's
 * refusal, not as an error page: Ingest is drawn again with what to do. Why it did not parse is
 * logged (`log`, the request's `locals.log`): Node's error says only that it failed, its `cause`
 * where (seen 2026-12-21: a whole body from Firefox, refused). The browser sends each file by
 * itself (Ingest.svelte), so that one such file is the only one that is lost.
 */
export async function readForm(
	request: Request,
	log?: App.Locals['log']
): Promise<FormData | null> {
	try {
		return await request.formData();
	} catch (e) {
		const cause = e instanceof Error && e.cause instanceof Error ? e.cause.message : null;
		log?.(
			'warn',
			'kb_ui.upload',
			`${request.method} ${new URL(request.url).pathname}: its form did not parse`,
			{
				error: e instanceof Error ? e.message : String(e),
				cause,
				content_type: request.headers.get('content-type'),
				content_length: request.headers.get('content-length'),
				user_agent: request.headers.get('user-agent')
			}
		);
		return null;
	}
}

/** What is said when `readForm` could not read the body. Why is not known here: the log says. */
export const unreadable = () =>
	fail(400, {
		error:
			"The upload could not be read, so nothing of it was added. Try again; if it fails again, tell an administrator: kb-ui's log says why."
	} satisfies Told);
