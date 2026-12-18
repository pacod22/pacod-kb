// The reading agent's editor (web/routers/agents.py reader_page), its Save (save) and "Inherit
// everything" (readopt).
import { adoptDraft, editorPage, saveDraft } from '#lib/server/agents.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => editorPage(locals, url);

export const actions: Actions = {
	save: async ({ locals, request }) => saveDraft(locals, await request.formData()),
	adopt: async ({ locals, request }) => adoptDraft(locals, await request.formData())
};
