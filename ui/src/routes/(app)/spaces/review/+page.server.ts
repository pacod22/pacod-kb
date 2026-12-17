// Review (web/routers/sharing.py review): the proposals that wait for the person, what became of
// those they made, and the entries with news on the web pages they lead to.
import type { ProposalList, WatchedList } from '#lib/api/levels.ts';
import { kbOf } from '#lib/server/clients.ts';
import { spaceNames } from '#lib/server/entries.ts';
import { got } from '#lib/server/levels.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const kb = kbOf(locals);
	const [found, watched, names] = await Promise.all([
		got<ProposalList>(kb.GET('/v1/proposals')),
		got<WatchedList>(kb.GET('/v1/watched')),
		spaceNames(kb)
	]);
	return { ...found, news: watched.entries, names };
};
