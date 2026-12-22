import { describe, expect, it } from 'vitest';
import { needOf, refusalOf, routePath, type Need } from './gates.ts';
import routes from './web-routes.json';

interface WebRoute {
	method: string;
	path: string;
	router: string;
	gate: 'open' | 'person' | 'write' | 'write-admin' | 'admin';
	needs: 'open' | Need;
}

const rows = routes as WebRoute[];

/** A path as a browser would ask for it: each `{name}` filled in. */
function concrete(path: string): string {
	return path.replace(/\{[^}]+\}/g, 'abc_1');
}

/** Routes that ask otherwise than the Python UI's did, on purpose: Ingest's one form posts to
 * the page, for anyone who may add to a space (kb-api decides), where Python's form there was
 * the shared project's, an editor's. */
const CHANGED: Record<string, Need> = { 'POST /kb/pipeline/ingest': 'person' };

describe('needOf', () => {
	it('asks of every route of the Python UI what it asked', () => {
		const gated = rows.filter((row) => row.needs !== 'open');
		expect(gated.length).toBeGreaterThan(150);
		const wrong = gated
			.map((row) => ({
				...row,
				needs: CHANGED[`${row.method} ${row.path}`] ?? row.needs,
				got: needOf(row.method, concrete(row.path))
			}))
			.filter((row) => row.got !== row.needs)
			.map((row) => `${row.method} ${row.path}: ${row.got}, not ${row.needs}`);
		expect(wrong).toEqual([]);
	});

	it('leaves alone only what is answered before it', () => {
		const open = rows.filter((row) => row.needs === 'open').map((row) => row.path);
		// Signing in and out (pacod-id's handle, /kb/auth/*, in the new UI), the health check, and
		// the redirects at / and /favicon.ico (platform/caddy/kb.caddy's now).
		expect(new Set(open)).toEqual(
			new Set(['/kb/login', '/kb/auth/callback', '/kb/logout', '/kb/healthz', '/', '/favicon.ico'])
		);
	});

	it('holds a form action or a subpath to its area', () => {
		expect(needOf('POST', '/kb/pipeline/projects')).toBe('editor');
		expect(needOf('GET', '/kb/pipeline/projects/default')).toBe('viewer');
		expect(needOf('POST', '/kb/broker')).toBe('admin');
		expect(needOf('GET', '/kb/agents/new/thing')).toBe('admin');
		expect(needOf('POST', '/kb/spaces/spc_a/settings')).toBe('person');
		expect(needOf('GET', '/kb/')).toBe('person');
	});

	it('does not take a lookalike for an area', () => {
		expect(needOf('POST', '/kb/pipelines')).toBe('person');
		expect(needOf('GET', '/kb/usersettings')).toBe('person');
		expect(needOf('POST', '/kb/pipeline/query/more')).toBe('editor');
		expect(needOf('POST', '/kb/pipeline/ingest')).toBe('person');
		expect(needOf('GET', '/kb/pipeline/ingest/more')).toBe('viewer');
		expect(needOf('POST', '/kb/pipeline/ingest/more')).toBe('editor');
	});
});

describe('routePath', () => {
	it('is the path a route serves, its groups left out', () => {
		expect(routePath('/(app)/spaces/[space_id]')).toBe('/kb/spaces/[space_id]');
		expect(routePath('/(app)/pipeline/(work)/projects')).toBe('/kb/pipeline/projects');
		expect(routePath('/(app)')).toBe('/kb/');
		expect(routePath('/')).toBe('/kb/');
		expect(routePath('/no-access')).toBe('/kb/no-access');
	});

	it('keeps its parameters, which the rules take as any segment', () => {
		expect(needOf('POST', routePath('/(app)/qdrant/[collection]/search'))).toBe('viewer');
		expect(needOf('POST', routePath('/(app)/qdrant/[collection]/rename'))).toBe('editor');
		expect(needOf('GET', routePath('/(app)/pipeline/ingest'))).toBe('person');
		expect(needOf('GET', routePath('/(app)/broker/[...rest]'))).toBe('admin');
	});

	it('holds the Qdrant pages as built: a viewer reads and searches, an editor changes', () => {
		const route = (id: string) => routePath(`/(app)/qdrant${id}`);
		for (const id of [
			'',
			'/[collection]/(tabs)',
			'/[collection]/(tabs)/search',
			'/[collection]/(tabs)/manage',
			'/[collection]/browse',
			'/[collection]/export',
			'/[collection]/points/[point_id]',
			'/[collection]/snapshots/[name]/download'
		])
			expect(needOf('GET', route(id))).toBe('viewer');
		// The search page's one action is a read; every other page's are changes (Manage's rename,
		// deletes and snapshots deleted are an admin's besides: `needRole`, with their tests).
		expect(needOf('POST', route('/[collection]/(tabs)/search'))).toBe('viewer');
		for (const id of [
			'',
			'/[collection]/(tabs)',
			'/[collection]/(tabs)/manage',
			'/[collection]/points/[point_id]'
		])
			expect(needOf('POST', route(id))).toBe('editor');
	});

	it('holds the members pages as built: the platform’s to admins, a space’s to anyone', () => {
		for (const method of ['GET', 'POST'] as const) {
			expect(needOf(method, routePath('/(app)/users'))).toBe('admin');
			expect(needOf(method, routePath('/(app)/spaces/[space_id=id]/members'))).toBe('person');
		}
	});

	it('holds what agents may read to anyone: kb-api decides who looks after it', () => {
		const routes = [
			'/(app)/spaces/[space_id=id]/published',
			'/(app)/spaces/[space_id=id]/published/new',
			'/(app)/spaces/[space_id=id]/published/preview',
			'/(app)/spaces/[space_id=id]/agents',
			'/(app)/spaces/publications/[publication_id=id]',
			'/(app)/spaces/publications/[publication_id=id]/edit'
		];
		for (const method of ['GET', 'POST'] as const)
			for (const route of routes) expect(needOf(method, routePath(route)), route).toBe('person');
	});

	it('holds sharing to anyone: kb-api decides who proposes, decides and recovers', () => {
		const routes = [
			'/(app)/spaces/entries/[entry_id=id]/share',
			'/(app)/spaces/documents/[document_id=id]/share',
			'/(app)/spaces/review',
			'/(app)/spaces/proposals/[proposal_id=id]',
			'/(app)/spaces/proposals/[proposal_id=id]/files/[document_id=id]',
			'/(app)/spaces/[space_id=id]/leavers',
			'/(app)/spaces/leavers/[leaver_id=id]'
		];
		for (const method of ['GET', 'POST'] as const)
			for (const route of routes) expect(needOf(method, routePath(route)), route).toBe('person');
	});

	it('holds the jobs to a viewer to look at and an editor to restart or delete', () => {
		const pages = ['/(app)/pipeline/jobs', '/(app)/pipeline/jobs/[job_id]/view'];
		for (const route of pages) {
			expect(needOf('GET', routePath(route)), route).toBe('viewer');
			expect(needOf('POST', routePath(route)), route).toBe('editor');
		}
		expect(needOf('GET', routePath('/(app)/pipeline/jobs/[job_id]'))).toBe('viewer');
	});

	it('holds the dashboard to a viewer to look at and an editor to change', () => {
		expect(needOf('GET', routePath('/(app)/pipeline'))).toBe('viewer');
		expect(needOf('POST', routePath('/(app)/pipeline'))).toBe('editor');
	});

	it('holds the projects to a viewer to look at and an editor to change (deleting is an admin’s, by needRole)', () => {
		const pages = [
			'/(app)/pipeline/projects',
			'/(app)/pipeline/projects/new',
			'/(app)/pipeline/projects/[slug]/view',
			'/(app)/pipeline/projects/[slug]/edit'
		];
		for (const route of pages) {
			expect(needOf('GET', routePath(route)), route).toBe('viewer');
			expect(needOf('POST', routePath(route)), route).toBe('editor');
		}
	});

	it('opens Documents and its spaces’ rows to anyone with access; a shared document, its files and the exports to a viewer; their changes to an editor', () => {
		expect(needOf('GET', routePath('/(app)/pipeline/documents'))).toBe('person');
		expect(needOf('GET', routePath('/(app)/pipeline/documents/spaces'))).toBe('person');
		const shared = [
			'/(app)/pipeline/documents/[doc_id]',
			'/(app)/pipeline/documents/[doc_id]/download/original',
			'/(app)/pipeline/documents/[doc_id]/download/markdown',
			'/(app)/pipeline/export',
			'/(app)/pipeline/export/sources',
			'/(app)/pipeline/export/sources/csv'
		];
		for (const route of shared) expect(needOf('GET', routePath(route)), route).toBe('viewer');
		// Deleting the chosen and re-indexing, on the list and on a document's page.
		for (const route of ['/(app)/pipeline/documents', '/(app)/pipeline/documents/[doc_id]'])
			expect(needOf('POST', routePath(route)), route).toBe('editor');
	});

	it('lets a viewer search: the Search page and its POST are a read', () => {
		expect(needOf('GET', routePath('/(app)/pipeline/query'))).toBe('viewer');
		expect(needOf('POST', routePath('/(app)/pipeline/query'))).toBe('viewer');
		expect(needOf('POST', routePath('/(app)/pipeline/query/elsewhere'))).toBe('editor');
	});

	it('holds Ingest and its one form open to anyone, a space’s to kb-api', () => {
		expect(needOf('GET', routePath('/(app)/pipeline/ingest'))).toBe('person');
		expect(needOf('POST', routePath('/(app)/pipeline/ingest'))).toBe('person');
		for (const route of ['/(app)/spaces/[space_id=id]/files', '/(app)/spaces/[space_id=id]/pages'])
			for (const method of ['GET', 'POST'] as const)
				expect(needOf(method, routePath(route)), route).toBe('person');
	});

	it('lets AI Management through the pipeline’s gate (its group left out); each load and action asks for an admin itself', () => {
		for (const route of [
			'/(app)/pipeline/(ai)/ai-management',
			'/(app)/pipeline/(ai)/usage/summary',
			'/(app)/pipeline/(ai)/ai-interactions',
			'/(app)/pipeline/(ai)/ai-interactions/detail/[interaction_id]',
			'/(app)/pipeline/(ai)/settings/llm-prompts',
			'/(app)/pipeline/(ai)/settings/llm-config'
		]) {
			expect(needOf('GET', routePath(route)), route).toBe('viewer');
			expect(needOf('POST', routePath(route)), route).toBe('editor');
		}
	});

	it('holds the Broker page and its old addresses to admins, its forms too', () => {
		for (const route of [
			'/(app)/broker/(page)',
			'/(app)/broker/overview',
			'/(app)/broker/catalogue',
			'/(app)/broker/search'
		])
			for (const method of ['GET', 'POST'] as const)
				expect(needOf(method, routePath(route)), route).toBe('admin');
	});

	it('holds the Agent editor to admins, its forms, its live check, Test tab and assistant too', () => {
		for (const route of [
			'/(app)/agents',
			'/(app)/agents/reader',
			'/(app)/agents/reader/check',
			'/(app)/agents/reader/versions',
			'/(app)/agents/reader/test',
			'/(app)/agents/reader/test/result',
			'/(app)/agents/reader/assist/[node_id]'
		])
			for (const method of ['GET', 'POST'] as const)
				expect(needOf(method, routePath(route)), route).toBe('admin');
	});

	it('holds Activity to admins: its runs hold what private spaces say', () => {
		for (const route of [
			'/(app)/activity',
			'/(app)/activity/of-call/[interaction_id]',
			'/(app)/activity/runs/[run_id]',
			'/(app)/activity/runs/[run_id]/steps/[step_id]'
		])
			for (const method of ['GET', 'POST'] as const)
				expect(needOf(method, routePath(route)), route).toBe('admin');
	});
});

describe('refusalOf', () => {
	it('lets anyone with access past a person’s gate', () => {
		expect(refusalOf('person', null)).toBeNull();
		expect(refusalOf('person', 'viewer')).toBeNull();
	});

	it('asks for the role, or more', () => {
		expect(refusalOf('viewer', 'viewer')).toBeNull();
		expect(refusalOf('viewer', 'admin')).toBeNull();
		expect(refusalOf('editor', 'editor')).toBeNull();
		expect(refusalOf('admin', 'admin')).toBeNull();
		expect(refusalOf('viewer', null)?.status).toBe(403);
		expect(refusalOf('editor', 'viewer')).toEqual({
			status: 403,
			message: "Only kb's editors and administrators may change this."
		});
		expect(refusalOf('admin', 'editor')?.message).toBe("This is for kb's administrators.");
	});
});
