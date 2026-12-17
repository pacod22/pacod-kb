// The space every page under /kb/spaces/<id> is about, as the person sees it.
import { kbOf } from '#lib/server/clients.ts';
import { findPlace } from '#lib/server/levels.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, params }) => {
	return { place: await findPlace(kbOf(locals), params.space_id) };
};
