// Who left an organisation with something in their private space (web/routers/sharing.py
// leavers): for its curators; kb-api refuses anyone else.
import type { Leaver } from '#lib/api/levels.ts';
import { kbOf } from '#lib/server/clients.ts';
import { got } from '#lib/server/levels.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const { leavers } = await got<{ leavers: Leaver[] }>(
		kbOf(locals).GET('/v1/spaces/{space_id}/leavers', {
			params: { path: { space_id: params.space_id } }
		})
	);
	return { leavers };
};
