// Explore, what leads where: the entries with links, of a space, of a type, or around one entry
// (web/routers/explore.py links). `type` is a type's key; a space the person may not read is as
// good as none.
import { error } from '@sveltejs/kit';
import type { Graph, Overview } from '#lib/api/levels.ts';
import { graphOf, iconsOf, kindsOf } from '#lib/levels/explore.ts';
import { isId } from '#lib/levels/ids.ts';
import { placeName, placesOf } from '#lib/levels/places.ts';
import { kbOf } from '#lib/server/clients.ts';
import { entryOf } from '#lib/server/entries.ts';
import { NOT_FOUND, got, treeOf } from '#lib/server/levels.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const kb = kbOf(locals);
	const query = url.searchParams;
	let [space, type] = [query.get('space') ?? '', query.get('type') ?? ''];
	const entry = query.get('entry') ?? '';
	const known = new Map(
		placesOf(await treeOf(kb))
			.filter((p) => p.readable)
			.map((p) => [p.id, p])
	);
	let about = null;
	if (entry) {
		if (!isId(entry)) error(404, NOT_FOUND);
		const found = await entryOf(kb, entry);
		about = { id: found.id, title: found.title, icon: found.type.icon };
		[space, type] = ['', ''];
	}
	if (!known.has(space)) space = '';
	const found = await got<Graph>(
		kb.GET('/v1/graph', { params: { query: { space, type, entry } } })
	);
	const kinds = kindsOf(await got<Overview>(kb.GET('/v1/overview')));
	const graph = graphOf(found, known, about ? entry : '');
	return {
		places: [...known.values()].map((p) => ({ id: p.id, name: placeName(p) })),
		space,
		type,
		about,
		kinds,
		graph,
		used: graph.nodes.map((n) => n.level),
		icons: iconsOf(graph.nodes),
		alone: found.alone,
		leftOut: found.left_out
	};
};
