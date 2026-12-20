// kb's shared projects as spaces (kb_api/shared.py), as the levels' pages show them: on Spaces,
// with the pages kb's roles give, added to on Ingest; never twice on Documents, which lists the shared
// projects from the pipeline still.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlacedDocument, SharedSpace, SpaceTree } from '#lib/api/levels.ts';
import { load as documentsPage } from '../../routes/(app)/pipeline/documents/+page.server.ts';
import { load as spacesPage } from '../../routes/(app)/spaces/+page.server.ts';
import { load as spaceLayout } from '../../routes/(app)/spaces/[space_id=id]/+layout.server.ts';
import { ok, stubKbApi, treeOf, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();
afterEach(() => vi.unstubAllGlobals());

const NONE = { read: false, write: false, define: false, curate: false, members: false };

const ALPHA: SharedSpace = {
	id: 'spc_alpha',
	kind: 'shared',
	organisation_id: '',
	name: 'alpha',
	ready: true,
	for_agents: false,
	may: { ...NONE, read: true },
	documents: 3,
	entries: 0,
	waiting: 0,
	project: 'alpha'
};

const withShared = (tree: SpaceTree = treeOf()): SpaceTree => ({
	...tree,
	shared: true,
	shared_spaces: [ALPHA]
});

async function outcome(
	call: unknown
): Promise<{ status: number; location?: string; data?: unknown }> {
	try {
		return { status: 200, data: await call };
	} catch (e) {
		const thrown = e as { status: number; location?: string };
		return { status: thrown.status, location: thrown.location };
	}
}

const inSpace = (spaceId: string, route: string) =>
	({
		...(viewing(`/spaces/${spaceId}`) as object),
		params: { space_id: spaceId },
		route: { id: `/(app)/spaces/[space_id=id]${route}` }
	}) as never;

describe('a shared space', () => {
	it('is found under /spaces/<id>, its pages but those of members, leavers, agents and settings', async () => {
		stub.answers['GET /v1/spaces'] = ok(withShared());
		const documents = await outcome(spaceLayout(inSpace('spc_alpha', '/documents')));
		expect(documents.status).toBe(200);
		expect(documents.data).toMatchObject({
			place: { id: 'spc_alpha', kind: 'shared', title: 'alpha', readable: true }
		});
		for (const route of [
			'',
			'/entries',
			'/entries/new',
			'/types',
			'/published',
			'/files',
			'/pages'
		])
			expect((await outcome(spaceLayout(inSpace('spc_alpha', route)))).status, route).toBe(200);
		for (const route of ['/members', '/leavers', '/agents', '/settings']) {
			expect(await outcome(spaceLayout(inSpace('spc_alpha', route)))).toEqual({
				status: 303,
				location: '/kb/spaces/spc_alpha'
			});
		}
	});

	it('is not there for someone the tree does not show it to, nor from an older kb-api', async () => {
		stub.answers['GET /v1/spaces'] = ok(treeOf());
		expect((await outcome(spaceLayout(inSpace('spc_alpha', '/documents')))).status).toBe(404);
	});

	it('leaves the levels’ own pages as they were', async () => {
		stub.answers['GET /v1/spaces'] = ok(withShared());
		const own = await outcome(spaceLayout(inSpace('spc_org', '')));
		expect(own).toMatchObject({ status: 200, data: { place: { kind: 'organisation' } } });
	});
});

describe('Spaces', () => {
	const answers = (tree: SpaceTree) => {
		stub.answers['GET /v1/spaces'] = ok(tree);
		stub.answers['GET /v1/notices'] = ok({ notices: [] });
		stub.answers['GET /v1/watched'] = ok({ entries: [] });
	};

	it('lists the shared spaces apart from the organisations', async () => {
		answers(withShared());
		const data = (await spacesPage(viewing('/spaces'))) as {
			organisations: { id: string }[][];
			shared: { id: string; organisation: { name: string } }[];
		};
		expect(data.shared.map((p) => [p.id, p.organisation.name])).toEqual([
			['spc_alpha', 'Shared knowledge base']
		]);
		expect(data.organisations.flat().map((p) => p.id)).toEqual(['spc_org', 'spc_me']);
	});

	it('has none from a kb-api that does not send them', async () => {
		answers(treeOf());
		const data = (await spacesPage(viewing('/spaces'))) as { shared: unknown[] };
		expect(data.shared).toEqual([]);
	});
});

describe('Documents', () => {
	it('lists a shared project’s documents once: from the pipeline, not as a space’s', async () => {
		stub.answers['GET /settings'] = ok({ active_project: 'alpha' });
		stub.answers['GET /documents'] = ok({
			documents: [{ doc_id: 'd1', title: 'One', status: 'ok' }]
		});
		stub.answers['GET /v1/spaces'] = ok(withShared());
		stub.answers['GET /v1/spaces/spc_org/documents'] = ok({ documents: [] });
		stub.answers['GET /v1/spaces/spc_me/documents'] = ok({ documents: [] });
		const asked = viewing('/pipeline/documents') as { locals: object };
		const who = { sub: 'usr_me', role: 'viewer', levels: true };
		const data = (await documentsPage({
			...asked,
			locals: { ...asked.locals, person: who }
		} as never)) as { manifests: unknown[]; space: { rows: PlacedDocument[] } };
		expect(data.manifests).toHaveLength(1);
		expect(data.space.rows).toEqual([]);
		expect(stub.sent.map((s) => s.path)).not.toContain('/v1/spaces/spc_alpha/documents');
	});
});
