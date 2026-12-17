// web/tables.py, ported: each expectation is what the Python functions answered for the same bytes
// or columns (read, guess, rows; Python 3.13's csv module). A seeded fuzz of 4000 files and 1500
// sets of columns gave the same answers in both while this was written.
import { describe, expect, it } from 'vitest';
import { NotATable, ROWS_MAX, guess, read, rows, sample, type Field, type Table } from './csv.ts';

const bytes = (text: string) => new TextEncoder().encode(text);
const b64 = (data: string) => Uint8Array.from(atob(data), (c) => c.charCodeAt(0));

function answer(data: Uint8Array) {
	try {
		const { columns, rows, lines } = read(data);
		return { columns, rows, lines };
	} catch (e) {
		if (e instanceof NotATable) return { problem: e.message };
		throw e;
	}
}

it('takes as many rows as kb-api', () => {
	expect(ROWS_MAX).toBe(2000);
});

// Small enough to write out: the file's bytes, and what Python made of them.
const FILES: [string, string, object][] = [
	[
		"separator ','",
		'TmFtZSxDaXR5CkFkYSwiUGFyaXM7IG9yLCBzbyI=',
		{ columns: ['Name', 'City'], rows: [['Ada', 'Paris; or, so']], lines: [2] }
	],
	[
		"separator ';'",
		'TmFtZTtDaXR5CkFkYTsiUGFyaXM7IG9yLCBzbyI=',
		{ columns: ['Name', 'City'], rows: [['Ada', 'Paris; or, so']], lines: [2] }
	],
	[
		"separator '\\t'",
		'TmFtZQlDaXR5CkFkYQlQYXJpczsgb3IsIHNv',
		{ columns: ['Name', 'City'], rows: [['Ada', 'Paris; or, so']], lines: [2] }
	],
	[
		"separator '|'",
		'TmFtZXxDaXR5CkFkYXxQYXJpczsgb3IsIHNv',
		{ columns: ['Name', 'City'], rows: [['Ada', 'Paris; or, so']], lines: [2] }
	],
	[
		'the separator divides lines evenly',
		'TmFtZTtBYm91dCwgaW4gc2hvcnQ7Q2l0eQpBZGE7b25lLCB0d28sIHRocmVlO1BhcmlzCkJvYjs7Um9tZQo=',
		{
			columns: ['Name', 'About, in short', 'City'],
			rows: [
				['Ada', 'one, two, three', 'Paris'],
				['Bob', '', 'Rome']
			],
			lines: [2, 3]
		}
	],
	[
		'one column',
		'TmFtZQpBZGEsIHRoZSBmaXJzdApCb2IK',
		{ columns: ['Name'], rows: [['Ada'], ['Bob']], lines: [2, 3] }
	],
	[
		"Excel's sep= line",
		'c2VwPXwNCk5hbWV8Q2l0eTtDb3VudHJ5DQpBZGF8UGFyaXM7RnJhbmNlDQo=',
		{ columns: ['Name', 'City;Country'], rows: [['Ada', 'Paris;France']], lines: [3] }
	],
	[
		'unicode utf-8',
		'TmFtZSxDaXR5CsOFc2Egw5ZiZXJnLNCh0L7RhNC40Y8K',
		{
			columns: ['Name', 'City'],
			rows: [['\u00c5sa \u00d6berg', '\u0421\u043e\u0444\u0438\u044f']],
			lines: [2]
		}
	],
	[
		'unicode utf-8-sig',
		'77u/TmFtZSxDaXR5CsOFc2Egw5ZiZXJnLNCh0L7RhNC40Y8K',
		{
			columns: ['Name', 'City'],
			rows: [['\u00c5sa \u00d6berg', '\u0421\u043e\u0444\u0438\u044f']],
			lines: [2]
		}
	],
	[
		'unicode utf-16',
		'//5OAGEAbQBlACwAQwBpAHQAeQAKAMUAcwBhACAA1gBiAGUAcgBnACwAIQQ+BEQEOARPBAoA',
		{
			columns: ['Name', 'City'],
			rows: [['\u00c5sa \u00d6berg', '\u0421\u043e\u0444\u0438\u044f']],
			lines: [2]
		}
	],
	[
		'unicode utf-16-le-bom',
		'//5OAGEAbQBlACwAQwBpAHQAeQAKAMUAcwBhACAA1gBiAGUAcgBnACwAIQQ+BEQEOARPBAoA',
		{
			columns: ['Name', 'City'],
			rows: [['\u00c5sa \u00d6berg', '\u0421\u043e\u0444\u0438\u044f']],
			lines: [2]
		}
	],
	[
		'unicode utf-16-be-bom',
		'/v8ATgBhAG0AZQAsAEMAaQB0AHkACgDFAHMAYQAgANYAYgBlAHIAZwAsBCEEPgREBDgETwAK',
		{
			columns: ['Name', 'City'],
			rows: [['\u00c5sa \u00d6berg', '\u0421\u043e\u0444\u0438\u044f']],
			lines: [2]
		}
	],
	[
		'one byte cp1251 \u0413\u0435\u043e\u0440\u0433\u0438 \u0418\u0432\u0430\u043d\u043e\u0432',
		'TmFtZTtDaXR5CiLD5e7w4+ggyOLg7e7iIjtTb2ZpYQo=',
		{
			columns: ['Name', 'City'],
			rows: [
				['\u0413\u0435\u043e\u0440\u0433\u0438 \u0418\u0432\u0430\u043d\u043e\u0432', 'Sofia']
			],
			lines: [2]
		}
	],
	[
		'one byte cp1251 \u0418\u0432\u043e \u042f\u043d, \u0415\u041e\u041e\u0414',
		'TmFtZTtDaXR5CiLI4u4g3+0sIMXOzsQiO1NvZmlhCg==',
		{
			columns: ['Name', 'City'],
			rows: [['\u0418\u0432\u043e \u042f\u043d, \u0415\u041e\u041e\u0414', 'Sofia']],
			lines: [2]
		}
	],
	[
		'one byte cp1252 \u00c5sa \u00d6berg',
		'TmFtZTtDaXR5CiLFc2Eg1mJlcmciO1NvZmlhCg==',
		{ columns: ['Name', 'City'], rows: [['\u00c5sa \u00d6berg', 'Sofia']], lines: [2] }
	],
	[
		'one byte cp1252 J\u00fcrgen M\u00fc\u00dfig',
		'TmFtZTtDaXR5CiJK/HJnZW4gTfzfaWciO1NvZmlhCg==',
		{ columns: ['Name', 'City'], rows: [['J\u00fcrgen M\u00fc\u00dfig', 'Sofia']], lines: [2] }
	],
	[
		'one byte cp1252 Ren\u00e9e d\u2019\u00c9t\u00e9 \u2013 5 \u20ac',
		'TmFtZTtDaXR5CiJSZW7pZSBkksl06SCWIDUggCI7U29maWEK',
		{
			columns: ['Name', 'City'],
			rows: [['Ren\u00e9e d\u2019\u00c9t\u00e9 \u2013 5 \u20ac', 'Sofia']],
			lines: [2]
		}
	],
	[
		'rows and lines',
		'CiwsCk5hbWUsLENpdHkKQWRhLHgKCiJUd28KbGluZXMiLHksUm9tZSxtb3JlDQogLCAKQm9iLCwK',
		{
			columns: ['Name', 'Column 2', 'City'],
			rows: [
				['Ada', 'x', ''],
				['Two\nlines', 'y', 'Rome'],
				['Bob', '', '']
			],
			lines: [4, 6, 9]
		}
	],
	[
		'a quote closed early',
		'YSxiLGMKMSwieCJ5LDMK',
		{ columns: ['a', 'b', 'c'], rows: [['1', 'xy', '3']], lines: [2] }
	],
	[
		'a quote inside a cell',
		'YSxiCjEseCJ5InoK',
		{ columns: ['a', 'b'], rows: [['1', 'x"y"z']], lines: [2] }
	],
	[
		'a quote doubled',
		'YSxiCiJzYXkgIiJoaSIiIiwyCg==',
		{ columns: ['a', 'b'], rows: [['say "hi"', '2']], lines: [2] }
	],
	[
		'the end inside quotes',
		'YSxiCjEsInR3bwpsaW5lcyBhbmQgbm8gZW5k',
		{ columns: ['a', 'b'], rows: [['1', 'two\nlines and no end']], lines: [2] }
	],
	[
		'an empty quoted cell at the end',
		'YSxiCjEsIg==',
		{ columns: ['a', 'b'], rows: [['1', '']], lines: [2] }
	],
	[
		'lines ending in CR',
		'YSxiDWMsZA1lLGYN',
		{
			columns: ['a', 'b'],
			rows: [
				['c', 'd'],
				['e', 'f']
			],
			lines: [2, 3]
		}
	],
	[
		'mixed line ends',
		'YSxiDQpjLGQKZSxmDWcsaA==',
		{
			columns: ['a', 'b'],
			rows: [
				['c', 'd'],
				['e', 'f'],
				['g', 'h']
			],
			lines: [2, 3, 4]
		}
	],
	[
		'a quoted CRLF',
		'YSxiDQoieA0KeSIseg0KcSxyDQo=',
		{
			columns: ['a', 'b'],
			rows: [
				['x\r\ny', 'z'],
				['q', 'r']
			],
			lines: [2, 4]
		}
	],
	[
		'a quoted CR alone',
		'YSxiCiJ4DXkiLHoK',
		{ columns: ['a', 'b'], rows: [['x\ry', 'z']], lines: [2] }
	],
	[
		'blank lines and empty cells',
		'CgphLGIKCiwKMSwyCgo=',
		{ columns: ['a', 'b'], rows: [['1', '2']], lines: [6] }
	],
	[
		'blank cells of spaces',
		'YSxiCiAsIAkKMSwyCg==',
		{ columns: ['a', 'b'], rows: [['1', '2']], lines: [3] }
	],
	[
		'a line of only CR',
		'YSxiDQ0KMSwyDQo=',
		{ columns: ['a', 'b'], rows: [['1', '2']], lines: [3] }
	],
	[
		'a trailing separator',
		'YSxiLAoxLDIsCg==',
		{ columns: ['a', 'b', 'Column 3'], rows: [['1', '2', '']], lines: [2] }
	],
	[
		'a quote after spaces',
		'YSxiCiAieCx5Iix6Cg==',
		{ columns: ['a', 'b'], rows: [[' "x', 'y"']], lines: [2] }
	],
	[
		'short and long rows',
		'YSxiLGMKMQoxLDIsMyw0LDUK',
		{
			columns: ['a', 'b', 'c'],
			rows: [
				['1', '', ''],
				['1', '2', '3']
			],
			lines: [2, 3]
		}
	],
	[
		'names with spaces',
		'ICBGdWxsCSBOYW1lICwsHCB4CkFkYSwxLDIK',
		{ columns: ['Full Name', 'Column 2', 'x'], rows: [['Ada', '1', '2']], lines: [2] }
	],
	[
		'sep= with a semicolon',
		'c2VwPTsKTmFtZTtDaXR5CkFkYTtQYXJpcwo=',
		{ columns: ['Name', 'City'], rows: [['Ada', 'Paris']], lines: [3] }
	],
	[
		'sep= with a tab and CRLF',
		'c2VwPQkNCk5hbWUJQ2l0eQ0KQWRhCVBhcmlzDQo=',
		{ columns: ['Name', 'City'], rows: [['Ada', 'Paris']], lines: [3] }
	],
	[
		'sep= without a line end',
		'c2VwPSw=',
		{ problem: 'There is only one line in this file: the names of the columns.' }
	],
	[
		'sep= with a space',
		'c2VwPSAKTmFtZSBDaXR5CkFkYSBQYXJpcwo=',
		{ columns: ['Name', 'City'], rows: [['Ada', 'Paris']], lines: [3] }
	],
	[
		'sep= of four bytes',
		'c2VwPfCfmIAKTmFtZfCfmIBDaXR5CkFkYfCfmIBQYXJpcwo=',
		{ columns: ['Name', 'City'], rows: [['Ada', 'Paris']], lines: [3] }
	],
	[
		'a tie between , and ;',
		'YSxiO2MKMSwyOzMK',
		{ columns: ['a', 'b;c'], rows: [['1', '2;3']], lines: [2] }
	],
	[
		'tabs win',
		'YQliCWMKMQkyCTMKNAk1CTYK',
		{
			columns: ['a', 'b', 'c'],
			rows: [
				['1', '2', '3'],
				['4', '5', '6']
			],
			lines: [2, 3]
		}
	],
	[
		'pipes',
		'YXxiCjF8MgozfDQK',
		{
			columns: ['a', 'b'],
			rows: [
				['1', '2'],
				['3', '4']
			],
			lines: [2, 3]
		}
	],
	[
		'two byte order marks',
		'77u/77u/TmFtZSxDaXR5CkEsQgo=',
		{ columns: ['\ufeffName', 'City'], rows: [['A', 'B']], lines: [2] }
	],
	[
		'a spreadsheet (xlsx)',
		'UEsDBHJlc3Q=',
		{ problem: 'This is a spreadsheet. Save it as CSV first, and choose that file.' }
	],
	[
		'a spreadsheet (xls)',
		'0M8R4HJlc3Q=',
		{ problem: 'This is a spreadsheet. Save it as CSV first, and choose that file.' }
	],
	['a NUL', 'YSxiCjEsADIK', { problem: 'This is not a CSV file.' }],
	['nothing', '', { problem: 'There is nothing in this file.' }],
	['only blank lines', 'CiAKLAo=', { problem: 'There is nothing in this file.' }],
	[
		'only the names',
		'TmFtZSxDaXR5Cg==',
		{ problem: 'There is only one line in this file: the names of the columns.' }
	],
	['UTF-16 of odd length', '//5hACwAYgAKAHg=', { problem: 'This is not a CSV file.' }],
	['UTF-16 with a lone surrogate', '//5hACwAANgKAA==', { problem: 'This is not a CSV file.' }],
	[
		'UTF-16 big-endian, a lone surrogate',
		'/v8AYQAs3AAACg==',
		{ problem: 'This is not a CSV file.' }
	],
	[
		'UTF-32 little-endian',
		'//4AAGEAAAAsAAAAYgAAAAoAAAAxAAAALAAAADIAAAAKAAAA',
		{ problem: 'This is not a CSV file.' }
	],
	[
		'bad UTF-8, Cyrillic',
		'yOzlLMPw4OQKyOLg7SzR7vTo/wqY',
		{
			columns: ['\u0418\u043c\u0435', '\u0413\u0440\u0430\u0434'],
			rows: [
				['\u0418\u0432\u0430\u043d', '\u0421\u043e\u0444\u0438\u044f'],
				['\ufffd', '']
			],
			lines: [2, 3]
		}
	],
	[
		'bad UTF-8, Western',
		'TmFtZSxDaXR5Ckpvc+ksTeFsYWdhCoGNj5Cd',
		{
			columns: ['Name', 'City'],
			rows: [
				['Jos\u0439', 'M\u0431laga'],
				['\u0403\u040c\u040f\u0452\u045c', '']
			],
			lines: [2, 3]
		}
	],
	[
		'bad UTF-8, few letters together',
		'YSxiCul46SzAeQo=',
		{ columns: ['a', 'b'], rows: [['\u00e9x\u00e9', '\u00c0y']], lines: [2] }
	],
	[
		'UTF-8 with encoded surrogates',
		'YSxiCu2ggCwxCg==',
		{ columns: ['a', 'b'], rows: [['\u00ed\u00a0\u20ac', '1']], lines: [2] }
	],
	[
		'overlong UTF-8',
		'YSxiCsCvLDEK',
		{ columns: ['a', 'b'], rows: [['\u00c0\u00af', '1']], lines: [2] }
	],
	[
		'a CR inside a separator choice',
		'YTtiDTE7Mg0zOzQ=',
		{
			columns: ['a', 'b'],
			rows: [
				['1', '2'],
				['3', '4']
			],
			lines: [2, 3]
		}
	]
];

describe('a file read as Python read it', () => {
	it.each(FILES)('%s', (_, data, want) => {
		expect(answer(b64(data))).toEqual(want);
	});

	it('a field at the limit', () => {
		const got = answer(bytes('a,b\n' + 'x'.repeat(131072) + ',y\n')) as Table;
		expect([got.columns.length, got.rows.length, got.lines.at(-1), got.rows[0][0].length]).toEqual([
			2, 1, 2, 131072
		]);
	});
	it('a field over the limit', () => {
		expect(answer(bytes('a,b\n1,2\n' + 'x'.repeat(131073) + ',y\n'))).toEqual({
			problem: 'This is not a CSV file: line 3 is wrong.'
		});
	});
	it('over the limit inside quotes, over lines', () => {
		expect(answer(bytes('a,b\n"' + 'x\n'.repeat(65537) + '",y\n'))).toEqual({
			problem: 'This is not a CSV file: line 2 is wrong.'
		});
	});
	it('101 columns', () => {
		expect(
			answer(bytes(Array.from({ length: 101 }, (_, n) => `c${n}`).join(',') + '\n111\n'))
		).toEqual({ problem: 'There are too many columns: 100 at most.' });
	});
	it('100 columns', () => {
		const got = answer(
			bytes(Array.from({ length: 100 }, (_, n) => `c${n}`).join(',') + '\n1\n')
		) as Table;
		expect([got.columns.length, got.rows.length, got.lines.at(-1), got.rows[0][0].length]).toEqual([
			100, 1, 2, 1
		]);
	});
	it('2001 rows', () => {
		expect(answer(bytes('a,b\n' + '1,2\n'.repeat(2001)))).toEqual({
			problem: 'There are 2001 rows. Split the file: 2000 at most in one go.'
		});
	});
	it('2000 rows', () => {
		const got = answer(bytes('a,b\n' + '1,2\n'.repeat(2000))) as Table;
		expect([got.columns.length, got.rows.length, got.lines.at(-1), got.rows[0][0].length]).toEqual([
			2, 2000, 2001, 1
		]);
	});
	it('too large', () => {
		expect(answer(bytes('a,b\n' + 'x'.repeat(5_000_000)))).toEqual({
			problem: 'The file is too large: 5 MB at most.'
		});
	});

	it('a separator Python’s csv refuses: no CSV (Python failed there)', () => {
		for (const named of ['sep=\r\nA\rB\n1\r2\n', 'sep="\nA"B\n1"2\n'])
			expect(answer(bytes(named))).toEqual({ problem: 'This is not a CSV file.' });
	});
});

const FIELDS: Field[] = [
	{ key: 'email', label: 'Email', kind: 'email', long: false },
	{ key: 'phone', label: 'Phone', kind: 'phone', long: false },
	{ key: 'mobile', label: 'Mobile', kind: 'phone', long: false },
	{ key: 'site', label: 'Site', kind: 'web', long: false },
	{ key: 'city', label: 'City', kind: 'text', long: false },
	{ key: 'role', label: 'Role', kind: 'text', long: false },
	{ key: 'labels', label: 'Labels', kind: 'tags', long: false }
];

// Columns, the title's label, and where Python sent each column.
const GUESSES: [string[], string, string[]][] = [
	[['City', 'Company name'], 'Person', ['f.city', 'title']],
	[['City', 'Company name'], 'Company name', ['f.city', 'title']],
	[['City', 'Company name'], 'Name', ['f.city', 'title']],
	[['City', 'Company name'], 'Title', ['f.city', 'title']],
	[['Full Name', 'Title', 'City'], 'Person', ['title', '', 'f.city']],
	[['Full Name', 'Title', 'City'], 'Company name', ['title', '', 'f.city']],
	[['Full Name', 'Title', 'City'], 'Name', ['title', '', 'f.city']],
	[['Full Name', 'Title', 'City'], 'Title', ['', 'title', 'f.city']],
	[['Title', 'First Name', 'Middle Name', 'Last Name'], 'Person', ['', 'title', '', 'title']],
	[['Title', 'First Name', 'Middle Name', 'Last Name'], 'Company name', ['', 'title', '', 'title']],
	[['Title', 'First Name', 'Middle Name', 'Last Name'], 'Name', ['', 'title', '', 'title']],
	[['Title', 'First Name', 'Middle Name', 'Last Name'], 'Title', ['title', '', '', '']],
	[['Subject', 'City'], 'Person', ['title', 'f.city']],
	[['Subject', 'City'], 'Company name', ['title', 'f.city']],
	[['Subject', 'City'], 'Name', ['title', 'f.city']],
	[['Subject', 'City'], 'Title', ['title', 'f.city']],
	[['City', 'What', 'Why'], 'Person', ['f.city', 'title', '']],
	[['City', 'What', 'Why'], 'Company name', ['f.city', 'title', '']],
	[['City', 'What', 'Why'], 'Name', ['f.city', 'title', '']],
	[['City', 'What', 'Why'], 'Title', ['f.city', 'title', '']],
	[['City'], 'Person', ['f.city']],
	[['City'], 'Company name', ['f.city']],
	[['City'], 'Name', ['f.city']],
	[['City'], 'Title', ['f.city']],
	[['Name', 'City', 'City', 'Town'], 'Person', ['title', 'f.city', '', '']],
	[['Name', 'City', 'City', 'Town'], 'Company name', ['title', 'f.city', '', '']],
	[['Name', 'City', 'City', 'Town'], 'Name', ['title', 'f.city', '', '']],
	[['Name', 'City', 'City', 'Town'], 'Title', ['title', 'f.city', '', '']],
	[
		[
			'Display Name',
			'E-mail 1 - Label',
			'E-mail 1 - Value',
			'E-mail 2 - Value',
			'Mobile Phone',
			'Business Phone',
			'Web Page',
			'Organization Title',
			'Categories'
		],
		'Person',
		['title', '', 'f.email', '', 'f.mobile', 'f.phone', 'f.site', 'f.role', 'f.labels']
	],
	[
		[
			'Display Name',
			'E-mail 1 - Label',
			'E-mail 1 - Value',
			'E-mail 2 - Value',
			'Mobile Phone',
			'Business Phone',
			'Web Page',
			'Organization Title',
			'Categories'
		],
		'Company name',
		['title', '', 'f.email', '', 'f.mobile', 'f.phone', 'f.site', 'f.role', 'f.labels']
	],
	[
		[
			'Display Name',
			'E-mail 1 - Label',
			'E-mail 1 - Value',
			'E-mail 2 - Value',
			'Mobile Phone',
			'Business Phone',
			'Web Page',
			'Organization Title',
			'Categories'
		],
		'Name',
		['title', '', 'f.email', '', 'f.mobile', 'f.phone', 'f.site', 'f.role', 'f.labels']
	],
	[
		[
			'Display Name',
			'E-mail 1 - Label',
			'E-mail 1 - Value',
			'E-mail 2 - Value',
			'Mobile Phone',
			'Business Phone',
			'Web Page',
			'Organization Title',
			'Categories'
		],
		'Title',
		['title', '', 'f.email', '', 'f.mobile', 'f.phone', 'f.site', 'f.role', 'f.labels']
	],
	[['Name', 'EMAIL', 'phone', 'Stadt'], 'Person', ['title', 'f.email', 'f.phone', '']],
	[['Name', 'EMAIL', 'phone', 'Stadt'], 'Company name', ['title', 'f.email', 'f.phone', '']],
	[['Name', 'EMAIL', 'phone', 'Stadt'], 'Name', ['title', 'f.email', 'f.phone', '']],
	[['Name', 'EMAIL', 'phone', 'Stadt'], 'Title', ['title', 'f.email', 'f.phone', '']],
	[
		['Person', 'e-mail', 'Telephone', 'Homepage', 'Location'],
		'Person',
		['title', 'f.email', 'f.phone', 'f.site', 'f.city']
	],
	[
		['Person', 'e-mail', 'Telephone', 'Homepage', 'Location'],
		'Company name',
		['title', 'f.email', 'f.phone', 'f.site', 'f.city']
	],
	[
		['Person', 'e-mail', 'Telephone', 'Homepage', 'Location'],
		'Name',
		['title', 'f.email', 'f.phone', 'f.site', 'f.city']
	],
	[
		['Person', 'e-mail', 'Telephone', 'Homepage', 'Location'],
		'Title',
		['title', 'f.email', 'f.phone', 'f.site', 'f.city']
	],
	[
		['Given Name', 'Family Name', 'Job Title', 'Company', 'Notes'],
		'Person',
		['title', 'title', 'f.role', '', '']
	],
	[
		['Given Name', 'Family Name', 'Job Title', 'Company', 'Notes'],
		'Company name',
		['title', 'title', 'f.role', '', '']
	],
	[
		['Given Name', 'Family Name', 'Job Title', 'Company', 'Notes'],
		'Name',
		['title', 'title', 'f.role', '', '']
	],
	[
		['Given Name', 'Family Name', 'Job Title', 'Company', 'Notes'],
		'Title',
		['title', 'title', 'f.role', '', '']
	],
	[['', '', 'City'], 'Person', ['title', '', 'f.city']],
	[['', '', 'City'], 'Company name', ['title', '', 'f.city']],
	[['', '', 'City'], 'Name', ['title', '', 'f.city']],
	[['', '', 'City'], 'Title', ['title', '', 'f.city']],
	[['Column 1', 'Column 2'], 'Person', ['title', '']],
	[['Column 1', 'Column 2'], 'Company name', ['title', '']],
	[['Column 1', 'Column 2'], 'Name', ['title', '']],
	[['Column 1', 'Column 2'], 'Title', ['title', '']],
	[
		[
			'\u00cdm\u00e9',
			'\u0415-\u043c\u0435\u0439\u043b',
			'\uff25\uff4d\uff41\uff49\uff4c',
			'CITY',
			'\ufb01rm'
		],
		'Person',
		['title', '', 'f.email', 'f.city', '']
	],
	[
		[
			'\u00cdm\u00e9',
			'\u0415-\u043c\u0435\u0439\u043b',
			'\uff25\uff4d\uff41\uff49\uff4c',
			'CITY',
			'\ufb01rm'
		],
		'Company name',
		['title', '', 'f.email', 'f.city', '']
	],
	[
		[
			'\u00cdm\u00e9',
			'\u0415-\u043c\u0435\u0439\u043b',
			'\uff25\uff4d\uff41\uff49\uff4c',
			'CITY',
			'\ufb01rm'
		],
		'Name',
		['title', '', 'f.email', 'f.city', '']
	],
	[
		[
			'\u00cdm\u00e9',
			'\u0415-\u043c\u0435\u0439\u043b',
			'\uff25\uff4d\uff41\uff49\uff4c',
			'CITY',
			'\ufb01rm'
		],
		'Title',
		['title', '', 'f.email', 'f.city', '']
	],
	[['Surname', 'Forename', 'Heading'], 'Person', ['title', 'title', '']],
	[['Surname', 'Forename', 'Heading'], 'Company name', ['title', 'title', '']],
	[['Surname', 'Forename', 'Heading'], 'Name', ['title', 'title', '']],
	[['Surname', 'Forename', 'Heading'], 'Title', ['title', 'title', '']],
	[['Name', 'Name'], 'Person', ['title', '']],
	[['Name', 'Name'], 'Company name', ['title', '']],
	[['Name', 'Name'], 'Name', ['title', '']],
	[['Name', 'Name'], 'Title', ['title', '']],
	[['Labels', 'Tags', 'Keywords'], 'Person', ['f.labels', 'title', '']],
	[['Labels', 'Tags', 'Keywords'], 'Company name', ['f.labels', 'title', '']],
	[['Labels', 'Tags', 'Keywords'], 'Name', ['f.labels', 'title', '']],
	[['Labels', 'Tags', 'Keywords'], 'Title', ['f.labels', 'title', '']],
	[['Mobile', 'Cell', 'Phone'], 'Person', ['f.mobile', 'title', 'f.phone']],
	[['Mobile', 'Cell', 'Phone'], 'Company name', ['f.mobile', 'title', 'f.phone']],
	[['Mobile', 'Cell', 'Phone'], 'Name', ['f.mobile', 'title', 'f.phone']],
	[['Mobile', 'Cell', 'Phone'], 'Title', ['f.mobile', 'title', 'f.phone']],
	[['Website', 'URL'], 'Person', ['f.site', 'title']],
	[['Website', 'URL'], 'Company name', ['f.site', 'title']],
	[['Website', 'URL'], 'Name', ['f.site', 'title']],
	[['Website', 'URL'], 'Title', ['f.site', 'title']],
	[['Role', 'Position'], 'Person', ['f.role', 'title']],
	[['Role', 'Position'], 'Company name', ['f.role', 'title']],
	[['Role', 'Position'], 'Name', ['f.role', 'title']],
	[['Role', 'Position'], 'Title', ['f.role', 'title']],
	[['When', 'Date'], 'Person', ['title', '']],
	[['When', 'Date'], 'Company name', ['title', '']],
	[['When', 'Date'], 'Name', ['title', '']],
	[['When', 'Date'], 'Title', ['title', '']],
	[['Person', 'Person'], 'Person', ['title', '']],
	[['Person', 'Person'], 'Company name', ['title', '']],
	[['Person', 'Person'], 'Name', ['title', '']],
	[['Person', 'Person'], 'Title', ['title', '']],
	[['value', 'Email Value', 'phoneValue'], 'Person', ['title', 'f.email', 'f.phone']],
	[['value', 'Email Value', 'phoneValue'], 'Company name', ['title', 'f.email', 'f.phone']],
	[['value', 'Email Value', 'phoneValue'], 'Name', ['title', 'f.email', 'f.phone']],
	[['value', 'Email Value', 'phoneValue'], 'Title', ['title', 'f.email', 'f.phone']]
];

describe('which column is which', () => {
	it.each(GUESSES)('%j for %s', (columns, title, want) => {
		expect(guess(columns, FIELDS, title)).toEqual(want);
	});

	it('a field’s key, a label of its own, a kind', () => {
		const fields: Field[] = [
			{ key: 'town', label: 'City', kind: 'text', long: false },
			{ key: 'notes', label: 'Remarks', kind: 'text', long: true },
			{ key: 'price', label: 'Cost', kind: 'money', long: false },
			{ key: 'web', label: 'Link', kind: 'web', long: false }
		];
		expect(guess(['town', 'Remarks', 'Fee', 'Website', 'Name'], fields, 'Name')).toEqual([
			'f.town',
			'f.notes',
			'f.price',
			'f.web',
			'title'
		]);
		expect(guess(['Notes', 'Price', 'Link', 'Url', 'Title'], fields, 'Name')).toEqual([
			'f.notes',
			'f.price',
			'f.web',
			'',
			'title'
		]);
		expect(guess(['Comments', 'Amount'], fields, 'Name')).toEqual(['f.notes', 'f.price']);
	});
});

describe('rows for kb-api', () => {
	const table: Table = {
		columns: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
		rows: [
			['Ada ', ' Lovelace', 'Paris', 'Rome', 'a', 'b;c', 'One.', 'Two.', 'X', 'Y'],
			['', 'Bob', '', 'Rome', '', '', '', '', ' ', 'z'],
			[
				'\u00a0Zo\u00eb\u3000',
				'\ud83d\ude00'.repeat(1999) + 'x',
				'\u2028',
				'Oslo',
				' t ',
				'',
				'Three.',
				' ',
				'',
				''
			]
		],
		lines: [2, 3, 4]
	};
	const fields: Field[] = [
		{ key: 'city', label: 'City', kind: 'text', long: false },
		{ key: 'tags', label: 'Tags', kind: 'tags', long: false },
		{ key: 'about', label: 'About', kind: 'text', long: true },
		{ key: 'see', label: 'See', kind: 'link', long: false }
	];
	it('columns joined', () => {
		expect(
			rows(
				table,
				[
					'title',
					'title',
					'f.city',
					'f.city',
					'f.tags',
					'f.tags',
					'f.about',
					'f.about',
					'f.see',
					'f.see'
				],
				fields
			)
		).toEqual([
			{
				title: 'Ada Lovelace',
				cells: { city: 'Paris', tags: 'a;b;c', about: 'One.\nTwo.', see: 'X;Y' }
			},
			{ title: 'Bob', cells: { city: 'Rome', see: 'z' } },
			{
				title: 'Zo\u00eb ' + '\ud83d\ude00'.repeat(1996),
				cells: { city: 'Oslo', tags: ' t ', about: 'Three.' }
			}
		]);
	});
	it('what goes nowhere is left out', () => {
		expect(rows(table, ['title', '', '', '', '', '', '', '', '', ''], fields)).toEqual([
			{ title: 'Ada', cells: {} },
			{ title: '', cells: {} },
			{ title: 'Zo\u00eb', cells: {} }
		]);
	});
	it('columns in another order', () => {
		expect(
			rows(
				table,
				[
					'f.city',
					'title',
					'f.see',
					'',
					'f.about',
					'f.about',
					'title',
					'f.tags',
					'f.nothing',
					'f.city'
				],
				fields
			)
		).toEqual([
			{
				title: 'Lovelace One.',
				cells: { city: 'Ada ', tags: 'Two.', about: 'a\nb;c', see: 'Paris' }
			},
			{ title: 'Bob', cells: { city: 'z' } },
			{
				title: '\ud83d\ude00'.repeat(1999) + 'x',
				cells: { city: '\u00a0Zo\u00eb\u3000', about: ' t ' }
			}
		]);
	});
});

it('what a column holds, for example', () => {
	const table = read(
		bytes('a,b\n , x\n' + 'one two three four five six seven eight nine ten,y\nz,\n,w\n')
	);
	expect([sample(table, 0), sample(table, 1)]).toEqual([
		'one two three four five six seven...; z',
		' x; y; w'
	]);
});
