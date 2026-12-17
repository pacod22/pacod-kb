// The space as one file, to keep (web/routers/exporting.py export). Always a download.
import { fileName } from '#lib/levels/space-file.ts';
import { kbOf } from '#lib/server/clients.ts';
import { got } from '#lib/server/levels.ts';
import { definableAt } from '#lib/server/types.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	const kb = kbOf(locals);
	const place = await definableAt(kb, params.space_id);
	const file = await got<unknown>(
		kb.GET('/v1/spaces/{space_id}/export', { params: { path: { space_id: place.id } } })
	);
	return new Response(JSON.stringify(file, null, 1), {
		headers: {
			'content-type': 'application/json',
			'content-disposition': `attachment; filename="${fileName(place.title, new Date())}"`,
			'cache-control': 'no-store',
			'x-content-type-options': 'nosniff'
		}
	});
};
