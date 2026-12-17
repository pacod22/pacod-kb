// An entry's saves, the newest first, with what each changed (web/routers/entries.py history):
// asked for when its page opens them.
import { json } from '@sveltejs/kit';
import type { EntryVersion } from '#lib/api/levels.ts';
import { kbOf } from '#lib/server/clients.ts';
import { got } from '#lib/server/levels.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	const { versions } = await got<{ versions: EntryVersion[] }>(
		kbOf(locals).GET('/v1/entries/{entry_id}/history', {
			params: { path: { entry_id: params.entry_id } }
		})
	);
	return json(versions);
};
