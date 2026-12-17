// A space's types of entries (web/routers/entry_types.py types, remove): those made here, which
// it may change, and those it has from its organisation and the installation.
import { kbOf } from '#lib/server/clients.ts';
import { textOf } from '#lib/server/levels.ts';
import { definable, definableAt, removeType, typesOf } from '#lib/server/types.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const place = definable((await parent()).place);
	const { types } = await typesOf(kbOf(locals), place);
	return {
		own: types.filter((t) => t.space === place.id && !t.retired),
		others: types.filter((t) => t.space !== place.id && !t.retired)
	};
};

export const actions: Actions = {
	/** Offered no more: its entries stay, but nobody can add one. */
	remove: async ({ locals, params, request }) => {
		const kb = kbOf(locals);
		const place = await definableAt(kb, params.space_id);
		await removeType(kb, place, textOf(await request.formData(), 'type'));
	}
};
