// A collection's semantic search (the Search tab, _search_results.html, web/routers/qdrant.py
// search): the pipeline's search of this collection. One action, and no other: the gate takes any
// POST to this page for a viewer's read (gates.ts READ_ONLY_POSTS).
import { searchCollection } from '#lib/server/qdrant.ts';
import type { Actions } from './$types';

export const actions = {
	default: async ({ locals, params, request }) =>
		searchCollection(locals, params.collection, await request.formData())
} satisfies Actions;
