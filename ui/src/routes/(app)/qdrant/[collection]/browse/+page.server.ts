// The browse view's own address (web/routers/qdrant.py browse_points), which htmx asked: who
// opens it goes to the collection's page, which shows it, with the same query.
import { redirect } from '@sveltejs/kit';
import { at } from '#lib/paths.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url }) => {
	redirect(303, `${at(`/qdrant/${encodeURIComponent(params.collection)}`)}${url.search}`);
};
