// The projects (web/routers/pipeline.py projects_page), and one made the active one from the
// list (activate_project). A project's own page and its changes are under [slug]/, a new one's
// form is new/.
import { lastText } from '#lib/levels/publishing.ts';
import { isDict, type Dict } from '#lib/pipeline/projects.ts';
import { problemCode, problemText } from '#lib/problem.ts';
import { pipelineOf } from '#lib/server/clients.ts';
import { activateProject } from '#lib/server/projects.ts';
import type { Actions, PageServerLoad } from './$types';

/** The list is drawn though the pipeline did not give it, with why: the Python UI's sentence,
 * or the UI's own when the pipeline did not answer at all (Python named its address there). */
export const load: PageServerLoad = async ({ locals }) => {
	const pipeline = pipelineOf(locals);
	const none: Dict = { projects: [], active: null };
	try {
		const { data, error, response } = await pipeline.GET('/projects');
		if (response.status === 200 && isDict(data)) return { listed: data as Dict, problem: null };
		const problem =
			problemCode(error) === 'unreachable'
				? problemText(error, response.status, 'The pipeline')
				: `Pipeline API returned HTTP ${response.status} for /projects.`;
		return { listed: none, problem };
	} catch {
		return { listed: none, problem: 'The pipeline’s list of projects was not JSON.' };
	}
};

export const actions: Actions = {
	activate: async ({ locals, request }) =>
		activateProject(locals, lastText(await request.formData(), 'project'))
};
