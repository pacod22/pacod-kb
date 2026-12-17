// The pipeline's dashboard (web/routers/pipeline.py dashboard): the documents counted, the
// configuration, and its changes (toggle_security, toggle_converter, toggle_language_validation,
// switch_collection, switch_project, rebuild, dropzone_scan, watch, and a project's
// regenerate-from-vector-db and convert-without-index). The top bar's picker posts `?/project` too.
import type { Collections, Manifest, Projects, Settings } from '#lib/api/pipeline.ts';
import { lastText } from '#lib/levels/publishing.ts';
import { countsOf, yes } from '#lib/pipeline/dashboard.ts';
import { pipelineOf } from '#lib/server/clients.ts';
import {
	convertWithoutIndex,
	rebuild,
	regenerate,
	runWatch,
	scanDropzone,
	setSwitch,
	switchTo
} from '#lib/server/maintenance.ts';
import type { Actions, PageServerLoad } from './$types';

/** An answer read as the Python UI read it: its JSON when it is a 200 with an object, else what
 * the page shows instead. The dashboard never fails for one of them. */
async function soft<T extends object>(
	call: Promise<{ data?: unknown; response: Response }>,
	instead: T
): Promise<T> {
	try {
		const { data, response } = await call;
		if (
			response.status === 200 &&
			data !== null &&
			typeof data === 'object' &&
			!Array.isArray(data)
		)
			return data as T;
	} catch {
		// Not JSON: as a refusal.
	}
	return instead;
}

export const load: PageServerLoad = async ({ locals }) => {
	const pipeline = pipelineOf(locals);
	const [settings, cols, projects, listed] = await Promise.all([
		soft<Settings>(pipeline.GET('/settings'), {}),
		soft<Collections>(pipeline.GET('/collections'), { collections: [], active: null }),
		soft<Projects>(pipeline.GET('/projects'), { projects: [], active: null }),
		soft<{ documents?: unknown }>(pipeline.GET('/documents'), { documents: [] })
	]);
	const documents = Array.isArray(listed.documents) ? (listed.documents as Manifest[]) : [];
	return { settings, cols, projects, counts: countsOf(documents) };
};

const field = async (request: Request, name: string) => lastText(await request.formData(), name);

export const actions: Actions = {
	security: async ({ locals, request }) =>
		setSwitch(locals, 'security', yes(await field(request, 'enabled'))),
	converter: async ({ locals, request }) =>
		setSwitch(locals, 'converter', yes(await field(request, 'enabled'))),
	language: async ({ locals, request }) =>
		setSwitch(locals, 'language', yes(await field(request, 'enabled'))),
	collection: async ({ locals, request }) =>
		switchTo(locals, 'collection', await field(request, 'collection')),
	project: async ({ locals, request }) =>
		switchTo(locals, 'project', await field(request, 'project')),
	rebuild: async ({ locals }) => rebuild(locals),
	scan: async ({ locals }) => scanDropzone(locals),
	watch: async ({ locals }) => runWatch(locals),
	regenerate: async ({ locals, request }) => regenerate(locals, await field(request, 'project')),
	convert: async ({ locals, request }) =>
		convertWithoutIndex(locals, await field(request, 'project'))
};
