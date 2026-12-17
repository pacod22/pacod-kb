// A new project (web/routers/pipeline.py project_create_view, create_project): the form posts to
// its own address, where Python's posted to the list's, so a refused one comes back as it was sent.
import { lastText } from '#lib/levels/publishing.ts';
import { createProject } from '#lib/server/projects.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const form = await request.formData();
		return createProject(locals, {
			name: lastText(form, 'name'),
			description: lastText(form, 'description'),
			collection_name: lastText(form, 'collection_name')
		});
	}
};
