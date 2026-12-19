// The Qdrant pages against a stub pipeline (web/routers/qdrant.py, through the pipeline's
// /qdrant/collections): what the pipeline is asked and sent, what each form answers, and who may:
// an editor's changes by the gate, an admin's here (nothing sent for anyone else).
import { isHttpError, isRedirect } from '@sveltejs/kit';
import { describe, expect, it } from 'vitest';
import * as list from '../../routes/(app)/qdrant/+page.server.ts';
import * as head from '../../routes/(app)/qdrant/[collection]/(tabs)/+layout.server.ts';
import * as browse from '../../routes/(app)/qdrant/[collection]/(tabs)/+page.server.ts';
import * as search from '../../routes/(app)/qdrant/[collection]/(tabs)/search/+page.server.ts';
import * as fragment from '../../routes/(app)/qdrant/[collection]/browse/+page.server.ts';
import * as exported from '../../routes/(app)/qdrant/[collection]/export/+server.ts';
import * as point from '../../routes/(app)/qdrant/[collection]/points/[point_id]/+page.server.ts';
import { pipelineApi } from './api.ts';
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
	kb: null,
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
		expect(await load('viewer')).toEqual({ listing: LISTING, editor: false, admin: false });
		expect(await load('editor')).toEqual({ listing: LISTING, editor: true, admin: false });
		expect(await load('admin')).toEqual({ listing: LISTING, editor: true, admin: true });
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
		).toEqual({ info: INFO });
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
			admin: false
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
		).toEqual({ point: detail, editor: false, admin: false });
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
