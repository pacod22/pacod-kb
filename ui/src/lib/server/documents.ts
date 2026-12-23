/**
 * Documents (web/routers/ingest.py documents and space_documents; web/routers/pipeline.py
 * shared_documents, document_detail, delete_document_route and delete_bulk): the shared project's
 * documents for those with a kb role, the spaces' ones as kb-api lets the person see them, a shared
 * document's page, and deleting shared documents. kb-ui reads the shared projects from the
 * pipeline, and deletes through kb-api, as the person, the document of a shared space each is
 * (pacod-main proposals/pacod-kb.md, phase 4): it writes no document to the pipeline.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type {
	DocumentPlace,
	DocumentRow,
	ErasedDocuments,
	PlacedDocument,
	SpaceTree
} from '#lib/api/levels.ts';
import { erasedSaid } from '#lib/levels/erased.ts';
import { isId } from '#lib/levels/ids.ts';
import { underWay } from '#lib/levels/found.ts';
import { placesOf, sharedPlacesOf } from '#lib/levels/places.ts';
import { atLeast } from '#lib/nav.ts';
import { at } from '#lib/paths.ts';
import {
	documentOf,
	got,
	headOf,
	manifestsOf,
	newestFirst,
	sharedOf,
	spaceRowsOf
} from '#lib/pipeline/documents.ts';
import { isDict } from '#lib/pipeline/projects.ts';
import { problemText } from '#lib/problem.ts';
import type { KbApi } from './api.ts';
import { kbOf, pipelineOf } from './clients.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;

type Answer = { data?: unknown; error?: unknown; response: Response };

/** The list of documents, with the tab it was on (`?status=`, the last one given, as FastAPI read
 * it). */
export function listPath(status = ''): string {
	return at(`/pipeline/documents${status ? `?status=${encodeURIComponent(status)}` : ''}`);
}

/** `?status=` as FastAPI read it: the last one given. */
export function statusOf(url: URL): string {
	return url.searchParams.getAll('status').at(-1) ?? '';
}

/** Whether they see the shared project's documents: any kb role. */
export function readsShared(locals: Locals): boolean {
	return atLeast(locals.person?.role ?? null, 'viewer');
}

/**
 * The shared project's documents of a tab, and the active project as the pipeline's settings name
 * it (`settings.get('active_project', '')`). A pipeline that does not give the list, or its
 * settings, gives none of them, as the Python UI read it.
 */
export async function sharedDocuments(locals: Locals, status: string) {
	const pipeline = pipelineOf(locals);
	const given = ({ data, response }: Answer) => (response.status === 200 ? data : null);
	const [settings, listed] = await Promise.all([
		pipeline.GET('/settings').then(given, () => null),
		pipeline.GET('/documents').then(given, () => null)
	]);
	return {
		manifests: sharedOf(manifestsOf(listed), status),
		activeProject: got(settings, 'active_project', '')
	};
}

/** kb-api's refusal, for the spaces' documents to say or to end with. */
class Refused extends Error {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
	}
}

async function asked<T>(call: Promise<Answer>): Promise<T> {
	const { data, error: e, response } = await call;
	if (!response.ok || data === undefined)
		throw new Refused(response.status || 502, problemText(e, response.status, 'kb-api'));
	return data as T;
}

/** The documents of each space the person may read, with where each is, newest first. A space
 * removed meanwhile has none. */
async function readableRows(kb: KbApi): Promise<PlacedDocument[]> {
	const tree = await asked<SpaceTree>(kb.GET('/v1/spaces'));
	const found = await Promise.all(
		placesOf(tree)
			.filter((place) => place.readable)
			.map(async (place) => {
				let docs: DocumentRow[];
				try {
					({ documents: docs } = await asked<{ documents: DocumentRow[] }>(
						kb.GET('/v1/spaces/{space_id}/documents', { params: { path: { space_id: place.id } } })
					));
				} catch (e) {
					if (e instanceof Refused && e.status === 404) return [];
					throw e;
				}
				const where: DocumentPlace = {
					id: place.id,
					kind: place.kind,
					name: place.space.name,
					organisation: place.organisation.name,
					owner: '',
					mine: place.kind === 'private'
				};
				return docs.map((d) => ({ ...d, where, may_read: true }));
			})
	);
	return newestFirst(found.flat());
}

/**
 * The spaces' documents of a tab that the person sees: kb's administrators every space's (other
 * people's private ones by name only), anyone else those of the spaces they may read, someone
 * without the levels none. When kb-api refuses, those who see the shared documents still see
 * those, with why (`trouble`); anyone else gets kb-api's refusal as the page.
 */
export async function spaceRows(
	locals: Locals,
	status: string
): Promise<{ rows: PlacedDocument[]; trouble: string }> {
	const kb = kbOf(locals);
	let rows: PlacedDocument[];
	try {
		if (atLeast(locals.person?.role ?? null, 'admin'))
			({ documents: rows } = await asked<{ documents: PlacedDocument[] }>(kb.GET('/v1/documents')));
		else if (locals.person?.levels) rows = await readableRows(kb);
		else rows = [];
	} catch (e) {
		if (!(e instanceof Refused)) throw e;
		if (e.status === 401 || !readsShared(locals)) error(e.status, e.message);
		return { rows: [], trouble: e.message };
	}
	return { rows: spaceRowsOf(rows, status), trouble: '' };
}

/** The spaces' rows as the page shows them, and whether any is under way (they are looked at
 * again while so). */
export function spacesShown(rows: PlacedDocument[]) {
	return { rows, busy: underWay(rows) };
}

/** A shared document's page: an unknown one is the shell's 404 (the Python UI answered a bare
 * notice), and a pipeline that refuses says why. */
export async function documentPage(locals: Locals, id: string) {
	const {
		data,
		error: e,
		response
	} = await pipelineOf(locals).GET('/documents/{doc_id}', {
		params: { path: { doc_id: id } }
	});
	if (response.status === 404) error(404, 'Document not found.');
	if (!response.ok)
		error(
			response.status || 502,
			`Failed to load document: ${problemText(e, response.status, 'The pipeline')}`
		);
	if (!isDict(data)) error(502, 'The pipeline’s answer was not a document.');
	const page = documentOf(data);
	const docId = got(page.manifest, 'doc_id', '');
	const rows =
		typeof docId === 'string' && docId ? await sharedRows(locals).catch(() => null) : null;
	return { ...page, row: (typeof docId === 'string' && rows?.get(docId)) || null };
}

/** A shared project's document as kb-api keeps it: its id there, and its space. */
export interface SharedRow {
	id: string;
	space: string;
	/** Its file's or page's name, said once it is being erased. */
	name: string;
}

/** The documents of the active project's shared space, by the pipeline's id of each (the pages of
 * the shared project are the active one's): a version of the past, or one kb-api has not read in
 * yet, is none of them. A pipeline that does not say which project is active: every shared
 * space's the person reads. */
async function sharedRows(locals: Locals): Promise<Map<string, SharedRow>> {
	const kb = kbOf(locals);
	const [tree, settings] = await Promise.all([
		asked<SpaceTree>(kb.GET('/v1/spaces')),
		pipelineOf(locals)
			.GET('/settings')
			.then(({ data, response }: Answer) => (response.status === 200 ? data : null))
			.catch(() => null)
	]);
	const active = got(settings, 'active_project', '');
	const shared = sharedPlacesOf(tree);
	const which =
		typeof active === 'string' && active
			? shared.filter((p) => 'project' in p.space && p.space.project === active)
			: shared;
	const found = new Map<string, SharedRow>();
	for (const place of which) {
		const { documents } = await asked<{ documents: (DocumentRow & { doc_id?: string })[] }>(
			kb.GET('/v1/spaces/{space_id}/documents', { params: { path: { space_id: place.id } } })
		);
		for (const doc of documents)
			if (doc.doc_id) found.set(doc.doc_id, { id: doc.id, space: place.id, name: doc.name });
	}
	return found;
}

/** What erasing chosen documents came to: the names of those now being erased, and why each of
 * the others is not. */
interface Erasure {
	names: string[];
	problems: { status: number; why: string }[];
}

/** Erase, through kb-api, the documents of the shared spaces that are these pipeline ids. */
async function erased(locals: Locals, ids: string[]): Promise<Erasure> {
	let rows: Map<string, SharedRow>;
	try {
		rows = await sharedRows(locals);
	} catch (e) {
		if (!(e instanceof Refused)) throw e;
		// None of them could be looked for: each is not erased, for that reason.
		return { names: [], problems: ids.map(() => ({ status: e.status, why: e.message })) };
	}
	const kb = kbOf(locals);
	const names: string[] = [];
	const problems: { status: number; why: string }[] = [];
	for (const id of ids) {
		const row = rows.get(id);
		if (!row) {
			problems.push({
				status: 409,
				why: `${headOf(id, 8)} is no document of a shared space: a past version, or one not yet taken in`
			});
			continue;
		}
		const { error: e, response } = await kb.DELETE('/v1/documents/{document_id}', {
			params: { path: { document_id: row.id } }
		});
		if (!response.ok)
			problems.push({ status: response.status, why: problemText(e, response.status, 'kb-api') });
		else names.push(row.name);
	}
	return { names, problems };
}

/** Why a deletion was refused, said where it was asked. */
export interface Refusal {
	message: string;
	/** Nothing was chosen: a warning, not a failure. */
	warn?: boolean;
}

const failing = (status: number) => (status >= 400 && status <= 599 ? status : 502);

/** A shared document erased, through kb-api, with every version of it; done, the list. */
export async function deleteDocument(locals: Locals, id: string) {
	const {
		problems: [problem]
	} = await erased(locals, [id]);
	if (problem)
		return fail(failing(problem.status), {
			message: `Delete failed: ${problem.why}`
		} satisfies Refusal);
	redirect(303, listPath());
}

/**
 * The chosen documents erased through kb-api: the shared project's (`ids`, the pipeline's), one
 * after another, and the spaces' (`spc_…/doc_…`). Said on the list, on the tab it was: which are
 * being erased, and why any other was not.
 */
export async function deleteDocuments(locals: Locals, ids: string[], spaceDocs: string[] = []) {
	if (ids.length + spaceDocs.length === 0)
		return fail(400, { message: 'No documents selected.', warn: true } satisfies Refusal);
	const shared: Erasure = ids.length ? await erased(locals, ids) : { names: [], problems: [] };
	const spaces = await spacesErased(locals, spaceDocs);
	const names = [...shared.names, ...spaces.names];
	const problems = [...shared.problems, ...spaces.problems];
	if (problems.length > 0) {
		const not = problems.length === 1 ? 'One was not erased' : `${problems.length} were not erased`;
		// Each reason once: those of a space kb-api refused, or of kb-api not answering, are alike.
		const why = [...new Set(problems.map((p) => p.why))].join('; ');
		return fail(failing(problems[0].status), {
			message: [erasedSaid(names), `${not}: ${why}`].filter(Boolean).join(' ')
		} satisfies Refusal);
	}
	return { erasing: names } satisfies Erasing;
}

/** What a Delete of chosen documents came to, said on the list: the names of those now being
 * erased. */
export interface Erasing {
	erasing: string[];
}

/** As many as kb-api erases at once. */
const ERASE_MAX = 500;

/**
 * The chosen documents of spaces (`spc_…/doc_…`, SpaceRows), erased through kb-api, each space's
 * at once: why each of the others is not erased.
 */
async function spacesErased(locals: Locals, chosen: string[]): Promise<Erasure> {
	const names: string[] = [];
	const problems: { status: number; why: string }[] = [];
	const bySpace = new Map<string, string[]>();
	for (const one of new Set(chosen)) {
		const [space, doc, ...rest] = one.split('/');
		if (rest.length || !isId(space) || !isId(doc)) {
			problems.push({ status: 404, why: 'no such document' });
			continue;
		}
		bySpace.set(space, [...(bySpace.get(space) ?? []), doc]);
	}
	const kb = kbOf(locals);
	for (const [space, docs] of bySpace)
		for (let start = 0; start < docs.length; start += ERASE_MAX) {
			const some = docs.slice(start, start + ERASE_MAX);
			const {
				data,
				error: e,
				response
			} = await kb.POST('/v1/spaces/{space_id}/documents/erase', {
				params: { path: { space_id: space } },
				body: { documents: some }
			});
			if (!response.ok) {
				const why = problemText(e, response.status, 'kb-api');
				for (const _ of some) problems.push({ status: response.status, why });
				continue;
			}
			const answer = data as unknown as ErasedDocuments;
			names.push(...answer.erased.map((one) => one.name));
			for (const one of answer.refused) problems.push({ status: 409, why: one.message });
		}
	return { names, problems };
}
