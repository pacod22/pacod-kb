// Documents (web/routers/ingest.py documents): the shared project's documents for those with a kb
// role, and the spaces' documents the person sees. The chosen shared ones deleted
// (web/routers/pipeline.py delete_bulk), or one read and indexed again (reindex), by an editor.
// The spaces' rows alone, looked at again while any is under way, are spaces/+server.ts.
import { lastText } from '#lib/levels/publishing.ts';
import {
	deleteDocuments,
	readsShared,
	sharedDocuments,
	spaceRows,
	spacesShown,
	statusOf
} from '#lib/server/documents.ts';
import { reindex } from '#lib/server/maintenance.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const status = statusOf(url);
	const shared = readsShared(locals);
	const [{ manifests, activeProject }, { rows, trouble }] = await Promise.all([
		shared ? sharedDocuments(locals, status) : { manifests: [], activeProject: '' as unknown },
		spaceRows(locals, status)
	]);
	return { status, shared, manifests, activeProject, space: spacesShown(rows), trouble };
};

export const actions: Actions = {
	// The shared ones by the pipeline's ids (`doc_ids`), the spaces' by theirs (`space_docs`). The
	// answer is drawn on the tab the list was on, whose address the form's has (`?status=…&/delete`).
	delete: async ({ locals, request }) => {
		const form = await request.formData();
		const texts = (name: string) => form.getAll(name).filter((v) => typeof v === 'string');
		return deleteDocuments(locals, texts('doc_ids'), texts('space_docs'));
	},
	reindex: async ({ locals, request }) =>
		reindex(locals, lastText(await request.formData(), 'doc_id'))
};
