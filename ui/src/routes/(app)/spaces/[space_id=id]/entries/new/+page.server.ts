// A new entry of a type, in a space (web/routers/entries.py new, add).
import { error, fail } from '@sveltejs/kit';
import type { EntryDetail } from '#lib/api/levels.ts';
import { fromForm, here } from '#lib/entries/fields.ts';
import { kbOf } from '#lib/server/clients.ts';
import { formFields, linkedOf, spaceNames, typeOf } from '#lib/server/entries.ts';
import {
	NOT_ALLOWED,
	NOT_FOUND,
	attempt,
	back,
	findPlace,
	mustRead,
	textOf
} from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent, url }) => {
	const place = mustRead((await parent()).place);
	if (!place.space.may.write) error(403, NOT_ALLOWED);
	const kb = kbOf(locals);
	const [of, names] = await Promise.all([
		typeOf(kb, params.space_id, url.searchParams.get('type')),
		spaceNames(kb)
	]);
	if (of.retired) error(404, NOT_FOUND);
	return { of, names, fields: formFields(here(of.fields, place.kind)) };
};

export const actions: Actions = {
	default: async ({ locals, params, request, url }) => {
		const kb = kbOf(locals);
		const place = mustRead(await findPlace(kb, params.space_id));
		const of = await typeOf(kb, params.space_id, url.searchParams.get('type'));
		const form = await request.formData();
		const fields = here(of.fields, place.kind);
		const title = textOf(form, 'title');
		const typed = fromForm(form, fields);
		const answer = await attempt<EntryDetail>(
			kb.POST('/v1/spaces/{space_id}/entries', {
				params: { path: { space_id: params.space_id } },
				body: { type: of.id, title, values: typed }
			})
		);
		if (!answer.ok) {
			if (answer.status !== 422) error(answer.status, answer.refused.error);
			return fail(422, {
				...answer.refused,
				title,
				typed,
				linked: await linkedOf(kb, fields, typed)
			});
		}
		back(`/entries/${answer.data.id}`, 'saved');
	}
};
