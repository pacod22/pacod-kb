// The space every page under /kb/spaces/<id> is about, as the person sees it. A shared space has
// no members, no one who left it, and no AI agents of a person's: those pages lead to its
// overview. Its settings are its policy alone.
import { redirect } from '@sveltejs/kit';
import { at } from '#lib/paths.ts';
import { kbOf } from '#lib/server/clients.ts';
import { findPlace } from '#lib/server/levels.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, params, route }) => {
	const place = await findPlace(kbOf(locals), params.space_id);
	if (place.kind === 'shared' && /\/(members|leavers|agents)(\/|$)/.test(route.id))
		redirect(303, at(`/spaces/${place.id}`));
	return { place };
};
