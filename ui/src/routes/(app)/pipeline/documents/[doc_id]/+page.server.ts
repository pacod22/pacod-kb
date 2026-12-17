// A shared document's page (web/routers/pipeline.py document_detail): its manifest and text; an
// editor reads and indexes it again (reindex) or deletes it (delete_document_route). The forms
// name it by its manifest's id, the address's when they do not.
import { lastText } from '#lib/levels/publishing.ts';
import { deleteDocument, documentPage } from '#lib/server/documents.ts';
import { reindex } from '#lib/server/maintenance.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) =>
	documentPage(locals, params.doc_id);

const named = async (request: Request, id: string) =>
	lastText(await request.formData(), 'doc_id') || id;

export const actions: Actions = {
	reindex: async ({ locals, params, request }) =>
		reindex(locals, await named(request, params.doc_id)),
	delete: async ({ locals, params, request }) =>
		deleteDocument(locals, await named(request, params.doc_id))
};
