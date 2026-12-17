// The views' arrangements, as web/routers/entries.py's _board and _letters made them.
import { expect, it } from 'vitest';
import type { EntryField } from '#lib/api/levels.ts';
import { board, letters, linkTo } from './views.ts';

const by = { key: 'st', kind: 'choice', choices: ['x', 'y'] } as EntryField;
const entry = (title: string, st?: string) => ({ title, values: st === undefined ? {} : { st } });
const titles = (found: [string, { title: string }[]][]) =>
	found.map(([k, es]) => [k, es.map((e) => e.title)]);

it('a board: the choices in their order, then one no longer offered, then those with none', () => {
	expect(
		titles(
			board([entry('1', 'y'), entry('2'), entry('3', 'old'), entry('4', 'x'), entry('5', 'y')], by)
		)
	).toEqual([
		['x', ['4']],
		['y', ['1', '5']],
		['old', ['3']],
		['', ['2']]
	]);
	expect(titles(board([entry('1', 'y')], by))).toEqual([
		['x', []],
		['y', ['1']]
	]);
});

it('a glossary: by the first letter, its accent left out; the others first', () => {
	const found = letters(
		['élan', 'Zebra', '1st', 'apple', 'ß', '', 'Émile', 'Ärger', '_x'].map((t) => entry(t))
	);
	expect(titles(found)).toEqual([
		['#', ['1st', '', '_x']],
		['A', ['apple', 'Ärger']],
		['E', ['élan', 'Émile']],
		['S', ['ß']],
		['Z', ['Zebra']]
	]);
});

it('a list’s links keep its query, but for what changes', () => {
	const link = linkTo('/kb/spaces/spc_a/entries', {
		type: 'typ_b',
		q: '',
		view: 'table',
		sort: 'title',
		month: '',
		'f.st': 'x y'
	});
	expect(link()).toBe('/kb/spaces/spc_a/entries?type=typ_b&view=table&sort=title&f.st=x+y');
	expect(link({ at: 2 })).toBe(
		'/kb/spaces/spc_a/entries?type=typ_b&view=table&sort=title&f.st=x+y&at=2'
	);
	expect(link({ 'f.st': null, view: 'board', at: null })).toBe(
		'/kb/spaces/spc_a/entries?type=typ_b&view=board&sort=title'
	);
});
