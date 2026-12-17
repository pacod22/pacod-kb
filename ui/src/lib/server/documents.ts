/**
 * Documents (web/routers/ingest.py documents and space_documents; web/routers/pipeline.py
 * shared_documents, document_detail, delete_document_route and delete_bulk): the shared project's
 * documents for those with a kb role, the spaces' ones as kb-api lets the person see them, a shared
 * document's page, and deleting shared documents.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type { DocumentPlace, DocumentRow, PlacedDocument, SpaceTree } from '#lib/api/levels.ts';
import { underWay } from '#lib/levels/found.ts';
import { placesOf } from '#lib/levels/places.ts';
import { atLeast } from '#lib/nav.ts';
import { at } from '#lib/paths.ts';
import {
	documentOf,
	got,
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
	return documentOf(data);
}

/** Why a deletion was refused, said where it was asked. */
export interface Refusal {
	message: string;
	/** Nothing was chosen: a warning, not a failure. */
	warn?: boolean;
}

const failing = (status: number) => (status >= 400 && status <= 599 ? status : 502);

/** A shared document gone, with its index data and files; done, the list. */
export async function deleteDocument(locals: Locals, id: string) {
	const { error: e, response } = await pipelineOf(locals).DELETE('/documents/{doc_id}', {
		params: { path: { doc_id: id } }
	});
	if (!response.ok)
		return fail(failing(response.status), {
			message: `Delete failed: ${problemText(e, response.status, 'The pipeline')}`
		} satisfies Refusal);
	redirect(303, listPath());
}

/**
 * The chosen shared documents gone, one after another (the pipeline deletes one at a time); done,
 * the list on the tab it was. Refused, how many went and why the others did not (the pipeline's
 * reasons, where the Python UI said httpx's, with the pipeline's address).
 */
export async function deleteDocuments(locals: Locals, ids: string[], status: string) {
	const pipeline = pipelineOf(locals);
	if (ids.length === 0)
		return fail(400, { message: 'No documents selected.', warn: true } satisfies Refusal);
	const problems: string[] = [];
	let first = 0;
	for (const id of ids) {
		const { error: e, response } = await pipeline.DELETE('/documents/{doc_id}', {
			params: { path: { doc_id: id } }
		});
		if (response.ok) continue;
		problems.push(problemText(e, response.status, 'The pipeline'));
		first ||= response.status;
	}
	if (problems.length > 0)
		return fail(failing(first), {
			message: `Deleted ${ids.length - problems.length} document(s); ${problems.length} failed: ${problems.join('; ')}`
		} satisfies Refusal);
	redirect(303, listPath(status));
}
