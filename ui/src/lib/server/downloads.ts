/**
 * A file from kb-api (or the pipeline: `service`), passed on as a download: never shown in the
 * browser, where a page someone added would run as a page of the UI. A refusal ends with an error
 * page.
 */
import { error } from '@sveltejs/kit';
import { problemText } from '#lib/problem.ts';

export function passOn(
	{
		data,
		error: e,
		response
	}: {
		data?: ReadableStream | null;
		error?: unknown;
		response: Response;
	},
	service = 'kb-api'
): Response {
	if (!response.ok || !data)
		error(response.status || 502, problemText(e, response.status, service));
	const given = response.headers.get('content-disposition') ?? '';
	return new Response(data, {
		headers: {
			'content-type': 'application/octet-stream',
			'content-disposition': given.toLowerCase().startsWith('attachment') ? given : 'attachment',
			'x-content-type-options': 'nosniff'
		}
	});
}
