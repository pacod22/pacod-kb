// Explore, how much is where: each space the person may read with what it holds, by organisation
// (web/routers/explore.py overview).
import type { Overview } from '#lib/api/levels.ts';
import { mapOf } from '#lib/levels/explore.ts';
import { placesOf } from '#lib/levels/places.ts';
import { kbOf } from '#lib/server/clients.ts';
import { got, treeOf } from '#lib/server/levels.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const kb = kbOf(locals);
	const places = placesOf(await treeOf(kb));
	const organisations = mapOf(places, await got<Overview>(kb.GET('/v1/overview')));
	const spaces = organisations.flatMap((o) => o.spaces);
	return {
		organisations,
		used: spaces.map((s) => s.kind),
		published: spaces.some((s) => s.parts.some((p) => p.published))
	};
};
