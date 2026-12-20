// All spaces: the organisations the person sees, what is in each, and what waits for them
// (web/routers/spaces.py all_spaces; the notices' "I have read this" was sharing.py's).
import { fail } from '@sveltejs/kit';
import type { Notice, Space } from '#lib/api/levels.ts';
import { placesOf, sharedPlacesOf, type Place } from '#lib/levels/places.ts';
import { kbOf } from '#lib/server/clients.ts';
import { attempt, back, got, idOf, textOf, treeOf } from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const kb = kbOf(locals);
	const [tree, { notices }, { entries: news }] = await Promise.all([
		treeOf(kb),
		got<{ notices: Notice[] }>(kb.GET('/v1/notices')),
		got<{ entries: unknown[] }>(kb.GET('/v1/watched'))
	]);
	const groups = new Map<string, Place[]>();
	const places = placesOf(tree);
	for (const place of places) {
		const group = groups.get(place.organisation.id) ?? [];
		group.push(place);
		groups.set(place.organisation.id, group);
	}
	return {
		organisations: [...groups.values()],
		// kb's shared projects, as spaces: for those with a role in the knowledge base.
		shared: sharedPlacesOf(tree),
		idAdmin: tree.id_admin,
		waiting: places.reduce((sum, p) => sum + p.space.waiting, 0),
		notices,
		news: news.length
	};
};

export const actions: Actions = {
	/** A workspace in the organisation `organisation`. */
	workspace: async ({ locals, request }) => {
		const form = await request.formData();
		const organisation = idOf(form, 'organisation');
		const answer = await attempt<Space>(
			kbOf(locals).POST('/v1/spaces/{space_id}/workspaces', {
				params: { path: { space_id: organisation } },
				body: { name: textOf(form, 'name') }
			})
		);
		if (!answer.ok) return fail(answer.status, answer.refused);
		back(`/${answer.data.id}/members`, 'workspace');
	},

	/** The person has read the notices up to `up_to`. */
	noticesRead: async ({ locals, request }) => {
		const upTo = Number.parseInt(textOf(await request.formData(), 'up_to'), 10);
		await got(
			kbOf(locals).DELETE('/v1/notices', {
				params: { query: { up_to: Number.isSafeInteger(upTo) ? upTo : 0 } }
			})
		);
		back('', '');
	}
};
