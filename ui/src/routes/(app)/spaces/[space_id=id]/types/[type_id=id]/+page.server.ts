// One of a space's own types, to change (web/routers/entry_types.py edit, save).
import { marked, opened, type Shown } from '#lib/entries/types.ts';
import { kbOf } from '#lib/server/clients.ts';
import { around, definable, definableAt, ownOf, saveType, typesOf } from '#lib/server/types.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent }) => {
	const place = definable((await parent()).place);
	const list = await typesOf(kbOf(locals), place);
	const of = ownOf(list, place, params.type_id);
	const shown: Shown = {
		of: opened(marked(of)),
		typeId: of.id,
		version: of.version,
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
