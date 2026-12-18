// Python's answers (generated): how the Python UI read Ingest's forms (web/routers/pipeline.py
// _truthy, _tri_state, ingest_submit, ingest_urls_submit; pydantic's bool for a space's `replace`),
// a picked folder's files (web/routers/ingest.py _folder, _hidden), and what the page offered
// (ingest_context; the settings as pipeline/ingest.html read them).
import { describe, expect, it } from 'vitest';
import * as ingest from './ingest.ts';

describe('the shared forms, as the Python UI read them', () => {
	it('reads a yes as _truthy did, auto as _tri_state did, trusted and JSON as ingest_submit did', () => {
		// [what was sent, _truthy, _tri_state, trusted, json_convert]
		const cases: [string, boolean, boolean | null, boolean, boolean][] = [
			['', false, false, false, true],
			['auto', false, null, false, true],
			['Auto', false, false, false, true],
			['AUTO', false, false, false, true],
			['true', true, true, true, true],
			['TRUE', true, true, true, true],
			['True', true, true, true, true],
			[' true ', true, true, false, true],
			['\ttrue\n', true, true, false, true],
			['on', true, true, false, true],
			['On', true, true, false, true],
			['yes', true, true, true, true],
			['YES', true, true, true, true],
			['1', true, true, true, true],
			[' 1', true, true, false, true],
			['y', false, false, false, true],
			['t', false, false, false, true],
			['false', false, false, false, false],
			['False', false, false, false, false],
			['0', false, false, false, false],
			['off', false, false, false, false],
			['no', false, false, false, false],
			['No', false, false, false, false],
			['f', false, false, false, true],
			['n', false, false, false, true],
			['\u3000yes\u2028', true, true, false, true],
			['yes\u200b', false, false, false, true],
			['ON\u001c', true, true, false, true],
			['tRuE', true, true, true, true],
			['\u0130', false, false, false, true],
			['\u212a', false, false, false, true],
			['1.0', false, false, false, true],
			['true!', false, false, false, true],
			['bypass', false, false, true, true],
			['BYPASS', false, false, true, true],
			[' bypass', false, false, false, true],
			['nO', false, false, false, false],
			['ofF', false, false, false, false],
			['2', false, false, false, true],
			['maybe', false, false, false, true],
			['ye', false, false, false, true],
			['\u00a0on\u0085', true, true, false, true],
			[' false', false, false, false, true],
			['off\n', false, false, false, true],
			['No ', false, false, false, true]
		];
		for (const [sent, yes, tri, trusted, json] of cases)
			expect(
				[
					ingest.truthy(sent),
					ingest.triState(sent),
					ingest.trustedOf(sent),
					ingest.jsonConvertOf(sent)
				],
				JSON.stringify(sent)
			).toEqual([yes, tri, trusted, json]);
	});

	it('reads a space’s `replace` as pydantic did: null for its 422', () => {
		const cases: [string, boolean | null][] = [
			['', null],
			['auto', null],
			['Auto', null],
			['AUTO', null],
			['true', true],
			['TRUE', true],
			['True', true],
			[' true ', null],
			['\ttrue\n', null],
			['on', true],
			['On', true],
			['yes', true],
			['YES', true],
			['1', true],
			[' 1', null],
			['y', true],
			['t', true],
			['false', false],
			['False', false],
			['0', false],
			['off', false],
			['no', false],
			['No', false],
			['f', false],
			['n', false],
			['\u3000yes\u2028', null],
			['yes\u200b', null],
			['ON\u001c', null],
			['tRuE', true],
			['\u0130', null],
			['\u212a', null],
			['1.0', null],
			['true!', null],
			['bypass', null],
			['BYPASS', null],
			[' bypass', null],
			['nO', false],
			['ofF', false],
			['2', null],
			['maybe', null],
			['ye', null],
			['\u00a0on\u0085', null],
			[' false', null],
			['off\n', null],
			['No ', null]
		];
		for (const [sent, read] of cases)
			expect(ingest.formBool(sent), JSON.stringify(sent)).toBe(read);
	});

	it('names a file as ingest_submit did: NFC, then quote(name, safe="._-")', () => {
		const cases: [string, string][] = [
			['', 'upload'],
			['a.pdf', 'a.pdf'],
			[
				'\u0417\u0430\u043a\u043e\u043d (1)!.pdf',
				'%D0%97%D0%B0%D0%BA%D0%BE%D0%BD%20%281%29%21.pdf'
			],
			["it's*~.md", 'it%27s%2A~.md'],
			['e\u0301.txt', '%C3%A9.txt'],
			['a b+c&d=e/f\\g?.html', 'a%20b%2Bc%26d%3De%2Ff%5Cg%3F.html'],
			['\ud83d\ude00.md', '%F0%9F%98%80.md'],
			['100%.pdf', '100%25.pdf'],
			['a%22b', 'a%2522b'],
			['~_-.', '~_-.'],
			['\u00e9', '%C3%A9'],
			['#[]@$;,:', '%23%5B%5D%40%24%3B%2C%3A'],
			['\u212b\ufb01', '%C3%85%EF%AC%81'],
			['x\u0000y', 'x%00y'],
			['\u4e2d\u6587.docx', '%E4%B8%AD%E6%96%87.docx']
		];
		for (const [name, sent] of cases)
			expect(ingest.uploadName(name), JSON.stringify(name)).toBe(sent);
	});

	it('takes the bulk form’s addresses as ingest_urls_submit did: splitlines(), strip(), none empty', () => {
		const cases: [string, string[]][] = [
			['', []],
			['\n', []],
			['https://a', ['https://a']],
			[' https://a \r\nhttps://b', ['https://a', 'https://b']],
			[
				'a\rb\nc\r\nd\u000be\ff\u001cg\u001dh\u001ei\u0085j\u2028k\u2029l',
				['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l']
			],
			['a\r\r\nb', ['a', 'b']],
			['\t\n \u3000\n\u00a0x\u00a0\n', ['x']],
			['a\u001fb', ['a\u001fb']],
			['one two\nthree', ['one two', 'three']],
			['a\n\n\n', ['a']],
			['\ufeffhttps://x', ['\ufeffhttps://x']]
		];
		for (const [text, urls] of cases)
			expect(ingest.urlsOf(text), JSON.stringify(text)).toEqual(urls);
	});
});

describe('a picked folder’s files, as add_files read them', () => {
	it('finds where each came from as _folder did, and its hidden ones as _hidden did', () => {
		// [the paths sent, the file's index, its name, _folder, _hidden of that and the name]
		const cases: [string[], number, string, string, boolean][] = [
			[[], 0, 'a.md', '', false],
			[[], 0, 'dir/a.md', 'dir/a.md', false],
			[[], 0, 'dir\\a.md', 'dir\\a.md', false],
			[[''], 0, 'dir/a.md', 'dir/a.md', false],
			[['x/a.md'], 0, 'a.md', 'x/a.md', false],
			[['x/a.md'], 1, 'b.md', '', false],
			[['Pics/.DS_Store'], 0, '.DS_Store', 'Pics/.DS_Store', true],
			[[''], 0, '.env', '', false],
			[['Pics/.git/x.md'], 0, 'x.md', 'Pics/.git/x.md', true],
			[['Pics/./ok.md'], 0, 'ok.md', 'Pics/./ok.md', false],
			[['Pics/../ok.md'], 0, 'ok.md', 'Pics/../ok.md', false],
			[['a/b'], 0, '.hidden', 'a/b', true],
			[['..a/b.md'], 0, 'b.md', '..a/b.md', true],
			[['.x'], 0, 'y', '.x', true],
			[['a\\.b\\c.md'], 0, 'c.md', 'a\\.b\\c.md', true],
			[['', 'a/.b'], 1, 'c', 'a/.b', true],
			[[], 0, '.a/b.md', '.a/b.md', true],
			[[], 0, '', '', false]
		];
		for (const [paths, index, name, folder, hidden] of cases) {
			const found = ingest.folderOf(paths, index, name);
			expect([found, ingest.hiddenFile(found, name)], JSON.stringify([paths, index, name])).toEqual(
				[folder, hidden]
			);
		}
	});
});

describe('what the shared forms offer', () => {
	it('offers the documents ingest_context did, each as the select drew it', () => {
		const manifests = [
			{ doc_id: 'abcdef1234567', title: 'A law', status: 'ok' },
			{ doc_id: 'failed01', title: 'x', status: 'failed' },
			{ doc_id: 'replaced', title: 'x', status: 'ok', valid_until: '2026-01-01' },
			{ doc_id: 'zero', title: 'x', status: 'ok', valid_until: '' },
			{ doc_id: 'none', title: 'x', status: 'ok', valid_until: null },
			{ doc_id: '', title: 'x', status: 'ok' },
			{ title: 'no id', status: 'ok' },
			{ doc_id: 'untitled', status: 'ok' },
			{
				doc_id:
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				title:
					'\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\ud83d\ude00x',
				status: 'ok'
			},
			{ doc_id: 's', title: '', status: 'OK' },
			{ doc_id: 't', title: '<b>&</b>', status: 'ok', valid_until: 0 },
			{ doc_id: 'u', title: 'x', status: 'ok', valid_until: [] },
			{ doc_id: 'v', title: 'x', status: 'ok', valid_until: false }
		];
		expect(ingest.supersedable(manifests)).toEqual([
			{ value: 'abcdef1234567', text: 'abcdef12 \u00b7 A law' },
			{ value: 'zero', text: 'zero \u00b7 x' },
			{ value: 'none', text: 'none \u00b7 x' },
			{ value: 'untitled', text: 'untitled \u00b7 Untitled' },
			{
				value:
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				text: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00 \u00b7 \u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\u0422\ud83d\ude00'
			},
			{ value: 't', text: 't \u00b7 <b>&</b>' },
			{ value: 'u', text: 'u \u00b7 x' },
			{ value: 'v', text: 'v \u00b7 x' }
		]);
	});

	it('says what the settings say as the page read them: on unless false, the project when there is one', () => {
		const cases: [unknown, { security: boolean; language: boolean; project: string }][] = [
			[{}, { security: true, language: true, project: '' }],
			[{ content_security_enabled: false }, { security: false, language: true, project: '' }],
			[
				{ content_security_enabled: 0, language_validation_enabled: '' },
				{ security: false, language: false, project: '' }
			],
			[
				{ content_security_enabled: null, language_validation_enabled: [] },
				{ security: false, language: false, project: '' }
			],
			[
				{ content_security_enabled: 'no', language_validation_enabled: {} },
				{ security: true, language: false, project: '' }
			],
			[{ active_project: 'laws' }, { security: true, language: true, project: 'laws' }],
			[{ active_project: '' }, { security: true, language: true, project: '' }],
			[{ active_project: 0 }, { security: true, language: true, project: '' }],
			[{ active_project: 7 }, { security: true, language: true, project: '7' }],
			[{ active_project: true }, { security: true, language: true, project: 'True' }],
			[{ active_project: null }, { security: true, language: true, project: '' }],
			[{ active_project: '<i>x</i>' }, { security: true, language: true, project: '<i>x</i>' }],
			[{ active_project: 1.5 }, { security: true, language: true, project: '1.5' }]
		];
		for (const [settings, said] of cases)
			expect(ingest.settingsShown(settings), JSON.stringify(settings)).toEqual(said);
	});

	it('says today as date.today().isoformat() did: the day where the server is', () => {
		// Both ends of a local day: one of them is another day in UTC, wherever the tests run but there.
		expect(ingest.today(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01');
		expect(ingest.today(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
		expect(ingest.today(new Date(999, 2, 5, 12))).toBe('0999-03-05');
	});
});
