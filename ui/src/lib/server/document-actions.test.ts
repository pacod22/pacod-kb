// The documents' pages against a stub pipeline and kb-api (web/routers/ingest.py documents and
// space_documents; web/routers/pipeline.py shared_documents, document_detail,
// delete_document_route, delete_bulk, reindex, the downloads and the exports): what they ask
// each, and what they make of the answers.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlacedDocument } from '#lib/api/levels.ts';
import {
	actions as onList,
	load as listPage
} from '../../routes/(app)/pipeline/documents/+page.server.ts';
import { GET as spacesNow } from '../../routes/(app)/pipeline/documents/spaces/+server.ts';
import {
	actions as onDocument,
	load as documentPage
} from '../../routes/(app)/pipeline/documents/[doc_id]/+page.server.ts';
import { event, formOf, garbled, ok, refused, stubKbApi, treeOf, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();
afterEach(() => vi.unstubAllGlobals());

type Role = 'admin' | 'editor' | 'viewer' | null;
type Person = { sub: string; role: Role; levels: boolean };

const said = (detail: unknown, status: number) => [{ status, body: { detail } }];

async function outcome(
	call: unknown
): Promise<{ status: number; location?: string; body?: unknown }> {
	try {
		const result = (await call) as { status?: number; data?: unknown } | undefined;
		return { status: result?.status ?? 200, body: result?.data ?? result };
	} catch (e) {
		const thrown = e as { status: number; location?: string; body?: unknown };
		return { status: thrown.status, location: thrown.location, body: thrown.body };
	}
}

const sent = () =>
	stub.sent.map((s) => `${s.method} ${s.path}${s.query.size ? `?${s.query}` : ''}`);

const person = (role: Role, levels = true): Person => ({ sub: 'usr_me', role, levels });

/** The list asked for by `who`, at `query`. */
const looking = (who: Person, query = '', path = '/pipeline/documents') => {
	const asked = viewing(`${path}${query}`) as { locals: object };
	return { ...asked, locals: { ...asked.locals, person: who } } as never;
};

const posting = (who: Person, pairs: [string, string][], query = '', params = {}) =>
	event(formOf(pairs), params, query, who as never);

// An odd id the pipeline may have: each address keeps it one segment.
const ODD = 'a/b?%';
const OK = { doc_id: 'd1', title: 'One', status: 'ok' };
const OLD = { doc_id: 'd2', title: 'Two', status: 'ok', valid_until: '2026-01-01' };
const BAD = { doc_id: 'd3', title: 'Three', status: 'failed' };

function row(id: string, added: string, status: PlacedDocument['status'] = 'ok') {
	return {
		id,
		space: 'spc_org',
		entry: null,
		field: null,
		name: `${id}.pdf`,
		path: '',
		title: id,
		web: false,
		mode: 'plain',
		status,
		error: null,
		added_at: added,
		added_by: { sub: 'usr_a', name: 'Ann' },
		read_for_entries: null
	};
}

const ACME = {
	id: 'spc_org',
	kind: 'organisation',
	name: 'Acme',
	organisation: 'Acme',
	owner: '',
	mine: false
};
const MINE = { ...ACME, id: 'spc_me', kind: 'private', name: '', mine: true };

describe('Documents', () => {
	it('shows a viewer the shared project’s documents and those of the spaces they read, newest first', async () => {
		stub.answers['GET /settings'] = ok({ active_project: 'alpha' });
		stub.answers['GET /documents'] = ok({ documents: [OK, OLD, 'not one', BAD] });
		stub.answers['GET /v1/spaces'] = ok(treeOf());
		stub.answers['GET /v1/spaces/spc_org/documents'] = ok({
			documents: [row('doc_a', '2026-12-01'), row('doc_b', '2026-12-03')]
		});
		stub.answers['GET /v1/spaces/spc_me/documents'] = ok({
			documents: [row('doc_c', '2026-12-02'), row('doc_d', '2026-12-03')]
		});
		const data = (await listPage(looking(person('viewer')))) as Record<string, unknown>;
		expect(data).toMatchObject({
			status: '',
			shared: true,
			manifests: [OK, OLD, BAD],
			activeProject: 'alpha',
			trouble: ''
		});
		const { rows, busy } = data.space as { rows: PlacedDocument[]; busy: boolean };
		// Equal times keep the order they came in (the organisation's before the private space's).
		expect(rows.map((d) => [d.id, d.where, d.may_read])).toEqual([
			['doc_b', ACME, true],
			['doc_d', MINE, true],
			['doc_c', MINE, true],
			['doc_a', ACME, true]
		]);
		expect(busy).toBe(false);
		expect(sent().sort()).toEqual([
			'GET /documents',
			'GET /settings',
			'GET /v1/spaces',
			'GET /v1/spaces/spc_me/documents',
			'GET /v1/spaces/spc_org/documents'
		]);
	});

	it('shows a tab: the last one given, as FastAPI read it; an unknown one shows all', async () => {
		stub.answers['GET /settings'] = ok({});
		stub.answers['GET /documents'] = ok({ documents: [OK, OLD, BAD] });
		stub.answers['GET /v1/documents'] = ok({
			documents: [
				{ ...row('doc_ok', '2026-12-03'), where: ACME, may_read: true },
				{ ...row('doc_held', '2026-12-02', 'held'), where: ACME, may_read: true },
				{ ...row('doc_failed', '2026-12-01', 'failed'), where: ACME, may_read: false }
			]
		});
		const tab = async (query: string) => {
			const data = (await listPage(looking(person('admin'), query))) as {
				status: string;
				manifests: { doc_id: string }[];
				space: { rows: PlacedDocument[] };
			};
			return [data.status, data.manifests.map((m) => m.doc_id), data.space.rows.map((d) => d.id)];
		};
		expect(await tab('?status=error&status=active')).toEqual(['active', ['d1'], ['doc_ok']]);
		expect(await tab('?status=superseded')).toEqual(['superseded', ['d2'], []]);
		expect(await tab('?status=error')).toEqual(['error', ['d3'], ['doc_held', 'doc_failed']]);
		expect(await tab('?status=foo')).toEqual([
			'foo',
			['d1', 'd2', 'd3'],
			['doc_ok', 'doc_held', 'doc_failed']
		]);
	});

	it('asks kb-api for every space’s documents for an administrator, as it gives them', async () => {
		stub.answers['GET /settings'] = ok({});
		stub.answers['GET /documents'] = ok({ documents: [] });
		const theirs = { ...row('doc_x', '2026-12-01', 'reading'), where: MINE, may_read: false };
		stub.answers['GET /v1/documents'] = ok({ documents: [theirs] });
		const data = await listPage(looking(person('admin', false)));
		expect(data).toMatchObject({ space: { rows: [theirs], busy: true } });
		expect(sent()).not.toContain('GET /v1/spaces');
	});

	it('asks the pipeline nothing for someone without a kb role, and kb-api nothing for someone without the levels', async () => {
		stub.answers['GET /v1/spaces'] = ok(treeOf());
		stub.answers['GET /v1/spaces/spc_org/documents'] = ok({ documents: [] });
		stub.answers['GET /v1/spaces/spc_me/documents'] = ok({ documents: [] });
		expect(await listPage(looking(person(null)))).toMatchObject({
			shared: false,
			manifests: [],
			activeProject: ''
		});
		expect(sent().filter((s) => !s.startsWith('GET /v1/'))).toEqual([]);
		stub.sent = [];
		stub.answers['GET /settings'] = ok({ active_project: 'alpha' });
		stub.answers['GET /documents'] = ok({ documents: [OK] });
		expect(await listPage(looking(person('editor', false)))).toMatchObject({
			shared: true,
			space: { rows: [], busy: false }
		});
		expect(sent().sort()).toEqual(['GET /documents', 'GET /settings']);
	});

	it('asks for the documents of the spaces the person may read, and no others', async () => {
		const tree = treeOf();
		const [acme] = tree.organisations;
		stub.answers['GET /v1/spaces'] = ok({
			...tree,
			organisations: [{ ...acme, may: { ...acme.may, read: false } }]
		});
		stub.answers['GET /v1/spaces/spc_org/documents'] = ok({ documents: [row('doc_a', '2026')] });
		stub.answers['GET /v1/spaces/spc_me/documents'] = ok({ documents: [row('doc_c', '2026')] });
		const data = (await listPage(looking(person(null)))) as { space: { rows: { id: string }[] } };
		expect(data.space.rows.map((d) => d.id)).toEqual(['doc_c']);
		expect(sent()).toEqual(['GET /v1/spaces', 'GET /v1/spaces/spc_me/documents']);
	});

	it('leaves out a space removed meanwhile', async () => {
		stub.answers['GET /v1/spaces'] = ok(treeOf());
		stub.answers['GET /v1/spaces/spc_org/documents'] = refused(404, 'not_found', 'Gone.');
		stub.answers['GET /v1/spaces/spc_me/documents'] = ok({ documents: [row('doc_c', '2026')] });
		const data = (await listPage(looking(person(null)))) as { space: { rows: { id: string }[] } };
		expect(data.space.rows.map((d) => d.id)).toEqual(['doc_c']);
	});

	it('says why the spaces’ documents are missing to someone who sees the shared ones; for anyone else, it is the page', async () => {
		stub.answers['GET /settings'] = ok({});
		stub.answers['GET /documents'] = ok({ documents: [OK] });
		stub.answers['GET /v1/spaces'] = refused(503, 'unavailable', 'kb-api is busy.');
		expect(await listPage(looking(person('viewer')))).toMatchObject({
			manifests: [OK],
			space: { rows: [] },
			trouble: 'kb-api is busy.'
		});
		expect(await outcome(listPage(looking(person(null))))).toMatchObject({
			status: 503,
			body: { message: 'kb-api is busy.' }
		});
		// Signed out at kb-api ends the page, whoever it is.
		stub.answers['GET /v1/spaces'] = refused(401, 'signed_out', 'Sign in again.');
		expect(await outcome(listPage(looking(person('viewer'))))).toMatchObject({ status: 401 });
		stub.answers['GET /v1/spaces'] = ok(treeOf());
		stub.answers['GET /v1/spaces/spc_org/documents'] = refused(500, 'error', 'Broken.');
		stub.answers['GET /v1/spaces/spc_me/documents'] = ok({ documents: [] });
		expect(await listPage(looking(person('viewer')))).toMatchObject({ trouble: 'Broken.' });
	});

	it('reads a pipeline that does not give its list or its settings as none, as the Python UI did', async () => {
		stub.answers['GET /settings'] = said('broken', 500);
		stub.answers['GET /documents'] = said('starting', 503);
		expect(await listPage(looking(person('viewer', false)))).toMatchObject({
			manifests: [],
			activeProject: ''
		});
		stub.answers['GET /settings'] = ok(['not settings']);
		stub.answers['GET /documents'] = ok({ documents: 'none' });
		expect(await listPage(looking(person('viewer', false)))).toMatchObject({
			manifests: [],
			activeProject: ''
		});
		delete stub.answers['GET /documents'];
		delete stub.answers['GET /settings'];
		expect(await listPage(looking(person('viewer', false)))).toMatchObject({ manifests: [] });
		// A 200 that is not JSON (r.json() raised, and _get_json gave its default).
		stub.answers['GET /settings'] = garbled();
		stub.answers['GET /documents'] = garbled();
		expect(await listPage(looking(person('viewer', false)))).toMatchObject({
			manifests: [],
			activeProject: ''
		});
		stub.answers['GET /settings'] = ok({ active_project: 'alpha' });
		expect(await listPage(looking(person('viewer', false)))).toMatchObject({
			manifests: [],
			activeProject: 'alpha'
		});
	});
});

describe('the spaces’ rows, looked at again', () => {
	it('are the rows of the tab, and whether any is under way', async () => {
		stub.answers['GET /v1/spaces'] = ok(treeOf());
		stub.answers['GET /v1/spaces/spc_org/documents'] = ok({
			documents: [row('doc_a', '2026-12-01', 'reading'), row('doc_b', '2026-12-02', 'held')]
		});
		stub.answers['GET /v1/spaces/spc_me/documents'] = ok({ documents: [] });
		const answer = await spacesNow(
			looking(person(null), '?status=active&status=error', '/pipeline/documents/spaces')
		);
		const body = await answer.json();
		expect(body.rows.map((d: PlacedDocument) => d.id)).toEqual(['doc_b']);
		expect(body.busy).toBe(false);
		const all = await (
			await spacesNow(looking(person(null), '', '/pipeline/documents/spaces'))
		).json();
		expect(all.busy).toBe(true);
		expect(
			sent().filter((s) => s.startsWith('GET /settings') || s.startsWith('GET /documents'))
		).toEqual([]);
	});

	it('answer 503 when kb-api refuses someone who sees the shared ones, so the rows shown stay', async () => {
		stub.answers['GET /v1/spaces'] = refused(503, 'unavailable', 'kb-api is busy.');
		expect(
			await outcome(spacesNow(looking(person('viewer'), '', '/pipeline/documents/spaces')))
		).toMatchObject({ status: 503, body: { message: 'kb-api is busy.' } });
	});
});

/** kb-api's shared space of the project, with its documents: the pipeline's id of each. */
function sharedSpace(rows: [string, string][]) {
	stub.answers['GET /v1/spaces'] = ok({
		...treeOf(),
		shared: true,
		shared_spaces: [
			{
				id: 'spc_alpha',
				kind: 'shared',
				organisation_id: '',
				name: 'alpha',
				ready: true,
				for_agents: false,
				may: { read: true, write: true, define: false, curate: false, members: false },
				documents: rows.length,
				entries: 0,
				waiting: 0,
				project: 'alpha'
			}
		]
	});
	stub.answers['GET /v1/spaces/spc_alpha/documents'] = ok({
		documents: rows.map(([id, docId]) => ({ id, doc_id: docId, name: id }))
	});
}

const erasing = () => sent().filter((s) => s.startsWith('DELETE'));

describe('deleting the chosen documents', () => {
	it('deletes nothing when none is chosen, and says so as a warning', async () => {
		expect(await outcome(onList.delete(posting(person('editor'), [])))).toEqual({
			status: 400,
			body: { message: 'No documents selected.', warn: true }
		});
		expect(stub.sent).toEqual([]);
	});

	it('erases each through kb-api, its shared space’s document, then goes back to the list on its tab', async () => {
		sharedSpace([
			['doc_1', 'd1'],
			['doc_odd', ODD]
		]);
		stub.answers['DELETE /v1/documents/doc_1'] = ok({ id: 'doc_1' }, 202);
		stub.answers['DELETE /v1/documents/doc_odd'] = ok({ id: 'doc_odd' }, 202);
		const done = await outcome(
			onList.delete(
				posting(
					person('editor'),
					[
						['doc_ids', 'd1'],
						['doc_ids', ODD]
					],
					'status=error&/delete'
				)
			)
		);
		expect(done).toEqual({ status: 303, location: '/kb/pipeline/documents?status=error' });
		expect(erasing()).toEqual(['DELETE /v1/documents/doc_1', 'DELETE /v1/documents/doc_odd']);
		// Nothing is deleted at the pipeline.
		expect(sent().filter((s) => s.startsWith('DELETE /documents'))).toEqual([]);
		const plain = await outcome(onList.delete(posting(person('editor'), [['doc_ids', 'd1']])));
		expect(plain).toEqual({ status: 303, location: '/kb/pipeline/documents' });
		// A tab no link gives keeps its own characters.
		const odd = await outcome(
			onList.delete(posting(person('editor'), [['doc_ids', 'd1']], 'status=a%26b%3Dc&/delete'))
		);
		expect(odd).toEqual({ status: 303, location: '/kb/pipeline/documents?status=a%26b%3Dc' });
	});

	it('says how many went and why the others did not: kb-api’s reasons, or no such document', async () => {
		sharedSpace([
			['doc_2', 'd2'],
			['doc_3', 'd3']
		]);
		stub.answers['DELETE /v1/documents/doc_2'] = ok({ id: 'doc_2' }, 202);
		stub.answers['DELETE /v1/documents/doc_3'] = refused(409, 'busy', 'It is being read just now.');
		const refusal = await outcome(
			onList.delete(
				posting(person('editor'), [
					['doc_ids', 'd1-of-the-past'],
					['doc_ids', 'd2'],
					['doc_ids', 'd3']
				])
			)
		);
		expect(refusal).toEqual({
			status: 409,
			body: {
				message:
					'Deleted 1 document(s); 2 failed: d1-of-th is no document of a shared space: a past version, or one not yet taken in; It is being read just now.'
			}
		});
		expect(erasing()).toEqual(['DELETE /v1/documents/doc_2', 'DELETE /v1/documents/doc_3']);
		// kb-api refusing the spaces is said, and nothing is erased.
		stub.sent.length = 0;
		stub.answers['GET /v1/spaces'] = refused(503, 'unavailable', 'kb-api is starting.');
		expect(await outcome(onList.delete(posting(person('editor'), [['doc_ids', 'd2']])))).toEqual({
			status: 503,
			body: { message: 'Deleted 0 document(s); 1 failed: kb-api is starting.' }
		});
		expect(erasing()).toEqual([]);
	});
});

describe('deleting the chosen documents of spaces', () => {
	it('erases them through kb-api, each space’s at once; the shared project is not asked', async () => {
		stub.answers['POST /v1/spaces/spc_a/documents/erase'] = ok(
			{
				erased: [
					{ id: 'doc_1', name: 'one.md' },
					{ id: 'doc_2', name: 'two.md' }
				],
				refused: []
			},
			202
		);
		stub.answers['POST /v1/spaces/spc_b/documents/erase'] = ok(
			{ erased: [{ id: 'doc_3', name: 'three.md' }], refused: [] },
			202
		);
		const done = await outcome(
			onList.delete(
				posting(person('viewer'), [
					['space_docs', 'spc_a/doc_1'],
					['space_docs', 'spc_b/doc_3'],
					['space_docs', 'spc_a/doc_2'],
					['space_docs', 'spc_a/doc_1']
				])
			)
		);
		expect(done).toEqual({ status: 303, location: '/kb/pipeline/documents' });
		expect(stub.sent.map((s) => [s.method, s.path, s.json])).toEqual([
			['POST', '/v1/spaces/spc_a/documents/erase', { documents: ['doc_1', 'doc_2'] }],
			['POST', '/v1/spaces/spc_b/documents/erase', { documents: ['doc_3'] }]
		]);
	});

	it('with shared ones too; says why those that did not go did not', async () => {
		sharedSpace([['doc_1', 'd1']]);
		stub.answers['DELETE /v1/documents/doc_1'] = ok({ id: 'doc_1' }, 202);
		stub.answers['POST /v1/spaces/spc_a/documents/erase'] = ok(
			{
				erased: [{ id: 'doc_2', name: 'two.md' }],
				refused: [{ id: 'doc_3', code: 'busy', message: 'It is being read just now.' }]
			},
			202
		);
		stub.answers['POST /v1/spaces/spc_b/documents/erase'] = refused(
			403,
			'not_allowed',
			'Not yours.'
		);
		const refusal = await outcome(
			onList.delete(
				posting(person('editor'), [
					['doc_ids', 'd1'],
					['space_docs', 'spc_a/doc_2'],
					['space_docs', 'spc_a/doc_3'],
					['space_docs', 'spc_b/doc_4'],
					['space_docs', '../doc_5']
				])
			)
		);
		expect(refusal).toEqual({
			status: 404,
			body: {
				message:
					'Deleted 2 document(s); 3 failed: no such document; It is being read just now.; Not yours.'
			}
		});
		expect(erasing()).toEqual(['DELETE /v1/documents/doc_1']);
	});
});

describe('the shared space a document is of', () => {
	it('is the active project’s alone: another project’s documents are not asked for', async () => {
		sharedSpace([['doc_1', 'd1']]);
		stub.answers['GET /settings'] = ok({ active_project: 'beta' });
		expect(await outcome(onList.delete(posting(person('editor'), [['doc_ids', 'd1']])))).toEqual({
			status: 409,
			body: {
				message:
					'Deleted 0 document(s); 1 failed: d1 is no document of a shared space: a past version, or one not yet taken in'
			}
		});
		expect(sent()).not.toContain('GET /v1/spaces/spc_alpha/documents');
		stub.sent.length = 0;
		stub.answers['GET /settings'] = ok({ active_project: 'alpha' });
		stub.answers['DELETE /v1/documents/doc_1'] = ok({ id: 'doc_1' }, 202);
		expect(
			await outcome(onList.delete(posting(person('editor'), [['doc_ids', 'd1']])))
		).toMatchObject({ status: 303 });
		expect(erasing()).toEqual(['DELETE /v1/documents/doc_1']);
	});
});

describe('re-indexing a document', () => {
	it('from the list: the document the form names, its job named with it', async () => {
		stub.answers[`POST /reindex/${encodeURIComponent(ODD)}`] = ok({ job_id: 'j1' });
		expect(await outcome(onList.reindex(posting(person('editor'), [['doc_id', ODD]])))).toEqual({
			status: 200,
			body: { which: 'reindex', job: 'j1', doc: ODD }
		});
		stub.answers['POST /reindex/d1'] = said('No active project', 409);
		expect(await outcome(onList.reindex(posting(person('editor'), [['doc_id', 'd1']])))).toEqual({
			status: 409,
			body: { which: 'reindex', message: 'No active project', doc: 'd1' }
		});
		stub.answers['POST /reindex/d2'] = ok({ queued: true });
		expect(await outcome(onList.reindex(posting(person('editor'), [['doc_id', 'd2']])))).toEqual({
			status: 502,
			body: { which: 'reindex', message: 'The pipeline started no job.', doc: 'd2' }
		});
	});

	it('asks the pipeline nothing when no document is named', async () => {
		expect(await outcome(onList.reindex(posting(person('editor'), [])))).toEqual({
			status: 400,
			body: { which: 'reindex', message: 'No document was named.', doc: '' }
		});
		expect(stub.sent).toEqual([]);
	});

	it('from its page: by its manifest’s id, as the form sends it, else the address’s', async () => {
		stub.answers['POST /reindex/d1-full'] = ok({ job_id: 'j1' });
		stub.answers['POST /reindex/d1'] = ok({ job_id: 'j2' });
		const onPage = (pairs: [string, string][]) =>
			outcome(onDocument.reindex(posting(person('editor'), pairs, '', { doc_id: 'd1' })));
		expect(await onPage([['doc_id', 'd1-full']])).toMatchObject({ body: { job: 'j1' } });
		expect(await onPage([])).toMatchObject({ body: { job: 'j2' } });
		expect(sent()).toEqual(['POST /reindex/d1-full', 'POST /reindex/d1']);
	});
});

describe('a document’s page', () => {
	const opening = (id: string) =>
		({ ...(looking(person('viewer')) as object), params: { doc_id: id } }) as never;

	it('is the document as the router read it, with its shared space’s document when it is one', async () => {
		stub.answers[`GET /documents/${encodeURIComponent(ODD)}`] = ok({
			manifest: { doc_id: 'full-id', title: 'T' },
			body: 12,
			superseded_by: 'not a document',
			source_size: true
		});
		sharedSpace([['doc_full', 'full-id']]);
		expect(await documentPage(opening(ODD))).toEqual({
			manifest: { doc_id: 'full-id', title: 'T' },
			body: '12',
			supersededBy: null,
			sourceSize: 1,
			row: { id: 'doc_full', space: 'spc_alpha' }
		});
		// A past version is none; nor is anything when kb-api does not answer.
		sharedSpace([['doc_full', 'another-id']]);
		expect(await documentPage(opening(ODD))).toMatchObject({ row: null });
		stub.answers['GET /v1/spaces'] = refused(503, 'unavailable', 'kb-api is starting.');
		expect(await documentPage(opening(ODD))).toMatchObject({ row: null });
	});

	it('is the shell’s 404 for a document the pipeline does not have, and says why it refused', async () => {
		stub.answers['GET /documents/gone'] = said("Document 'gone' not found", 404);
		expect(await outcome(documentPage(opening('gone')))).toMatchObject({
			status: 404,
			body: { message: 'Document not found.' }
		});
		stub.answers['GET /documents/locked'] = said('No active project', 409);
		expect(await outcome(documentPage(opening('locked')))).toMatchObject({
			status: 409,
			body: { message: 'Failed to load document: No active project' }
		});
		stub.answers['GET /documents/odd'] = ok(['not', 'a', 'document']);
		expect(await outcome(documentPage(opening('odd')))).toMatchObject({ status: 502 });
	});

	it('erases its shared space’s document by its manifest’s id, then goes to the list; refused, says why', async () => {
		sharedSpace([
			['doc_full', 'd1-full'],
			['doc_short', 'd1']
		]);
		stub.answers['DELETE /v1/documents/doc_full'] = ok({ id: 'doc_full' }, 202);
		const deleting = (pairs: [string, string][]) =>
			outcome(onDocument.delete(posting(person('editor'), pairs, '', { doc_id: 'd1' })));
		expect(await deleting([['doc_id', 'd1-full']])).toEqual({
			status: 303,
			location: '/kb/pipeline/documents'
		});
		stub.answers['DELETE /v1/documents/doc_short'] = refused(409, 'busy', 'It is being read.');
		expect(await deleting([])).toEqual({
			status: 409,
			body: { message: 'Delete failed: It is being read.' }
		});
		expect(erasing()).toEqual(['DELETE /v1/documents/doc_full', 'DELETE /v1/documents/doc_short']);
	});
});
