// A space as one file, and such a file taken in (web/routers/exporting.py form,
// look_or_take_in): for those who define the space's types, its curators or the owner of a
// private space.
import { BYTES_MAX } from '#lib/levels/space-file.ts';
import { kbOf } from '#lib/server/clients.ts';
import { lookAtSpaceFile } from '#lib/server/exporting.ts';
import { definable, definableAt } from '#lib/server/types.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	definable((await parent()).place);
	return { bytesMax: BYTES_MAX };
};

export const actions: Actions = {
	/** What the file would do here; with the button `import`, do it. */
	default: async ({ locals, params, request }) => {
		const kb = kbOf(locals);
		await definableAt(kb, params.space_id);
		return { look: await lookAtSpaceFile(kb, params.space_id, await request.formData()) };
	}
};
