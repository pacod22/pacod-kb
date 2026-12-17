// Search: everything the person may read, their spaces and (with a kb role) the shared projects;
// or one space (web/routers/spaces.py search).
import type { SearchAnswer } from '#lib/api/levels.ts';
import { shownHit } from '#lib/levels/found.ts';
import { placeName, placesOf } from '#lib/levels/places.ts';
import { kbOf } from '#lib/server/clients.ts';
import { treeOf } from '#lib/server/levels.ts';
import { error } from '@sveltejs/kit';
import { problemText } from '#lib/problem.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const kb = kbOf(locals);
	const q = url.searchParams.get('q') ?? '';
	const where = url.searchParams.get('where') ?? '';
	const places = placesOf(await treeOf(kb))
		.filter((p) => p.readable)
		.map((p) => ({ id: p.id, kind: p.kind, name: placeName(p) }));
	const asked = { q, where, places, results: null, entries: [], error: null };
	if (!q.trim()) return asked;
	const {
		data,
		error: e,
		response
	} = await kb.POST('/v1/search', {
		body: { query: q, top_k: 20, ...(where ? { spaces: [where], shared: false } : {}) }
	});
	if (!response.ok || !data) {
		const text = problemText(e, response.status, 'kb-api');
		// A space they may not search, or a query too long: said on the page.
		if (response.status === 404 || response.status === 422) return { ...asked, error: text };
		error(response.status || 502, text);
	}
	const answer = data as unknown as SearchAnswer;
	return {
		...asked,
		results: answer.results.map((hit) => ({ ...hit, ...shownHit(hit) })),
		entries: answer.entries
	};
};
