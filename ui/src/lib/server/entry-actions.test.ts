// The forms that change entries, against a stub kb-api: what their actions send it, and what they
// make of its answers. The client is the real one (api.ts), and the stub reads each request as
// `fetch` would, so what is checked here is what kb-api gets.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EntryField, EntryVersion, SpaceTree } from '#lib/api/levels.ts';
import { actions as onList } from '../../routes/(app)/spaces/[space_id=id]/entries/+page.server.ts';
import { actions as onEntry } from '../../routes/(app)/spaces/entries/[entry_id=id]/+page.server.ts';
import { actions as onEdit } from '../../routes/(app)/spaces/entries/[entry_id=id]/edit/+page.server.ts';
import { kbApi } from './api.ts';

interface Sent {
	method: string;
	path: string;
	headers: Headers;
	form: FormData | null;
	json: unknown;
}

/** kb-api's answers by method and path; a list is given out in turn, its last one from then on. */
let answers: Record<string, { status: number; body: unknown }[]>;
let sent: Sent[];

beforeEach(() => {
	answers = {};
	sent = [];
	vi.stubGlobal('fetch', async (input: Request, init?: RequestInit) => {
		// What fetch makes of what it is given, before it sends it.
		const request = new Request(input, init);
		const path = new URL(request.url).pathname;
		const type = request.headers.get('content-type') ?? '';
		sent.push({
			method: request.method,
			path,
			headers: request.headers,
			form: type.startsWith('multipart/form-data') ? await request.formData() : null,
			json: type.startsWith('application/json') ? await request.json() : null
		});
		const queue = answers[`${request.method} ${path}`] ?? [];
		const answer = queue.length > 1 ? queue.shift() : queue[0];
		if (!answer) throw new TypeError('fetch failed');
		return Response.json(answer.body, { status: answer.status });
	});
});

afterEach(() => vi.unstubAllGlobals());

/** A form sent to an action, as SvelteKit gives it one; a string is the body as a browser sent it. */
function event(form: FormData | string, params: Record<string, string>, query = '') {
	const headers: Record<string, string> =
		typeof form === 'string' ? { 'content-type': `multipart/form-data; boundary=${BOUNDARY}` } : {};
	return {
		locals: {
			kb: kbApi('http://kb-api.test', 'the-token'),
			pipeline: null,
			person: null,
			refused: null
		},
		params,
		url: new URL(`http://kb.test/kb/spaces/somewhere?${query}`),
		request: new Request('http://kb.test/kb/spaces/somewhere', {
			method: 'POST',
			body: form,
			headers
		})
	} as never;
}

const BOUNDARY = '----WebKitFormBoundary7MA4YWxkTrZu0gW';

function formOf(pairs: [string, string | File][]): FormData {
	const form = new FormData();
	for (const [name, value] of pairs) form.append(name, value);
	return form;
}

function field(key: string, kind: EntryField['kind'], more: Partial<EntryField> = {}): EntryField {
	return {
		key,
		label: key[0].toUpperCase() + key.slice(1),
		kind,
		required: false,
		shown_to: 'colleagues',
		in_lists: true,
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
	field('status', 'choice', { choices: ['Planned', 'Running', 'Done'] }),
	field('lead', 'link', { to: ['people'] }),
	field('notes', 'text', { long: true, shown_to: 'owner' })
];

const ENTRY = {
	id: 'ent_a',
	space: 'spc_me',
	title: 'Cisco replacement',
	version: 5,
	values: { status: 'Planned', notes: 'Theirs' },
	may_write: true,
	type: {
		id: 'std_projects',
		key: 'projects',
		name: 'Project',
		plural: 'Projects',
		icon: 'folder',
		fields: FIELDS,
		views: ['table', 'board'],
		board_by: 'status',
		starts: '',
		ends: ''
	}
};

const PERSON = {
	id: 'ent_p',
	space: 'spc_me',
	title: 'Alexander Brait',
	version: 1,
	values: {},
	type: { id: 'std_people', key: 'people', name: 'Person', icon: 'user', fields: [] }
};

const may = { read: true, write: true, define: true, curate: false, members: false };
function space(id: string, kind: 'organisation' | 'private') {
	return {
		id,
		kind,
		organisation_id: 'org-1',
		name: kind === 'organisation' ? 'Acme' : '',
		ready: true,
		for_agents: false,
		may,
		documents: 0,
		entries: 2,
		waiting: 0
	};
}
const TREE: SpaceTree = {
	organisations: [
		{
			...space('spc_org', 'organisation'),
			workspaces: [],
			private: space('spc_me', 'private'),
			leavers: 0
		}
	],
	id_admin: false,
	shared: false
};

function version(n: number): EntryVersion {
	return {
		version: n,
		title: 'Cisco replacement',
		at: `2026-12-1${n}T08:00:00Z`,
		by: { sub: 'sub-b', name: 'B' },
		changes: [{ field: 'Status', before: '', after: 'Planned' }]
	};
}

const ok = (body: unknown, status = 200) => [{ status, body }];
const refused = (status: number, code: string, message: string, fields?: object) => [
	{ status, body: { error: { code, message, ...(fields ? { fields } : {}) } } }
];

describe('adding files to an entry', () => {
	const files = (...list: File[]): [string, string | File][] => [
		['field', 'papers'],
		['replace', 'true'],
		...list.map((f): [string, File] => ['files', f])
	];

	it('sends kb-api each file in a multipart form of its own, under its own name', async () => {
		answers['POST /v1/entries/ent_a/files'] = ok({}, 202);
		const form = formOf(
			files(
				new File(['first'], 'Offer 2026.pdf', { type: 'application/pdf' }),
				new File(['второй'], 'бележки.txt', { type: 'text/plain' })
			)
		);
		await expect(onEntry.files(event(form, { entry_id: 'ent_a' }))).rejects.toMatchObject({
			status: 303,
			location: '/kb/spaces/entries/ent_a?done=file'
		});
		expect(sent.map((s) => `${s.method} ${s.path}`)).toEqual([
			'POST /v1/entries/ent_a/files',
			'POST /v1/entries/ent_a/files'
		]);
		for (const s of sent) {
			expect(s.headers.get('authorization')).toBe('Bearer the-token');
			expect(s.headers.get('content-type')).toMatch(/^multipart\/form-data; boundary=/);
			expect([...(s.form?.keys() ?? [])]).toEqual(['file', 'field', 'replace']);
			expect(s.form?.get('field')).toBe('papers');
			expect(s.form?.get('replace')).toBe('true');
		}
		const [first, second] = sent.map((s) => s.form?.get('file') as File);
		expect([first.name, await first.text()]).toEqual(['Offer 2026.pdf', 'first']);
		expect([second.name, await second.text()]).toEqual(['бележки.txt', 'второй']);
	});

	it('says which files kb-api refused, and why, after sending the rest', async () => {
		answers['POST /v1/entries/ent_a/files'] = [
			{ status: 202, body: {} },
			...refused(409, 'exists', 'A file of this name is there already.')
		];
		const form = formOf(files(new File(['a'], 'a.txt'), new File(['b'], 'b.txt')));
		const result = await onEntry.files(event(form, { entry_id: 'ent_a' }));
		expect(sent).toHaveLength(2);
		expect(result).toMatchObject({
			status: 409,
			data: { error: 'b.txt: A file of this name is there already.', fields: {} }
		});
	});

	it('asks for files when none were chosen, and sends nothing', async () => {
		// A file input left empty still sends a part: a file with no name and nothing in it.
		const body = [
			`--${BOUNDARY}`,
			'Content-Disposition: form-data; name="field"',
			'',
			'papers',
			`--${BOUNDARY}`,
			'Content-Disposition: form-data; name="files"; filename=""',
			'Content-Type: application/octet-stream',
			'',
			'',
			`--${BOUNDARY}--`,
			''
		].join('\r\n');
		const result = await onEntry.files(event(body, { entry_id: 'ent_a' }));
		expect(result).toMatchObject({ status: 422, data: { error: 'Choose the files to add.' } });
		expect(sent).toEqual([]);
	});
});

describe('changing an entry', () => {
	const typed = (v: string): [string, string][] => [
		['title', 'Cisco replacement, again'],
		['version', v],
		['f.status', 'Done'],
		['f.lead', ''],
		['f.lead', 'ent_p'],
		['f.notes', 'Mine']
	];

	beforeEach(() => {
		answers['GET /v1/entries/ent_a'] = ok(ENTRY);
		answers['GET /v1/entries/ent_p'] = ok(PERSON);
		answers['GET /v1/spaces'] = ok(TREE);
	});

	it('saves what the form holds over the version it showed', async () => {
		answers['PUT /v1/entries/ent_a'] = ok({ ...ENTRY, version: 6 });
		await expect(
			onEdit.default(event(formOf(typed('5')), { entry_id: 'ent_a' }))
		).rejects.toMatchObject({ status: 303, location: '/kb/spaces/entries/ent_a?done=saved' });
		expect(sent.find((s) => s.method === 'PUT')?.json).toEqual({
			version: 5,
			title: 'Cisco replacement, again',
			values: { status: 'Done', lead: ['ent_p'], notes: 'Mine' }
		});
	});

	it('shows what was saved meanwhile, and keeps what the person wrote', async () => {
		answers['PUT /v1/entries/ent_a'] = refused(409, 'changed', 'Someone changed this meanwhile.');
		answers['GET /v1/entries/ent_a/history'] = ok({ versions: [5, 4, 3, 2].map(version) });
		const result = await onEdit.default(event(formOf(typed('3')), { entry_id: 'ent_a' }));
		expect(result).toMatchObject({
			status: 409,
			data: {
				code: 'changed',
				error: 'Someone changed this meanwhile.',
				title: 'Cisco replacement, again',
				typed: { status: 'Done', lead: ['ent_p'], notes: 'Mine' },
				linked: { lead: [{ id: 'ent_p', title: 'Alexander Brait', space: 'spc_me' }] },
				// Saving the form again saves over theirs: the version kb-api has now.
				version: 5
			}
		});
		const theirs = (result as { data: { theirs: EntryVersion[] } }).data.theirs;
		expect(theirs.map((v) => v.version)).toEqual([5, 4]);
	});

	it('keeps the form as it was when a value is wrong', async () => {
		answers['PUT /v1/entries/ent_a'] = refused(422, 'invalid', 'Some values are wrong.', {
			status: 'Not one of the choices.'
		});
		const result = await onEdit.default(event(formOf(typed('5')), { entry_id: 'ent_a' }));
		expect(result).toMatchObject({
			status: 422,
			data: { fields: { status: 'Not one of the choices.' }, typed: { status: 'Done' } }
		});
		expect(sent.some((s) => s.path.endsWith('/history'))).toBe(false);
	});

	it('takes no version that is not one', async () => {
		await expect(
			onEdit.default(event(formOf(typed('5; drop')), { entry_id: 'ent_a' }))
		).rejects.toMatchObject({ status: 404 });
		expect(sent.some((s) => s.method === 'PUT')).toBe(false);
	});
});

describe('moving a card on the board', () => {
	beforeEach(() => {
		answers['GET /v1/entries/ent_a'] = ok(ENTRY);
		answers['GET /v1/spaces'] = ok(TREE);
	});

	const moved = (to: string) =>
		event(
			formOf([
				['entry', 'ent_a'],
				['to', to]
			]),
			{ space_id: 'spc_me' },
			'/move&type=std_projects&view=board&q=cisco'
		);

	it('changes the board’s field alone, and comes back to the board as it was', async () => {
		answers['PUT /v1/entries/ent_a'] = ok({ ...ENTRY, version: 6 });
		await expect(onList.move(moved('Running'))).rejects.toMatchObject({
			status: 303,
			location: '/kb/spaces/spc_me/entries?type=std_projects&view=board&q=cisco'
		});
		expect(sent.find((s) => s.method === 'PUT')?.json).toEqual({
			version: 5,
			title: 'Cisco replacement',
			values: { status: 'Running' }
		});
	});

	it('says what is wrong by the fields’ labels', async () => {
		answers['PUT /v1/entries/ent_a'] = refused(422, 'invalid', 'Some values are wrong.', {
			lead: 'Must be filled in.'
		});
		expect(await onList.move(moved('Done'))).toMatchObject({
			status: 422,
			data: { error: 'Lead: Must be filled in.' }
		});
	});

	it('moves no card of another space', async () => {
		answers['GET /v1/entries/ent_a'] = ok({ ...ENTRY, space: 'spc_org' });
		await expect(onList.move(moved('Done'))).rejects.toMatchObject({ status: 404 });
		expect(sent.some((s) => s.method === 'PUT')).toBe(false);
	});
});
