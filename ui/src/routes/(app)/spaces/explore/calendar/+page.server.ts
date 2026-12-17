// Explore, what is when: the entries of every type in a month, everywhere or in one space
// (web/routers/explore.py calendar). The month and the day it is today are the server's (UTC), so
// that the page and the links agree.
import type { CalendarFound } from '#lib/api/levels.ts';
import {
	beside,
	dayOf,
	fromIso,
	goingOn,
	grid,
	iso,
	keyOf,
	monthOf,
	nameOf,
	weeks,
	type Dated
} from '#lib/entries/days.ts';
import { placeName, placesOf } from '#lib/levels/places.ts';
import { kbOf } from '#lib/server/clients.ts';
import { got, treeOf } from '#lib/server/levels.ts';
import type { PageServerLoad } from './$types';

type Found = CalendarFound['entries'][number];

export const load: PageServerLoad = async ({ locals, url }) => {
	const kb = kbOf(locals);
	const month = url.searchParams.get('month') ?? '';
	let space = url.searchParams.get('space') ?? '';
	const known = placesOf(await treeOf(kb)).filter((p) => p.readable);
	if (!known.some((p) => p.id === space)) space = '';
	const now = new Date();
	const today = dayOf(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
	const shown = monthOf(month, today);
	const [first, last] = grid(shown);
	const found = await got<CalendarFound>(
		kb.GET('/v1/calendar', { params: { query: { first: iso(first), last: iso(last), space } } })
	);
	const dated = found.entries.flatMap((e): Dated<Found>[] => {
		const [begins, ends] = [fromIso(e.first), fromIso(e.last)];
		return begins === null || ends === null ? [] : [[e, begins, ends]];
	});
	return {
		places: known.map((p) => ({ id: p.id, name: placeName(p) })),
		space,
		month,
		name: nameOf(shown),
		weeks: weeks(shown, dated, today),
		goingOn: goingOn(shown, dated),
		before: keyOf(beside(shown, -1)),
		after: keyOf(beside(shown, 1)),
		nothing: !found.entries.length
	};
};
