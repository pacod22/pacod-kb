// The space every page under /kb/spaces/<id> is about, as the person sees it. A shared space has
// its documents alone, and the addresses Ingest posts its files and pages to: its other pages lead
// to its documents.
import { redirect } from '@sveltejs/kit';
import { at } from '#lib/paths.ts';
import { kbOf } from '#lib/server/clients.ts';
import { findPlace } from '#lib/server/levels.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, params, route }) => {
	const place = await findPlace(kbOf(locals), params.space_id);
	if (place.kind === 'shared' && !/\/(documents|files|pages)$/.test(route.id))
		redirect(303, at(`/spaces/${place.id}/documents`));
	return { place };
};
