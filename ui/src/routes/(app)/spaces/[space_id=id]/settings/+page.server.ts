// A space's name, and its end: an organisation's for pacod-id's administrators, a workspace's for
// its organisation's curators (web/routers/spaces.py settings, rename, remove). And its policy,
// its curators' (a shared space's: kb's administrators'): all a shared space's settings are.
import { error, fail } from '@sveltejs/kit';
import { sameName } from '#lib/levels/places.ts';
import { kbOf } from '#lib/server/clients.ts';
import { NOT_ALLOWED, attempt, back, findPlace, textOf } from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	if (!(await parent()).place.hasSettings) error(403, NOT_ALLOWED);
};

export const actions: Actions = {
	rename: async ({ locals, params, request }) => {
		const answer = await attempt(
			kbOf(locals).PATCH('/v1/spaces/{space_id}', {
				params: { path: { space_id: params.space_id } },
				body: { name: textOf(await request.formData(), 'name') }
			})
		);
		if (!answer.ok) return fail(answer.status, answer.refused);
		back(`/${params.space_id}/settings`, 'renamed');
	},

	/** Each switch as ticked: a form sends a box that is not ticked as nothing. */
	policy: async ({ locals, params, request }) => {
		const form = await request.formData();
		const ticked = (name: string) => form.getAll(name).includes('true');
		const answer = await attempt(
			kbOf(locals).PATCH('/v1/spaces/{space_id}/policy', {
				params: { path: { space_id: params.space_id } },
				body: {
					keep_history: ticked('keep_history'),
					advanced: ticked('advanced'),
					reading_options: ticked('reading_options')
				}
			})
		);
		if (!answer.ok) return fail(answer.status, answer.refused);
		back(`/${params.space_id}/settings`, 'policy');
	},

	/** `name`: typed again, so that nothing is removed by a slip. */
	remove: async ({ locals, params, request }) => {
		const kb = kbOf(locals);
		const place = await findPlace(kb, params.space_id);
		if (!sameName(textOf(await request.formData(), 'name'), place.space.name))
			return fail(422, { error: 'That is not its name. Nothing was removed.', fields: {} });
		const answer = await attempt(
			kb.DELETE('/v1/spaces/{space_id}', { params: { path: { space_id: params.space_id } } })
		);
		if (!answer.ok) {
			if (answer.status !== 409) error(answer.status, answer.refused.error);
			return fail(answer.status, answer.refused);
		}
		back('', 'removed');
	}
};
