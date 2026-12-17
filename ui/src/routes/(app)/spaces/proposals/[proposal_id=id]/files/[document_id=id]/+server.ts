// A file that was proposed, for who decides on it to look at first (web/routers/sharing.py
// proposed_file): always a download, as a document's own (documents/[document_id]/[kind]).
import { kbOf } from '#lib/server/clients.ts';
import { passOn } from '#lib/server/downloads.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) =>
	passOn(
		await kbOf(locals).GET('/v1/proposals/{proposal_id}/files/{document_id}', {
			params: { path: { proposal_id: params.proposal_id, document_id: params.document_id } },
			parseAs: 'stream'
		})
	);
