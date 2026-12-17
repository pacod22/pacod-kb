// A list of entries: what it asks kb-api for, its links, and how the views other than a table
// arrange it (web/routers/entries.py: _list, _link, _board, _letters).
import type { EntryField } from '#lib/api/levels.ts';

/** Entries on a page of a table or of cards. */
export const PER_PAGE = 50;
/** A board, a month or a glossary has no pages; what is beyond this is not there. */
export const MOST = 500;

type Kept = string | number | null | undefined;

/** The list as `params` say, but for `changes`; blank and null ones left out. */
export function linkTo(path: string, params: Record<string, Kept>) {
	return (changes: Record<string, Kept> = {}): string => {
		const kept = Object.entries({ ...params, ...changes })
			.filter(([, v]) => v !== '' && v !== null && v !== undefined)
			.map(([k, v]) => [k, String(v)]);
		return `${path}?${new URLSearchParams(kept)}`;
	};
}

/** The entries by the choice they hold; last those with one that is no longer offered, and those
 * without any. */
export function board<T extends { values: Record<string, unknown> }>(
	entries: T[],
	by: EntryField
): [string, T[]][] {
	const columns = new Map<string, T[]>(by.choices.map((choice) => [choice, []]));
	for (const entry of entries) {
		const held = entry.values[by.key];
		const key = held === undefined || held === null ? '' : String(held);
		columns.set(key, [...(columns.get(key) ?? []), entry]);
	}
	const blank = columns.get('');
	columns.delete('');
	return [...columns, ...(blank?.length ? [['', blank] as [string, T[]]] : [])];
}

/** The entries by the letter they begin with; those that begin with none come first. */
export function letters<T extends { title: string }>(entries: T[]): [string, T[]][] {
	const found = new Map<string, T[]>();
	for (const entry of entries) {
		const first = [...entry.title][0] ?? '';
		const letter = [...first.toUpperCase().normalize('NFD')][0] ?? '';
		const key = /^\p{L}$/u.test(letter) ? letter : '#';
		found.set(key, [...(found.get(key) ?? []), entry]);
	}
	const rank = (letter: string) => (letter === '#' ? 0 : 1);
	return [...found].sort(([a], [b]) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0));
}
