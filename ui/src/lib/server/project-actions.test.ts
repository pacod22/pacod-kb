// The projects' pages against a stub pipeline (web/routers/pipeline.py projects_page,
// create_project, activate_project, project_edit_view, edit_project, project_detail_view,
// delete_project, and a project's regenerate and convert; test_web_security.py's project cases):
// what they ask the pipeline, and what they make of its answers.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	actions as onList,
	load as listPage
} from '../../routes/(app)/pipeline/projects/+page.server.ts';
import { actions as onNew } from '../../routes/(app)/pipeline/projects/new/+page.server.ts';
import {
	actions as onEdit,
	load as editPage
} from '../../routes/(app)/pipeline/projects/[slug]/edit/+page.server.ts';
import {
	actions as onView,
	load as viewPage
} from '../../routes/(app)/pipeline/projects/[slug]/view/+page.server.ts';
import { event, formOf, ok, stubKbApi, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();
afterEach(() => vi.unstubAllGlobals());

type Role = 'admin' | 'editor' | 'viewer' | null;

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

const sent = () => stub.sent.map((s) => [`${s.method} ${s.path}`, s.json] as const);

const LIST = '/kb/pipeline/projects';
const landed = { status: 303, location: LIST };
// A slug the pipeline may have made (its slugify keeps any word character), and one it may not.
const SLUG = 'тест';
const ODD = 'a/b?%';

const PROJECTS = {
	projects: [
		'not a project',
		{ slug: 'alpha', name: 'Alpha', collection_name: 'kb_alpha', doc_count: 3 },
		{ slug: SLUG, name: 'Тест', collection_name: 'kb_test', doc_count: 0 },
		{ slug: 'alpha', name: 'A second alpha' }
	],
	active: 1
};

const onPage = (slug: string, pairs: [string, string][] = [], role: Role = 'editor') =>
	event(formOf(pairs), { slug }, '', { sub: 'usr_me', role });
const viewingProject = (slug: string) =>
	({ ...(viewing(`/pipeline/projects/${slug}/view`) as object), params: { slug } }) as never;

describe('the list of projects', () => {
	it('is the pipeline’s list as it gave it', async () => {
		stub.answers['GET /projects'] = ok(PROJECTS);
		expect(await listPage(viewing('/pipeline/projects'))).toEqual({
			listed: PROJECTS,
			problem: null
		});
		expect(sent()).toEqual([['GET /projects', null]]);
	});

	it('is empty with the Python UI’s sentence when the pipeline does not give it', async () => {
		const empty = { projects: [], active: null };
		stub.answers['GET /projects'] = said('broken', 500);
		expect(await listPage(viewing('/pipeline/projects'))).toEqual({
			listed: empty,
			problem: 'Pipeline API returned HTTP 500 for /projects.'
		});
		stub.answers['GET /projects'] = ok(['a list'], 200);
		expect(await listPage(viewing('/pipeline/projects'))).toEqual({
			listed: empty,
			problem: 'Pipeline API returned HTTP 200 for /projects.'
		});
		stub.answers['GET /projects'] = ok(PROJECTS, 201);
		expect(await listPage(viewing('/pipeline/projects'))).toMatchObject({ listed: empty });
	});

	it('says the pipeline did not answer, never where it is', async () => {
		expect(await listPage(viewing('/pipeline/projects'))).toEqual({
			listed: { projects: [], active: null },
			problem: 'The pipeline did not answer'
		});
	});

	it('says so when the pipeline’s answer is no JSON', async () => {
		vi.stubGlobal('fetch', async () => new Response('<html>', { status: 200 }));
		expect(await listPage(viewing('/pipeline/projects'))).toMatchObject({
			problem: 'The pipeline’s list of projects was not JSON.'
		});
	});
});

describe('making a project the active one', () => {
	it('sets the pipeline’s active project, then goes to the list, from the list or its page', async () => {
		stub.answers['POST /settings'] = ok({ active_project: SLUG });
		expect(await outcome(onList.activate(onPage('', [['project', SLUG]])))).toMatchObject(landed);
		expect(await outcome(onView.activate(onPage(SLUG)))).toMatchObject(landed);
		const set = ['POST /settings', { active_project: SLUG }];
		expect(sent()).toEqual([set, set]);
	});

	it('activates the last project the list’s form named, as Starlette read it', async () => {
		stub.answers['POST /settings'] = ok({});
		await outcome(
			onList.activate(
				onPage('', [
					['project', 'alpha'],
					['project', 'beta']
				])
			)
		);
		expect(sent()).toEqual([['POST /settings', { active_project: 'beta' }]]);
	});

	it('says the pipeline’s own reason where it was asked', async () => {
		stub.answers['POST /settings'] = said('a job is queued or running', 409);
		const refused = { status: 409, body: { message: 'a job is queued or running' } };
		expect(await outcome(onList.activate(onPage('', [['project', 'alpha']])))).toEqual(refused);
		expect(await outcome(onView.activate(onPage('alpha')))).toEqual(refused);
	});

	it('asks nothing of the pipeline when the form names no project', async () => {
		expect(await outcome(onList.activate(onPage('', [])))).toEqual({
			status: 400,
			body: { message: 'No project was named.' }
		});
		expect(stub.sent).toEqual([]);
	});
});

describe('a new project', () => {
	const fields = (name: string): [string, string][] => [
		['name', name],
		['description', 'Cases'],
		['collection_name', 'kb_legal']
	];

	it('is made as the form says, then the list is shown', async () => {
		stub.answers['POST /projects'] = ok({ project: { slug: 'legal' } });
		expect(await outcome(onNew.default(onPage('', fields('Legal'))))).toMatchObject(landed);
		expect(sent()).toEqual([
			['POST /projects', { name: 'Legal', description: 'Cases', collection_name: 'kb_legal' }]
		]);
	});

	it('keeps what was sent when the pipeline refuses it, with its reason', async () => {
		stub.answers['POST /projects'] = said("Project 'legal' already exists", 400);
		expect(await outcome(onNew.default(onPage('', fields('Legal'))))).toEqual({
			status: 400,
			body: {
				message: "Project 'legal' already exists",
				values: { name: 'Legal', description: 'Cases', collection_name: 'kb_legal' }
			}
		});
		stub.answers['POST /projects'] = said([{ loc: ['body', 'name'], msg: 'too long' }], 422);
		expect(await outcome(onNew.default(onPage('', fields('Legal'))))).toMatchObject({
			status: 422,
			body: { message: 'name: too long' }
		});
	});

	it('needs a name before the pipeline is asked, as FastAPI did', async () => {
		expect(await outcome(onNew.default(onPage('', fields(''))))).toEqual({
			status: 400,
			body: {
				message: 'Name is required.',
				values: { name: '', description: 'Cases', collection_name: 'kb_legal' }
			}
		});
		expect(stub.sent).toEqual([]);
	});
});

describe('a project’s page and its edit form', () => {
	it('show the first project listed with the address’s slug, and the active one as str() had it', async () => {
		stub.answers['GET /projects'] = ok(PROJECTS);
		const shown = { slug: 'alpha', project: PROJECTS.projects[1], active: '1' };
		expect(await viewPage(viewingProject('alpha'))).toEqual(shown);
		expect(await editPage(viewingProject('alpha'))).toEqual(shown);
	});

	it('are not found for a slug the list does not have', async () => {
		stub.answers['GET /projects'] = ok(PROJECTS);
		for (const page of [viewPage, editPage])
			expect(await outcome(page(viewingProject('beta')))).toMatchObject({
				status: 404,
				body: { message: "Project 'beta' not found" }
			});
	});

	it('say why the pipeline did not give the list, with its status', async () => {
		stub.answers['GET /projects'] = said('starting', 503);
		expect(await outcome(viewPage(viewingProject('alpha')))).toMatchObject({
			status: 503,
			body: { message: 'starting' }
		});
	});
});

describe('changing a project’s collection', () => {
	it('asks the pipeline, the slug one segment of its path, then the list is shown', async () => {
		stub.answers[`PATCH /projects/${encodeURIComponent(ODD)}`] = ok({ project: {} });
		const form = onPage(ODD, [['collection_name', 'kb_new']]);
		expect(await outcome(onEdit.default(form))).toMatchObject(landed);
		expect(sent()).toEqual([['PATCH /projects/a%2Fb%3F%25', { collection_name: 'kb_new' }]]);
	});

	it('needs a collection that is not only spaces, Python’s, before the pipeline is asked', async () => {
		for (const blank of ['', ' 　\x1c'])
			expect(await outcome(onEdit.default(onPage('alpha', [['collection_name', blank]])))).toEqual({
				status: 400,
				body: { message: 'Collection name is required.', values: { collection_name: blank } }
			});
		expect(stub.sent).toEqual([]);
	});

	it('keeps what was sent when the pipeline refuses it, with its reason', async () => {
		stub.answers['PATCH /projects/alpha'] = said(
			'cannot change collection for the active project',
			409
		);
		expect(await outcome(onEdit.default(onPage('alpha', [['collection_name', 'kb_x']])))).toEqual({
			status: 409,
			body: {
				message: 'cannot change collection for the active project',
				values: { collection_name: 'kb_x' }
			}
		});
	});
});

describe('a project’s maintenance', () => {
	it('starts its own regeneration and conversion, the slug one segment of the path', async () => {
		const path = `/projects/${encodeURIComponent(ODD)}`;
		stub.answers[`POST ${path}/regenerate-from-vector-db`] = ok({ job_id: 'j1' });
		stub.answers[`POST ${path}/convert-without-index`] = ok({ job_id: 'j2' });
		expect(await onView.regenerate(onPage(ODD))).toEqual({ which: 'regenerate', job: 'j1' });
		expect(await onView.convert(onPage(ODD))).toEqual({ which: 'convert', job: 'j2' });
		expect(sent().map(([call]) => call)).toEqual([
			'POST /projects/a%2Fb%3F%25/regenerate-from-vector-db',
			'POST /projects/a%2Fb%3F%25/convert-without-index'
		]);
	});

	it('says why a job was not started', async () => {
		stub.answers['POST /projects/alpha/convert-without-index'] = said('busy', 409);
		expect(await outcome(onView.convert(onPage('alpha')))).toEqual({
			status: 409,
			body: { which: 'convert', message: 'Failed to start conversion: busy' }
		});
	});
});

describe('deleting a project', () => {
	it('is an admin’s: the pipeline deletes it, then the list is shown', async () => {
		stub.answers[`DELETE /projects/${encodeURIComponent(ODD)}`] = ok({ deleted: ODD });
		expect(await outcome(onView.delete(onPage(ODD, [], 'admin')))).toMatchObject(landed);
		expect(sent()).toEqual([['DELETE /projects/a%2Fb%3F%25', null]]);
	});

	it('is refused to an editor before the pipeline is asked', async () => {
		expect(await outcome(onView.delete(onPage('alpha', [], 'editor')))).toMatchObject({
			status: 403
		});
		expect(stub.sent).toEqual([]);
	});

	it('says the pipeline’s reason on the project’s page', async () => {
		stub.answers['DELETE /projects/alpha'] = said('a job is queued or running', 409);
		expect(await outcome(onView.delete(onPage('alpha', [], 'admin')))).toEqual({
			status: 409,
			body: { message: 'a job is queued or running' }
		});
	});
});
