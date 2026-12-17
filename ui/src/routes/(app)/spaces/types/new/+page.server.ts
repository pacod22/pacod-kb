// A new type for every space of the installation (web/routers/entry_types.py installation_new,
// installation_save).
import { blankType, opened, type Shown } from '#lib/entries/types.ts';
import { kbOf } from '#lib/server/clients.ts';
import { around, saveType, typesOf } from '#lib/server/types.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const list = await typesOf(kbOf(locals), null);
	const shown: Shown = {
		of: opened(blankType()),
		typeId: '',
		version: 0,
		followsFile: false,
		folds: { icons: false, more: false }
	};
	return { shown, ...around(list, null) };
};

export const actions: Actions = {
	default: async ({ locals, request }) => saveType(kbOf(locals), null, request)
};
