// A collection's points (qdrant/collection.html's Browse tab, _browse.html, web/routers/qdrant.py
// browse_points), one deleted (delete_point) or a document's or the superseded ones (bulk_delete).
// `?tab=search` (the Python UI's address of the Search tab) goes to the search's page.
import { lastText } from '#lib/levels/publishing.ts';
import { browsePage, deletePoint, deletePoints, tabOf } from '#lib/server/qdrant.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) => {
	tabOf(url, params.collection);
	return browsePage(locals, params.collection, url);
};

export const actions = {
	deletePoint: async ({ locals, params, request }) =>
		deletePoint(locals, params.collection, lastText(await request.formData(), 'point')),
	deletePoints: async ({ locals, params, request }) =>
		deletePoints(locals, params.collection, await request.formData())
} satisfies Actions;
