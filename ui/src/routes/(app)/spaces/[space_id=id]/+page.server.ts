// A space: what is in it, by the types of entries, and what changed last.
import type { EntryList, EntryType } from '#lib/api/levels.ts';
import { kbOf } from '#lib/server/clients.ts';
import { got, mustRead } from '#lib/server/levels.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent }) => {
	mustRead((await parent()).place);
	const kb = kbOf(locals);
	const space = { path: { space_id: params.space_id } };
	const [{ types }, { entries }] = await Promise.all([
		got<{ types: EntryType[] }>(kb.GET('/v1/spaces/{space_id}/types', { params: space })),
		got<EntryList>(
			kb.GET('/v1/spaces/{space_id}/entries', {
				params: { ...space, query: { sort: '-changed', count: 8 } }
			})
		)
	]);
	return { types, latest: entries };
};
