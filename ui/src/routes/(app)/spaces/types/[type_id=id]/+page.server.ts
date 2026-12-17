// One of the installation's types, to change (web/routers/entry_types.py installation_edit,
// installation_save). One its file still decides is taken over by saving it here.
import { marked, opened, type Shown } from '#lib/entries/types.ts';
import { kbOf } from '#lib/server/clients.ts';
import { around, ownOf, saveType, typesOf } from '#lib/server/types.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const list = await typesOf(kbOf(locals), null);
	const of = ownOf(list, null, params.type_id);
	const shown: Shown = {
		of: opened(marked(of)),
		typeId: of.id,
		version: of.version,
		followsFile: !of.on_screen,
		folds: { icons: false, more: false }
	};
	return { shown, ...around(list, null) };
};

export const actions: Actions = {
	default: async ({ locals, request }) => saveType(kbOf(locals), null, request)
};
