// kb's Qdrant collections (web/routers/qdrant.py list_collections, create_collection, and
// delete_collection from the list): through the pipeline's /qdrant/collections.
import { collectionsPage, createCollection, deleteCollection } from '#lib/server/qdrant.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => collectionsPage(locals, url);

export const actions = {
	create: async ({ locals, request }) => createCollection(locals, await request.formData()),
	delete: async ({ locals, request }) => deleteCollection(locals, await request.formData())
} satisfies Actions;
