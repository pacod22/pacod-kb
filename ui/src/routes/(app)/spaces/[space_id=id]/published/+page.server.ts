// What AI agents may read of a space: its publications (web/routers/publishing.py `published`).
import type { PublicationList } from '#lib/api/levels.ts';
import { kbOf } from '#lib/server/clients.ts';
import { got } from '#lib/server/levels.ts';
import { namesOf, publishing, typesOf } from '#lib/server/publishing.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const place = publishing((await parent()).place);
	const kb = kbOf(locals);
	const [found, types] = await Promise.all([
		got<PublicationList>(
			kb.GET('/v1/spaces/{space_id}/publications', { params: { path: { space_id: place.id } } })
		),
		typesOf(kb, place)
	]);
	return { ...found, names: namesOf(types) };
};
