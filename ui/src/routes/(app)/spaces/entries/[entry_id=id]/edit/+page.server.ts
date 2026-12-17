// The form that changes an entry (web/routers/entries.py edit, change). Whoever saved it meanwhile
// is shown, with what they changed; saving again saves over theirs.
import { error, fail } from '@sveltejs/kit';
import type { EntryVersion } from '#lib/api/levels.ts';
import { fromForm, here } from '#lib/entries/fields.ts';
import { kbOf } from '#lib/server/clients.ts';
import { entryOf, formFields, linkedOf, placeAndNames } from '#lib/server/entries.ts';
import {
	NOT_ALLOWED,
	NOT_FOUND,
	attempt,
	back,
	findPlace,
	got,
	textOf
} from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const kb = kbOf(locals);
	const entry = await entryOf(kb, params.entry_id);
	if (!entry.may_write) error(403, NOT_ALLOWED);
	const { place, names } = await placeAndNames(kb, entry.space);
	return { entry, place, names, fields: formFields(here(entry.type.fields, place.kind)) };
};

export const actions: Actions = {
	default: async ({ locals, params, request }) => {
		const kb = kbOf(locals);
		const shown = await entryOf(kb, params.entry_id);
		const place = await findPlace(kb, shown.space);
		const form = await request.formData();
		const fields = here(shown.type.fields, place.kind);
		const title = textOf(form, 'title');
		const typed = fromForm(form, fields);
		const version = textOf(form, 'version');
		if (!/^\d{1,9}$/.test(version)) error(404, NOT_FOUND);
		const answer = await attempt(
			kb.PUT('/v1/entries/{entry_id}', {
				params: { path: { entry_id: shown.id } },
				body: { version: Number(version), title, values: typed }
			})
		);
		if (answer.ok) back(`/entries/${shown.id}`, 'saved');
		// The form again, as the person left it; saving it now saves over what is there now.
		const kept = {
			title,
			typed,
			linked: await linkedOf(kb, fields, typed),
			version: shown.version
		};
		if (answer.refused.code === 'changed') {
			const { versions } = await got<{ versions: EntryVersion[] }>(
				kb.GET('/v1/entries/{entry_id}/history', { params: { path: { entry_id: shown.id } } })
			);
			const theirs = versions.filter((v) => v.version > Number(version));
			return fail(409, { ...answer.refused, ...kept, theirs });
		}
		if (answer.status !== 422) error(answer.status, answer.refused.error);
		return fail(422, { ...answer.refused, ...kept });
	}
};
