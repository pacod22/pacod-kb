// web/entry_fields.py's port; what each case expects is what the Python functions answer.
import { describe, expect, it } from 'vitest';
import type { EntryField, EntryType, FieldKind } from '#lib/api/levels.ts';
import { iso } from './days.ts';
import {
	columns,
	columnsBy,
	fromForm,
	grouped,
	here,
	holds,
	lasts,
	mainText,
	site,
	span,
	starts,
	truncate,
	views
} from './fields.ts';

function field(key: string, kind: FieldKind, more: Partial<EntryField> = {}): EntryField {
	return {
		key,
		label: key.toUpperCase(),
		kind,
		required: false,
		shown_to: 'agents',
		in_lists: false,
		hidden: false,
		hint: '',
		long: false,
		choices: [],
		to: [],
		watched: false,
		...more
	};
}

const FIELDS = [
	field('a', 'text'),
	field('note', 'text', { long: true }),
	field('mine', 'text', { shown_to: 'owner' }),
	field('gone', 'text', { hidden: true }),
	field('st', 'choice', { choices: ['x', 'y'] }),
	field('ph', 'choice', { choices: ['p'] }),
	field('asked', 'date'),
	field('from', 'date'),
	field('to', 'date'),
	field('doc', 'file'),
	field('n', 'number')
];

function type(more: Partial<EntryType> = {}): EntryType {
	return {
		id: 'typ_x',
		key: 'x',
		space: null,
		retired: false,
		version: 1,
		name: 'X',
		plural: 'Xs',
		about: '',
		icon: 'tag',
		people: false,
		title_label: 'Title',
		fields: FIELDS,
		views: ['graph'],
		board_by: 'ph',
		starts: 'from',
		ends: 'to',
		...more
	};
}

const keys = (fields: EntryField[]) => fields.map((f) => f.key);

describe('the fields', () => {
	it('of an entry where it is', () => {
		expect(keys(here(FIELDS, 'workspace'))).toEqual([
			'a',
			'note',
			'st',
			'ph',
			'asked',
			'from',
			'to',
			'doc',
			'n'
		]);
		expect(keys(here(FIELDS, 'private'))).toContain('mine');
	});

	it('of a list', () => {
		expect(keys(columns(type(), 'workspace'))).toEqual(['a', 'st', 'ph', 'asked']);
		const named = type({ fields: [field('a', 'text'), field('n', 'number', { in_lists: true })] });
		expect(keys(columns(named, 'workspace'))).toEqual(['n']);
	});

	it('that views go by', () => {
		expect(columnsBy(type(), 'workspace')?.key).toBe('ph');
		expect(columnsBy(type({ board_by: '' }), 'workspace')?.key).toBe('st');
		expect(columnsBy(type({ fields: [field('a', 'text')] }), 'workspace')).toBeNull();
		expect(mainText(type(), 'workspace')?.key).toBe('note');
		expect(
			mainText(type({ fields: [field('a', 'text'), field('b', 'text')] }), 'workspace')?.key
		).toBe('a');
		expect(mainText(type({ fields: [] }), 'workspace')).toBeNull();
		expect(starts(type(), 'workspace')).toBe('from');
		expect(starts(type({ starts: '' }), 'workspace')).toBe('asked');
		expect(starts(type({ starts: '', ends: 'asked' }), 'workspace')).toBe('from');
		expect([lasts(type(), 'workspace'), lasts(type({ ends: '' }), 'workspace')]).toEqual([
			true,
			false
		]);
	});
});

describe('the views of a type', () => {
	it('are those it can have, in its order; a table when it would have none to list', () => {
		expect(views(type(), 'workspace')).toEqual(['table', 'graph']);
		expect(views(type({ views: ['board', 'calendar', 'cards'] }), 'workspace')).toEqual([
			'board',
			'calendar',
			'cards'
		]);
		const plain = type({
			fields: [field('a', 'text')],
			views: ['board', 'calendar', 'timeline', 'graph']
		});
		expect(views(plain, 'workspace')).toEqual(['table', 'graph']);
	});
});

it('an entry’s days, as kb-api says them', () => {
	const said = (values: Record<string, unknown>) => {
		const found = span(type(), 'workspace', values);
		return found && found.map(iso);
	};
	expect(said({})).toBeNull();
	expect(said({ from: '2026-01-02' })).toEqual(['2026-01-02', '2026-01-02']);
	expect(said({ to: '2026-01-02' })).toBeNull();
	expect(said({ from: '2026-01-05', to: '2026-01-02' })).toEqual(['2026-01-05', '2026-01-05']);
	expect(said({ from: '2026-01-02', to: '2026-01-05' })).toEqual(['2026-01-02', '2026-01-05']);
});

it('a form read into values, for the fields that were in it', () => {
	const form = new FormData();
	for (const [name, value] of [
		['f.a', 'x'],
		['f.a', 'last'],
		['f.st', 'y'],
		['f.yes', 'yes'],
		['f.no', 'no'],
		['f.odd', 'maybe'],
		['f.lnk', ''],
		['f.lnk', 'ent_1'],
		['f.lnk', 'ent_2'],
		['f.m.amount', '12.5'],
		['f.m.currency', 'EUR'],
		['f.doc', 'z']
	])
		form.append(name, value);
	const fields = [
		field('a', 'text'),
		field('st', 'choice', { choices: ['x', 'y'] }),
		field('yes', 'yes_no'),
		field('no', 'yes_no'),
		field('odd', 'yes_no'),
		field('lnk', 'link'),
		field('m', 'money'),
		field('doc', 'file'),
		field('absent', 'text'),
		field('m2', 'money')
	];
	expect(fromForm(form, fields)).toEqual({
		a: 'last',
		st: 'y',
		yes: true,
		no: false,
		odd: null,
		lnk: ['ent_1', 'ent_2'],
		m: { amount: '12.5', currency: 'EUR' }
	});
});

it('numbers and sites', () => {
	expect(
		['1250000.5', '-1000', '0', 'x', '+12', '1234.', '.5', '12345678901234567890.123'].map(grouped)
	).toEqual([
		'1,250,000.5',
		'-1,000',
		'0',
		'x',
		'12',
		'1,234',
		'0.5',
		'12,345,678,901,234,567,890.123'
	]);
	expect(site('https://www.example.test:8080/a')).toBe('example.test');
	expect(site('https://[bad')).toBe('https://[bad');
	expect(site('http://WWW.Example.TEST/')).toBe('example.test');
	expect(site('mailto:a@b')).toBe('mailto:a@b');
	expect(site('foo')).toBe('foo');
});

it('text cut short as Jinja’s truncate cuts it', () => {
	expect(truncate('a'.repeat(95), 90)).toBe('a'.repeat(95));
	expect(truncate('a'.repeat(96), 90)).toBe(`${'a'.repeat(87)}...`);
	expect(truncate('word '.repeat(30), 90)).toBe(`${Array(17).fill('word').join(' ')}...`);
	expect(truncate('ünïcödé '.repeat(20), 90)).toBe(`${Array(10).fill('ünïcödé').join(' ')}...`);
	expect(truncate('one two three four five six seven', 10)).toBe('one...');
	expect(truncate('short', 90)).toBe('short');
});

it('what an entry holds', () => {
	const entry = { values: { a: '', n: '0' }, links: { lnk: [{}], none: [] } };
	expect(holds(field('a', 'text'), entry)).toBe(true);
	expect(holds(field('b', 'text'), entry)).toBe(false);
	expect(holds(field('lnk', 'link'), entry)).toBe(true);
	expect(holds(field('none', 'link'), entry)).toBe(false);
	expect(holds(field('gone', 'link'), entry)).toBe(false);
});
