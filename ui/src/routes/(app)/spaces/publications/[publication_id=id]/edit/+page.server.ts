// Changing a publication, for those who look after its space (`edit`, and `save` with an id: the
// publication's own, from the address, and its space from kb-api).
import { kbOf } from '#lib/server/clients.ts';
import { findPlace } from '#lib/server/levels.ts';
import { formOf, publicationOf, publishing, save } from '#lib/server/publishing.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const kb = kbOf(locals);
	const shown = await publicationOf(kb, params.publication_id);
	const place = publishing(await findPlace(kb, shown.space), { change: true });
	const { id, version, title, summary, rule, named } = shown;
	return formOf(kb, place, { id, version, title, summary, rule, named });
};

export const actions: Actions = {
	save: async ({ locals, params, request }) => {
		const kb = kbOf(locals);
		const shown = await publicationOf(kb, params.publication_id);
		const place = publishing(await findPlace(kb, shown.space), { change: true });
		return save(kb, place, await request.formData(), params.publication_id);
	}
};
