// A web page for a space, posted from Ingest (web/routers/ingest.py add_page): refused, Ingest is
// shown again here, the space chosen, as the Python UI showed it at this address.
import { addPage, ingestPage } from '#lib/server/ingest.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) =>
	ingestPage(locals, url, params.space_id, '');

export const actions = {
	default: async ({ locals, params, request }) =>
		addPage(locals, params.space_id, await request.formData())
} satisfies Actions;
