// Many entries of a type at once, from a table another program exported
// (web/routers/importing.py form, look_or_take_in). The type is the page's `?type=`, which the
// form is sent to.
import { ROWS_MAX } from '#lib/entries/csv.ts';
import { kbOf } from '#lib/server/clients.ts';
import { importingTo, lookAtTable } from '#lib/server/importing.ts';
import { findPlace, mustRead } from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent, url }) => {
	const place = mustRead((await parent()).place);
	return {
		of: await importingTo(kbOf(locals), place, url.searchParams.get('type')),
		rowsMax: ROWS_MAX
	};
};

export const actions: Actions = {
	/** What the file would add; with the button `import`, add it. */
	default: async ({ locals, params, request, url }) => {
		const kb = kbOf(locals);
		const place = mustRead(await findPlace(kb, params.space_id));
		const of = await importingTo(kb, place, url.searchParams.get('type'));
		return { look: await lookAtTable(kb, place, of, await request.formData()) };
	}
};
