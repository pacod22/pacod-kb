// What someone who left kept in their private space, as colleagues would see it, and copying some
// of it to a space of the organisation (web/routers/sharing.py leaver, recover). kb-api records
// who looked. Its own action, so that a refusal comes back to the form with what was ticked.
import { error, fail } from '@sveltejs/kit';
import type { LeaverDetail } from '#lib/api/levels.ts';
import { placesOf } from '#lib/levels/places.ts';
import { recoveryOf, targetsOf } from '#lib/levels/sharing.ts';
import { kbOf } from '#lib/server/clients.ts';
import { NOT_FOUND, attempt, back, got, treeOf } from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const kb = kbOf(locals);
	const left = await got<LeaverDetail>(
		kb.GET('/v1/leavers/{space_id}', { params: { path: { space_id: params.leaver_id } } })
	);
	const places = placesOf(await treeOf(kb));
	const place = places.find((p) => p.id === left.organisation);
	if (!place) error(404, NOT_FOUND);
	return {
		left,
		place,
		targets: targetsOf(places, place.id),
		// What the spaces it was copied to are called.
		titles: Object.fromEntries(places.map((p) => [p.id, p.title]))
	};
};

export const actions: Actions = {
	default: async ({ locals, params, request }) => {
		const body = recoveryOf(await request.formData());
		const done = await attempt(
			kbOf(locals).POST('/v1/leavers/{space_id}/recover', {
				params: { path: { space_id: params.leaver_id } },
				body
			})
		);
		if (!done.ok)
			return fail(done.status, { error: done.refused.error, to: body.space, chosen: body.ids });
		back(`/leavers/${params.leaver_id}`, 'recovered');
	}
};
