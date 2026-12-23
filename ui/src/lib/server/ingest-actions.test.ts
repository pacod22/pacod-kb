// Ingest against a stub kb-api and pipeline (web/routers/ingest.py ingest_page, add_files,
// add_page; web/routers/pipeline.py ingest_submit, ingest_urls_submit; tests/test_web_ingest.py,
// test_web_spaces.py's Ingest cases): what the page offers whom, and what its one form sends.
import { describe, expect, it } from 'vitest';
import type { CountedSpace, SpaceTree } from '#lib/api/levels.ts';
import type { PageData } from '../../routes/(app)/pipeline/ingest/$types';
import * as shared from '../../routes/(app)/pipeline/ingest/+page.server.ts';
import * as files from '../../routes/(app)/spaces/[space_id=id]/files/+server.ts';
import * as pages from '../../routes/(app)/spaces/[space_id=id]/pages/+server.ts';
import { BOUNDARY, event, formOf, ok, refused, stubKbApi, viewing } from './stub-kb-api.ts';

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

function sharedProject() {
	stub.answers['GET /settings'] = ok({ active_project: 'laws', content_security_enabled: false });
}

describe('the page', () => {
	it('offers someone with spaces alone those they may add to, the first chosen, and asks the pipeline nothing', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		const shown = await page('', null);
		expect(ids(shown)).toEqual([
			['Acme', ['spc_me', 'spc_sales']],
			['Beta', ['spc_beta']]
		]);
		expect(shown).toMatchObject({ shared: false, settings: null, replacing: null });
		expect(shown.place?.id).toBe('spc_me');
		expect(asked()).toEqual(['GET /v1/spaces']);
	});

	it('offers skipping the security scan to kb’s editors and administrators alone', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		sharedProject();
		const trusted = [];
		for (const role of [null, 'viewer', 'editor', 'admin'] as const)
			trusted.push((await page('', role)).mayTrust);
		expect(trusted).toEqual([false, false, true, true]);
	});

	it('chooses the space asked for (the last one given), and none they may not add to', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		expect((await page('?where=spc_sales', null)).place?.title).toBe('Sales');
		expect((await page('?where=spc_hr&where=spc_beta', 'editor')).place?.id).toBe('spc_beta');
		stub.sent.length = 0;
		for (const where of ['spc_hr', 'spc_acme', 'spc_0', 'nonsense', 'SPC_ME'])
			await expect(page(`?where=${where}`, null), where).rejects.toMatchObject({
				status: 404
			});
		// Nothing of the pipeline's for someone without a kb role.
		expect(asked().filter((a) => !a.endsWith('/v1/spaces'))).toEqual([]);
	});

	it('offers kb’s editors the spaces they may add to, with what the settings say', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		sharedProject();
		const shown = await page('', 'editor');
		expect(ids(shown)).toEqual([
			['Acme', ['spc_me', 'spc_sales']],
			['Beta', ['spc_beta']]
		]);
		expect(shown).toMatchObject({
			shared: true,
			replacing: null,
			settings: { security: false, language: true, project: 'laws' }
		});
		// No shared space of the active project here: the first space they may add to.
		expect(shown.place?.id).toBe('spc_me');
		expect(asked().sort()).toEqual(['GET /settings', 'GET /v1/spaces']);
	});

	it('sends the shared project’s address of old, and any viewer of it, to the page as it opens', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		sharedProject();
		for (const role of ['viewer', 'editor', null] as const)
			await expect(page('?where=shared', role)).rejects.toMatchObject({
				status: 303,
				location: '/kb/pipeline/ingest'
			});
		const shown = await page('?supersedes=abcdef1234', 'viewer');
		expect(shown).toMatchObject({ shared: true, replacing: null });
		expect(shown.place?.id).toBe('spc_me');
	});

	it('asks kb-api for the spaces of someone with a kb role alone, and nobody’s without either', async () => {
		sharedProject();
		stub.answers['GET /v1/spaces'] = ok({ ...TREE, organisations: [] });
		const shown = await page('', 'admin', false);
		expect(shown).toMatchObject({ groups: [], place: null, shared: true });
		expect(asked().sort()).toEqual(['GET /settings', 'GET /v1/spaces']);
		stub.sent.length = 0;
		expect(await page('', null, false)).toMatchObject({ groups: [], place: null, shared: false });
		expect(asked()).toEqual([]);
	});

	it('ends with kb-api’s refusal of the spaces, for everyone', async () => {
		sharedProject();
		stub.answers['GET /v1/spaces'] = refused(503, 'unavailable', 'kb-api is starting.');
		for (const role of ['editor', null] as const)
			await expect(page('', role)).rejects.toMatchObject({
				status: 503,
				body: { message: 'kb-api is starting.' }
			});
		stub.answers['GET /v1/spaces'] = refused(401, 'ended', 'Sign in again.');
		await expect(page('', 'editor')).rejects.toMatchObject({ status: 401 });
	});

	it('says the defaults when the pipeline does not answer', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		stub.answers['GET /settings'] = ok({ detail: 'down' }, 500);
		const settings = async () => (await page('', 'editor')).settings;
		expect(await settings()).toEqual({ security: true, language: true, project: '' });
		stub.answers['GET /settings'] = ok(['not', 'settings']);
		expect((await settings())?.project).toBe('');
		// `_get_json` took a 200 alone.
		stub.answers['GET /settings'] = ok(
			{ active_project: 'laws', content_security_enabled: 0 },
			201
		);
		expect(await settings()).toEqual({ security: true, language: true, project: '' });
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

// ---- the forms ---------------------------------------------------------------------------------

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

// ---- a space ------------------------------------------------------------------------------------

const person = { sub: 'usr_me', role: null } as const;
/** Ingest's form posted, its action's `?where=` the space. */
const adding = (pairs: Part[], space = 'spc_sales') =>
	outcome(shared.actions.default(event(browser(pairs), {}, `where=${space}`, person) as never));
const DOCS = 'POST /v1/spaces/{id}/documents';
const docs = (space = 'spc_sales') => DOCS.replace('{id}', space);
/** What kb-api was sent of each file: where, the file's name, and the form's other fields (its
 * web pages, sent as JSON, left out). */
const each = (): Record<string, string>[] =>
	stub.sent
		.filter((s) => s.form)
		.map((s) => ({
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
		).toEqual({
			status: 422,
			body: { error: 'Choose files or a folder, or enter web addresses.' }
		});
		expect(await adding([['mode', 'basic']])).toMatchObject({ status: 422 });
		expect(stub.sent).toEqual([]);
	});

	it('say how many that had failed were read again in their place', async () => {
		stub.answers[docs()] = [...ok({ id: 'doc_a', again: true }, 202), ...ok({ id: 'doc_b' }, 202)];
		const two = ['a.md', 'b.md'].map((n): Part => ['files', fileOf(n)]);
		await expect(adding(two)).rejects.toMatchObject({
			status: 303,
			location: '/kb/spaces/spc_sales/documents?done=added-again'
		});
		stub.answers[docs()] = [
			...ok({ id: 'doc_a', again: true }, 202),
			...ok({ id: 'doc_b', again: true }, 202),
			...refused(413, 'too_large', 'The file is too large.')
		];
		const three = ['a.md', 'b.md', 'c.md'].map((n): Part => ['files', fileOf(n)]);
		expect(await adding([...three, ['mode', 'advanced']])).toEqual({
			status: 413,
			body: {
				error: [
					'c.md: The file is too large.',
					'2 that had failed here are read again in their place.',
					"The others were added: they are in the space's Documents."
				].join('\n')
			}
		});
	});

	it('say the many names here already in one line, a folder picked again', async () => {
		const names = Array.from({ length: 12 }, (_, i) => `f${i}.md`);
		stub.answers[docs()] = [
			...refused(413, 'too_large', 'The file is too large.'),
			...names.flatMap(() => refused(409, 'name_taken', 'It is here already.')),
			...ok({ id: 'doc_z', again: true }, 202)
		];
		const parts = ['big.md', ...names, 'z.md'].map((n): Part => ['files', fileOf(n)]);
		expect(await adding(parts)).toEqual({
			status: 413,
			body: {
				error: [
					'big.md: The file is too large.',
					`12 are here already, and are left as they are: ${names.slice(0, 10).join(', ')} and 2 more. Tick “Replace” to put new versions in their place.`,
					'One that had failed here is read again in its place.',
					"The others were added: they are in the space's Documents."
				].join('\n')
			}
		});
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

	it('say a file kb-api failed on, whatever the status, and add the others', async () => {
		stub.answers[docs()] = [
			...refused(500, 'internal', 'Something went wrong.'),
			...ok({ id: 'doc_b' }, 202),
			...refused(502, 'pipeline_down', 'The pipeline did not answer.')
		];
		const three = ['a.md', 'b.md', 'c.md'].map((n): Part => ['files', fileOf(n)]);
		const told = (await adding(three)) as { status: number; body: { error: string } };
		expect(told.status).toBe(500);
		expect(told.body.error.split('\n')).toEqual([
			'a.md: Something went wrong.',
			'c.md: The pipeline did not answer.',
			"The others were added: they are in the space's Documents."
		]);
	});

	it('say a body that does not parse, not as an error page, and log why', async () => {
		const lines: unknown[][] = [];
		const posted = event(
			`--${BOUNDARY}\r\nContent-Disposition: form-data; name="files"; filename="a.md"\r\n\r\npart of a`,
			{},
			'where=spc_sales',
			person
		) as { locals: App.Locals };
		posted.locals.log = (...line) => lines.push(line);
		const told = (await outcome(shared.actions.default(posted as never))) as {
			status: number;
			body: { error: string };
		};
		expect(told.status).toBe(400);
		expect(told.body.error).toMatch(/^The upload could not be read, so nothing of it was added\./);
		expect(stub.sent).toEqual([]);
		expect(lines).toEqual([
			[
				'warn',
				'kb_ui.upload',
				'POST /kb/spaces/somewhere: its form did not parse',
				expect.objectContaining({
					error: 'Failed to parse body as FormData.',
					cause: expect.stringMatching(/./),
					content_type: `multipart/form-data; boundary=${BOUNDARY}`
				})
			]
		]);
	});

	it('end with kb-api’s error page for anything else it answers', async () => {
		stub.answers[docs()] = refused(403, 'not_allowed', 'You may only read this space.');
		await expect(adding([['files', fileOf('x.md')]])).rejects.toMatchObject({
			status: 403,
			body: { message: 'You may only read this space.' }
		});
	});

	it('go to no space whose id the action does not give', async () => {
		for (const where of ['', 'nonsense', 'SPC_ME'])
			await expect(
				outcome(
					shared.actions.default(
						event(browser([['files', fileOf('x.md')]]), {}, `where=${where}`, person) as never
					)
				),
				where
			).rejects.toMatchObject({ status: 404 });
		expect(stub.sent).toEqual([]);
	});

	it('are no page at the space’s addresses of old, which send the browser to Ingest', async () => {
		const at = (route: typeof files | typeof pages, query = '') =>
			Promise.resolve()
				.then(() =>
					route.GET({
						params: { space_id: 'spc_sales' },
						url: new URL(`http://kb.test/kb/spaces/spc_sales/files${query}`)
					} as never)
				)
				.catch((e: unknown) => e);
		expect(await at(files)).toMatchObject({
			status: 303,
			location: '/kb/pipeline/ingest?where=spc_sales'
		});
		expect(await at(files, '?replaces=doc_law')).toMatchObject({
			location: '/kb/pipeline/ingest?where=spc_sales&replaces=doc_law'
		});
		expect(await at(pages)).toMatchObject({
			status: 303,
			location: '/kb/pipeline/ingest?where=spc_sales'
		});
	});
});

describe('a space’s web pages', () => {
	const posting = (pairs: [string, string][]) =>
		outcome(shared.actions.default(event(formOf(pairs), {}, 'where=spc_me', person) as never));

	it('are sent as kb-api takes them; done, the space’s Documents', async () => {
		stub.answers['POST /v1/spaces/spc_me/pages'] = ok({ id: 'doc_p' }, 202);
		await expect(
			posting([
				['url', ' https://example.com/page '],
				['replace', 'true']
			])
		).rejects.toMatchObject({ status: 303, location: '/kb/spaces/spc_me/documents?done=added' });
		expect(stub.sent.map((s) => s.json)).toEqual([
			{ url: 'https://example.com/page', replace: true, mode: 'basic' }
		]);
		// Nothing to add is said, without asking kb-api.
		stub.sent.length = 0;
		expect(await posting([])).toEqual({
			status: 422,
			body: { error: 'Choose files or a folder, or enter web addresses.' }
		});
		expect(await posting([['url', ' \n ']])).toMatchObject({ status: 422 });
		expect(stub.sent).toEqual([]);
	});

	it('are many, one a line, each sent by itself; those refused are said, and the others added', async () => {
		stub.answers['POST /v1/spaces/spc_me/pages'] = [
			...ok({ id: 'doc_a' }, 202),
			...refused(409, 'name_taken', 'It is here already.'),
			...ok({ id: 'doc_c' }, 202)
		];
		expect(
			await posting([['url', 'https://a.example\r\n\nhttps://b.example\n https://c.example ']])
		).toEqual({
			status: 409,
			body: {
				error: [
					'https://b.example: It is here already. Tick “Replace” to read it again.',
					"The others were added: they are in the space's Documents."
				].join('\n')
			}
		});
		expect(stub.sent.map((s) => (s.json as { url: string }).url)).toEqual([
			'https://a.example',
			'https://b.example',
			'https://c.example'
		]);
		stub.sent.length = 0;
		const many = Array.from({ length: 201 }, (_, i) => `https://x.example/${i}`).join('\n');
		expect(await posting([['url', many]])).toEqual({
			status: 422,
			body: { error: 'At most 200 web pages at a time.' }
		});
		expect(stub.sent).toEqual([]);
	});

	it('say a refusal kb-api gives for the form, and end with its error page for anything else', async () => {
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
		const shown = await page('', 'editor');
		expect(ids(shown)).toEqual([
			['Acme', ['spc_me', 'spc_sales']],
			['Beta', ['spc_beta']],
			['Shared knowledge base', ['spc_alpha']]
		]);
		// The active project is none of theirs: the first space they may add to.
		expect(shown.place?.id).toBe('spc_me');
		expect((await page('?where=spc_alpha', 'editor')).place).toMatchObject({
			id: 'spc_alpha',
			kind: 'shared'
		});
		await expect(page('?where=spc_beta2', 'editor')).rejects.toMatchObject({ status: 404 });
	});

	it('of the active project is the one an editor finds chosen', async () => {
		stub.answers['GET /v1/spaces'] = ok(WITH_SHARED);
		stub.answers['GET /settings'] = ok({ active_project: 'alpha' });
		expect((await page('', 'editor')).place?.id).toBe('spc_alpha');
		// One they may not add to is not.
		stub.answers['GET /settings'] = ok({ active_project: 'beta' });
		expect((await page('', 'editor')).place?.id).toBe('spc_me');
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
			shared.actions.default(
				event(
					formOf([
						['url', 'https://example.com/law'],
						['doc_type', 'legal_code'],
						['llm_convert', 'auto'],
						['trusted', 'auto']
					]),
					{},
					'where=spc_alpha',
					person
				) as never
			)
		).catch(() => null);
		expect(stub.sent.map((s) => s.json)).toEqual([
			{
				url: 'https://example.com/law',
				replace: false,
				mode: 'basic',
				doc_type: 'legal_code',
				llm_convert: 'auto'
			}
		]);
	});
});

describe('a new version of a file', () => {
	const FILE = {
		id: 'doc_law',
		space: 'spc_sales',
		name: 'Law.pdf',
		may_write: true,
		entry: null,
		web: false
	};

	it('is a page of its space alone, saying which file it replaces', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		stub.answers['GET /v1/documents/doc_law'] = ok(FILE);
		const shown = await page('?replaces=doc_law', null);
		expect(shown.place?.id).toBe('spc_sales');
		expect(shown.replacing).toEqual({ id: 'doc_law', name: 'Law.pdf' });
		expect((await page('?replaces=doc_law&where=spc_sales', null)).place?.id).toBe('spc_sales');
		await expect(page('?replaces=doc_law&where=spc_me', null)).rejects.toMatchObject({
			status: 404
		});
	});

	it('is of no file they may not change, of an entry, or a web page, nor of none', async () => {
		stub.answers['GET /v1/spaces'] = ok(TREE);
		for (const odd of [{ may_write: false }, { entry: 'ent_x' }, { web: true }]) {
			stub.answers['GET /v1/documents/doc_law'] = ok({ ...FILE, ...odd });
			await expect(page('?replaces=doc_law', null), JSON.stringify(odd)).rejects.toMatchObject({
				status: 404
			});
		}
		stub.answers['GET /v1/documents/doc_law'] = refused(404, 'not_found', 'No such document.');
		await expect(page('?replaces=doc_law', null)).rejects.toMatchObject({ status: 404 });
		stub.sent.length = 0;
		await expect(page('?replaces=nonsense', null)).rejects.toMatchObject({ status: 404 });
		expect(asked()).toEqual(['GET /v1/spaces']);
	});

	it('sends its one file with the file it replaces, and is one file alone', async () => {
		stub.answers[docs()] = ok({ id: 'doc_law' }, 202);
		await adding([
			['files', fileOf('Law 2025.pdf')],
			['replaces', 'doc_law']
		]).catch(() => null);
		expect(each()).toEqual([
			{
				to: '/v1/spaces/spc_sales/documents',
				name: 'Law 2025.pdf',
				replace: 'false',
				mode: 'basic',
				path: '',
				replaces: 'doc_law'
			}
		]);
		stub.sent.length = 0;
		expect(
			await adding([
				['files', fileOf('a.pdf')],
				['files', fileOf('b.pdf')],
				['replaces', 'doc_law']
			])
		).toEqual({ status: 422, body: { error: 'A new version is one file.' } });
		expect(stub.sent).toEqual([]);
	});

	it('is one file, without web pages', async () => {
		expect(
			await adding([
				['files', fileOf('Law 2025.pdf')],
				['url', 'https://example.com/law'],
				['replaces', 'doc_law']
			])
		).toEqual({ status: 422, body: { error: 'A new version is one file.' } });
		expect(stub.sent).toEqual([]);
	});
});

describe('Ingest’s one form', () => {
	it('sends the files, each by itself, then the web pages, each with the same options', async () => {
		stub.answers[docs()] = ok({ id: 'doc_a' }, 202);
		stub.answers['POST /v1/spaces/spc_sales/pages'] = ok({ id: 'doc_p' }, 202);
		await expect(
			adding([
				['files', fileOf('a.md', '# A')],
				['url', 'https://a.example\nhttps://b.example'],
				['doc_type', 'report'],
				['llm_convert', 'true'],
				['validate_language', 'false'],
				['json_convert', 'true'],
				['vectors', 'false']
			])
		).rejects.toMatchObject({
			status: 303,
			location: '/kb/spaces/spc_sales/documents?done=added'
		});
		const options = {
			doc_type: 'report',
			llm_convert: 'true',
			validate_language: 'false',
			json_convert: true,
			vectors: false
		};
		expect(asked()).toEqual([
			'POST /v1/spaces/spc_sales/documents',
			'POST /v1/spaces/spc_sales/pages',
			'POST /v1/spaces/spc_sales/pages'
		]);
		expect(each()[0]).toEqual({
			to: '/v1/spaces/spc_sales/documents',
			name: 'a.md',
			replace: 'false',
			mode: 'basic',
			path: '',
			...Object.fromEntries(Object.entries(options).map(([k, v]) => [k, String(v)]))
		});
		expect(stub.sent.slice(1).map((s) => s.json)).toEqual([
			{ url: 'https://a.example', replace: false, mode: 'basic', ...options },
			{ url: 'https://b.example', replace: false, mode: 'basic', ...options }
		]);
	});

	it('sends no conversion in Advanced mode, where kb-api converts by AI', async () => {
		stub.answers[docs()] = ok({ id: 'doc_a' }, 202);
		stub.answers['POST /v1/spaces/spc_sales/pages'] = ok({ id: 'doc_p' }, 202);
		await expect(
			adding([
				['files', fileOf('a.md')],
				['url', 'https://a.example'],
				['mode', 'advanced'],
				['llm_convert', 'false']
			])
		).rejects.toMatchObject({ location: '/kb/spaces/spc_sales/documents?done=added-advanced' });
		expect(each()[0]).toEqual({
			to: '/v1/spaces/spc_sales/documents',
			name: 'a.md',
			replace: 'false',
			mode: 'advanced',
			path: ''
		});
		expect(stub.sent[1].json).toEqual({
			url: 'https://a.example',
			replace: false,
			mode: 'advanced'
		});
	});

	it('keeps them out of the vector store only when its box is not ticked', async () => {
		stub.answers[docs()] = ok({ id: 'doc_a' }, 202);
		// The page sends a hidden no before the box, which sends yes when ticked: the last counts.
		for (const vectors of [['false'], ['false', 'true'], []])
			await adding([['files', fileOf('a.md')], ...vectors.map((v): Part => ['vectors', v])]).catch(
				() => null
			);
		expect(each().map((e) => e.vectors)).toEqual(['false', undefined, undefined]);
	});

	it('names each web page kb-api refused, beside the files', async () => {
		stub.answers[docs()] = ok({ id: 'doc_a' }, 202);
		stub.answers['POST /v1/spaces/spc_sales/pages'] = refused(
			422,
			'bad_url',
			'That is not a web address.'
		);
		expect(
			await adding([
				['files', fileOf('a.md')],
				['url', 'javascript:alert(1)']
			])
		).toEqual({
			status: 422,
			body: {
				error: [
					'javascript:alert(1): That is not a web address.',
					"The others were added: they are in the space's Documents."
				].join('\n')
			}
		});
	});
});
