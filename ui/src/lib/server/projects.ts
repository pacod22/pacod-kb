/**
 * A project's changes (web/routers/pipeline.py create_project, edit_project, activate_project,
 * delete_project). Done, each goes to the list of projects, as the Python UI's forms went.
 * Refused, the pipeline's reason is said on the form it came from (the Python UI said it on the
 * list, through `?error=`), and the create and edit forms keep what was sent.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import { at } from '#lib/paths.ts';
import {
	activeSlugOf,
	findProject,
	type ProjectFields,
	type Refusal
} from '#lib/pipeline/projects.ts';
import { problemText } from '#lib/problem.ts';
import { strip } from '#lib/python.ts';
import { needRole, pipelineOf } from './clients.ts';
import { read } from './read.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;

const LIST = at('/pipeline/projects');

const refused = (
	status: number,
	error: unknown,
	values?: Partial<ProjectFields>
): ReturnType<typeof fail<Refusal>> =>
	fail(status, { message: problemText(error, status, 'The pipeline'), ...(values && { values }) });

/** The project an address names (a project's page, its edit form), and the active one's slug, as
 * the router read them. An unknown project is the shell's 404, and a pipeline that does not give
 * the list says why (the Python UI drew the list or the form, "not found", for both). */
export async function projectOf(locals: Locals, slug: string) {
	const listed = await read(pipelineOf(locals).GET('/projects'), 'The pipeline');
	const project = findProject(listed, slug);
	if (!project) error(404, `Project '${slug}' not found`);
	return { slug, project, active: activeSlugOf(listed) };
}

/** The project that ingest, the documents and search work on from now on. */
export async function activateProject(locals: Locals, slug: string) {
	const pipeline = pipelineOf(locals);
	if (!slug) return fail(400, { message: 'No project was named.' } satisfies Refusal);
	const { error, response } = await pipeline.POST('/settings', { body: { active_project: slug } });
	if (!response.ok) return refused(response.status, error);
	redirect(303, LIST);
}

/** A new project, with a collection of its own (its slug's, unless one is named). */
export async function createProject(locals: Locals, values: ProjectFields) {
	const pipeline = pipelineOf(locals);
	// FastAPI refused a form without a name (Form(...)) before the router ran.
	if (!values.name) return fail(400, { message: 'Name is required.', values } satisfies Refusal);
	const { error, response } = await pipeline.POST('/projects', { body: values });
	if (!response.ok) return refused(response.status, error, values);
	redirect(303, LIST);
}

/** Another collection for a project that is not active and has no documents (the pipeline
 * checks both). */
export async function editProject(locals: Locals, slug: string, collection: string) {
	const pipeline = pipelineOf(locals);
	const values = { collection_name: collection };
	if (!strip(collection))
		return fail(400, { message: 'Collection name is required.', values } satisfies Refusal);
	const { error, response } = await pipeline.PATCH('/projects/{slug}', {
		params: { path: { slug } },
		body: values
	});
	if (!response.ok) return refused(response.status, error, values);
	redirect(303, LIST);
}

/** A project gone, with its documents, its collection and its archive: an admin's. */
export async function deleteProject(locals: Locals, slug: string) {
	needRole(locals, 'admin');
	const { error, response } = await pipelineOf(locals).DELETE('/projects/{slug}', {
		params: { path: { slug } }
	});
	if (!response.ok) return refused(response.status, error);
	redirect(303, LIST);
}
