// Jinja's own answers (generated from the Python UI's template environment): what a template
// made of a JSON value with {% if %}, {{ }}, ==, | int and tojson(indent=2).
import { describe, expect, it } from 'vitest';
import { equal, int, joined, shown, tojson, truthy, urlencode } from './jinja.ts';

describe('Jinja, for JSON values', () => {
	it('is true and false as Python is', () => {
		expect(truthy(null)).toBe(false);
		expect(truthy(false)).toBe(false);
		expect(truthy(true)).toBe(true);
		expect(truthy(0)).toBe(false);
		expect(truthy(1)).toBe(true);
		expect(truthy(-1)).toBe(true);
		expect(truthy('')).toBe(false);
		expect(truthy(' ')).toBe(true);
		expect(truthy('0')).toBe(true);
		expect(truthy([])).toBe(false);
		expect(truthy([0])).toBe(true);
		expect(truthy({})).toBe(false);
		expect(truthy({ a: null })).toBe(true);
		expect(truthy(undefined)).toBe(false);
	});

	it('shows a value as Python’s str does, a missing key as nothing (as text: the page escapes it)', () => {
		expect(shown(null)).toBe('None');
		expect(shown(true)).toBe('True');
		expect(shown(false)).toBe('False');
		expect(shown(0)).toBe('0');
		expect(shown(42)).toBe('42');
		expect(shown(-7)).toBe('-7');
		expect(shown('')).toBe('');
		expect(shown('text')).toBe('text');
		expect(shown('<b>&</b>')).toBe('<b>&</b>');
		expect(shown('\u00e9\ud801\udc28')).toBe('\u00e9\ud801\udc28');
		expect(shown(undefined)).toBe('');
	});

	it('writes JSON as tojson did: keys in Python’s order, ASCII, HTML’s characters escaped', () => {
		expect(
			tojson({
				b: 1,
				a: ['<x>', '\u00e9', '\ud83d\ude00', "it's", 'a&b', '\u007f', '\n\t"\\\r\b\f\u0001', {}],
				'\ue000': null,
				'\ud801\udc28': true
			})
		).toBe(
			'{\n  "a": [\n    "\\u003cx\\u003e",\n    "\\u00e9",\n    "\\ud83d\\ude00",\n    "it\\u0027s",\n    "a\\u0026b",\n    "\\u007f",\n    "\\n\\t\\"\\\\\\r\\b\\f\\u0001",\n    {}\n  ],\n  "b": 1,\n  "\\ue000": null,\n  "\\ud801\\udc28": true\n}'
		);
		expect(tojson([])).toBe('[]');
		expect(tojson({})).toBe('{}');
		expect(tojson('plain')).toBe('"plain"');
		expect(tojson(0)).toBe('0');
		expect(tojson(null)).toBe('null');
		expect(tojson([[1, [2, {}]], { z: { y: [] } }])).toBe(
			'[\n  [\n    1,\n    [\n      2,\n      {}\n    ]\n  ],\n  {\n    "z": {\n      "y": []\n    }\n  }\n]'
		);
		expect(tojson({ Z: 1, a: 2, _: 3, '\u00e9': 4, '\u2028': '\u2029' })).toBe(
			'{\n  "Z": 1,\n  "_": 3,\n  "a": 2,\n  "\\u00e9": 4,\n  "\\u2028": "\\u2029"\n}'
		);
	});

	it('compares as Python’s == does: True is 1, a list or dict by its items, a missing key only to another', () => {
		expect(equal(true, true)).toBe(true);
		expect(equal(true, 1)).toBe(true);
		expect(equal(false, false)).toBe(true);
		expect(equal(false, 0)).toBe(true);
		expect(equal(false, -0.0)).toBe(true);
		expect(equal(1, true)).toBe(true);
		expect(equal(1, 1)).toBe(true);
		expect(equal(0, false)).toBe(true);
		expect(equal(0, 0)).toBe(true);
		expect(equal(0, -0.0)).toBe(true);
		expect(equal(1.5, 1.5)).toBe(true);
		expect(equal(-0.0, false)).toBe(true);
		expect(equal(-0.0, 0)).toBe(true);
		expect(equal(-0.0, -0.0)).toBe(true);
		expect(equal('1', '1')).toBe(true);
		expect(equal('True', 'True')).toBe(true);
		expect(equal('', '')).toBe(true);
		expect(equal(null, null)).toBe(true);
		expect(equal([], [])).toBe(true);
		expect(equal([1], [1])).toBe(true);
		expect(equal([1], [true])).toBe(true);
		expect(equal([true], [1])).toBe(true);
		expect(equal([true], [true])).toBe(true);
		expect(equal([1, 2], [1, 2])).toBe(true);
		expect(equal({}, {})).toBe(true);
		expect(equal({ a: 1 }, { a: 1 })).toBe(true);
		expect(equal({ a: 1 }, { a: true })).toBe(true);
		expect(equal({ a: true }, { a: 1 })).toBe(true);
		expect(equal({ a: true }, { a: true })).toBe(true);
		expect(equal({ a: 1, b: 2 }, { a: 1, b: 2 })).toBe(true);
		expect(equal({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
		expect(equal({ b: 2, a: 1 }, { a: 1, b: 2 })).toBe(true);
		expect(equal({ b: 2, a: 1 }, { b: 2, a: 1 })).toBe(true);
		expect(equal([[0]], [[0]])).toBe(true);
		expect(equal([[0]], [[false]])).toBe(true);
		expect(equal([[false]], [[0]])).toBe(true);
		expect(equal([[false]], [[false]])).toBe(true);
		expect(equal(true, 'True')).toBe(false);
		expect(equal(true, {})).toBe(false);
		expect(equal(false, true)).toBe(false);
		expect(equal(false, 'True')).toBe(false);
		expect(equal(false, {})).toBe(false);
		expect(equal(1, 'True')).toBe(false);
		expect(equal(1, {})).toBe(false);
		expect(equal(0, true)).toBe(false);
		expect(equal(0, 'True')).toBe(false);
		expect(equal(0, {})).toBe(false);
		expect(equal(1.5, true)).toBe(false);
		expect(equal(1.5, 'True')).toBe(false);
		expect(equal(1.5, {})).toBe(false);
		expect(equal(-0.0, true)).toBe(false);
		expect(equal(-0.0, 'True')).toBe(false);
		expect(equal(-0.0, {})).toBe(false);
		expect(equal('1', true)).toBe(false);
		expect(equal('1', 'True')).toBe(false);
		expect(equal('1', {})).toBe(false);
		expect(equal('True', true)).toBe(false);
		expect(equal('True', {})).toBe(false);
		expect(equal('', true)).toBe(false);
		expect(equal('', 'True')).toBe(false);
		expect(equal('', {})).toBe(false);
		expect(equal(null, true)).toBe(false);
		expect(equal(null, 'True')).toBe(false);
		expect(equal(null, {})).toBe(false);
		expect(equal([], true)).toBe(false);
		expect(equal([], 'True')).toBe(false);
		expect(equal([], {})).toBe(false);
		expect(equal([1], true)).toBe(false);
		expect(equal([1], 'True')).toBe(false);
		expect(equal([1], {})).toBe(false);
		expect(equal([true], true)).toBe(false);
		expect(equal([true], 'True')).toBe(false);
		expect(equal([true], {})).toBe(false);
		expect(equal([1, 2], true)).toBe(false);
		expect(equal([1, 2], 'True')).toBe(false);
		expect(equal([1, 2], {})).toBe(false);
		expect(equal({}, true)).toBe(false);
		expect(equal({}, 'True')).toBe(false);
		expect(equal({ a: 1 }, true)).toBe(false);
		expect(equal({ a: 1 }, 'True')).toBe(false);
		expect(equal({ a: 1 }, {})).toBe(false);
		expect(equal({ a: true }, true)).toBe(false);
		expect(equal({ a: true }, 'True')).toBe(false);
		expect(equal({ a: true }, {})).toBe(false);
		expect(equal({ a: 1, b: 2 }, true)).toBe(false);
		expect(equal({ a: 1, b: 2 }, 'True')).toBe(false);
		expect(equal({ a: 1, b: 2 }, {})).toBe(false);
		expect(equal({ b: 2, a: 1 }, true)).toBe(false);
		expect(equal({ b: 2, a: 1 }, 'True')).toBe(false);
		expect(equal({ b: 2, a: 1 }, {})).toBe(false);
		expect(equal([[0]], true)).toBe(false);
		expect(equal([[0]], 'True')).toBe(false);
		expect(equal([[0]], {})).toBe(false);
		expect(equal([[false]], true)).toBe(false);
		expect(equal([[false]], 'True')).toBe(false);
		expect(equal([[false]], {})).toBe(false);
		expect(equal([1], [true])).toBe(true);
		expect(equal({ a: 1 }, { a: 2 })).toBe(false);
		expect(equal([1, 2], [2, 1])).toBe(false);
		expect(equal('1', 1)).toBe(false);
		expect(equal('True', true)).toBe(false);
		expect(equal(null, false)).toBe(false);
		expect(equal(null, 0)).toBe(false);
		expect(equal('', false)).toBe(false);
		expect(equal([], {})).toBe(false);
		expect(equal([], null)).toBe(false);
		expect(equal({}, false)).toBe(false);
		expect(equal(0, '')).toBe(false);
		expect(equal({ a: 1 }, { a: 1, b: 2 })).toBe(false);
		expect(equal([1], [1, 2])).toBe(false);
		expect(equal([1, 2], [1])).toBe(false);
		expect(equal({ a: 1 }, { b: 1 })).toBe(false);
		expect(equal([1, [2]], [1, [2, 3]])).toBe(false);
		expect(equal(undefined, null)).toBe(false);
		expect(equal(undefined, '')).toBe(false);
		expect(equal(undefined, 0)).toBe(false);
		expect(equal(undefined, false)).toBe(false);
		expect(equal(undefined, undefined)).toBe(true);
	});

	it('reads a number as | int does: int(), else int(float()), else 0', () => {
		expect(int(null)).toBe(0n);
		expect(int(true)).toBe(1n);
		expect(int(false)).toBe(0n);
		expect(int(0)).toBe(0n);
		expect(int(3)).toBe(3n);
		expect(int(-3)).toBe(-3n);
		expect(int(3.7)).toBe(3n);
		expect(int(-3.7)).toBe(-3n);
		expect(int(1e300)).toBe(
			1000000000000000052504760255204420248704468581108159154915854115511802457988908195786371375080447864043704443832883878176942523235360430575644792184786706982848387200926575803737830233794788090059368953234970799945081119038967640880074652742780142494579258788820056842838115669472196386865459400540160n
		);
		expect(int('3')).toBe(3n);
		expect(int(' 3 ')).toBe(3n);
		expect(int('3.7')).toBe(3n);
		expect(int(' -3.9 ')).toBe(-3n);
		expect(int('1e3')).toBe(1000n);
		expect(int('1_0')).toBe(10n);
		expect(int('1_0.5')).toBe(10n);
		expect(int('\u0663')).toBe(3n);
		expect(int('\u0663.\u0665')).toBe(3n);
		expect(int('x')).toBe(0n);
		expect(int('')).toBe(0n);
		expect(int('inf')).toBe(0n);
		expect(int('-inf')).toBe(0n);
		expect(int('nan')).toBe(0n);
		expect(int('1e400')).toBe(0n);
		expect(int([])).toBe(0n);
		expect(int([1])).toBe(0n);
		expect(int({})).toBe(0n);
		expect(int({ a: 1 })).toBe(0n);
		// A key the dict does not have: Jinja raised UndefinedError, the Python UI answered 500.
		expect(int(undefined)).toBe(0n);
	});

	it('shows a number with a fraction as Python’s repr, and joins as | join does', () => {
		expect(shown(0.1)).toBe('0.1');
		expect(shown(1.5)).toBe('1.5');
		expect(shown(1e-5)).toBe('1e-05');
		expect(shown(1.5e-7)).toBe('1.5e-07');
		expect(shown(0.0001)).toBe('0.0001');
		expect(shown(0.00012)).toBe('0.00012');
		expect(shown(123.456)).toBe('123.456');
		expect(shown(-2.5e-10)).toBe('-2.5e-10');
		expect(shown(3.14159)).toBe('3.14159');
		expect(shown(1.2345678901234567)).toBe('1.2345678901234567');
		expect(shown(1e-300)).toBe('1e-300');
		expect(shown(2.5e300)).toBe('2.5e+300');
		expect(joined(['a', 'b'], ' › ')).toBe('a \u203a b');
		expect(joined('abc', ' › ')).toBe('a \u203a b \u203a c');
		expect(joined('', ' › ')).toBe('');
		expect(joined([], ' › ')).toBe('');
		expect(joined({ x: 1, y: 2 }, ' › ')).toBe('x \u203a y');
		expect(joined([null, true, false, 1, 2.5, 1e-5, '\u00e9', '<b>'], ' › ')).toBe(
			'None \u203a True \u203a False \u203a 1 \u203a 2.5 \u203a 1e-05 \u203a \u00e9 \u203a <b>'
		);
		expect(joined('\ud83d\ude00x', ' › ')).toBe('\ud83d\ude00 \u203a x');
		expect(joined(undefined, ' › ')).toBe('');
	});
});

describe('| urlencode', () => {
	it('quotes a string with / kept, a dict or pairs as a query, anything else as {{ }} writes it', () => {
		const cases: [unknown, string][] = [
			['', ''],
			['a/b c?&=#%', 'a/b%20c%3F%26%3D%23%25'],
			['\u00e9\ud83d\ude00\u4e2d', '%C3%A9%F0%9F%98%80%E4%B8%AD'],
			["~_.-!*()'", '~_.-%21%2A%28%29%27'],
			['+;,:@$[]', '%2B%3B%2C%3A%40%24%5B%5D'],
			['\u0000\u007f', '%00%7F'],
			['usr_ann:1.2-3', 'usr_ann%3A1.2-3'],
			['%2F', '%252F'],
			[null, 'None'],
			[5, '5'],
			[1.5, '1.5'],
			[true, 'True'],
			[false, 'False'],
			[{ 'a b': 'c/d', x: 1, n: null }, 'a+b=c%2Fd&x=1&n=None'],
			[[['k', 'v w'], 'xy'], 'k=v+w&x=y'],
			[{}, ''],
			[[], '']
		];
		for (const [value, quoted] of cases)
			expect(urlencode(value), JSON.stringify(value)).toBe(quoted);
		expect(urlencode(undefined)).toBe('');
		expect(() => urlencode(['abc'])).toThrow();
	});
});
