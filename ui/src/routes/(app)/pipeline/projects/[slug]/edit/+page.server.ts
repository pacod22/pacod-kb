// A project's collection changed (web/routers/pipeline.py project_edit_view, edit_project).
import { lastText } from '#lib/levels/publishing.ts';
import { editProject, projectOf } from '#lib/server/projects.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => projectOf(locals, params.slug);

export const actions: Actions = {
	default: async ({ locals, params, request }) =>
		editProject(locals, params.slug, lastText(await request.formData(), 'collection_name'))
};
