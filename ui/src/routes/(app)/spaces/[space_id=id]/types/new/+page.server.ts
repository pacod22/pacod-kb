// A new type of entry for a space (web/routers/entry_types.py new, save).
import { blankType, opened, type Shown } from '#lib/entries/types.ts';
import { kbOf } from '#lib/server/clients.ts';
import { around, definable, definableAt, saveType, typesOf } from '#lib/server/types.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const place = definable((await parent()).place);
	const list = await typesOf(kbOf(locals), place);
	const shown: Shown = {
		of: opened(blankType()),
		typeId: '',
		version: 0,
		followsFile: false,
		folds: { icons: false, more: false }
	};
	return { shown, ...around(list, place) };
};

export const actions: Actions = {
	default: async ({ locals, params, request }) => {
		const kb = kbOf(locals);
		return saveType(kb, await definableAt(kb, params.space_id), request);
	}
};
