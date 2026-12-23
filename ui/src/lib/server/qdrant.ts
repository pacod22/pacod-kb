/**
 * The Qdrant pages' loads and actions (web/routers/qdrant.py), through the pipeline's
 * /qdrant/collections routes alone: never Qdrant itself, and a search never through /query, which
 * reaches any collection. The pipeline knows no one's role, so who may do what is decided here and
 * by the gate (`gates.ts`): a viewer reads, exports, searches and downloads snapshots; an editor
 * creates collections and snapshots and deletes points, one or a document's; an admin renames or
 * deletes a collection, deletes every superseded point and deletes snapshots (`needRole`, each
 * with its test).
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type {
	QdrantCollection,
	QdrantCollections,
	QdrantPointDetail,
	QdrantPoints
} from '#lib/api/pipeline.ts';
import { RESTORE_MOST } from '#lib/limits.ts';
import { atLeast } from '#lib/nav.ts';
import { at } from '#lib/paths.ts';
import { isDict } from '#lib/pipeline/projects.ts';
import { problemText } from '#lib/problem.ts';
import * as py from '#lib/python.ts';
import {
	browseOf,
	browseRefusal,
	bulkDone,
	bulkOf,
	newCollectionOf,
	renameOf,
	searchOf,
	snapshotsOf,
	type Browse,
	type SnapshotRow
} from '#lib/qdrant/qdrant.ts';
import { lastText } from '#lib/levels/publishing.ts';
import { fetchOrExplain, NODE_WAITS_MS, whenRead } from './api.ts';
import { kbOf, needRole, pipelineOf } from './clients.ts';

type Locals = App.Locals;

const PIPELINE = 'The pipeline';
const KB_API = 'kb-api';
const UNREAD = 'The pipeline’s answer could not be read.';

/** A space's collection (an organisation's, a workspace's, a person's: `kbl_…`): kb's
 * administrators read it through kb-api, which alone reaches it and records a look into a
 * private space's (kb_api/vector_collections.py); nobody changes it here. */
export const isSpaces = (collection: string) => collection.toLowerCase().startsWith('kbl_');

/** The space a collection is of, as kb-api tells it. */
export interface SpaceOf {
	id: string;
	kind: string;
	name: string;
	organisation: string;
	owner: string;
}

/** A space's collection as the list shows it: `label`, what to call its space. */
export interface SpacesCollection {
	name: string;
	points: number;
	space: SpaceOf;
	label: string;
}

const spaceIn = (c: unknown) => isDict(c) && isDict(c.space);

/** What to call a space: "Private: Jane (Acme)", "Sales (Acme)", "Acme". */
export function spaceLabel(space: SpaceOf): string {
	const where = space.kind === 'organisation' ? '' : ` (${space.organisation})`;
	if (space.kind === 'private') return `Private: ${space.owner || 'someone'}${where}`;
	return `${space.name}${where}`;
}

/** How long a change that waits on Qdrant may take before it is said not to have answered: a
 * rename copies every point, and a snapshot is made or deleted before the pipeline answers. As long
 * as Node's `fetch` waits at all (`NODE_WAITS_MS`); the pipeline gives Qdrant as long for each
 * call, then answers 504. */
export const LONG_MS = NODE_WAITS_MS;

/** A fetch for such a change, which says, when either wait runs out, that it may still be under
 * way; `from`, an upload's body read whole (`whenRead`), else the call. */
const long = (what: string, where: string, from?: Promise<unknown>) =>
	fetchOrExplain(
		PIPELINE,
		LONG_MS,
		`No answer came within ${LONG_MS / 60_000} minutes: ${what} may still be under way. Look at ${where} before trying again.`,
		from
	);

/** A refusal's status for `fail()`, which carries no 2xx. */
const failing = (status: number) => (status >= 400 && status <= 599 ? status : 502);

type Call = Promise<{ data?: unknown; error?: unknown; response: Response }>;

/** An answer the page needs: its data, or the shell's error page with the pipeline's (or
 * kb-api's, `who`) reason. */
async function needed<T>(call: Call, fits: (data: unknown) => boolean, who = PIPELINE): Promise<T> {
	let answer;
	try {
		answer = await call;
	} catch {
		error(502, UNREAD);
	}
	const { data, error: e, response } = answer;
	if (!response.ok) error(failing(response.status), problemText(e, response.status, who));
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

/** What the person may change here: nothing in a space's collection, whatever their role. */
const roles = (locals: Locals, collection = '') => {
	const role = locals.person?.role ?? null;
	const may = !isSpaces(collection);
	return {
		editor: may && atLeast(role, 'editor'),
		admin: may && atLeast(role, 'admin'),
		ofSpace: !may
	};
};

/** A change to a space's collection, refused before it is sent. */
const unchangeable = (which: string) =>
	refused(which, 403, 'A space’s collection changes with its documents, not here.');

const listed = (data: unknown) =>
	isDict(data) && Array.isArray(data.collections) && data.collections.every(isDict);

/** The collections (collections.html); `deleted`, a collection Manage has just deleted. An
 * administrator sees the spaces' too, or why they could not be listed. */
export async function collectionsPage(locals: Locals, url: URL) {
	const listing = await needed<QdrantCollections>(
		pipelineOf(locals).GET('/qdrant/collections'),
		listed
	);
	const mine = roles(locals);
	let spaces: SpacesCollection[] | null = null;
	let spacesUnread: string | null = null;
	if (mine.admin) {
		try {
			const { data, error: e, response } = await kbOf(locals).GET('/v1/collections');
			if (!response.ok) spacesUnread = problemText(e, response.status, KB_API);
			else if (listed(data) && (data as { collections: unknown[] }).collections.every(spaceIn))
				spaces = (data as { collections: SpacesCollection[] }).collections.map((c) => ({
					...c,
					label: spaceLabel(c.space)
				}));
			else spacesUnread = UNREAD;
		} catch {
			spacesUnread = UNREAD;
		}
	}
	return { listing, spaces, spacesUnread, deleted: url.searchParams.get('deleted'), ...mine };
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
	if (isSpaces(collection)) {
		const info = await needed<QdrantCollection & { space: SpaceOf }>(
			kbOf(locals).GET('/v1/collections/{collection}', { params: { path: { collection } } }),
			(data) => isDict(data) && isDict(data.space),
			KB_API
		);
		return { info, space: { ...info.space, label: spaceLabel(info.space) } };
	}
	const info = await needed<QdrantCollection>(
		pipelineOf(locals).GET('/qdrant/collections/{collection}', {
			params: { path: { collection } }
		}),
		isDict
	);
	return { info, space: null };
}

/** Where `?tab=` sent the Python UI's collection page: search and manage are pages here. */
export function tabOf(url: URL, collection: string): void {
	const tab = url.searchParams.get('tab');
	if (tab === 'search' || tab === 'manage')
		redirect(303, at(`/qdrant/${encodeURIComponent(collection)}/${tab}`));
}

/** The browse view (_browse.html): a page of points, as the address asks. */
export async function browsePage(locals: Locals, collection: string, url: URL) {
	const browse: Browse = browseOf(url.searchParams);
	const why = browseRefusal(browse);
	if (why) error(400, why);
	const query = {
		offset: browse.offset,
		active_only: browse.activeOnly === 'true',
		doc_title: browse.docTitle,
		page_size: browse.pageSize
	};
	const fits = (data: unknown) =>
		isDict(data) && Array.isArray(data.points) && data.points.every(isDict);
	const page = isSpaces(collection)
		? await needed<QdrantPoints>(
				kbOf(locals).GET('/v1/collections/{collection}/points', {
					params: { path: { collection }, query }
				}),
				fits,
				KB_API
			)
		: await needed<QdrantPoints>(
				pipelineOf(locals).GET('/qdrant/collections/{collection}/points', {
					params: { path: { collection }, query }
				}),
				fits
			);
	return {
		browse,
		points: page.points,
		next: String(page.next_offset ?? ''),
		...roles(locals, collection)
	};
}

/** One point deleted from the browse view or its page (`delete_point`): an editor's, by the gate. */
export async function deletePoint(locals: Locals, collection: string, pointId: string) {
	if (isSpaces(collection)) return unchangeable('point');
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
	if (isSpaces(collection)) return unchangeable('bulk');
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
	const path = { collection, point_id: pointId };
	const fits = (data: unknown) => isDict(data) && isDict(data.payload);
	const point = isSpaces(collection)
		? await needed<QdrantPointDetail>(
				kbOf(locals).GET('/v1/collections/{collection}/points/{point_id}', {
					params: { path }
				}),
				fits,
				KB_API
			)
		: await needed<QdrantPointDetail>(
				pipelineOf(locals).GET('/qdrant/collections/{collection}/points/{point_id}', {
					params: { path }
				}),
				fits
			);
	return { point, ...roles(locals, collection) };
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
		historical: form.has('include_historical')
	};
	const asked = searchOf(form);
	if ('refused' in asked) return fail(400, { ...sent, error: asked.refused } satisfies Searched);
	const body = { query: asked.query, top_k: asked.topK, include_historical: asked.historical };
	const spaces = isSpaces(collection);
	let answer;
	try {
		answer = spaces
			? await kbOf(locals).POST('/v1/collections/{collection}/search', {
					params: { path: { collection } },
					body
				})
			: await pipelineOf(locals).POST('/qdrant/collections/{collection}/search', {
					params: { path: { collection } },
					body
				});
	} catch {
		return fail(502, { ...sent, error: UNREAD } satisfies Searched);
	}
	const { data, error: e, response } = answer;
	if (!response.ok) {
		const why = `Search failed: ${problemText(e, response.status, spaces ? KB_API : PIPELINE)}`;
		return fail(failing(response.status), { ...sent, error: why } satisfies Searched);
	}
	const results = isDict(data) ? (Object.hasOwn(data, 'results') ? data.results : []) : null;
	if (!Array.isArray(results) || !results.every(isDict))
		return fail(502, { ...sent, error: UNREAD } satisfies Searched);
	return { ...sent, results } satisfies Searched;
}

/** The Manage tab (collection.html): the collection's snapshots, or why they cannot be listed
 * (the pipeline's reason: in embedded mode there are none; Python showed "No snapshots." for any
 * failure); `renamed`, the name the collection had before a rename brought it here. Its aliases
 * come with the header. */
export async function managePage(locals: Locals, collection: string, url: URL) {
	if (isSpaces(collection)) error(404, 'A space’s collection is not managed here.');
	let snapshots: SnapshotRow[] | null = null;
	let unlisted: string | null = null;
	try {
		const {
			data,
			error: e,
			response
		} = await pipelineOf(locals).GET('/qdrant/collections/{collection}/snapshots', {
			params: { path: { collection } }
		});
		if (!response.ok) unlisted = problemText(e, response.status, PIPELINE);
		else snapshots = snapshotsOf(data) ?? ((unlisted = UNREAD), null);
	} catch {
		unlisted = UNREAD;
	}
	return { snapshots, unlisted, renamed: url.searchParams.get('renamed'), ...roles(locals) };
}

/**
 * The collection made again from a snapshot's file (`restore_snapshot`): an admin's. The browser's
 * form is passed on to the pipeline as it arrives, never whole in memory (`redirect: 'error'`,
 * below): its one field is the file, as the pipeline wants it, and its length and boundary are the
 * browser's. A form that is no file upload, that does not say its length, or that is larger than
 * `RESTORE_MOST` is refused before anything reads it (the first hook lets this one action past
 * `UPLOAD_MOST`). The file takes as long as it takes to come (Node's server gives it `ARRIVAL_MS`);
 * once it has all been read, the answer is waited for as long as Node's fetch waits (`LONG_MS`):
 * Qdrant may still be restoring after that.
 */
export async function restoreSnapshot(locals: Locals, collection: string, request: Request) {
	needRole(locals, 'admin');
	const type = request.headers.get('content-type') ?? '';
	const said = request.headers.get('content-length') ?? '';
	const length = /^[0-9]+$/.test(said) ? Number(said) : NaN;
	if (!/^multipart\/form-data\s*;/i.test(type) || request.body === null)
		return refused('restore', 400, 'Choose a snapshot file.');
	if (!Number.isSafeInteger(length) || length <= 0)
		return refused('restore', 411, 'The browser did not say how large the file is.');
	if (length > RESTORE_MOST)
		return refused(
			'restore',
			413,
			`A snapshot of at most ${RESTORE_MOST / 1024 ** 3} GB can be restored here.`
		);
	const file = whenRead(request.body);
	return change(
		'restore',
		pipelineOf(locals).POST('/qdrant/collections/{collection}/snapshots/restore', {
			params: { path: { collection } },
			body: file.body as never,
			bodySerializer: (body: unknown) => body as BodyInit,
			headers: { 'content-type': type, 'content-length': String(length) },
			duplex: 'half',
			// With any other mode Node's fetch clones the request (the Fetch spec's step for
			// following a redirect): a `tee()` whose second branch is never read, so the whole
			// body stays in memory until the answer comes (measured: 598 MiB for 600 MB, 11 MiB
			// with 'error'; undici 7.29 and 8.2). The pipeline answers this path itself.
			redirect: 'error',
			fetch: long('the restore', 'the collection’s points', file.whole)
		} as never),
		`Snapshot restored to ${collection}.`
	);
}

/** A rename (`rename_collection`): an admin's. The pipeline copies every point into the new
 * collection, moves its aliases and deletes this one; done, the new one's Manage tab (Python
 * stayed on the page of the collection it had deleted). */
export async function renameCollection(locals: Locals, collection: string, form: FormData) {
	needRole(locals, 'admin');
	const asked = renameOf(form);
	if ('refused' in asked) return refused('rename', 400, asked.refused);
	const said = await change(
		'rename',
		pipelineOf(locals).POST('/qdrant/collections/{collection}/rename', {
			params: { path: { collection } },
			body: asked,
			fetch: long('the rename', 'the collections')
		}),
		''
	);
	if ('status' in said) return said;
	const now = py.strip(asked.new_name);
	redirect(
		303,
		at(`/qdrant/${encodeURIComponent(now)}/manage?renamed=${encodeURIComponent(collection)}`)
	);
}

/** Manage's delete (`delete_collection`): an admin's; done, the collections, which say so. */
export async function deleteHere(locals: Locals, collection: string) {
	needRole(locals, 'admin');
	const said = await change(
		'delete',
		pipelineOf(locals).DELETE('/qdrant/collections/{collection}', {
			params: { path: { collection } }
		}),
		''
	);
	if ('status' in said) return said;
	redirect(303, at(`/qdrant?deleted=${encodeURIComponent(collection)}`));
}

/** A snapshot made now (`create_snapshot`): an editor's, by the gate. Qdrant names it; an answer
 * without its name is Python's "Snapshot creation failed.". */
export async function createSnapshot(locals: Locals, collection: string) {
	let answer;
	try {
		answer = await pipelineOf(locals).POST('/qdrant/collections/{collection}/snapshots', {
			params: { path: { collection } },
			fetch: long('the snapshot', 'the snapshots')
		});
	} catch {
		return refused('snapshot', 502, UNREAD);
	}
	const { data, error: e, response } = answer;
	if (!response.ok)
		return refused('snapshot', failing(response.status), problemText(e, response.status, PIPELINE));
	const name = isDict(data) ? data.name : null;
	if (typeof name !== 'string' || !name)
		return refused('snapshot', 502, 'Snapshot creation failed.');
	return { which: 'snapshot', tone: 'good', message: `Snapshot ${name} created.` } satisfies Said;
}

/** A snapshot deleted (`delete_snapshot`): an admin's, named by the form. */
export async function deleteSnapshot(locals: Locals, collection: string, form: FormData) {
	needRole(locals, 'admin');
	const name = lastText(form, 'name');
	if (!name) return refused('deleteSnapshot', 400, 'Name the snapshot.');
	return change(
		'deleteSnapshot',
		pipelineOf(locals).DELETE('/qdrant/collections/{collection}/snapshots/{name}', {
			params: { path: { collection, name } },
			fetch: long('the deletion', 'the snapshots')
		}),
		`Snapshot ${name} deleted.`
	);
}
