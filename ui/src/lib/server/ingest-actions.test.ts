// Ingest against a stub kb-api and pipeline (web/routers/ingest.py ingest_page, add_files,
// add_page; web/routers/pipeline.py ingest_submit, ingest_urls_submit; tests/test_web_ingest.py,
// test_web_spaces.py's Ingest cases): what the page offers whom, and what each form sends.
import { describe, expect, it } from 'vitest';
import type { CountedSpace, SpaceTree } from '#lib/api/levels.ts';
import type { PageData } from '../../routes/(app)/pipeline/ingest/$types';
import * as shared from '../../routes/(app)/pipeline/ingest/+page.server.ts';
import * as files from '../../routes/(app)/spaces/[space_id=id]/files/+page.server.ts';
import * as pages from '../../routes/(app)/spaces/[space_id=id]/pages/+page.server.ts';
import {
	BOUNDARY,
	event,
	formOf,
	garbled,
	ok,
	refused,
	stubKbApi,
	viewing
} from './stub-kb-api.ts';

const stub = stubKbApi();

type Role = 'admin' | 'editor' | 'viewer' | null;
const personOf = (role: Role, levels = true) => ({
	sub: 'usr_me',
	name: 'Me',
	email: 'me@x',
	role,
	permissions: [],
	levels
});

function spaceOf(
	id: string,
	kind: CountedSpace['kind'],
	name: string,
	write: boolean
): CountedSpace {
	const may = { read: true, write, define: false, curate: false, members: false };
	const counts = { documents: 0, entries: 0, waiting: 0 };
	return { id, kind, organisation_id: 'org', name, ready: true, for_agents: false, may, ...counts };
}

/** Acme (theirs to read only), their private space in it and its Sales (theirs to add to), its HR
 * (to read only); Beta, theirs to add to. */
const TREE: SpaceTree = {
	organisations: [
		{
			...spaceOf('spc_acme', 'organisation', 'Acme', false),
			private: spaceOf('spc_me', 'private', '', true),
			workspaces: [
				spaceOf('spc_sales', 'workspace', 'Sales', true),
				spaceOf('spc_hr', 'workspace', 'HR', false)
			],
			leavers: 0
		},
		{
			...spaceOf('spc_beta', 'organisation', 'Beta', true),
			private: null,
			workspaces: [],
			leavers: 0
		}
	],
	id_admin: false,
	shared: false
};

type Shown = PageData;

/** The page as `role` sees it at `path` (under /kb/pipeline/ingest, or a space's files page). */
async function page(query: string, role: Role, levels = true): Promise<Shown> {
	const asked = viewing(`/pipeline/ingest${query}`) as { locals: object; url: URL };
	return (await shared.load({
		...asked,
		locals: { ...asked.locals, person: personOf(role, levels) },
		params: {}
	} as never)) as Shown;
}

const ids = (shown: Shown) => shown.groups.map(([name, group]) => [name, group.map((p) => p.id)]);
const asked = () => stub.sent.map((s) => `${s.method} ${s.path}`);

const SHARED = 'The shared law';

function sharedProject() {
	stub.answers['GET /settings'] = ok({ active_project: 'laws', content_security_enabled: false });
	stub.answers['GET /documents'] = ok({
		documents: [
			{ doc_id: 'abcdef1234', title: SHARED, status: 'ok' },
			{ doc_id: 'failed01', title: 'Failed', status: 'failed' },
			{ doc_id: 'replaced', title: 'Old', status: 'ok', valid_until: '2026-01-01' },
			{ title: 'No id', status: 'ok' },
			{ doc_id: 'untitled', status: 'ok' },
			{ doc_id: 'long0001', title: `${'Т'.repeat(64)}\u{1F600}x`, status: 'ok' },
			'not a manifest'
		]
	});
}

describe('the page', () => {
	it('offers someone with spaces alone those they may add to, the first chosen, and asks the pipeline nothing', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		const shown = await page('', null);
		expect(ids(shown)).toEqual([
			['Acme', ['spc_me', 'spc_sales']],
			['Beta', ['spc_beta']]
		]);
		expect(shown).toMatchObject({ shared: false, editor: false, trouble: '', offer: null });
		expect(shown.place?.id).toBe('spc_me');
		expect(asked()).toEqual(['GET /v1/spaces']);
	});

	it('chooses the space asked for (the last one given), and none they may not add to', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		expect((await page('?where=spc_sales', null)).place?.title).toBe('Sales');
		expect((await page('?where=spc_hr&where=spc_beta', 'editor')).place?.id).toBe('spc_beta');
		stub.sent.length = 0;
		for (const where of ['spc_hr', 'spc_acme', 'spc_0', 'nonsense', 'shared', 'SPC_ME'])
			await expect(page(`?where=${where}`, null), where).rejects.toMatchObject({
				status: 404
			});
		// The shared project is no page for someone without a kb role.
		expect(asked().filter((a) => !a.endsWith('/v1/spaces'))).toEqual([]);
	});

	it('offers kb’s editors the shared project first, with what a new document may supersede', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		sharedProject();
		const shown = await page('?supersedes=abcdef1234', 'editor');
		expect(shown.place).toBeNull();
		expect(ids(shown)).toEqual([
			['Acme', ['spc_me', 'spc_sales']],
			['Beta', ['spc_beta']]
		]);
		expect(shown.offer).toMatchObject({
			prefill: 'abcdef1234',
			settings: { security: false, language: true, project: 'laws' },
			documents: [
				{ value: 'abcdef1234', text: `abcdef12 · ${SHARED}` },
				{ value: 'untitled', text: 'untitled · Untitled' },
				{ value: 'long0001', text: `long0001 · ${'Т'.repeat(64)}\u{1F600}` }
			]
		});
		expect(shown.offer?.today).toMatch(/^\d{4}-\d\d-\d\d$/);
		expect((await page('?where=spc_me', 'editor')).place?.kind).toBe('private');
	});

	it('chooses a viewer’s first space, the shared project still offered beside it', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		sharedProject();
		const shown = await page('', 'viewer');
		expect(shown).toMatchObject({ shared: true, editor: false });
		expect(shown.place?.id).toBe('spc_me');
		expect((await page('?where=shared', 'viewer')).place).toBeNull();
	});

	it('asks kb-api nothing for someone without the levels', async () => {
		sharedProject();
		const shown = await page('', 'admin', false);
		expect(shown).toMatchObject({ groups: [], place: null, shared: true, editor: true });
		expect(asked().sort()).toEqual(['GET /documents', 'GET /settings']);
		await expect(page('?where=spc_me', 'admin', false)).rejects.toMatchObject({ status: 404 });
	});

	it('still offers the shared project when kb-api fails, with why; anyone else gets the refusal', async () => {
		sharedProject();
		stub.answers['GET /v1/spaces'] = refused(503, 'unavailable', 'kb-api is starting.');
		const shown = await page('', 'editor');
		expect(shown).toMatchObject({ trouble: 'kb-api is starting.', groups: [], place: null });
		expect(shown.offer?.documents).toHaveLength(3);
		await expect(page('', null)).rejects.toMatchObject({
			status: 503,
			body: { message: 'kb-api is starting.' }
		});
		stub.answers['GET /v1/spaces'] = refused(401, 'ended', 'Sign in again.');
		await expect(page('', 'editor')).rejects.toMatchObject({ status: 401 });
	});

	it('offers nothing to supersede, and the defaults, when the pipeline does not answer', async () => {
		stub.answers['GET /settings'] = ok({ detail: 'down' }, 500);
		stub.answers['GET /documents'] = garbled();
		const shown = await page('', 'editor', false);
		expect(shown.offer).toMatchObject({
			documents: [],
			settings: { security: true, language: true, project: '' }
		});
		stub.answers['GET /settings'] = ok(['not', 'settings']);
		expect((await page('', 'editor', false)).offer?.settings.project).toBe('');
		// `_get_json` took a 200 alone.
		stub.answers['GET /settings'] = ok(
			{ active_project: 'laws', content_security_enabled: 0 },
			201
		);
		expect((await page('', 'editor', false)).offer?.settings).toEqual({
			security: true,
			language: true,
			project: ''
		});
	});

	it('finds no space by a `where` that is no id, as `check_id` did', async () => {
		const odd = structuredClone(TREE);
		odd.organisations[1].id = 'Spc_Beta';
		stub.answers['GET /v1/spaces'] = ok(odd);
		await expect(page('?where=Spc_Beta', null)).rejects.toMatchObject({ status: 404 });
		expect((await page('', null)).groups.map(([, g]) => g.map((p) => p.id))).toEqual([
			['spc_me', 'spc_sales'],
			['Spc_Beta']
		]);
	});

	it('says what was done', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		expect((await page('?done=added', null)).done).toBe(
			'Added. It can be found as soon as it has been read.'
		);
		expect((await page('', null)).done).toBeNull();
	});
});

// ---- the shared project ------------------------------------------------------------------------

type Outcome = { status: number; body: unknown };

async function outcome(call: unknown): Promise<Outcome> {
	const result = (await call) as { status?: number; data?: unknown } | undefined;
	return { status: result?.status ?? 200, body: result?.data ?? result };
}

/** A file as a browser sends it: its name as given (empty for a picker left empty), its type. */
const fileOf = (name: string, content = 'x', type = 'application/octet-stream') => ({
	name,
	content,
	type
});
type Part = [string, string | ReturnType<typeof fileOf>];

/** A form as a browser sends it, written by hand: Node's own FormData leaves out the empty name
 * a browser sends for a picker left empty, which then reads as a text field. */
function browser(parts: Part[]): string {
	const part = ([name, value]: Part) =>
		typeof value === 'string'
			? `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`
			: `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"; filename="${value.name}"\r\nContent-Type: ${value.type}\r\n\r\n${value.content}\r\n`;
	return parts.map(part).join('') + `--${BOUNDARY}--\r\n`;
}

const editor = { sub: 'usr_me', role: 'editor' } as const;
const posting = (action: 'ingest' | 'urls', pairs: Part[]) =>
	outcome(shared.actions[action](event(browser(pairs), {}, '', editor) as never));

describe('the shared forms', () => {
	it('are the page’s two actions, which the gate holds to editors', () => {
		expect(Object.keys(shared.actions)).toEqual(['ingest', 'urls']);
	});

	it('send a web page as the pipeline takes it, the options read as the Python UI read them', async () => {
		stub.answers['POST /ingest/url'] = ok({ job_id: 'job-1' });
		expect(
			await posting('ingest', [
				['ingest_type', 'url'],
				['url', 'https://example.com/a.json'],
				['doc_type', ''],
				['source_version', '2026-12'],
				['supersedes', ''],
				['json_convert', 'OFF'],
				['llm_convert', 'auto'],
				['validate_language', ' Yes\t'],
				['trusted', 'Bypass']
			])
		).toEqual({ status: 200, body: { which: 'ingest', job: 'job-1' } });
		await posting('ingest', [
			['url', 'https://example.com/b'],
			['supersedes', 'abc'],
			['llm_convert', 'false'],
			['validate_language', 'Auto'],
			['trusted', ' true']
		]);
		// A web page's address is no upload: fetch may follow a redirect as it likes.
		expect(stub.sent.map((s) => s.redirect)).toEqual(['follow', 'follow']);
		expect(stub.sent.map((s) => s.json)).toEqual([
			{
				url: 'https://example.com/a.json',
				doc_type: 'generic',
				source_version: '2026-12',
				supersedes: null,
				skip_index: false,
				json_convert: false,
				llm_convert: null,
				validate_language: true,
				trusted: true
			},
			{
				url: 'https://example.com/b',
				doc_type: 'generic',
				source_version: '',
				supersedes: 'abc',
				skip_index: false,
				json_convert: true,
				llm_convert: false,
				validate_language: false,
				trusted: false
			}
		]);
	});

	it('send a file as a form of its own, its name as the Python UI encoded it', async () => {
		stub.answers['POST /ingest/file'] = ok({ job_id: 'job-2' });
		const file = fileOf('Закон (1)!.pdf', '%PDF-1.7', 'application/pdf');
		expect(
			await posting('ingest', [
				['ingest_type', 'file'],
				['url', 'https://ignored.example'],
				['file', file],
				['doc_type', 'regulation'],
				['source_version', '2026-12-18'],
				['supersedes', 'abcdef1234'],
				['json_convert', 'true'],
				['llm_convert', 'true'],
				['validate_language', 'whatever'],
				['trusted', 'auto']
			])
		).toEqual({ status: 200, body: { which: 'ingest', job: 'job-2' } });
		const [sent] = stub.sent;
		expect(sent.path).toBe('/ingest/file');
		// Never cloned to follow a redirect: the file is not held twice (`UPLOAD`).
		expect(sent.redirect).toBe('error');
		const form = sent.form!;
		expect([...form.keys()]).toEqual([
			'doc_type',
			'source_version',
			'supersedes',
			'skip_index',
			'json_convert',
			'llm_convert',
			'validate_language',
			'trusted',
			'file'
		]);
		expect(Object.fromEntries([...form].filter(([k]) => k !== 'file'))).toEqual({
			doc_type: 'regulation',
			source_version: '2026-12-18',
			supersedes: 'abcdef1234',
			skip_index: 'false',
			json_convert: 'true',
			llm_convert: 'true',
			validate_language: 'whatever',
			trusted: 'false'
		});
		const upload = form.get('file') as File;
		expect(upload.name).toBe('%D0%97%D0%B0%D0%BA%D0%BE%D0%BD%20%281%29%21.pdf');
		expect([upload.type, await upload.text()]).toEqual(['application/pdf', '%PDF-1.7']);
	});

	it('name a file sent without a name "upload", as the Python UI did', async () => {
		stub.answers['POST /ingest/file'] = ok({ job_id: 'job-3' });
		await posting('ingest', [
			['ingest_type', 'file'],
			['file', fileOf('', 'x')]
		]);
		const upload = stub.sent[0].form!.get('file') as File;
		expect([upload.name, upload.type]).toEqual(['upload', 'application/octet-stream']);
	});

	it('read each field as FastAPI did: the last one sent, an empty one or none its default', async () => {
		stub.answers['POST /ingest/url'] = ok({ job_id: 'job-5' });
		stub.answers['POST /ingest/file'] = ok({ job_id: 'job-6' });
		await posting('ingest', [
			['url', 'https://example.com/first'],
			['ingest_type', 'url'],
			['file', fileOf('kept-out.pdf')],
			['json_convert', 'markdown'],
			['llm_convert', ''],
			['url', 'https://example.com/last']
		]);
		await posting('ingest', [
			['ingest_type', 'file'],
			['file', fileOf('empty.txt', '')],
			['validate_language', 'off']
		]);
		const [url, file] = stub.sent;
		expect([url.path, url.json]).toMatchObject([
			'/ingest/url',
			{ url: 'https://example.com/last', json_convert: true, llm_convert: null }
		]);
		expect(file.path).toBe('/ingest/file');
		const form = file.form!;
		expect([form.get('llm_convert'), form.get('validate_language')]).toEqual(['auto', 'off']);
		const upload = form.get('file') as File;
		expect([upload.name, upload.size]).toEqual(['empty.txt', 0]);
	});

	it('refuse a picker left empty, or no URL, without asking the pipeline', async () => {
		const refusing = [
			[
				['ingest_type', 'file'],
				['file', fileOf('', '')]
			],
			[
				['ingest_type', 'url'],
				['url', '']
			],
			[['ingest_type', 'file']],
			[
				['ingest_type', 'file'],
				['file', 'text, no file']
			]
		] as Part[][];
		const said = [];
		for (const pairs of refusing) said.push(await posting('ingest', pairs));
		expect(said).toEqual([
			{ status: 400, body: { which: 'ingest', message: 'Choose a file.' } },
			...Array(3).fill({ status: 400, body: { which: 'ingest', message: 'Enter a URL.' } })
		]);
		expect(stub.sent).toEqual([]);
	});

	it('send the bulk form’s addresses one a line, their spaces taken off, as one job', async () => {
		stub.answers['POST /ingest/urls'] = ok({ job_id: 'job-4' });
		expect(
			await posting('urls', [
				['urls_text', ' https://a.example/1 \r\n\r\n\thttps://b.example/2 https://c.example\x85'],
				['doc_type', 'article'],
				['llm_convert', 'true'],
				['trusted', 'yes']
			])
		).toEqual({ status: 200, body: { which: 'urls', job: 'job-4' } });
		expect(stub.sent[0].json).toEqual({
			urls: ['https://a.example/1', 'https://b.example/2', 'https://c.example'],
			doc_type: 'article',
			source_version: '',
			skip_index: false,
			llm_convert: true,
			validate_language: null,
			trusted: true
		});
		expect(await posting('urls', [['urls_text', ' \n　\n']])).toEqual({
			status: 400,
			body: { which: 'urls', message: 'No URLs provided.' }
		});
		expect(stub.sent).toHaveLength(1);
	});

	it('say the pipeline’s refusals, and an answer that starts no job', async () => {
		const web = [['url', 'https://example.com/']] as [string, string][];
		const said = async (answer: { status: number; body: unknown; text?: string }[] | null) => {
			if (answer) stub.answers['POST /ingest/url'] = answer;
			else delete stub.answers['POST /ingest/url'];
			return posting('ingest', web);
		};
		expect(await said(ok({ detail: 'Select a project before ingesting' }, 409))).toEqual({
			status: 409,
			body: { which: 'ingest', message: 'Select a project before ingesting' }
		});
		expect(
			await said(
				ok(
					{ detail: [{ type: 'value_error', loc: ['body', 'url'], msg: 'Value error, not http' }] },
					422
				)
			)
		).toMatchObject({ status: 422, body: { message: 'url: Value error, not http' } });
		expect(await said(null)).toEqual({
			status: 502,
			body: { which: 'ingest', message: 'The pipeline did not answer' }
		});
		for (const body of [{}, { job_id: 5 }, { job_id: '' }, ['job'], null])
			expect(await said(ok(body)), JSON.stringify(body)).toEqual({
				status: 502,
				body: { which: 'ingest', message: 'The pipeline started no job.' }
			});
		expect(await said(garbled())).toEqual({
			status: 502,
			body: { which: 'ingest', message: 'The pipeline’s answer could not be read.' }
		});
	});
});

// ---- a space ------------------------------------------------------------------------------------

const person = { sub: 'usr_me', role: null } as const;
const adding = (pairs: Part[], space = 'spc_sales') =>
	outcome(files.actions.default(event(browser(pairs), { space_id: space }, '', person) as never));
const DOCS = 'POST /v1/spaces/{id}/documents';
const docs = (space = 'spc_sales') => DOCS.replace('{id}', space);
/** What kb-api was sent of each file: where, the file's name, and the form's other fields. */
const each = (): Record<string, string>[] =>
	stub.sent.map((s) => ({
		to: s.path,
		name: (s.form?.get('file') as File).name,
		...(Object.fromEntries([...s.form!].filter(([k]) => k !== 'file')) as Record<string, string>)
	}));

describe('a space’s files', () => {
	it('send each file to kb-api by itself, with the folder it came from; done, the space’s Documents', async () => {
		stub.answers[docs()] = ok({ id: 'doc_a' }, 202);
		await expect(
			adding([
				['files', fileOf('a.md', '# A')],
				['files', fileOf('b.md', '# B')],
				['mode', 'advanced'],
				['replace', 'TRUE'],
				['paths', ''],
				['paths', 'Clients/ACME/b.md']
			])
		).rejects.toMatchObject({
			status: 303,
			location: '/kb/spaces/spc_sales/documents?done=added-advanced'
		});
		const to = '/v1/spaces/spc_sales/documents';
		expect(stub.sent.filter((s) => s.path === to).map((s) => s.redirect)).toEqual([
			'error',
			'error'
		]);
		expect(each()).toEqual([
			{ to, name: 'a.md', replace: 'true', mode: 'advanced', path: '' },
			{ to, name: 'b.md', replace: 'true', mode: 'advanced', path: 'Clients/ACME/b.md' }
		]);
	});

	it('read the form as FastAPI did: an unknown mode is basic, an unread replace no', async () => {
		stub.answers[docs()] = ok({ id: 'doc_a' }, 202);
		for (const [mode, replace] of [
			['Advanced', 'maybe'],
			['', 'off'],
			['advanced', 'on']
		])
			await adding([
				['files', fileOf('x.md')],
				['mode', mode],
				['replace', replace]
			]).catch(() => null);
		await expect(adding([['files', fileOf('x.md')]])).rejects.toMatchObject({
			location: '/kb/spaces/spc_sales/documents?done=added'
		});
		expect(each().map((e) => [e.mode, e.replace])).toEqual([
			['basic', 'false'],
			['basic', 'false'],
			['advanced', 'true'],
			['basic', 'false']
		]);
	});

	it('leave out a picker left empty and a picked folder’s hidden files, not a hidden file chosen by itself', async () => {
		stub.answers[docs()] = ok({ id: 'doc_a' }, 202);
		await adding([
			['files', fileOf('', '')],
			['files', fileOf('.DS_Store')],
			['files', fileOf('x.md')],
			['files', fileOf('ok.md')],
			['files', fileOf('.env')],
			['paths', ''],
			['paths', 'Pics/.DS_Store'],
			['paths', 'Pics/.git/x.md'],
			['paths', 'Pics/./ok.md'],
			['paths', '']
		]).catch(() => null);
		expect(each().map((e) => [e.name, e.path])).toEqual([
			['ok.md', 'Pics/./ok.md'],
			['.env', '']
		]);
	});

	it('take a name with folders for its path when the paths do not match the files', async () => {
		stub.answers[docs()] = ok({ id: 'doc_a' }, 202);
		await adding([
			['files', fileOf('dir\\sub/a.md')],
			['files', 'a picker sent as text'],
			['paths', 'other/a.md']
		]).catch(() => null);
		expect(each().map((e) => [e.name, e.path])).toEqual([['dir\\sub/a.md', 'dir\\sub/a.md']]);
	});

	it('say that nothing was chosen, and send nothing', async () => {
		expect(
			await adding([
				['files', fileOf('', '')],
				['files', fileOf('', '')],
				['paths', 'x']
			])
		).toEqual({ status: 422, body: { error: 'Choose files, or a folder.' } });
		expect(await adding([['mode', 'basic']])).toMatchObject({ status: 422 });
		expect(stub.sent).toEqual([]);
	});

	it('say each file kb-api refused, how to replace a name taken, and that the others were added', async () => {
		stub.answers[docs()] = [
			...refused(409, 'name_taken', 'A file of that name is here.'),
			...ok({ id: 'doc_b' }, 202),
			...refused(413, 'too_large', 'The file is too large.')
		];
		const three = ['a.md', 'b.md', 'c.md'].map((n): Part => ['files', fileOf(n)]);
		expect(await adding(three)).toEqual({
			status: 409,
			body: {
				error: [
					'a.md: A file of that name is here. Tick “Replace” to put this one in its place.',
					'c.md: The file is too large.',
					"The others were added: they are in the space's Documents."
				].join('\n')
			}
		});
		stub.answers[docs()] = refused(422, 'bad_name', 'A file’s name has 1 to 200 characters.');
		expect(await adding(three.slice(0, 1))).toEqual({
			status: 422,
			body: { error: 'a.md: A file’s name has 1 to 200 characters.' }
		});
	});

	it('end with kb-api’s error page for anything else it answers', async () => {
		stub.answers[docs()] = refused(403, 'not_allowed', 'You may only read this space.');
		await expect(adding([['files', fileOf('x.md')]])).rejects.toMatchObject({
			status: 403,
			body: { message: 'You may only read this space.' }
		});
	});

	it('show Ingest again at the space’s address, the space chosen', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		const asked = viewing('/spaces/spc_sales/files') as { locals: object; url: URL };
		const shown = (await files.load({
			...asked,
			locals: { ...asked.locals, person: personOf(null) },
			params: { space_id: 'spc_sales' }
		} as never)) as Shown;
		expect(shown.place?.id).toBe('spc_sales');
		await expect(
			files.load({
				...asked,
				locals: { ...asked.locals, person: personOf(null) },
				params: { space_id: 'spc_hr' }
			} as never)
		).rejects.toMatchObject({ status: 404 });
	});
});

describe('a space’s web page', () => {
	const posting = (pairs: [string, string][]) =>
		outcome(
			pages.actions.default(event(formOf(pairs), { space_id: 'spc_me' }, '', person) as never)
		);

	it('is sent as kb-api takes it; done, the space’s Documents', async () => {
		stub.answers['POST /v1/spaces/spc_me/pages'] = ok({ id: 'doc_p' }, 202);
		await expect(
			posting([
				['url', ' https://example.com/page '],
				['replace', 'true']
			])
		).rejects.toMatchObject({ status: 303, location: '/kb/spaces/spc_me/documents?done=added' });
		await posting([]).catch(() => null);
		expect(stub.sent.map((s) => s.json)).toEqual([
			{ url: ' https://example.com/page ', replace: true },
			{ url: '', replace: false }
		]);
	});

	it('says a refusal kb-api gives for the form, and ends with its error page for anything else', async () => {
		stub.answers['POST /v1/spaces/spc_me/pages'] = refused(
			422,
			'bad_url',
			'That is not a web address.'
		);
		expect(await posting([['url', 'javascript:alert(1)']])).toEqual({
			status: 422,
			body: { error: 'That is not a web address.' }
		});
		stub.answers['POST /v1/spaces/spc_me/pages'] = refused(
			409,
			'name_taken',
			'It is here already.'
		);
		expect(await posting([['url', 'https://x.example']])).toMatchObject({ status: 409 });
		stub.answers['POST /v1/spaces/spc_me/pages'] = refused(404, 'not_found', 'No such space.');
		await expect(posting([['url', 'https://x.example']])).rejects.toMatchObject({ status: 404 });
	});
});

describe('a shared space', () => {
	const sharedSpace = (id: string, project: string, write: boolean) => ({
		...spaceOf(id, 'organisation', project, write),
		kind: 'shared' as const,
		organisation_id: '',
		project
	});
	const WITH_SHARED: SpaceTree = {
		...TREE,
		shared: true,
		shared_spaces: [
			sharedSpace('spc_alpha', 'alpha', true),
			sharedSpace('spc_beta2', 'beta', false)
		]
	};

	it('is offered to those who may add to it, as the shared knowledge base’s', async () => {
		stub.answers['GET /v1/spaces'] = ok(WITH_SHARED);
		sharedProject();
		const shown = await page('?where=spc_alpha', 'editor');
		expect(ids(shown)).toEqual([
			['Acme', ['spc_me', 'spc_sales']],
			['Beta', ['spc_beta']],
			['Shared knowledge base', ['spc_alpha']]
		]);
		expect(shown.place).toMatchObject({ id: 'spc_alpha', kind: 'shared' });
		await expect(page('?where=spc_beta2', 'editor')).rejects.toMatchObject({ status: 404 });
	});

	it('sends its files with the options chosen, an automatic security scan left out', async () => {
		stub.answers[docs('spc_alpha')] = ok({ id: 'doc_a' }, 202);
		await adding(
			[
				['files', fileOf('a.json', '{}')],
				['doc_type', 'regulation'],
				['llm_convert', 'false'],
				['trusted', 'auto'],
				['validate_language', 'auto'],
				['json_convert', 'false']
			],
			'spc_alpha'
		).catch(() => null);
		expect(each()).toEqual([
			{
				to: '/v1/spaces/spc_alpha/documents',
				name: 'a.json',
				replace: 'false',
				mode: 'basic',
				path: '',
				doc_type: 'regulation',
				llm_convert: 'false',
				validate_language: 'auto',
				json_convert: 'false'
			}
		]);
		stub.sent.length = 0;
		await adding(
			[
				['files', fileOf('b.md', '# B')],
				['trusted', 'true']
			],
			'spc_alpha'
		).catch(() => null);
		expect(each()[0]).toMatchObject({ trusted: 'true' });
	});

	it('sends its web page with the options chosen', async () => {
		stub.answers['POST /v1/spaces/spc_alpha/pages'] = ok({ id: 'doc_p' }, 202);
		await outcome(
			pages.actions.default(
				event(
					formOf([
						['url', 'https://example.com/law'],
						['doc_type', 'legal_code'],
						['llm_convert', 'auto'],
						['trusted', 'auto']
					]),
					{ space_id: 'spc_alpha' },
					'',
					person
				) as never
			)
		).catch(() => null);
		expect(stub.sent.map((s) => s.json)).toEqual([
			{
				url: 'https://example.com/law',
				replace: false,
				doc_type: 'legal_code',
				llm_convert: 'auto'
			}
		]);
	});
});
