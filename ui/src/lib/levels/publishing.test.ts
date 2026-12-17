// What AI agents may read, in words and from a form. The cases' answers are Python's own
// (publishing/_macros.html's part and amount, web/routers/publishing.py's _rule and _worded,
// Jinja's truncate), written by a script; a seeded comparison of 3000 rules, 2000 forms and 2000
// titles with Python's answers agreed when this was written.
import { describe, expect, it } from 'vitest';
import type { Rule } from '#lib/api/levels.ts';
import { truncate } from '#lib/entries/fields.ts';
import { upper } from '#lib/python.ts';
import { amountOf, laterToo, partOf, ruleOf, versionOf, worded } from './publishing.ts';

// The types' plurals by id: ƛ has no capital in Python 3.13, ß has two letters, 𐐨 is beyond
// UTF-16's first plane.
const NAMES: Record<string, string> = {
	typ_term: 'Terms',
	typ_sup: 'Suppliers',
	typ_x: '\u019bambdas',
	typ_s: '\u00dftra\u00dfen',
	typ_d: '\ud801\udc28eseret',
	typ_e: '\ud83d\ude00 smiles'
};

describe('partOf', () => {
	it('says which part of its space a rule takes, its first character a capital', () => {
		const cases: [Rule, string][] = [
			[
				{ whole: false, types: ['typ_term'], tags: [], documents: false, items: [], without: [] },
				'Terms'
			],
			[
				{ whole: true, types: [], tags: [], documents: false, items: [], without: ['ent_a'] },
				'Everything, but for 1'
			],
			[
				{
					whole: true,
					types: ['typ_term'],
					tags: [],
					documents: false,
					items: ['ent_a'],
					without: []
				},
				'Everything'
			],
			[
				{
					whole: false,
					types: [],
					tags: ['radio', 'other'],
					documents: true,
					items: [],
					without: []
				},
				'Entries of every type tagged radio or other; all documents'
			],
			[
				{
					whole: false,
					types: ['typ_sup', 'typ_term'],
					tags: ['radio'],
					documents: false,
					items: [],
					without: []
				},
				'Suppliers, Terms tagged radio'
			],
			[
				{ whole: false, types: ['typ_gone'], tags: [], documents: false, items: [], without: [] },
				''
			],
			[
				{
					whole: false,
					types: ['typ_gone'],
					tags: ['x'],
					documents: false,
					items: [],
					without: []
				},
				'Entries of every type tagged x'
			],
			[
				{
					whole: false,
					types: [],
					tags: [],
					documents: false,
					items: ['ent_a', 'doc_b'],
					without: ['ent_c']
				},
				'2 chosen one by one, but for 1'
			],
			[
				{ whole: false, types: [], tags: [], documents: true, items: ['ent_a'], without: [] },
				'All documents; 1 chosen one by one'
			],
			[{ whole: false, types: [], tags: [], documents: false, items: [], without: [] }, ''],
			[
				{
					whole: false,
					types: [],
					tags: [],
					documents: false,
					items: [],
					without: ['ent_a', 'ent_b']
				},
				', but for 2'
			],
			[
				{ whole: false, types: ['typ_x'], tags: [], documents: false, items: [], without: [] },
				'\u019bambdas'
			],
			[
				{ whole: false, types: ['typ_s'], tags: [], documents: false, items: [], without: [] },
				'SStra\u00dfen'
			],
			[
				{ whole: false, types: ['typ_d'], tags: [], documents: false, items: [], without: [] },
				'\ud801\udc00eseret'
			],
			[
				{ whole: false, types: ['typ_e'], tags: [], documents: false, items: [], without: [] },
				'\ud83d\ude00 smiles'
			],
			[
				{
					whole: false,
					types: ['typ_term'],
					tags: ['<b>'],
					documents: false,
					items: [],
					without: []
				},
				'Terms tagged <b>'
			]
		];
		for (const [rule, told] of cases) expect(partOf(rule, NAMES), JSON.stringify(rule)).toBe(told);
	});

	it('takes a name from the space, never one from the object', () => {
		const rule = { ...ruleOf(new FormData()), types: ['constructor', 'typ_term'] };
		expect(partOf(rule, NAMES)).toBe('Terms');
	});
});

describe('amountOf', () => {
	it('counts entries and documents', () => {
		const cases: [number, number, string][] = [
			[0, 0, '0 entries, 0 documents'],
			[1, 1, '1 entry, 1 document'],
			[2, 0, '2 entries, 0 documents'],
			[17, 5, '17 entries, 5 documents']
		];
		for (const [entries, documents, told] of cases)
			expect(amountOf({ entries, documents })).toBe(told);
	});
});

describe('laterToo', () => {
	it('is all but what is named one by one', () => {
		const none = ruleOf(new FormData());
		expect(laterToo(none)).toBe(false);
		expect(laterToo({ ...none, items: ['ent_a'], without: ['ent_b'] })).toBe(false);
		for (const more of [
			{ whole: true },
			{ types: ['typ_a'] },
			{ tags: ['x'] },
			{ documents: true }
		])
			expect(laterToo({ ...none, ...more }), JSON.stringify(more)).toBe(true);
	});
});

describe('ruleOf', () => {
	it('reads the form as Starlette read it: the last of one, every non-blank of many', () => {
		const cases: [[string, string][], Rule][] = [
			[[], { whole: false, types: [], tags: [], documents: false, items: [], without: [] }],
			[
				[
					['part', 'some'],
					['part', 'whole']
				],
				{ whole: true, types: [], tags: [], documents: false, items: [], without: [] }
			],
			[
				[
					['part', 'whole'],
					['part', 'some']
				],
				{ whole: false, types: [], tags: [], documents: false, items: [], without: [] }
			],
			[
				[
					['types', 'typ_a'],
					['types', ' '],
					['types', '\u3000'],
					['types', ' typ_b '],
					['types', '\u0085']
				],
				{
					whole: false,
					types: ['typ_a', ' typ_b '],
					tags: [],
					documents: false,
					items: [],
					without: []
				}
			],
			[
				[
					['tags', 'old'],
					['tags', ' radio ,, other,\u3000x\u001c ,']
				],
				{
					whole: false,
					types: [],
					tags: ['radio', 'other', 'x'],
					documents: false,
					items: [],
					without: []
				}
			],
			[
				[['documents', '']],
				{ whole: false, types: [], tags: [], documents: true, items: [], without: [] }
			],
			[
				[
					['items', 'ent_a'],
					['without', 'doc_b'],
					['without', '']
				],
				{
					whole: false,
					types: [],
					tags: [],
					documents: false,
					items: ['ent_a'],
					without: ['doc_b']
				}
			]
		];
		for (const [pairs, rule] of cases) {
			const form = new FormData();
			for (const [k, v] of pairs) form.append(k, v);
			expect(ruleOf(form), JSON.stringify(pairs)).toEqual(rule);
		}
	});
});

describe('versionOf', () => {
	it('takes a number of up to nine digits, else 0', () => {
		expect(versionOf('3')).toBe(3);
		expect(versionOf('007')).toBe(7);
		expect(versionOf('999999999')).toBe(999999999);
		for (const no of ['', '1234567890', '-1', '1.5', ' 2', '2 ', '1e3', '\u0663'])
			expect(versionOf(no), no).toBe(0);
	});
});

describe('worded', () => {
	it('says what is wrong with which field, a line each', () => {
		const fields = {
			title: 'This has 1 to 120 characters.',
			summary: 'This has at most 200 characters.',
			rule: 'x'
		};
		expect(worded({ error: 'Check the fields.', fields })).toBe(
			'Title: This has 1 to 120 characters.\nSummary: This has at most 200 characters.\nrule: x'
		);
		expect(worded({ error: 'Another publication here has this name.', fields: {} })).toBe(
			'Another publication here has this name.'
		);
		expect(worded({ error: 'x', fields: { constructor: 'y' } })).toBe('constructor: y');
	});
});

describe('truncate', () => {
	it('cuts as Jinja did, at a space, counting code points', () => {
		const cases: [string, number, string][] = [
			['Our terms', 40, 'Our terms'],
			[
				'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
				40,
				'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
			],
			[
				'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
				40,
				'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa...'
			],
			[
				'word word word word word word word word word word ',
				40,
				'word word word word word word word...'
			],
			[
				'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx yyyyyyyyyyyyyyyyyyyy',
				40,
				'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx...'
			],
			[
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				40,
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00...'
			],
			['abc dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd', 40, 'abc...']
		];
		for (const [text, length, told] of cases) expect(truncate(text, length)).toBe(told);
	});
});

describe('upper', () => {
	it("is Python 3.13's", () => {
		expect(upper('\u019bambda \u00dftra\u00dfe \u01c6ungla \ufb01sh \u0149 \ud801\udc28')).toBe(
			'\u019bAMBDA SSTRASSE \u01c4UNGLA FISH \u02bcN \ud801\udc00'
		);
		expect(upper('\u0264\u1c8a\ua7cd')).toBe('\u0264\u1c8a\ua7cd');
	});
});
