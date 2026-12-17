// Sharing an entry: where a copy can go, what goes along, a word to those who decide
// (web/routers/sharing.py share_entry, share). Its own action, so that a refusal comes back to the form.
import { kbOf } from '#lib/server/clients.ts';
import { propose, shareOf } from '#lib/server/sharing.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) =>
	shareOf(kbOf(locals), 'entries', params.entry_id);

export const actions: Actions = {
	default: async ({ locals, params, request }) =>
		propose(kbOf(locals), 'entries', params.entry_id, await request.formData())
};
