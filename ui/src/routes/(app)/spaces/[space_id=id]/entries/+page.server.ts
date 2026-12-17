// A type's entries in a space: a table, cards, a board, a month, a timeline or a glossary, found
// by words and filtered by fields (web/routers/entries.py entries, erase_many, move). The views
// are arranged on the page (#lib/entries/views.ts, #lib/entries/days.ts); the day it is today
// comes from here, so that the server and the browser draw the same month.
import { error, fail, redirect } from '@sveltejs/kit';
import type { EntryList, ErasedMany, View } from '#lib/api/levels.ts';
import { dayOf, grid, iso, keyOf, monthOf } from '#lib/entries/days.ts';
import { columns, columnsBy, here, starts, views } from '#lib/entries/fields.ts';
import { MOST, PER_PAGE } from '#lib/entries/views.ts';
import { isId } from '#lib/levels/ids.ts';
import { at } from '#lib/paths.ts';
import { kbOf } from '#lib/server/clients.ts';
import { entryOf, typeOf } from '#lib/server/entries.ts';
import {
	NOT_FOUND,
	attempt,
	back,
	findPlace,
	got,
	idOf,
	mustRead,
	textOf
} from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

/** At most as many letters as kb-api takes, cut between letters. */
const words = (q: string) => [...q].slice(0, 4000).join('');

/** The list's own query, as the page's links keep it: neither a form action's name nor `done`. */
function kept(url: URL): URLSearchParams {
	return new URLSearchParams(
		[...url.searchParams].filter(([k, v]) => v && k !== 'done' && !k.startsWith('/'))
	);
}

export const load: PageServerLoad = async ({ locals, params, parent, url }) => {
	const place = mustRead((await parent()).place);
	const kb = kbOf(locals);
	const query = url.searchParams;
	const of = await typeOf(kb, params.space_id, query.get('type'));
	const fields = here(of.fields, place.kind);
	const known = new Map(fields.map((f) => [f.key, f]));
	const asked: Record<string, string> = {};
	for (const [name, value] of query)
		if (name.startsWith('f.') && value && known.has(name.slice(2))) asked[name.slice(2)] = value;
	const possible = views(of, place.kind);
	const wanted = query.get('view') as View;
	const view =
		possible.includes(wanted) && wanted !== 'graph' ? wanted : possible.find((v) => v !== 'graph')!;
	const sort = query.get('sort') ?? 'title';
	const q = query.get('q') ?? '';
	const month = query.get('month') ?? '';
	let page = Math.max(1, Math.min(Number.parseInt(query.get('at') ?? '', 10) || 1, 10_000));
	const now = new Date();
	const today = dayOf(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
	const shown = monthOf(month, today);

	const listing: Record<string, string | number> = { sort, start: 0, count: MOST };
	if (view === 'table' || view === 'cards') {
		Object.assign(listing, { start: (page - 1) * PER_PAGE, count: PER_PAGE });
	} else if (view === 'calendar') {
		const [first, last] = grid(shown);
		Object.assign(listing, { first: iso(first), last: iso(last) });
	} else if (view === 'glossary') {
		listing.sort = 'title';
	} else if (view === 'timeline') {
		// The latest are the ones to see, when there are too many.
		listing.sort = `-${starts(of, place.kind)}`;
	}
	const where = Object.entries(asked).map(([key, value]) => `${key}:${value}`);
	const find = () =>
		got<EntryList>(
			kb.GET('/v1/spaces/{space_id}/entries', {
				params: {
					path: { space_id: params.space_id },
					query: { type: of.id, q: words(q), where, ...listing }
				}
			})
		);
	let found = await find();
	const last = Math.max(1, Math.ceil(found.total / PER_PAGE));
	if ((view === 'table' || view === 'cards') && !found.entries.length && page > last) {
		// A page that is no more, its entries erased: the last one there is.
		page = last;
		listing.start = (page - 1) * PER_PAGE;
		found = await find();
	}
	return {
		of,
		columns: columns(of, place.kind),
		filters: fields.filter((f) => f.kind === 'choice' || f.kind === 'yes_no'),
		asked,
		// The tags filtered by: they are not among the filters, so they are said, to be taken away.
		tagged: Object.entries(asked)
			.filter(([key]) => known.get(key)!.kind === 'tags')
			.map(([key, tag]) => ({ field: known.get(key)!, tag })),
		entries: found.entries,
		total: found.total,
		at: page,
		pages: view === 'table' || view === 'cards' ? Math.ceil(found.total / PER_PAGE) : 1,
		q,
		view,
		views: possible,
		sort,
		month,
		shown: keyOf(shown),
		today
	};
};

export const actions: Actions = {
	/** The entries chosen in the list, erased; back to the list as it was. */
	erase: async ({ locals, params, request, url }) => {
		const form = await request.formData();
		const chosen = [...new Set(form.getAll('entry').map(String))];
		if (!chosen.every(isId)) error(404, NOT_FOUND);
		if (!chosen.length) return fail(422, { error: 'Choose the entries to erase.', fields: {} });
		const answer = await attempt<ErasedMany>(
			kbOf(locals).POST('/v1/spaces/{space_id}/entries/erase', {
				params: { path: { space_id: params.space_id } },
				body: { entries: chosen }
			})
		);
		if (!answer.ok) return fail(answer.status, answer.refused);
		const { erased, refused } = answer.data;
		if (refused.length) {
			const some = (n: number) => (n === 1 ? 'One entry' : `${n} entries`);
			const why = new Map<string, number>();
			for (const one of refused) why.set(one.message, (why.get(one.message) ?? 0) + 1);
			const lines = [`${some(erased.length)} erased.`];
			for (const [message, n] of why) lines.push(`${some(n)} not: ${message}`);
			return fail(409, { error: lines.join('\n'), fields: {} });
		}
		back(
			`/${params.space_id}/entries?${kept(url)}`,
			chosen.length === 1 ? 'erased' : 'erased-many'
		);
	},

	/** A card of a board put into another column: one field given another value. */
	move: async ({ locals, params, request, url }) => {
		const form = await request.formData();
		const kb = kbOf(locals);
		const shown = await entryOf(kb, idOf(form, 'entry'));
		const place = mustRead(await findPlace(kb, params.space_id));
		const by = columnsBy(shown.type, place.kind);
		if (shown.space !== place.id || !by) error(404, NOT_FOUND);
		const answer = await attempt(
			kb.PUT('/v1/entries/{entry_id}', {
				params: { path: { entry_id: shown.id } },
				body: {
					version: shown.version,
					title: shown.title,
					values: { [by.key]: textOf(form, 'to') }
				}
			}),
			{ everything: true }
		);
		if (!answer.ok) {
			// Another field may be what is wrong: one that must be filled in since a while.
			const labels = new Map(shown.type.fields.map((f) => [f.key, f.label]));
			const wrong = Object.entries(answer.refused.fields).map(
				([key, what]) => `${labels.get(key) ?? key}: ${what}`
			);
			return fail(answer.status, { error: wrong.join(' ') || answer.refused.error, fields: {} });
		}
		redirect(303, at(`/spaces/${params.space_id}/entries?${kept(url)}`));
	}
};
