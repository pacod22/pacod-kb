// What a link field can lead to, for the words typed so far (web/routers/entries.py choices):
// entries in every space the person may read. `to`: the types' keys it may lead to.
import { json } from '@sveltejs/kit';
import type { EntryBrief } from '#lib/api/levels.ts';
import { kbOf } from '#lib/server/clients.ts';
import { got } from '#lib/server/levels.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
	const q = url.searchParams.get('q') ?? '';
	if (!q.trim()) return json([]);
	const { entries } = await got<{ entries: EntryBrief[] }>(
		kbOf(locals).GET('/v1/entries', {
			params: {
				query: {
					q: [...q].slice(0, 4000).join(''),
					to: url.searchParams.get('to') ?? '',
					count: 8
				}
			}
		})
	);
	return json(entries);
};
