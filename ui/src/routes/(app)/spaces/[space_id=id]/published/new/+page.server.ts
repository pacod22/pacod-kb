// Publishing something of a space, for those who look after it (`new`, and `save` without an id).
import { BLANK } from '#lib/levels/publishing.ts';
import { kbOf } from '#lib/server/clients.ts';
import { findPlace } from '#lib/server/levels.ts';
import { formOf, publishing, save } from '#lib/server/publishing.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const place = publishing((await parent()).place, { change: true });
	const blank = { id: '', version: 0, title: '', summary: '', rule: BLANK, named: [] };
	return formOf(kbOf(locals), place, blank);
};

export const actions: Actions = {
	save: async ({ locals, params, request }) => {
		const kb = kbOf(locals);
		const place = publishing(await findPlace(kb, params.space_id), { change: true });
		return save(kb, place, await request.formData(), '');
	}
};
