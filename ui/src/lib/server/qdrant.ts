/**
 * The Qdrant pages' loads and actions (web/routers/qdrant.py), through the pipeline's
 * /qdrant/collections routes alone: never Qdrant itself, and a search never through /query, which
 * reaches any collection. The pipeline knows no one's role, so who may do what is decided here and
 * by the gate (`gates.ts`): a viewer reads, exports and searches; an editor creates collections
 * and deletes points, one or a document's; an admin deletes a collection and every superseded
 * point (`needRole`, each with its test).
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type {
	QdrantCollection,
	QdrantCollections,
	QdrantPointDetail,
	QdrantPoints
} from '#lib/api/pipeline.ts';
import { atLeast } from '#lib/nav.ts';
import { at } from '#lib/paths.ts';
import { isDict } from '#lib/pipeline/projects.ts';
import { problemText } from '#lib/problem.ts';
import {
	browseOf,
	browseRefusal,
	bulkDone,
	bulkOf,
	newCollectionOf,
	searchOf,
	type Browse
} from '#lib/qdrant/qdrant.ts';
import { lastText } from '#lib/levels/publishing.ts';
import { needRole, pipelineOf } from './clients.ts';

type Locals = App.Locals;

const PIPELINE = 'The pipeline';
const UNREAD = 'The pipeline’s answer could not be read.';

/** A refusal's status for `fail()`, which carries no 2xx. */
const failing = (status: number) => (status >= 400 && status <= 599 ? status : 502);

type Call = Promise<{ data?: unknown; error?: unknown; response: Response }>;

/** An answer the page needs: its data, or the shell's error page with the pipeline's reason. */
async function needed<T>(call: Call, fits: (data: unknown) => boolean): Promise<T> {
	let answer;
	try {
		answer = await call;
	} catch {
		error(502, UNREAD);
	}
	const { data, error: e, response } = answer;
	if (!response.ok) error(failing(response.status), problemText(e, response.status, PIPELINE));
	if (!fits(data)) error(502, UNREAD);
	return data as T;
}

/** What a form says after its action: done, or why not. */
export interface Said {
	which: string;
	tone: 'good' | 'warn' | 'bad';
	message: string;
}

/** A change sent: what to say when done, or the pipeline's refusal said by the form. */
async function change(which: string, call: Call, done: string) {
	let answer;
	try {
		answer = await call;
	} catch {
		return fail(502, { which, tone: 'bad', message: UNREAD } satisfies Said);
	}
	const { error: e, response } = answer;
	if (!response.ok) {
		const message = problemText(e, response.status, PIPELINE);
		return fail(failing(response.status), { which, tone: 'bad', message } satisfies Said);
	}
	return { which, tone: 'good', message: done } satisfies Said;
}

const refused = (which: string, status: number, message: string) =>
	fail(status, { which, tone: 'bad', message } satisfies Said);

const roles = (locals: Locals) => {
	const role = locals.person?.role ?? null;
	return { editor: atLeast(role, 'editor'), admin: atLeast(role, 'admin') };
};

const listed = (data: unknown) =>
	isDict(data) && Array.isArray(data.collections) && data.collections.every(isDict);

/** The collections (collections.html). */
export async function collectionsPage(locals: Locals) {
	const listing = await needed<QdrantCollections>(
		pipelineOf(locals).GET('/qdrant/collections'),
		listed
	);
	return { listing, ...roles(locals) };
}

/** A new collection (`create_collection`): an editor's, by the gate. */
export async function createCollection(locals: Locals, form: FormData) {
	const asked = newCollectionOf(form);
	if ('refused' in asked) return refused('create', 400, asked.refused);
	return change(
		'create',
		pipelineOf(locals).POST('/qdrant/collections', { body: asked }),
		`Collection ${asked.name.trim()} created.`
	);
}

/** A collection deleted from the list (`delete_collection`): an admin's. A project's collection
 * goes with its project: the pipeline refuses it (409). */
export async function deleteCollection(locals: Locals, form: FormData) {
	needRole(locals, 'admin');
	const collection = lastText(form, 'collection');
	if (!collection) return refused('delete', 400, 'Name the collection.');
	return change(
		'delete',
		pipelineOf(locals).DELETE('/qdrant/collections/{collection}', {
			params: { path: { collection } }
		}),
		`Collection ${collection} deleted.`
	);
}

/** The collection's figures, for its pages' header (collection.html): its layout's load, which
 * reads no address, so paging the points reads it no more. */
export async function collectionHead(locals: Locals, collection: string) {
	const info = await needed<QdrantCollection>(
		pipelineOf(locals).GET('/qdrant/collections/{collection}', {
			params: { path: { collection } }
		}),
		isDict
	);
	return { info };
}

/** Where `?tab=` sent the Python UI's collection page (search: its own page here). */
export function tabOf(url: URL, collection: string): void {
	if (url.searchParams.get('tab') === 'search')
		redirect(303, at(`/qdrant/${encodeURIComponent(collection)}/search`));
}

/** The browse view (_browse.html): a page of points, as the address asks. */
export async function browsePage(locals: Locals, collection: string, url: URL) {
	const browse: Browse = browseOf(url.searchParams);
	const why = browseRefusal(browse);
	if (why) error(400, why);
	const page = await needed<QdrantPoints>(
		pipelineOf(locals).GET('/qdrant/collections/{collection}/points', {
			params: {
				path: { collection },
				query: {
					offset: browse.offset,
					active_only: browse.activeOnly === 'true',
					doc_title: browse.docTitle,
					page_size: browse.pageSize
				}
			}
		}),
		(data) => isDict(data) && Array.isArray(data.points) && data.points.every(isDict)
	);
	return { browse, points: page.points, next: String(page.next_offset ?? ''), ...roles(locals) };
}

/** One point deleted from the browse view or its page (`delete_point`): an editor's, by the gate. */
export async function deletePoint(locals: Locals, collection: string, pointId: string) {
	if (!pointId) return refused('point', 400, 'Name the point.');
	return change(
		'point',
		pipelineOf(locals).DELETE('/qdrant/collections/{collection}/points/{point_id}', {
			params: { path: { collection, point_id: pointId } }
		}),
		'Point deleted.'
	);
}

/** The point's page's delete: done, back to the collection's points (Python's page said nothing
 * and stayed on the point it had deleted). */
export async function deletePointThenBack(locals: Locals, collection: string, pointId: string) {
	const said = await deletePoint(locals, collection, pointId);
	if (!('status' in said)) redirect(303, at(`/qdrant/${encodeURIComponent(collection)}`));
	return said;
}

/** Bulk delete (`bulk_delete`): a document's points, an editor's; every superseded one, an
 * admin's (said by the form, as Python said it). */
export async function deletePoints(locals: Locals, collection: string, form: FormData) {
	const bulk = bulkOf(form, roles(locals).admin);
	if ('refused' in bulk)
		return fail(bulk.status, {
			which: 'bulk',
			tone: bulk.tone,
			message: bulk.refused
		} satisfies Said);
	const body =
		bulk.mode === 'doc_id' ? { mode: 'doc_id' as const, doc_id: bulk.docId } : { mode: bulk.mode };
	return change(
		'bulk',
		pipelineOf(locals).POST('/qdrant/collections/{collection}/points/delete', {
			params: { path: { collection } },
			body
		}),
		bulkDone(bulk)
	);
}

/** One point's page (point.html). */
export async function pointPage(locals: Locals, collection: string, pointId: string) {
	const point = await needed<QdrantPointDetail>(
		pipelineOf(locals).GET('/qdrant/collections/{collection}/points/{point_id}', {
			params: { path: { collection, point_id: pointId } }
		}),
		(data) => isDict(data) && isDict(data.payload)
	);
	return { point, ...roles(locals) };
}

/** What a collection's search gives back: the form as sent, and the results or why none. */
export interface Searched {
	query: string;
	topK: string;
	historical: boolean;
	results?: unknown[];
	error?: string;
}

/** A collection's search (`search`): the pipeline's own route for it, a viewer's (the gate takes
 * the page's one POST for a read). */
export async function searchCollection(locals: Locals, collection: string, form: FormData) {
	const sent = {
		query: lastText(form, 'query'),
		topK: lastText(form, 'top_k'),
		historical: form.getAll('include_historical').length > 0
	};
	const asked = searchOf(form);
	if ('refused' in asked) return fail(400, { ...sent, error: asked.refused } satisfies Searched);
	let answer;
	try {
		answer = await pipelineOf(locals).POST('/qdrant/collections/{collection}/search', {
			params: { path: { collection } },
			body: { query: asked.query, top_k: asked.topK, include_historical: asked.historical }
		});
	} catch {
		return fail(502, { ...sent, error: UNREAD } satisfies Searched);
	}
	const { data, error: e, response } = answer;
	if (!response.ok) {
		const why = `Search failed: ${problemText(e, response.status, PIPELINE)}`;
		return fail(failing(response.status), { ...sent, error: why } satisfies Searched);
	}
	const results = isDict(data) ? (Object.hasOwn(data, 'results') ? data.results : []) : null;
	if (!Array.isArray(results) || !results.every(isDict))
		return fail(502, { ...sent, error: UNREAD } satisfies Searched);
	return { ...sent, results } satisfies Searched;
}
