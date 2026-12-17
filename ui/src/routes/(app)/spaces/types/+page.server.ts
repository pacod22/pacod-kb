// The installation's types of entries (web/routers/entry_types.py installation_types,
// installation_remove): there in every space; pacod-id's administrators keep them, and kb-api
// refuses them to anyone else.
import { kbOf } from '#lib/server/clients.ts';
import { textOf } from '#lib/server/levels.ts';
import { removeType, typesOf } from '#lib/server/types.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const { types, writes_files } = await typesOf(kbOf(locals), null);
	return { types, writesFiles: Boolean(writes_files) };
};

export const actions: Actions = {
	/** Offered no more in any space: its entries stay, but nobody can add one. */
	remove: async ({ locals, request }) => {
		await removeType(kbOf(locals), null, textOf(await request.formData(), 'type'));
	}
};
