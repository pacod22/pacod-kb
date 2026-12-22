// Python's answers (generated): how the Python UI read Ingest's forms (web/routers/pipeline.py
// _truthy, _tri_state, ingest_submit, ingest_urls_submit; pydantic's bool for a space's `replace`),
// a picked folder's files (web/routers/ingest.py _folder, _hidden), and what the page offered
// (ingest_context; the settings as pipeline/ingest.html read them).
import { describe, expect, it } from 'vitest';
import * as ingest from './ingest.ts';

describe('the shared forms, as the Python UI read them', () => {
	it('reads a yes as _truthy did, trusted and JSON as ingest_submit did', () => {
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
		for (const [sent, yes, , trusted, json] of cases)
			expect(
				[ingest.truthy(sent), ingest.trustedOf(sent), ingest.jsonConvertOf(sent)],
				JSON.stringify(sent)
			).toEqual([yes, trusted, json]);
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

	it('takes the web pages’ addresses as ingest_urls_submit did: splitlines(), strip(), none empty', () => {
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

describe('the reading options, as the one form sends them', () => {
	const of = (fields: Record<string, string>, mode?: 'basic' | 'advanced') =>
		ingest.readingOptionsOf((name) => fields[name] ?? '', mode);

	it('are what was chosen, and nothing of what was not', () => {
		expect(of({})).toEqual({});
		expect(
			of({
				doc_type: 'report',
				llm_convert: 'TRUE',
				validate_language: 'auto',
				trusted: 'auto',
				json_convert: 'off',
				vectors: 'false'
			})
		).toEqual({
			doc_type: 'report',
			llm_convert: 'true',
			validate_language: 'auto',
			json_convert: false,
			vectors: false
		});
		expect(of({ llm_convert: 'maybe', trusted: 'bypass', vectors: 'true' })).toEqual({
			trusted: true
		});
	});

	it('send no conversion in Advanced mode, which kb-api has done by AI', () => {
		expect(of({ llm_convert: 'false', doc_type: 'paper' }, 'advanced')).toEqual({
			doc_type: 'paper'
		});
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

describe('what a shared space’s forms say', () => {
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
});

describe('what became of one file Ingest sent by itself', () => {
	const DOCS = '/kb/spaces/spc_me/documents';
	const sent = (status: number, result: unknown) => ingest.sentFile('a.md', status, result, DOCS);

	it('is added when the action sends the browser on to the space’s documents', () => {
		expect(sent(200, { type: 'redirect', status: 303, location: `${DOCS}?done=added` })).toEqual({
			added: true,
			location: `${DOCS}?done=added`
		});
		expect(sent(200, { type: 'success', status: 200 })).toEqual({ added: true, location: DOCS });
	});

	it('stops the upload when it is sent anywhere else: the sign-in ended', () => {
		const told = sent(200, {
			type: 'redirect',
			status: 303,
			location: '/kb/login?ended=1&next=%2Fkb%2Fspaces%2Fspc_me%2Ffiles'
		});
		expect(told).toMatchObject({ added: false, stop: true });
		expect(told).toHaveProperty(
			'line',
			expect.stringMatching(/^a\.md: it was not added: .*sign-in/)
		);
	});

	it('names the file once: the action’s own lines name it, its others do not', () => {
		const taken = 'a.md: That name is taken. Tick “Replace” to put this one in its place.';
		expect(sent(409, { type: 'failure', status: 409, data: { error: taken } })).toEqual({
			added: false,
			stop: false,
			line: taken
		});
		expect(
			sent(400, { type: 'failure', status: 400, data: { error: 'It could not be read.' } })
		).toEqual({
			added: false,
			stop: false,
			line: 'a.md: It could not be read.'
		});
		expect(sent(500, { type: 'failure', status: 500 })).toMatchObject({
			line: 'a.md: it was not added (500).'
		});
	});

	it('says an error’s own message; one of the person (401, 403) stops the upload', () => {
		const tooLarge = {
			type: 'error',
			status: 413,
			error: { message: 'At most 200 MB can be sent at once.' }
		};
		expect(sent(413, tooLarge)).toEqual({
			added: false,
			stop: false,
			line: 'a.md: At most 200 MB can be sent at once.'
		});
		const notAllowed = {
			type: 'error',
			status: 403,
			error: { message: 'You may only read this space.' }
		};
		expect(sent(403, notAllowed)).toEqual({
			added: false,
			stop: true,
			line: 'a.md: You may only read this space.'
		});
		expect(sent(500, { type: 'error', status: 500, error: {} })).toMatchObject({
			stop: false,
			line: 'a.md: it was not added (500).'
		});
	});

	it('says an answer that is not an action’s (a proxy’s page), and goes on', () => {
		expect(sent(502, null)).toEqual({
			added: false,
			stop: false,
			line: "a.md: it was not added: the server's answer could not be read (502)."
		});
		expect(sent(200, { something: 'else' })).toMatchObject({ added: false, stop: false });
	});
});

describe('a picked file, read before it is sent', () => {
	it('is sent from memory: its name, type, date and contents as they were', async () => {
		const picked = new File(['# a'], 'a.md', {
			type: 'text/markdown',
			lastModified: 1_700_000_000_000
		});
		const read = await ingest.readFirst(picked, 1024);
		expect(read).not.toBe(picked);
		expect([read?.name, read?.type, read?.lastModified, await read?.text()]).toEqual([
			'a.md',
			'text/markdown',
			1_700_000_000_000,
			'# a'
		]);
	});

	it('is none when the browser cannot read it (moved, deleted, changed)', async () => {
		const gone = new File(['x'], 'gone.md');
		gone.arrayBuffer = () =>
			Promise.reject(new DOMException('The operation was aborted.', 'AbortError'));
		expect(await ingest.readFirst(gone, 1024)).toBeNull();
	});

	it('is sent as it is, unread, when it is larger than the server takes', async () => {
		const large = new File(['x'.repeat(2048)], 'large.pdf');
		let reads = 0;
		large.arrayBuffer = () => {
			reads += 1;
			return Promise.reject(new Error('not to be read'));
		};
		expect(await ingest.readFirst(large, 1024)).toBe(large);
		expect(reads).toBe(0);
	});
});
