// A project's page (web/routers/pipeline.py project_detail_view) and what can be done there: make
// it the active one, list its documents again from its collection or convert them without
// indexing (the dashboard's maintenance, for this project), and, an admin, delete it.
import { convertWithoutIndex, regenerate } from '#lib/server/maintenance.ts';
import { activateProject, deleteProject, projectOf } from '#lib/server/projects.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => projectOf(locals, params.slug);

export const actions: Actions = {
	activate: async ({ locals, params }) => activateProject(locals, params.slug),
	regenerate: async ({ locals, params }) => regenerate(locals, params.slug),
	convert: async ({ locals, params }) => convertWithoutIndex(locals, params.slug),
	delete: async ({ locals, params }) => deleteProject(locals, params.slug)
};
