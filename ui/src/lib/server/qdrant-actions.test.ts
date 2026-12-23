// The Qdrant pages against a stub pipeline (web/routers/qdrant.py, through the pipeline's
// /qdrant/collections): what the pipeline is asked and sent, what each form answers, and who may:
// an editor's changes by the gate, an admin's here (nothing sent for anyone else).
import { isHttpError, isRedirect } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import * as list from '../../routes/(app)/qdrant/+page.server.ts';
import * as head from '../../routes/(app)/qdrant/[collection]/(tabs)/+layout.server.ts';
import * as browse from '../../routes/(app)/qdrant/[collection]/(tabs)/+page.server.ts';
import * as manage from '../../routes/(app)/qdrant/[collection]/(tabs)/manage/+page.server.ts';
import * as search from '../../routes/(app)/qdrant/[collection]/(tabs)/search/+page.server.ts';
import * as fragment from '../../routes/(app)/qdrant/[collection]/browse/+page.server.ts';
import * as exported from '../../routes/(app)/qdrant/[collection]/export/+server.ts';
import * as point from '../../routes/(app)/qdrant/[collection]/points/[point_id]/+page.server.ts';
import * as snapshotFile from '../../routes/(app)/qdrant/[collection]/snapshots/[name]/download/+server.ts';
import { kbApi, pipelineApi } from './api.ts';
import { RESTORE_MOST } from '#lib/limits.ts';
import { NODE_WAITS_MS } from './api.ts';
import { RESTORE_ROUTE } from './handles.ts';
import { LONG_MS } from './qdrant.ts';
import { formOf, garbled, ok, stubKbApi } from './stub-kb-api.ts';

const stub = stubKbApi();

type Role = 'admin' | 'editor' | 'viewer';

const LISTING = {
	mode: 'server',
	snapshots: true,
	prefix: 'kb_',
	collections: [
		{ name: 'kb_chunks', points: 3, indexed_vectors: 0, project: 'default' },
		{ name: 'kb_extra', points: 2, indexed_vectors: 0, project: null }
	]
};
const INFO = {
	name: 'kb_extra',
	status: 'green',
	points: 2,
	indexed_vectors: 0,
	vector_size: 4,
	distance: 'Cosine',
	aliases: [],
	project: null,
	active: false
};
const POINT = {
	id: '00000000-0000-0000-0000-000000000001',
	chunk_id: 'c1',
	source_id: 'a',
	title: 'Doc a',
	heading_path: [],
	heading_level: 0,
	sequence: 0,
	valid_until: null,
	extraction_method: '',
	confidence: 1.0
};
const NOT_FOUND = { detail: 'Collection not found' };

const locals = (role: Role) => ({
	kb: kbApi('http://kb-api.test', 'the-token'),
	pipeline: pipelineApi('http://pipeline.test', 'the-key', 'usr_me'),
	person: { sub: 'usr_me', role },
	refused: null
});

/** What Kit gives a load or an action of `path` (under /kb, with its query). */
function given(path: string, params: Record<string, string>, role: Role, form?: FormData) {
	const url = new URL(`http://kb.test/kb${path}`);
	return {
		locals: locals(role),
		params,
		url,
		request: new Request(url, { method: form ? 'POST' : 'GET', body: form })
	} as never;
}

/** A load or an endpoint, its throw (an error page, a redirect) given back as what Kit makes of it. */
async function outcome(run: () => unknown): Promise<unknown> {
	try {
		return await run();
	} catch (e) {
		if (isHttpError(e)) return { error: e.status, message: e.body.message };
		if (isRedirect(e)) return { redirect: e.status, location: e.location };
		throw e;
	}
}

type Actions = Record<string, (e: never) => unknown>;

/** An action, its answer as Kit gives it: done (200) or a `fail()`, a redirect, or an error page. */
async function act(
	actions: Actions,
	name: string,
	path: string,
	params: Record<string, string>,
	pairs: [string, string][],
	role: Role = 'admin'
) {
	return outcome(async () => {
		const result = (await actions[name](given(path, params, role, formOf(pairs)))) as
			{ status: number; data: Record<string, unknown> } | Record<string, unknown>;
		return 'data' in result && typeof result.status === 'number'
			? { status: result.status, ...(result.data as object) }
			: { status: 200, ...result };
	});
}

const changes = () => stub.sent.filter((s) => s.method !== 'GET');

describe('the collections', () => {
	const load = (role: Role) => outcome(() => list.load(given('/qdrant', {}, role)));

	it('are the pipeline’s, with what the person may do', async () => {
		stub.answers['GET /qdrant/collections'] = ok(LISTING);
		stub.answers['GET /v1/collections'] = ok({ collections: [] });
		const none = { spaces: null, spacesUnread: null, ofSpace: false };
		expect(await load('viewer')).toEqual({
			listing: LISTING,
			deleted: null,
			editor: false,
			admin: false,
			...none
		});
		expect(await load('editor')).toEqual({
			listing: LISTING,
			deleted: null,
			editor: true,
			admin: false,
			...none
		});
		expect(stub.sent.filter((s) => s.path === '/v1/collections')).toEqual([]);
		expect(await load('admin')).toEqual({
			listing: LISTING,
			deleted: null,
			editor: true,
			admin: true,
			...none,
			spaces: []
		});
	});

	it('of the spaces are an admin’s, from kb-api, each named after its space', async () => {
		stub.answers['GET /qdrant/collections'] = ok(LISTING);
		const space = (kind: string, name: string, owner = '') => ({
			id: `spc_${kind}`,
			kind,
			name,
			organisation: 'Acme',
			owner
		});
		stub.answers['GET /v1/collections'] = ok({
			collections: [
				{ name: 'kbl_org_acme_440c03', points: 0, space: space('organisation', 'Acme') },
				{ name: 'kbl_ws_acme_sales_0891a7', points: 4, space: space('workspace', 'Sales') },
				{ name: 'kbl_private_acme_jane_b5055b', points: 9, space: space('private', '', 'Jane') }
			]
		});
		const loaded = (await load('admin')) as { spaces: { name: string; label: string }[] };
		expect(loaded.spaces.map((c) => [c.name, c.label])).toEqual([
			['kbl_org_acme_440c03', 'Acme'],
			['kbl_ws_acme_sales_0891a7', 'Sales (Acme)'],
			['kbl_private_acme_jane_b5055b', 'Private: Jane (Acme)']
		]);
		// kb-api's refusal is said, and the pipeline's list still shown.
		stub.answers['GET /v1/collections'] = ok(
			{ error: { code: 'not_allowed', message: 'Your role here does not allow this.' } },
			403
		);
		expect(await load('admin')).toMatchObject({
			listing: LISTING,
			spaces: null,
			spacesUnread: 'Your role here does not allow this.'
		});
	});

	it('end with the pipeline’s reason, or that its answer cannot be read', async () => {
		stub.answers['GET /qdrant/collections'] = ok({ detail: 'Qdrant is down.' }, 503);
		expect(await load('viewer')).toEqual({ error: 503, message: 'Qdrant is down.' });
		stub.answers['GET /qdrant/collections'] = garbled();
		expect(await load('viewer')).toMatchObject({ error: 502 });
		stub.answers['GET /qdrant/collections'] = ok({ collections: 'no' });
		expect(await load('viewer')).toMatchObject({ error: 502 });
	});
});

describe('a new collection', () => {
	const create = (pairs: [string, string][], role: Role = 'editor') =>
		act(list.actions, 'create', '/qdrant', {}, pairs, role);

	it('is sent as FastAPI read the form: its defaults, and Cosine for a distance not offered', async () => {
		stub.answers['POST /qdrant/collections'] = ok({ name: 'kb_new' }, 201);
		expect(await create([['name', ' kb_new ']])).toEqual({
			status: 200,
			which: 'create',
			tone: 'good',
			message: 'Collection kb_new created.'
		});
		await create([
			['name', 'kb_b'],
			['vector_size', ' 8 '],
			['distance', 'Dot']
		]);
		await create([
			['name', 'kb_c'],
			['vector_size', ''],
			['distance', 'Manhattan']
		]);
		expect(changes().map((s) => s.json)).toEqual([
			{ name: ' kb_new ', vector_size: 1024, distance: 'Cosine' },
			{ name: 'kb_b', vector_size: 8, distance: 'Dot' },
			{ name: 'kb_c', vector_size: 1024, distance: 'Cosine' }
		]);
	});

	it('is refused before anything is sent without a name or with dims that are no number', async () => {
		expect(await create([['name', '']])).toMatchObject({
			status: 400,
			message: 'Name the collection.'
		});
		expect(
			await create([
				['name', 'kb_x'],
				['vector_size', '1.5']
			])
		).toMatchObject({ status: 400, message: 'Dims must be a whole number.' });
		expect(
			await create([
				['name', 'kb_x'],
				['vector_size', '9007199254740993']
			])
		).toMatchObject({ status: 400 });
		expect(stub.sent).toEqual([]);
	});

	it('says the pipeline’s refusal', async () => {
		stub.answers['POST /qdrant/collections'] = ok(
			{ detail: 'There is a collection kb_x already.' },
			409
		);
		expect(await create([['name', 'kb_x']])).toEqual({
			status: 409,
			which: 'create',
			tone: 'bad',
			message: 'There is a collection kb_x already.'
		});
	});
});

describe('a collection deleted from the list', () => {
	const remove = (role: Role) =>
		act(list.actions, 'delete', '/qdrant', {}, [['collection', 'kb a/b']], role);

	it('is an admin’s: an editor is refused, nothing sent', async () => {
		expect(await remove('editor')).toMatchObject({ error: 403 });
		expect(stub.sent).toEqual([]);
	});

	it('names it in one part of the pipeline’s path, and says what it did', async () => {
		stub.answers['DELETE /qdrant/collections/kb%20a%2Fb'] = ok({ deleted: 'kb a/b' });
		expect(await remove('admin')).toEqual({
			status: 200,
			which: 'delete',
			tone: 'good',
			message: 'Collection kb a/b deleted.'
		});
	});

	it('says the pipeline’s refusal (a project’s collection goes with its project)', async () => {
		const why = 'The project default keeps its documents here: change or delete the project.';
		stub.answers['DELETE /qdrant/collections/kb%20a%2Fb'] = ok({ detail: why }, 409);
		expect(await remove('admin')).toMatchObject({ status: 409, tone: 'bad', message: why });
	});
});

describe('a collection’s header', () => {
	it('is the pipeline’s, the collection in one part of its path', async () => {
		stub.answers['GET /qdrant/collections/kb%20a%2Fb'] = ok(INFO);
		expect(
			await outcome(() =>
				head.load(given('/qdrant/kb%20a%2Fb', { collection: 'kb a/b' }, 'viewer'))
			)
		).toEqual({ info: INFO, space: null });
	});

	it('of a space’s collection is kb-api’s, with its space', async () => {
		const space = { id: 'spc_p', kind: 'private', name: '', organisation: 'Acme', owner: 'Jane' };
		const name = 'kbl_private_acme_jane_b5055b';
		stub.answers[`GET /v1/collections/${name}`] = ok({ ...INFO, name, space });
		expect(
			await outcome(() => head.load(given(`/qdrant/${name}`, { collection: name }, 'admin')))
		).toEqual({
			info: { ...INFO, name, space },
			space: { ...space, label: 'Private: Jane (Acme)' }
		});
		expect(stub.sent.map((s) => s.path)).toEqual([`/v1/collections/${name}`]);
		stub.answers[`GET /v1/collections/${name}`] = ok(
			{ error: { code: 'not_allowed', message: 'Your role here does not allow this.' } },
			403
		);
		expect(
			await outcome(() => head.load(given(`/qdrant/${name}`, { collection: name }, 'viewer')))
		).toEqual({ error: 403, message: 'Your role here does not allow this.' });
	});

	it('is the shell’s 404 for one that is not kb’s', async () => {
		stub.answers['GET /qdrant/collections/pacod_x'] = ok(NOT_FOUND, 404);
		expect(
			await outcome(() => head.load(given('/qdrant/pacod_x', { collection: 'pacod_x' }, 'viewer')))
		).toEqual({ error: 404, message: 'Collection not found' });
	});
});

describe('the points', () => {
	const PAGE = { points: [POINT], next_offset: '00000000-0000-0000-0000-000000000002' };
	const load = (query: string, role: Role = 'viewer') =>
		outcome(() => browse.load(given(`/qdrant/kb_extra${query}`, { collection: 'kb_extra' }, role)));
	const asked = () => stub.sent.map((s) => [s.path, Object.fromEntries(s.query)]);

	it('are asked as the address says, the last of each', async () => {
		stub.answers['GET /qdrant/collections/kb_extra/points'] = ok(PAGE);
		expect(await load('', 'editor')).toEqual({
			browse: { offset: '', activeOnly: 'true', docTitle: '', pageSize: '50' },
			points: [POINT],
			next: PAGE.next_offset,
			editor: true,
			admin: false,
			ofSpace: false
		});
		await load('?active_only=false&active_only=true&doc_title=Doc+a&page_size=all&offset=7');
		await load('?active_only=false&page_size=12');
		await load('?active_only=yes');
		expect(asked()).toEqual([
			[
				'/qdrant/collections/kb_extra/points',
				{ offset: '', active_only: 'true', doc_title: '', page_size: '50' }
			],
			[
				'/qdrant/collections/kb_extra/points',
				{ offset: '7', active_only: 'true', doc_title: 'Doc a', page_size: 'all' }
			],
			[
				'/qdrant/collections/kb_extra/points',
				{ offset: '', active_only: 'false', doc_title: '', page_size: '50' }
			],
			// Only "true" is on, as the Python UI read it.
			[
				'/qdrant/collections/kb_extra/points',
				{ offset: '', active_only: 'false', doc_title: '', page_size: '50' }
			]
		]);
	});

	it('are not asked past the pipeline’s limits', async () => {
		expect(await load(`?offset=${'1'.repeat(101)}`)).toMatchObject({ error: 400 });
		expect(await load(`?doc_title=${'é'.repeat(1001)}`)).toMatchObject({ error: 400 });
		expect(stub.sent).toEqual([]);
	});

	it('send the Search tab’s old address to the search', async () => {
		expect(await load('?tab=search')).toEqual({
			redirect: 303,
			location: '/kb/qdrant/kb_extra/search'
		});
		expect(stub.sent).toEqual([]);
	});

	it('come from the browse view’s old address with its query', async () => {
		expect(
			await outcome(() =>
				fragment.load(
					given(
						'/qdrant/kb_extra/browse?doc_title=x&offset=3',
						{ collection: 'kb_extra' },
						'viewer'
					)
				)
			)
		).toEqual({ redirect: 303, location: '/kb/qdrant/kb_extra?doc_title=x&offset=3' });
	});
});

describe('a point deleted', () => {
	const ID = POINT.id;
	it('from the list: the point in one part of the path, the refusal said', async () => {
		stub.answers[`DELETE /qdrant/collections/kb_extra/points/${ID}`] = ok({ deleted: ID });
		expect(
			await act(browse.actions, 'deletePoint', '/qdrant/kb_extra', { collection: 'kb_extra' }, [
				['point', ID]
			])
		).toEqual({ status: 200, which: 'point', tone: 'good', message: 'Point deleted.' });
		stub.answers['DELETE /qdrant/collections/kb_extra/points/a%3Fb'] = ok(
			{ detail: 'Point not found' },
			404
		);
		expect(
			await act(browse.actions, 'deletePoint', '/qdrant/kb_extra', { collection: 'kb_extra' }, [
				['point', 'a?b']
			])
		).toMatchObject({ status: 404, message: 'Point not found' });
		expect(
			await act(browse.actions, 'deletePoint', '/qdrant/kb_extra', { collection: 'kb_extra' }, [])
		).toMatchObject({ status: 400 });
	});

	it('from its page: back to the collection’s points, or the refusal said there', async () => {
		const params = { collection: 'kb_extra', point_id: ID };
		stub.answers[`DELETE /qdrant/collections/kb_extra/points/${ID}`] = ok({ deleted: ID });
		expect(await act(point.actions, 'delete', `/qdrant/kb_extra/points/${ID}`, params, [])).toEqual(
			{
				redirect: 303,
				location: '/kb/qdrant/kb_extra'
			}
		);
		stub.answers[`DELETE /qdrant/collections/kb_extra/points/${ID}`] = ok({ detail: 'Gone.' }, 404);
		expect(
			await act(point.actions, 'delete', `/qdrant/kb_extra/points/${ID}`, params, [])
		).toMatchObject({ status: 404, which: 'point', message: 'Gone.' });
	});

	it('its page is the pipeline’s point', async () => {
		const detail = { id: ID, payload: { text: 'hi' } };
		stub.answers[`GET /qdrant/collections/kb_extra/points/${ID}`] = ok(detail);
		expect(
			await outcome(() =>
				point.load(
					given(`/qdrant/kb_extra/points/${ID}`, { collection: 'kb_extra', point_id: ID }, 'viewer')
				)
			)
		).toEqual({ point: detail, editor: false, admin: false, ofSpace: false });
	});
});

describe('bulk delete', () => {
	const bulk = (pairs: [string, string][], role: Role) =>
		act(
			browse.actions,
			'deletePoints',
			'/qdrant/kb_extra',
			{ collection: 'kb_extra' },
			pairs,
			role
		);
	const PATH = 'POST /qdrant/collections/kb_extra/points/delete';

	it('deletes a document’s points, its id stripped, and says it as Python did', async () => {
		stub.answers[PATH] = ok({ deleted: 'doc_id', doc_id: "it's" });
		expect(
			await bulk(
				[
					['mode', 'doc_id'],
					['doc_id', "  it's \n"]
				],
				'editor'
			)
		).toEqual({
			status: 200,
			which: 'bulk',
			tone: 'good',
			message: `Deleted points matching doc_id="it's".`
		});
		expect(changes().map((s) => s.json)).toEqual([{ mode: 'doc_id', doc_id: "it's" }]);
	});

	it('says that no document was named, sending nothing', async () => {
		expect(
			await bulk(
				[
					['mode', 'doc_id'],
					['doc_id', ' ']
				],
				'editor'
			)
		).toEqual({ status: 400, which: 'bulk', tone: 'warn', message: 'No doc_id provided.' });
		expect(await bulk([], 'editor')).toMatchObject({ status: 400, tone: 'bad' });
		expect(stub.sent).toEqual([]);
	});

	it('leaves the superseded points to an admin, any mode but doc_id being theirs', async () => {
		expect(await bulk([['mode', 'superseded']], 'editor')).toEqual({
			status: 403,
			which: 'bulk',
			tone: 'bad',
			message: 'Deleting all superseded points requires the admin role.'
		});
		expect(stub.sent).toEqual([]);
		stub.answers[PATH] = ok({ deleted: 'superseded', doc_id: null });
		expect(await bulk([['mode', 'anything']], 'admin')).toMatchObject({
			status: 200,
			message: 'Deleted points matching all superseded.'
		});
		expect(changes().map((s) => s.json)).toEqual([{ mode: 'superseded' }]);
	});

	it('says the pipeline’s refusal', async () => {
		stub.answers[PATH] = ok({ detail: 'Qdrant cannot be reached.' }, 503);
		expect(
			await bulk(
				[
					['mode', 'doc_id'],
					['doc_id', 'abc']
				],
				'editor'
			)
		).toMatchObject({ status: 503, tone: 'bad', message: 'Qdrant cannot be reached.' });
	});
});

describe('a collection’s search', () => {
	const PATH = 'POST /qdrant/collections/kb_extra/search';
	const ask = (pairs: [string, string][]) =>
		act(
			search.actions,
			'default',
			'/qdrant/kb_extra/search',
			{ collection: 'kb_extra' },
			pairs,
			'viewer'
		);

	it('is the pipeline’s search of the collection, the form as FastAPI read it', async () => {
		stub.answers[PATH] = ok({ results: [{ score: 1 }] });
		expect(await ask([['query', 'hello']])).toEqual({
			status: 200,
			query: 'hello',
			topK: '',
			historical: false,
			results: [{ score: 1 }]
		});
		await ask([
			['query', 'a'],
			['top_k', ' 3 '],
			['include_historical', 'true']
		]);
		expect(changes().map((s) => s.json)).toEqual([
			{ query: 'hello', top_k: 10, include_historical: false },
			{ query: 'a', top_k: 3, include_historical: true }
		]);
	});

	it('is refused before anything is sent for what FastAPI refused', async () => {
		expect(await ask([['query', '']])).toMatchObject({ status: 400, error: 'Enter a query.' });
		expect(
			await ask([
				['query', 'a'],
				['top_k', 'x']
			])
		).toMatchObject({ status: 400 });
		expect(
			await ask([
				['query', 'a'],
				['include_historical', 'maybe']
			])
		).toMatchObject({ status: 400 });
		expect(stub.sent).toEqual([]);
	});

	it('says the pipeline’s refusal, and an answer it cannot read', async () => {
		stub.answers[PATH] = ok({ detail: 'Collection not found' }, 404);
		expect(await ask([['query', 'a']])).toMatchObject({
			status: 404,
			error: 'Search failed: Collection not found'
		});
		stub.answers[PATH] = ok({ results: 'none' });
		expect(await ask([['query', 'a']])).toMatchObject({ status: 502 });
		stub.answers[PATH] = ok({});
		expect(await ask([['query', 'a']])).toMatchObject({ status: 200, results: [] });
	});
});

describe('the pipeline’s limits and answers that cannot be read', () => {
	const PAGE = { points: [POINT], next_offset: '' };
	const params = { collection: 'kb_extra' };
	const browseLoad = (query: string) =>
		outcome(() => browse.load(given(`/qdrant/kb_extra${query}`, params, 'viewer')));
	const ask = (pairs: [string, string][]) =>
		act(search.actions, 'default', '/qdrant/kb_extra/search', params, pairs, 'viewer');

	it('counts an offset and a title in characters, as the pipeline does, refusing past 100 and 1000', async () => {
		stub.answers['GET /qdrant/collections/kb_extra/points'] = ok(PAGE);
		const smile = '\u{1F600}';
		expect(await browseLoad(`?offset=${smile.repeat(100)}`)).toMatchObject({ points: [POINT] });
		expect(await browseLoad(`?doc_title=${smile.repeat(1000)}`)).toMatchObject({ points: [POINT] });
		expect(stub.sent).toHaveLength(2);
		expect(await browseLoad(`?offset=${smile.repeat(101)}`)).toMatchObject({ error: 400 });
		expect(await browseLoad(`?doc_title=${smile.repeat(1001)}`)).toMatchObject({ error: 400 });
		expect(stub.sent).toHaveLength(2);
	});

	it('sends the title as given, and loads the points for any tab but the search', async () => {
		stub.answers['GET /qdrant/collections/kb_extra/points'] = ok(PAGE);
		expect(await browseLoad('?tab=browse&doc_title=+Doc+a+')).toMatchObject({ points: [POINT] });
		expect(stub.sent[0].query.get('doc_title')).toBe(' Doc a ');
	});

	it('refuses a number past what JSON carries, either side, before anything is sent', async () => {
		for (const n of ['9007199254740992', '-9007199254740992']) {
			expect(
				await ask([
					['query', 'a'],
					['top_k', n]
				])
			).toMatchObject({ status: 400 });
			expect(
				await act(list.actions, 'create', '/qdrant', {}, [
					['name', 'kb_x'],
					['vector_size', n]
				])
			).toMatchObject({ status: 400 });
		}
		expect(stub.sent).toEqual([]);
	});

	it('sends the query as typed and keeps a box ticked whatever it sent', async () => {
		stub.answers['POST /qdrant/collections/kb_extra/search'] = ok({ results: [] });
		expect(
			await ask([
				['query', '  hello '],
				['include_historical', '1']
			])
		).toMatchObject({ status: 200, query: '  hello ', historical: true });
		expect(changes().map((s) => s.json)).toEqual([
			{ query: '  hello ', top_k: 10, include_historical: true }
		]);
	});

	it('refuses a deletion that names no collection, sending nothing', async () => {
		expect(await act(list.actions, 'delete', '/qdrant', {}, [], 'admin')).toMatchObject({
			status: 400,
			which: 'delete'
		});
		expect(stub.sent).toEqual([]);
	});

	it('cannot read a list, a page, a point or results with what is no dict in them', async () => {
		stub.answers['GET /qdrant/collections'] = ok({ ...LISTING, collections: ['kb_x'] });
		expect(await outcome(() => list.load(given('/qdrant', {}, 'viewer')))).toMatchObject({
			error: 502
		});
		stub.answers['GET /qdrant/collections/kb_extra/points'] = ok({
			points: ['x'],
			next_offset: ''
		});
		expect(await browseLoad('')).toMatchObject({ error: 502 });
		stub.answers[`GET /qdrant/collections/kb_extra/points/${POINT.id}`] = ok({
			id: POINT.id,
			payload: null
		});
		expect(
			await outcome(() =>
				point.load(
					given(`/qdrant/kb_extra/points/${POINT.id}`, { ...params, point_id: POINT.id }, 'viewer')
				)
			)
		).toMatchObject({ error: 502 });
		stub.answers['POST /qdrant/collections/kb_extra/search'] = ok({ results: ['x'] });
		expect(await ask([['query', 'a']])).toMatchObject({ status: 502 });
	});
});

describe('the export', () => {
	const GET = (query: string) =>
		outcome(() =>
			exported.GET(given(`/qdrant/kb_extra/export${query}`, { collection: 'kb_extra' }, 'viewer'))
		);

	it('passes on the pipeline’s file, the chosen points all named', async () => {
		stub.answers['GET /qdrant/collections/kb_extra/export'] = [
			{ status: 200, body: null, text: '{"points": []}' }
		];
		const answer = (await GET('?point_ids=a&point_ids=b&doc_id=x&doc_id=y')) as Response;
		expect(answer.headers.get('content-type')).toBe('application/octet-stream');
		expect(answer.headers.get('x-content-type-options')).toBe('nosniff');
		expect(await answer.text()).toBe('{"points": []}');
		expect(stub.sent[0].query.getAll('point_ids')).toEqual(['a', 'b']);
		expect(stub.sent[0].query.get('doc_id')).toBe('y');
	});

	it('ends with the pipeline’s reason', async () => {
		stub.answers['GET /qdrant/collections/kb_extra/export'] = ok(NOT_FOUND, 404);
		expect(await GET('')).toEqual({ error: 404, message: 'Collection not found' });
	});
});

describe('the Manage tab', () => {
	const SNAPSHOTS = 'GET /qdrant/collections/kb_extra/snapshots';
	const load = (query = '', role: Role = 'viewer') =>
		outcome(() =>
			manage.load(given(`/qdrant/kb_extra/manage${query}`, { collection: 'kb_extra' }, role))
		);

	it('lists the snapshots as the pipeline gives them, their sizes as Python wrote them', async () => {
		stub.answers[SNAPSHOTS] = ok({
			snapshots: [
				{ name: 'kb_extra-2.snapshot', size: 1572864, created_at: '2026-12-19T10:00:00' },
				{ name: 'kb_extra-1.snapshot', size: 0, created_at: null },
				{ name: null, size: null, created_at: null }
			]
		});
		expect(await load('?renamed=kb_old')).toEqual({
			snapshots: [
				{ name: 'kb_extra-2.snapshot', shown: 'kb_extra-2.snapshot', size: '1.5 MB' },
				{ name: 'kb_extra-1.snapshot', shown: 'kb_extra-1.snapshot', size: '0.0 MB' },
				{ name: null, shown: 'None', size: '—' }
			],
			unlisted: null,
			renamed: 'kb_old',
			editor: false,
			admin: false,
			ofSpace: false
		});
	});

	it('says why the snapshots cannot be listed, and draws the rest of the tab', async () => {
		stub.answers[SNAPSHOTS] = ok(
			{ detail: 'Snapshots need a Qdrant server (QDRANT_MODE=server).' },
			409
		);
		expect(await load()).toMatchObject({
			snapshots: null,
			unlisted: 'Snapshots need a Qdrant server (QDRANT_MODE=server).'
		});
		for (const answer of [garbled(), ok({ snapshots: 'none' }), ok({ snapshots: [1] })]) {
			stub.answers[SNAPSHOTS] = answer;
			expect(await load()).toMatchObject({
				snapshots: null,
				unlisted: 'The pipeline’s answer could not be read.'
			});
		}
	});

	it('is where the Python UI’s ?tab=manage led', async () => {
		stub.answers['GET /qdrant/collections/kb_a%20b/points'] = ok({ points: [], next_offset: null });
		expect(
			await outcome(() =>
				browse.load(given('/qdrant/kb_a%20b?tab=manage', { collection: 'kb_a b' }, 'viewer'))
			)
		).toEqual({ redirect: 303, location: '/kb/qdrant/kb_a%20b/manage' });
	});
});

/** What a change answers when the pipeline reads what it is sent and never answers: it must still
 * be waiting a second before `LONG_MS`, as long as Node's `fetch` waits at all (and the pipeline for
 * each call to Qdrant). */
async function waitsLong(run: () => Promise<unknown>): Promise<unknown> {
	expect(LONG_MS).toBe(NODE_WAITS_MS);
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	try {
		vi.stubGlobal('fetch', async (request: Request, init: RequestInit) => {
			await request.arrayBuffer();
			return new Promise((_, reject) =>
				init.signal?.addEventListener('abort', () => reject(new DOMException('', 'AbortError')))
			);
		});
		let done: unknown = null;
		const asked = run().then((r) => (done = r));
		await vi.advanceTimersByTimeAsync(LONG_MS - 1000);
		expect(done).toBeNull();
		await vi.advanceTimersByTimeAsync(2000);
		await asked;
		return done;
	} finally {
		vi.useRealTimers();
	}
}

describe('a rename', () => {
	const rename = (pairs: [string, string][], role: Role = 'admin', collection = 'kb_extra') =>
		act(
			manage.actions,
			'rename',
			`/qdrant/${encodeURIComponent(collection)}/manage`,
			{ collection },
			pairs,
			role
		);

	it('is an admin’s: anyone else is refused with nothing sent', async () => {
		for (const role of ['editor', 'viewer'] as const)
			expect(await rename([['new_name', 'kb_new']], role)).toMatchObject({ error: 403 });
		expect(stub.sent).toEqual([]);
	});

	it('sends the name as typed (the pipeline strips it), then goes to the new collection', async () => {
		stub.answers['POST /qdrant/collections/kb_a%20b/rename'] = ok({
			name: 'kb_x&y',
			was: 'kb_a b'
		});
		expect(
			await rename(
				[
					['new_name', 'kb_first'],
					['new_name', ' kb_x&y ']
				],
				'admin',
				'kb_a b'
			)
		).toEqual({ redirect: 303, location: '/kb/qdrant/kb_x%26y/manage?renamed=kb_a%20b' });
		expect(changes().map((s) => s.json)).toEqual([{ new_name: ' kb_x&y ' }]);
	});

	it('refuses no name before anything is sent, and says the pipeline’s refusals', async () => {
		expect(await rename([])).toEqual({
			status: 400,
			which: 'rename',
			tone: 'bad',
			message: 'Name the new collection.'
		});
		expect(await rename([['new_name', '']])).toMatchObject({ status: 400 });
		expect(stub.sent).toEqual([]);
		stub.answers['POST /qdrant/collections/kb_extra/rename'] = ok(
			{ detail: 'There is a collection kb_chunks already.' },
			409
		);
		expect(await rename([['new_name', 'kb_chunks']])).toEqual({
			status: 409,
			which: 'rename',
			tone: 'bad',
			message: 'There is a collection kb_chunks already.'
		});
	});

	it('waits for the copy as long as it takes, then says it may still be under way', async () => {
		expect(await waitsLong(() => rename([['new_name', 'kb_new']]))).toEqual({
			status: 502,
			which: 'rename',
			tone: 'bad',
			message:
				'No answer came within 5 minutes: the rename may still be under way. Look at the collections before trying again.'
		});
	});
});

describe('the collection deleted from its Manage tab', () => {
	const remove = (role: Role = 'admin', collection = 'kb_a b') =>
		act(
			manage.actions,
			'delete',
			`/qdrant/${encodeURIComponent(collection)}/manage`,
			{ collection },
			[],
			role
		);

	it('is an admin’s, and done goes to the collections, which say so', async () => {
		expect(await remove('editor')).toMatchObject({ error: 403 });
		expect(stub.sent).toEqual([]);
		stub.answers['DELETE /qdrant/collections/kb_a%20b'] = ok({ deleted: 'kb_a b' });
		expect(await remove()).toEqual({ redirect: 303, location: '/kb/qdrant?deleted=kb_a%20b' });
		stub.answers['GET /qdrant/collections'] = ok(LISTING);
		expect(
			await outcome(() => list.load(given('/qdrant?deleted=kb_a%20b', {}, 'admin')))
		).toMatchObject({ deleted: 'kb_a b' });
	});

	it('says the pipeline’s refusal on the tab', async () => {
		stub.answers['DELETE /qdrant/collections/kb_a%20b'] = ok(
			{ detail: 'The project default keeps its documents here: change or delete the project.' },
			409
		);
		expect(await remove()).toEqual({
			status: 409,
			which: 'delete',
			tone: 'bad',
			message: 'The project default keeps its documents here: change or delete the project.'
		});
	});
});

describe('the snapshots', () => {
	const MADE = 'POST /qdrant/collections/kb_extra/snapshots';
	const make = (role: Role = 'editor') =>
		act(
			manage.actions,
			'snapshot',
			'/qdrant/kb_extra/manage',
			{ collection: 'kb_extra' },
			[],
			role
		);
	const remove = (pairs: [string, string][], role: Role = 'admin') =>
		act(
			manage.actions,
			'deleteSnapshot',
			'/qdrant/kb_extra/manage',
			{ collection: 'kb_extra' },
			pairs,
			role
		);

	it('are made by an editor, named by Qdrant', async () => {
		stub.answers[MADE] = ok({ name: 'kb_extra-3.snapshot', size: 10 }, 201);
		expect(await make()).toEqual({
			status: 200,
			which: 'snapshot',
			tone: 'good',
			message: 'Snapshot kb_extra-3.snapshot created.'
		});
		expect(changes().map((s) => [s.method, s.path])).toEqual([
			['POST', '/qdrant/collections/kb_extra/snapshots']
		]);
	});

	it('say a snapshot made without a name failed, as Python did, and the pipeline’s refusals', async () => {
		for (const name of [null, '', 7]) {
			stub.answers[MADE] = ok({ name, size: null }, 201);
			expect(await make()).toEqual({
				status: 502,
				which: 'snapshot',
				tone: 'bad',
				message: 'Snapshot creation failed.'
			});
		}
		stub.answers[MADE] = ok({ detail: 'Qdrant cannot be reached.' }, 503);
		expect(await make()).toMatchObject({ status: 503, message: 'Qdrant cannot be reached.' });
		stub.answers[MADE] = garbled(201);
		expect(await make()).toMatchObject({
			status: 502,
			message: 'The pipeline’s answer could not be read.'
		});
	});

	it('are deleted by an admin, named in one segment of the pipeline’s path', async () => {
		expect(await remove([['name', 'a/b.snapshot']], 'editor')).toMatchObject({ error: 403 });
		expect(await remove([])).toMatchObject({ status: 400, message: 'Name the snapshot.' });
		expect(stub.sent).toEqual([]);
		stub.answers['DELETE /qdrant/collections/kb_extra/snapshots/a%2Fb.snapshot'] = ok({
			deleted: 'a/b.snapshot'
		});
		expect(await remove([['name', 'a/b.snapshot']])).toEqual({
			status: 200,
			which: 'deleteSnapshot',
			tone: 'good',
			message: 'Snapshot a/b.snapshot deleted.'
		});
		stub.answers['DELETE /qdrant/collections/kb_extra/snapshots/gone.snapshot'] = ok(
			{ detail: 'Snapshot not found' },
			404
		);
		expect(await remove([['name', 'gone.snapshot']])).toMatchObject({
			status: 404,
			message: 'Snapshot not found'
		});
	});

	it('are made and deleted with Qdrant’s wait, then said to be perhaps under way', async () => {
		const LATE = (what: string) =>
			`No answer came within 5 minutes: ${what} may still be under way. Look at the snapshots before trying again.`;
		expect(await waitsLong(() => make())).toMatchObject({
			status: 502,
			message: LATE('the snapshot')
		});
		expect(await waitsLong(() => remove([['name', 's1']]))).toMatchObject({
			status: 502,
			message: LATE('the deletion')
		});
	});

	it('are downloaded as the pipeline passes them on, or end with its reason', async () => {
		const GET = (name: string) =>
			outcome(() =>
				snapshotFile.GET(
					given(
						`/qdrant/kb_extra/snapshots/${encodeURIComponent(name)}/download`,
						{
							collection: 'kb_extra',
							name
						},
						'viewer'
					)
				)
			);
		stub.answers['GET /qdrant/collections/kb_extra/snapshots/a%2Fb.snapshot'] = [
			{ status: 200, body: null, text: 'the bytes' }
		];
		const answer = (await GET('a/b.snapshot')) as Response;
		expect(answer.headers.get('content-type')).toBe('application/octet-stream');
		expect(answer.headers.get('content-disposition')).toBe('attachment');
		expect(await answer.text()).toBe('the bytes');
		stub.answers['GET /qdrant/collections/kb_extra/snapshots/gone.snapshot'] = ok(
			{ detail: 'Snapshot not found' },
			404
		);
		expect(await GET('gone.snapshot')).toEqual({ error: 404, message: 'Snapshot not found' });
	});
});

describe('a restore', () => {
	const RESTORED = 'POST /qdrant/collections/kb_extra/snapshots/restore';
	const B = 'restoreboundary';
	const FILE = new Uint8Array(300_000).map((_, i) => (i * 7) % 256);
	const LATE =
		'No answer came within 5 minutes: the restore may still be under way. Look at the collection’s points before trying again.';

	/** The browser's form for `file`, as a stream that counts what was read of it; `headers`
	 * replace the browser's own; `held`, when given, stops it halfway until it is kept. */
	function upload(headers: Record<string, string | null> = {}, file = FILE, held?: Promise<void>) {
		const head = new TextEncoder().encode(
			`--${B}\r\nContent-Disposition: form-data; name="file"; filename="old.snapshot"\r\nContent-Type: application/octet-stream\r\n\r\n`
		);
		const tail = new TextEncoder().encode(`\r\n--${B}--\r\n`);
		const bytes = new Uint8Array(head.length + file.length + tail.length);
		bytes.set(head);
		bytes.set(file, head.length);
		bytes.set(tail, head.length + file.length);
		let read = 0;
		const body = new ReadableStream<Uint8Array>(
			{
				async pull(controller) {
					if (held && read >= bytes.length / 2) await held;
					if (read >= bytes.length) return controller.close();
					const chunk = bytes.slice(read, read + 65_536);
					read += chunk.length;
					controller.enqueue(chunk);
				}
			},
			new CountQueuingStrategy({ highWaterMark: 0 })
		);
		const given: Record<string, string | null> = {
			'content-type': `multipart/form-data; boundary=${B}`,
			'content-length': String(bytes.length),
			...headers
		};
		const sent = Object.fromEntries(Object.entries(given).filter(([, v]) => v !== null)) as Record<
			string,
			string
		>;
		const request = new Request('http://kb.test/kb/qdrant/kb_extra/manage?/restore', {
			method: 'POST',
			body,
			duplex: 'half',
			headers: sent
		} as RequestInit);
		return { request, read: () => read, size: bytes.length };
	}

	const restore = (request: Request, role: Role = 'admin') =>
		outcome(async () => {
			const url = new URL(request.url);
			const result = (await manage.actions.restore({
				locals: locals(role),
				params: { collection: 'kb_extra' },
				url,
				request
			} as never)) as { status: number; data: Record<string, unknown> } | Record<string, unknown>;
			return 'data' in result && typeof result.status === 'number'
				? { status: result.status, ...(result.data as object) }
				: { status: 200, ...result };
		});

	it('is the action the first hook lets past UPLOAD_MOST', async () => {
		const route = await import(/* @vite-ignore */ `../../routes${RESTORE_ROUTE}/+page.server.ts`);
		expect(Object.keys(route.actions)).toContain('restore');
		expect(route.actions.restore).toBe(manage.actions.restore);
	});

	it('is an admin’s: anyone else is refused before its file is read', async () => {
		for (const role of ['editor', 'viewer'] as const) {
			const { request, read } = upload();
			expect(await restore(request, role)).toMatchObject({ error: 403 });
			expect(read()).toBe(0);
		}
		expect(stub.sent).toEqual([]);
	});

	it('passes the browser’s form on as it comes: the file whole, its type and length', async () => {
		stub.answers[RESTORED] = ok({ restored: 'kb_extra' });
		const { request, size } = upload();
		expect(await restore(request)).toEqual({
			status: 200,
			which: 'restore',
			tone: 'good',
			message: 'Snapshot restored to kb_extra.'
		});
		const [sent] = changes();
		expect([sent.method, sent.path]).toEqual([
			'POST',
			'/qdrant/collections/kb_extra/snapshots/restore'
		]);
		expect(sent.headers.get('content-type')).toBe(`multipart/form-data; boundary=${B}`);
		expect(sent.headers.get('content-length')).toBe(String(size));
		expect(sent.headers.get('x-api-key')).toBe('the-key');
		const file = sent.form!.get('file') as File;
		expect(file.name).toBe('old.snapshot');
		expect(new Uint8Array(await file.arrayBuffer())).toEqual(FILE);
		expect([...sent.form!.keys()]).toEqual(['file']);
	});

	it('is sent with redirect "error": any other mode keeps the whole file in memory', async () => {
		stub.answers[RESTORED] = ok({ restored: 'kb_extra' });
		const fetched = vi.spyOn(globalThis, 'fetch');
		expect(await restore(upload().request)).toMatchObject({ status: 200 });
		expect(fetched).toHaveBeenCalledOnce();
		const [input, init] = fetched.mock.calls[0];
		expect(init?.redirect ?? (input as Request).redirect).toBe('error');
	});

	it('waits for the answer once the file has all come, however long it takes to come', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		try {
			// The pipeline reads the form as it comes and answers once it has it all; an aborted
			// request ends, as with Node's fetch.
			vi.stubGlobal(
				'fetch',
				(request: Request, init: RequestInit) =>
					new Promise((resolve, reject) => {
						init.signal?.addEventListener('abort', () =>
							reject(new DOMException('', 'AbortError'))
						);
						void request.arrayBuffer().then(() => resolve(Response.json({ restored: 'kb_extra' })));
					})
			);
			let release!: () => void;
			const held = new Promise<void>((resolve) => (release = resolve));
			const { request, read, size } = upload({}, FILE, held);
			let done: unknown = null;
			const asked = restore(request).then((r) => (done = r));
			await vi.advanceTimersByTimeAsync(3 * LONG_MS);
			expect(done).toBeNull();
			expect(read()).toBeLessThan(size);
			release();
			await asked;
			expect(done).toEqual({
				status: 200,
				which: 'restore',
				tone: 'good',
				message: 'Snapshot restored to kb_extra.'
			});
		} finally {
			vi.useRealTimers();
		}
	});

	it('refuses, before reading it, what is no upload, does not say its length or is too large', async () => {
		const cases: [Record<string, string | null>, number, string][] = [
			[{ 'content-type': 'application/x-www-form-urlencoded' }, 400, 'Choose a snapshot file.'],
			[{ 'content-type': null }, 400, 'Choose a snapshot file.'],
			[{ 'content-type': 'multipart/form-data' }, 400, 'Choose a snapshot file.'],
			[{ 'content-length': null }, 411, 'The browser did not say how large the file is.'],
			[{ 'content-length': '0' }, 411, 'The browser did not say how large the file is.'],
			[{ 'content-length': '1e3' }, 411, 'The browser did not say how large the file is.'],
			[
				{ 'content-length': String(RESTORE_MOST + 1) },
				413,
				'A snapshot of at most 2 GB can be restored here.'
			]
		];
		for (const [headers, status, message] of cases) {
			const { request, read } = upload(headers);
			expect(await restore(request)).toEqual({ status, which: 'restore', tone: 'bad', message });
			expect(read()).toBe(0);
		}
		expect(stub.sent).toEqual([]);
		const none = new Request('http://kb.test/kb/qdrant/kb_extra/manage?/restore', {
			method: 'POST',
			headers: { 'content-type': `multipart/form-data; boundary=${B}`, 'content-length': '10' }
		});
		expect(await restore(none)).toMatchObject({ status: 400, message: 'Choose a snapshot file.' });
		stub.answers[RESTORED] = ok({ restored: 'kb_extra' });
		const { request } = upload({ 'content-length': String(RESTORE_MOST) });
		expect(await restore(request)).toMatchObject({ status: 200 });
		expect(changes()[0].headers.get('content-length')).toBe(String(RESTORE_MOST));
	});

	it('says the pipeline’s refusal, and that it may still be under way when no answer comes', async () => {
		stub.answers[RESTORED] = ok(
			{ detail: 'Snapshots need a Qdrant server (QDRANT_MODE=server).' },
			409
		);
		expect(await restore(upload().request)).toEqual({
			status: 409,
			which: 'restore',
			tone: 'bad',
			message: 'Snapshots need a Qdrant server (QDRANT_MODE=server).'
		});
		stub.answers[RESTORED] = ok({ detail: 'Qdrant did not answer within 300 s.' }, 504);
		expect(await restore(upload().request)).toEqual({
			status: 502,
			which: 'restore',
			tone: 'bad',
			message: LATE
		});
		expect(await waitsLong(() => restore(upload().request))).toMatchObject({
			status: 502,
			message: LATE
		});
	});
});

describe('a space’s collection', () => {
	const NAME = 'kbl_ws_acme_sales_0891a7';
	const at = (rest = '') => `/v1/collections/${NAME}${rest}`;
	const params = { collection: NAME };

	it('is browsed through kb-api, with nothing to change', async () => {
		stub.answers[`GET ${at('/points')}`] = ok({ points: [POINT], next_offset: null });
		const loaded = await outcome(() =>
			browse.load(given(`/qdrant/${NAME}?page_size=100`, params, 'admin'))
		);
		expect(loaded).toMatchObject({ points: [POINT], editor: false, admin: false, ofSpace: true });
		expect(stub.sent.map((s) => [s.path, s.query.get('page_size')])).toEqual([
			[at('/points'), '100']
		]);
	});

	it('shows a point through kb-api', async () => {
		const detail = { id: POINT.id, payload: { text: 'The zebra.' } };
		stub.answers[`GET ${at(`/points/${POINT.id}`)}`] = ok(detail);
		expect(
			await outcome(() =>
				point.load(
					given(`/qdrant/${NAME}/points/${POINT.id}`, { ...params, point_id: POINT.id }, 'admin')
				)
			)
		).toEqual({ point: detail, editor: false, admin: false, ofSpace: true });
	});

	it('is searched through kb-api', async () => {
		const results = [{ text: 'The zebra.' }];
		stub.answers[`POST ${at('/search')}`] = ok({ results });
		const form: [string, string][] = [
			['query', 'zebra'],
			['top_k', '5']
		];
		expect(
			await act(search.actions, 'default', `/qdrant/${NAME}/search`, params, form)
		).toMatchObject({ status: 200, results });
		expect(stub.sent.map((s) => [s.path, s.json])).toEqual([
			[at('/search'), { query: 'zebra', top_k: 5, include_historical: false }]
		]);
	});

	it('is exported through kb-api', async () => {
		stub.answers[`GET ${at('/export')}`] = ok({ points: [] });
		const answer = (await exported.GET(
			given(`/qdrant/${NAME}/export?doc_id=abc`, params, 'admin')
		)) as Response;
		expect(answer.status).toBe(200);
		expect(stub.sent.map((s) => [s.path, s.query.get('doc_id')])).toEqual([[at('/export'), 'abc']]);
	});

	it('has no Manage tab, and its points are deleted by nobody', async () => {
		expect(
			await outcome(() => manage.load(given(`/qdrant/${NAME}/manage`, params, 'admin')))
		).toMatchObject({ error: 404 });
		expect(
			await act(browse.actions, 'deletePoint', `/qdrant/${NAME}`, params, [['point', POINT.id]])
		).toMatchObject({ status: 403, which: 'point' });
		expect(
			await act(browse.actions, 'deletePoints', `/qdrant/${NAME}`, params, [
				['mode', 'doc_id'],
				['doc_id', 'abc']
			])
		).toMatchObject({ status: 403, which: 'bulk' });
		expect(stub.sent).toEqual([]);
	});
});
