// A document's file, passed on from kb-api: `original` (as it was added) or `markdown` (as it was
// read). Always a download, never shown in the browser: a page someone added would run as a page
// of the UI.
import { error } from '@sveltejs/kit';
import { problemText } from '#lib/problem.ts';
import { kbOf } from '#lib/server/clients.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	const {
		data,
		error: e,
		response
	} = await kbOf(locals).GET('/v1/documents/{document_id}/{kind}', {
		params: { path: { document_id: params.document_id, kind: params.kind } },
		parseAs: 'stream'
	});
	if (!response.ok || !data)
		error(response.status || 502, problemText(e, response.status, 'kb-api'));
	const given = response.headers.get('content-disposition') ?? '';
	return new Response(data, {
		headers: {
			'content-type': 'application/octet-stream',
			'content-disposition': given.toLowerCase().startsWith('attachment') ? given : 'attachment',
			'x-content-type-options': 'nosniff'
		}
	});
};
