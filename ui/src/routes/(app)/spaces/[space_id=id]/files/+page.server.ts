// A space's files, posted from Ingest (web/routers/ingest.py add_files): refused, Ingest is shown
// again here, the space chosen, as the Python UI showed it at this address.
import { addFiles, ingestPage, queryOf } from '#lib/server/ingest.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) =>
	ingestPage(locals, url, params.space_id, queryOf(url, 'replaces'));

export const actions = {
	default: async ({ locals, params, request }) =>
		addFiles(locals, params.space_id, await request.formData())
} satisfies Actions;
