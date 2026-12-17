// web/routers/entry_types.py's form, ported: each expectation is what the Python functions made
// of the same form (_read, _do, _kept, _marked, _problems, and the rule _form opens fields by).
import { describe, expect, it } from 'vitest';
import type { EntryType } from '#lib/api/levels.ts';
import {
	FIELDS_MAX,
	apply,
	blankField,
	blankType,
	folded,
	iconOf,
	kept,
	marked,
	opened,
	problems,
	read,
	strip,
	viewOrder,
	type Draft
} from './types.ts';

function formOf(pairs: [string, string][]): FormData {
	const form = new FormData();
	for (const [name, value] of pairs) form.append(name, value);
	return form;
}

/** test_web_entries.py's _type(): a type with three fields, as its form sends it. */
const TYPE: [string, string][] = [
	['do', 'save'],
	['type_id', ''],
	['version', '0'],
	['name', 'Deal'],
	['plural', 'Deals'],
	['about', 'What we sell'],
	['icon', 'truck'],
	['title_label', 'Name'],
	['view', 'cards'],
	['views', 'table'],
	['views', 'cards'],
	['field.0.key', ''],
	['field.0.label', 'City'],
	['field.0.kind', 'text'],
	['field.0.shown_to', 'colleagues'],
	['field.0.hint', 'Where'],
	['field.0.required', '1'],
	['field.0.in_lists', '1'],
	['field.1.key', ''],
	['field.1.label', 'Terms'],
	['field.1.kind', 'choice'],
	['field.1.shown_to', 'agents'],
	['field.1.choices', '30 days\r\n\r\n 60 days '],
	['field.2.key', ''],
	['field.2.label', 'Contact'],
	['field.2.kind', 'link'],
	['field.2.shown_to', 'agents'],
	['field.2.to', 'suppliers']
];

/** What a form can be sent with besides: names twice, kinds that are none, odd spaces and lines. */
const ODD: [string, string][] = [
	['name', '\u001f Deal\u00a0'],
	['plural', '\ufeffDeals'],
	['name', 'Last'],
	['icon', '  '],
	['title_label', ''],
	['view', 'nonsense'],
	['views', 'glossary'],
	['views', 'graph'],
	['views', 'glossary'],
	['views', 'constructor'],
	['views', 'board'],
	['people', ''],
	['field.0.kind', 'bogus'],
	['field.0.label', ' A '],
	['field.0.long', '1'],
	['field.0.required', ''],
	['field.0.marks', 'board_by'],
	['field.0.open', '1'],
	['field.0.watched', '1'],
	['field.0.to', 'x'],
	['field.0.hidden', '1'],
	['field.1.kind', 'choice'],
	['field.1.label', 'B'],
	['field.1.choices', 'a\rb\u001cc\u2028d\u0085e\u000bf\ff\u001fg\n\n  h  \n\ufeffi\r\n'],
	['field.1.marks', 'starts'],
	['field.1.required', '1'],
	['field.2.kind', 'date'],
	['field.2.label', 'C'],
	['field.2.marks', 'ends'],
	['field.2.shown_to', ' '],
	['field.3.kind', 'yes_no'],
	['field.3.required', '1'],
	['field.4.kind', 'web'],
	['field.4.watched', '1'],
	['field.4.long', '1'],
	['field.6.kind', 'text'],
	['field.6.label', 'after a gap'],
	['field.5.label', 'no kind'],
	['field.0.kind', 'toString']
];

const labels = (of: Draft) => of.fields.map((f) => f.label);

describe('the form, read', () => {
	it('is the type, field by field', () => {
		expect(read(formOf(TYPE))).toEqual({
			name: 'Deal',
			plural: 'Deals',
			about: 'What we sell',
			icon: 'truck',
			title_label: 'Name',
			views: ['cards', 'table'],
			people: false,
			fields: [
				{
					key: '',
					label: 'City',
					kind: 'text',
					required: true,
					shown_to: 'colleagues',
					hidden: false,
					hint: 'Where',
					long: false,
					choices: [],
					to: [],
					in_lists: true,
					watched: false,
					marks: '',
					open: false
				},
				{
					key: '',
					label: 'Terms',
					kind: 'choice',
					required: false,
					shown_to: 'agents',
					hidden: false,
					hint: '',
					long: false,
					choices: ['30 days', '60 days'],
					to: [],
					in_lists: false,
					watched: false,
					marks: '',
					open: false
				},
				{
					key: '',
					label: 'Contact',
					kind: 'link',
					required: false,
					shown_to: 'agents',
					hidden: false,
					hint: '',
					long: false,
					choices: [],
					to: ['suppliers'],
					in_lists: false,
					watched: false,
					marks: '',
					open: false
				}
			]
		});
	});

	it('takes each name’s last value, and Python’s spaces and line ends', () => {
		expect(read(formOf(ODD))).toEqual({
			name: 'Last',
			plural: '\ufeffDeals',
			about: '',
			icon: 'tag',
			title_label: 'Title',
			views: ['glossary', 'graph', 'board'],
			people: true,
			fields: [
				{
					key: '',
					label: 'A',
					kind: 'text',
					required: true,
					shown_to: 'agents',
					hidden: true,
					hint: '',
					long: false,
					choices: [],
					to: [],
					in_lists: false,
					watched: false,
					marks: '',
					open: true
				},
				{
					key: '',
					label: 'B',
					kind: 'choice',
					required: true,
					shown_to: 'agents',
					hidden: false,
					hint: '',
					long: false,
					choices: ['a', 'b', 'c', 'd', 'e', 'f', 'f\u001fg', 'h', '\ufeffi'],
					to: [],
					in_lists: false,
					watched: false,
					marks: '',
					open: false
				},
				{
					key: '',
					label: 'C',
					kind: 'date',
					required: false,
					shown_to: 'agents',
					hidden: false,
					hint: '',
					long: false,
					choices: [],
					to: [],
					in_lists: false,
					watched: false,
					marks: 'ends',
					open: false
				},
				{
					key: '',
					label: '',
					kind: 'yes_no',
					required: false,
					shown_to: 'agents',
					hidden: false,
					hint: '',
					long: false,
					choices: [],
					to: [],
					in_lists: false,
					watched: false,
					marks: '',
					open: false
				},
				{
					key: '',
					label: '',
					kind: 'web',
					required: false,
					shown_to: 'agents',
					hidden: false,
					hint: '',
					long: false,
					choices: [],
					to: [],
					in_lists: false,
					watched: true,
					marks: '',
					open: false
				}
			]
		});
	});
});

describe('its buttons', () => {
	it.each([
		['add', ['City', 'Terms', 'Contact', '']],
		['up-1', ['Terms', 'City', 'Contact']],
		['down-1', ['City', 'Contact', 'Terms']],
		['drop-0', ['Terms', 'Contact']],
		['', ['City', 'Terms', 'Contact']],
		['up-0', ['City', 'Terms', 'Contact']],
		['down-2', ['City', 'Terms', 'Contact']],
		['drop-9', ['City', 'Terms', 'Contact']],
		['drop--1', ['City', 'Terms', 'Contact']],
		['drop-x', ['City', 'Terms', 'Contact']],
		['up-\u00b2', ['City', 'Terms', 'Contact']],
		['explode', ['City', 'Terms', 'Contact']],
		['add-0', ['City', 'Terms', 'Contact']],
		['up-01', ['Terms', 'City', 'Contact']],
		['drop-0-1', ['City', 'Terms', 'Contact']],
		['drop-\u0663', ['City', 'Terms', 'Contact']]
	] as [string, string[]][])('%j', (what, after) => {
		const of = read(formOf(TYPE));
		apply(of, what);
		expect(labels(of)).toEqual(after);
	});

	it('never drop a field kb-api keeps already', () => {
		const of = read(formOf(TYPE));
		of.fields[0].key = 'city';
		apply(of, 'drop-0');
		expect(labels(of)).toEqual(['City', 'Terms', 'Contact']);
	});

	it('add no field past the last there may be', () => {
		const of = blankType();
		of.fields = Array.from({ length: FIELDS_MAX }, blankField);
		apply(of, 'add');
		expect(of.fields).toHaveLength(60);
	});
});

describe('what kb-api is sent', () => {
	it('names the fields views go by, those without a key by their number, and no folds', () => {
		const of = read(formOf(TYPE));
		of.fields[1].marks = 'board_by';
		of.fields[2].marks = 'starts';
		of.fields[0].marks = 'starts';
		of.fields[0].key = 'city';
		of.fields[2].open = true;
		expect(kept(of)).toEqual({
			name: 'Deal',
			plural: 'Deals',
			about: 'What we sell',
			icon: 'truck',
			title_label: 'Name',
			views: ['cards', 'table'],
			people: false,
			fields: [
				{
					key: 'city',
					label: 'City',
					kind: 'text',
					required: true,
					shown_to: 'colleagues',
					hidden: false,
					hint: 'Where',
					long: false,
					choices: [],
					to: [],
					in_lists: true,
					watched: false
				},
				{
					key: '',
					label: 'Terms',
					kind: 'choice',
					required: false,
					shown_to: 'agents',
					hidden: false,
					hint: '',
					long: false,
					choices: ['30 days', '60 days'],
					to: [],
					in_lists: false,
					watched: false
				},
				{
					key: '',
					label: 'Contact',
					kind: 'link',
					required: false,
					shown_to: 'agents',
					hidden: false,
					hint: '',
					long: false,
					choices: [],
					to: ['suppliers'],
					in_lists: false,
					watched: false
				}
			],
			board_by: '#1',
			starts: 'city',
			ends: ''
		});
	});

	it('is marked again for the form', () => {
		const type = {
			views: ['board', 'table'],
			board_by: 'terms',
			starts: 'begins',
			ends: 'begins',
			fields: [
				{ key: 'terms', choices: [] },
				{ key: 'begins', choices: [] }
			]
		} as unknown as EntryType;
		expect(marked(type).fields.map((f) => f.marks)).toEqual(['board_by', 'ends']);
	});
});

describe('what is wrong with it', () => {
	it('is nothing when it is complete', () => {
		expect(problems(read(formOf(TYPE)))).toEqual([]);
	});

	it('is said field by field', () => {
		const of = read(formOf(TYPE));
		const [city, terms] = of.fields;
		of.name = '';
		of.fields = [
			{ ...city, label: '' },
			{ ...terms, choices: [] },
			{ ...terms, label: '', choices: [] }
		];
		expect(problems(of)).toEqual([
			'The type needs a name, for one and for many.',
			'Every field needs a name.',
			'\u201cTerms\u201d needs something to choose from.',
			'\u201c\u201d needs something to choose from.'
		]);
	});
});

describe('a field that wants something', () => {
	it('is open where Python opens it', () => {
		const cases: [string[], 'choice' | 'text'][] = [
			[[], 'choice'],
			[['a', 'A'], 'choice'],
			[['Straße', 'STRASSE'], 'choice'],
			[['a', 'b'], 'choice'],
			[['ǅ', 'ǆ'], 'choice'],
			[[], 'text']
		];
		const open = cases.map(([choices, kind]) => {
			const of = blankType();
			of.fields = [{ ...blankField(), kind, choices }];
			return opened(of).fields[0].open;
		});
		expect(open).toEqual([true, true, true, false, true, false]);
	});
});

describe('the rest', () => {
	it('strips as Python does', () => {
		expect(strip('\x1f\u3000 a b\xa0\x85')).toBe('a b');
		expect(strip('\ufeffa')).toBe('\ufeffa');
		expect(folded('Straße')).toBe(folded('STRASSE'));
	});

	it('offers the views the type has first, in its order', () => {
		expect(viewOrder(['board', 'table'])).toEqual([
			'board',
			'table',
			'cards',
			'calendar',
			'timeline',
			'glossary',
			'graph'
		]);
	});

	it('shows an icon it has not as a tag', () => {
		expect([iconOf('truck'), iconOf('not-an-icon'), iconOf('constructor')]).toEqual([
			'truck',
			'tag',
			'tag'
		]);
	});
});
