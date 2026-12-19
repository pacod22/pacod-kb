// A collection's Manage tab (qdrant/collection.html, web/routers/qdrant.py collection_detail with
// tab=manage): its aliases (from the header) and snapshots; a rename (rename_collection), a new
// snapshot (create_snapshot), a snapshot deleted (delete_snapshot), the collection restored from a
// snapshot's file (restore_snapshot: its form passed on as it arrives, the first hook letting this
// action alone past UPLOAD_MOST), the collection deleted (delete_collection). The rename and the
// delete leave this collection's pages: they redirect.
import {
	createSnapshot,
	deleteHere,
	deleteSnapshot,
	managePage,
	renameCollection,
	restoreSnapshot
} from '#lib/server/qdrant.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) =>
	managePage(locals, params.collection, url);

export const actions = {
	rename: async ({ locals, params, request }) =>
		renameCollection(locals, params.collection, await request.formData()),
	delete: ({ locals, params }) => deleteHere(locals, params.collection),
	snapshot: ({ locals, params }) => createSnapshot(locals, params.collection),
	deleteSnapshot: async ({ locals, params, request }) =>
		deleteSnapshot(locals, params.collection, await request.formData()),
	restore: ({ locals, params, request }) => restoreSnapshot(locals, params.collection, request)
} satisfies Actions;
