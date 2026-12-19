// One point (qdrant/point.html, web/routers/qdrant.py point_detail), and its deletion
// (delete_point): an editor's, by the gate.
import { deletePointThenBack, pointPage } from '#lib/server/qdrant.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) =>
	pointPage(locals, params.collection, params.point_id);

export const actions = {
	delete: async ({ locals, params }) =>
		deletePointThenBack(locals, params.collection, params.point_id)
} satisfies Actions;
