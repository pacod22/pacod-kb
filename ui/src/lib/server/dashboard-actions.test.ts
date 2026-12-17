// The dashboard and the top bar's project against a stub pipeline (web/routers/pipeline.py
// dashboard, the settings' toggles and switches, the maintenance jobs; web/app.py's sidebar
// cache; test_web_project_bar.py): what they ask the pipeline, and what they make of its answers.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load as layout } from '../../routes/(app)/+layout.server.ts';
import { actions, load as dashboard } from '../../routes/(app)/pipeline/+page.server.ts';
import { projectBar } from './project-bar.ts';
import { event, formOf, ok, stubKbApi, viewing } from './stub-kb-api.ts';

// The shell's sign-in reads the server's environment; these tests need none of it.
vi.mock('#lib/server/identity.ts', () => ({ identity: null }));

const stub = stubKbApi();
beforeEach(() => projectBar.forget());

type Role = 'admin' | 'editor' | 'viewer' | null;

const said = (detail: unknown, status: number) => [{ status, body: { detail } }];

async function outcome(call: unknown): Promise<{ status: number; body?: unknown }> {
	try {
		const result = (await call) as { status?: number; data?: unknown } | undefined;
		return { status: result?.status ?? 200, body: result?.data ?? result };
	} catch (e) {
		const thrown = e as { status: number; body?: unknown };
		return { status: thrown.status, body: thrown.body };
	}
}

const sent = () => stub.sent.map((s) => [s.method, s.path, s.json] as const);

/** An action's form, sent as `role`. */
const as = (role: Role, pairs: [string, string][] = []) =>
	event(formOf(pairs), {}, '', { sub: 'usr_me', role });

const PROJECTS = [
	{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 3 },
	{ slug: 'beta', name: 'Beta', collection_name: 'kb_beta', doc_count: 0 }
];

describe('the dashboard', () => {
	it('counts the documents as the Python UI did, a replaced one that failed twice', async () => {
		stub.answers['GET /settings'] = ok({ active_project: 'alpha' });
		stub.answers['GET /collections'] = ok({
			collections: [{ name: 'kb_alpha' }],
			active: 'kb_alpha'
		});
		stub.answers['GET /projects'] = ok({ projects: PROJECTS, active: 'alpha' });
		stub.answers['GET /documents'] = ok({
			documents: [
				{ doc_id: 'a', status: 'ok', valid_until: null },
				{ doc_id: 'b', status: 'ok', valid_until: '' },
				{ doc_id: 'c', status: 'ok', valid_until: '2026-12-01' },
				{ doc_id: 'd', status: 'error', valid_until: '2026-12-01' },
				{ doc_id: 'e' },
				'not a manifest'
			]
		});
		const shown = (await dashboard(viewing('/pipeline'))) as Record<string, unknown>;
		expect(shown.counts).toEqual({ total: 5, active: 2, superseded: 2, errored: 2 });
		expect(shown.settings).toEqual({ active_project: 'alpha' });
		expect(shown.projects).toEqual({ projects: PROJECTS, active: 'alpha' });
		expect(
			sent()
				.map(([m, p]) => `${m} ${p}`)
				.sort()
		).toEqual(['GET /collections', 'GET /documents', 'GET /projects', 'GET /settings']);
	});

	it('is drawn though the pipeline answers none of it', async () => {
		stub.answers['GET /settings'] = ok({ active_project: 'alpha' }, 201);
		stub.answers['GET /projects'] = said('no', 500);
		stub.answers['GET /collections'] = ok(['a list']);
		stub.answers['GET /documents'] = ok({ documents: 'none' });
		expect(await dashboard(viewing('/pipeline'))).toEqual({
			settings: {},
			cols: { collections: [], active: null },
			projects: { projects: [], active: null },
			counts: { total: 0, active: 0, superseded: 0, errored: 0 }
		});
	});
});

describe('the top bar’s project', () => {
	const shell = (role: Role) =>
		({
			...(viewing('/pipeline/jobs') as object),
			locals: {
				...(viewing('/pipeline/jobs') as { locals: object }).locals,
				person: { sub: 'usr_me', role, levels: true }
			}
		}) as never;

	it('is the settings’ project and the projects listed, for a viewer', async () => {
		stub.answers['GET /health'] = ok({ mode: 'embedded' });
		stub.answers['GET /settings'] = ok({ active_project: 'beta' });
		stub.answers['GET /projects'] = ok({ projects: [...PROJECTS, 'not a project'] });
		expect(await layout(shell('viewer'))).toMatchObject({
			bar: { active: 'beta', projects: PROJECTS }
		});
	});

	it('is kept 5 s for everyone, and asked again once forgotten', async () => {
		stub.answers['GET /settings'] = ok({ active_project: 'beta' });
		stub.answers['GET /projects'] = ok({ projects: PROJECTS });
		const pipeline = (viewing('/') as { locals: { pipeline: never } }).locals.pipeline;
		await projectBar(pipeline, 0);
		await projectBar(pipeline, 4_000);
		expect(stub.sent.length).toBe(2);
		await projectBar(pipeline, 6_000);
		expect(stub.sent.length).toBe(4);
		projectBar.forget();
		await projectBar(pipeline, 6_100);
		expect(stub.sent.length).toBe(6);
	});

	it('is empty when the pipeline does not answer, and says None as Python’s str() did', async () => {
		const pipeline = (viewing('/') as { locals: { pipeline: never } }).locals.pipeline;
		expect(await projectBar(pipeline, 0)).toEqual({ active: '', projects: [] });
		projectBar.forget();
		stub.answers['GET /settings'] = ok({ active_project: null });
		stub.answers['GET /projects'] = ok({ projects: 'none' });
		expect(await projectBar(pipeline, 0)).toEqual({ active: 'None', projects: [] });
	});

	it('is not there for someone with no role at the platform, and asks the pipeline nothing', async () => {
		expect(await layout(shell(null))).toMatchObject({ bar: null, qdrant: false });
		expect(stub.sent).toEqual([]);
	});
});

describe('the configuration’s switches', () => {
	it('sets what the button says, an admin’s', async () => {
		for (const [enabled, value] of [
			['true', true],
			['false', false],
			[' YES\u2003', true],
			['', false],
			['off', false]
		] as const) {
			stub.sent = [];
			stub.answers['POST /settings'] = ok({});
			expect(await outcome(actions.security(as('admin', [['enabled', enabled]])))).toEqual({
				status: 200,
				body: { which: 'security' }
			});
			expect(sent()).toEqual([['POST', '/settings', { content_security_enabled: value }]]);
		}
	});

	it('reads the last value sent, as Starlette did', async () => {
		stub.answers['POST /settings'] = ok({});
		await actions.converter(
			as('admin', [
				['enabled', 'false'],
				['enabled', 'on']
			])
		);
		expect(sent()).toEqual([['POST', '/settings', { llm_converter_enabled: true }]]);
	});

	it('keeps the content scan and the converter to admins: an editor is refused, nothing sent', async () => {
		for (const which of ['security', 'converter'] as const) {
			expect(await outcome(actions[which](as('editor', [['enabled', 'true']])))).toMatchObject({
				status: 403
			});
		}
		expect(stub.sent).toEqual([]);
		stub.answers['POST /settings'] = ok({});
		await actions.language(as('editor', [['enabled', 'Yes']]));
		expect(sent()).toEqual([['POST', '/settings', { language_validation_enabled: true }]]);
	});

	it('says why the pipeline refused, by the switch', async () => {
		stub.answers['POST /settings'] = said('the settings are locked', 503);
		expect(await outcome(actions.language(as('editor', [['enabled', 'true']])))).toEqual({
			status: 503,
			body: { which: 'language', message: 'the settings are locked' }
		});
	});
});

describe('switching the collection or the project', () => {
	it('asks the pipeline for the one chosen', async () => {
		stub.answers['POST /settings'] = ok({});
		expect(await outcome(actions.project(as('editor', [['project', 'beta']])))).toEqual({
			status: 200,
			body: { which: 'project' }
		});
		await actions.collection(as('editor', [['collection', 'kb_beta']]));
		expect(sent()).toEqual([
			['POST', '/settings', { active_project: 'beta' }],
			['POST', '/settings', { active_collection: 'kb_beta' }]
		]);
	});

	it('cannot while a job runs, as the Python UI said it', async () => {
		stub.answers['POST /settings'] = said(
			'a job is queued or running; cannot switch project/collection',
			409
		);
		for (const which of ['project', 'collection'] as const)
			expect(await outcome(actions[which](as('editor', [[which, 'beta']])))).toEqual({
				status: 409,
				body: { which, message: 'Cannot switch while a job is running.' }
			});
	});

	it('says the pipeline’s reason otherwise, and sends nothing when none was chosen', async () => {
		stub.answers['POST /settings'] = said("Project 'gamma' not found", 404);
		expect(await outcome(actions.project(as('editor', [['project', 'gamma']])))).toEqual({
			status: 404,
			body: { which: 'project', message: "Project 'gamma' not found" }
		});
		stub.sent = [];
		expect(await outcome(actions.collection(as('editor', [])))).toMatchObject({ status: 400 });
		expect(stub.sent).toEqual([]);
	});
});

describe('the maintenance jobs', () => {
	it('start the job and say which it is', async () => {
		for (const [which, path] of [
			['rebuild', '/rebuild'],
			['scan', '/dropzone/scan'],
			['watch', '/watch']
		] as const) {
			stub.sent = [];
			stub.answers[`POST ${path}`] = ok({ job_id: `job-${which}` });
			expect(await outcome(actions[which](as('editor')))).toEqual({
				status: 200,
				body: { which, job: `job-${which}` }
			});
			expect(sent()).toEqual([['POST', path, null]]);
		}
	});

	it('say why none started: the Python UI’s sentence for a rebuild while busy', async () => {
		stub.answers['POST /rebuild'] = said('another job is already running', 409);
		expect(await outcome(actions.rebuild(as('editor')))).toEqual({
			status: 409,
			body: { which: 'rebuild', message: 'Another job is already running' }
		});
		stub.answers['POST /dropzone/scan'] = said('No project is active', 409);
		expect(await outcome(actions.scan(as('editor')))).toEqual({
			status: 409,
			body: { which: 'scan', message: 'No project is active' }
		});
		stub.answers['POST /watch'] = ok({});
		expect(await outcome(actions.watch(as('editor')))).toEqual({
			status: 502,
			body: { which: 'watch', message: 'The pipeline started no job.' }
		});
	});

	it('regenerate and convert the project the form names, in one segment of the path', async () => {
		stub.answers['POST /projects/a%2Fb/regenerate-from-vector-db'] = ok({ job_id: 'j1' });
		stub.answers['POST /projects/a%2Fb/convert-without-index'] = ok({ job_id: 'j2' });
		expect(await outcome(actions.regenerate(as('editor', [['project', 'a/b']])))).toEqual({
			status: 200,
			body: { which: 'regenerate', job: 'j1' }
		});
		expect(await outcome(actions.convert(as('editor', [['project', 'a/b']])))).toEqual({
			status: 200,
			body: { which: 'convert', job: 'j2' }
		});
	});

	it('say what failed to start, with the pipeline’s reason, and send nothing for no project', async () => {
		stub.answers['POST /projects/alpha/regenerate-from-vector-db'] = said('busy', 409);
		stub.answers['POST /projects/alpha/convert-without-index'] = said('gone', 404);
		expect(await outcome(actions.regenerate(as('editor', [['project', 'alpha']])))).toEqual({
			status: 409,
			body: { which: 'regenerate', message: 'Failed to start regeneration: busy' }
		});
		expect(await outcome(actions.convert(as('editor', [['project', 'alpha']])))).toEqual({
			status: 404,
			body: { which: 'convert', message: 'Failed to start conversion: gone' }
		});
		stub.sent = [];
		expect(await outcome(actions.regenerate(as('editor', [])))).toMatchObject({ status: 400 });
		expect(await outcome(actions.convert(as('editor', [['project', '']])))).toMatchObject({
			status: 400
		});
		expect(stub.sent).toEqual([]);
	});
});
