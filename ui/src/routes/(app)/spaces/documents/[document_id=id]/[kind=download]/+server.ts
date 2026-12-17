// A document's file, passed on from kb-api: `original` (as it was added) or `markdown` (as it was
// read). Always a download (#lib/server/downloads.ts).
import { kbOf } from '#lib/server/clients.ts';
import { passOn } from '#lib/server/downloads.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) =>
	passOn(
		await kbOf(locals).GET('/v1/documents/{document_id}/{kind}', {
			params: { path: { document_id: params.document_id, kind: params.kind } },
			parseAs: 'stream'
		})
	);
