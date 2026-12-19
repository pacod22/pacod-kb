// Taking in a table of entries, and a space as one file, against a stub kb-api
// (test_web_importing.py, test_web_exporting.py): what the forms send kb-api, what they make of
// its answers, and who may. What Python's functions did with the same table is in the values
// written here (the columns guessed, the rows, the signature).
import { describe, expect, it } from 'vitest';
import type { EntryType } from '#lib/api/levels.ts';
import { placesOf } from '#lib/levels/places.ts';
import {
	actions as onTable,
	load as tablePage
} from '../../routes/(app)/spaces/[space_id=id]/entries/import/+page.server.ts';
import {
	actions as onSpace,
	load as spacePage
} from '../../routes/(app)/spaces/[space_id=id]/export/+page.server.ts';
import { GET as exportFile } from '../../routes/(app)/spaces/[space_id=id]/export/file/+server.ts';
import type { TableLook } from './importing.ts';
import type { SpaceLook } from './exporting.ts';
import { BOUNDARY, event, field, formOf, ok, refused, stubKbApi, treeOf } from './stub-kb-api.ts';

const stub = stubKbApi();

const PERSON: EntryType = {
	id: 'typ_person',
	key: 'person',
	space: 'spc_org',
	retired: false,
	version: 1,
	name: 'Person',
	plural: 'People',
	about: '',
	icon: 'user',
	people: true,
	title_label: 'Name',
	fields: [
		field('email', 'email'),
		field('company', 'text'),
		field('skills', 'tags'),
		field('about', 'text', { long: true }),
		field('papers', 'file'),
		field('comments', 'text'),
		field('notes', 'text', { shown_to: 'owner' })
	],
	views: ['table'],
	board_by: '',
	starts: '',
	ends: ''
};

const CSV =
	'First Name;Last Name;E-mail Address;Organization;Notes\r\n' +
	'Ada;Lovelace;ada@example.test;Analytical;first\r\n' +
	'Alan;Turing;nonsense;Bletchley;\r\n';
const SIGNATURE = '120b9c05022f4e48'; // web/routers/importing.py's _signature of CSV's columns

const IMPORT = 'POST /v1/spaces/spc_org/import';
const LEFT_OUT = '“nonsense”: This is an email address.';

function space(may: Parameters<typeof treeOf>[0] = {}, types: EntryType[] = [PERSON]) {
	stub.answers['GET /v1/spaces'] = ok(treeOf(may));
	for (const id of ['spc_org', 'spc_me'])
		stub.answers[`GET /v1/spaces/${id}/types`] = ok({ types });
}

function adds(counts: object, rows: object[]) {
	stub.answers[IMPORT] = ok({ counts, rows });
	stub.answers['POST /v1/spaces/spc_me/import'] = ok({ counts, rows });
}

async function sendTable(
	pairs: [string, string | File][],
	{ spaceId = 'spc_org', type = 'typ_person', csv = CSV as string | null } = {}
): Promise<TableLook> {
	if (csv !== null)
		pairs = [['file', new File([csv], 'people.csv', { type: 'text/csv' })], ...pairs];
	const answer = (await onTable.default(
		event(formOf(pairs), { space_id: spaceId }, `type=${type}`)
	)) as { look: TableLook };
	return answer.look;
}

const posted = (path = IMPORT) => stub.sent.filter((s) => `${s.method} ${s.path}` === path);

async function status(call: unknown): Promise<number> {
	try {
		await call;
		return 200;
	} catch (e) {
		return (e as { status: number }).status;
	}
}

describe('a table of entries', () => {
	it('is looked at: where its columns go, what kb-api would make of it', async () => {
		space();
		adds({ add: 2 }, [
			{ what: 'add', title: 'Ada Lovelace', left_out: {} },
			{ what: 'add', title: 'Alan Turing', left_out: { email: LEFT_OUT } }
		]);
		const look = await sendTable([]);
		expect(posted().map((s) => s.json)).toEqual([
			{
				type: 'typ_person',
				existing: 'skip',
				dry: true,
				rows: [
					{ title: 'Ada Lovelace', cells: { email: 'ada@example.test', company: 'Analytical' } },
					{ title: 'Alan Turing', cells: { email: 'nonsense', company: 'Bletchley' } }
				]
			}
		]);
		expect(look.columns).toEqual([
			{ name: 'First Name', sample: 'Ada; Alan', going: 'title' },
			{ name: 'Last Name', sample: 'Lovelace; Turing', going: 'title' },
			{ name: 'E-mail Address', sample: 'ada@example.test; nonsense', going: 'f.email' },
			{ name: 'Organization', sample: 'Analytical; Bletchley', going: 'f.company' },
			{ name: 'Notes', sample: 'first', going: '' }
		]);
		expect(look).toMatchObject({
			signature: SIGNATURE,
			rows: 2,
			own: ['Notes'],
			existing: 'skip',
			titled: true,
			real: false,
			counts: { add: 2 },
			more: 0,
			shown: [
				{ key: 'email', label: 'Email' },
				{ key: 'company', label: 'Company' }
			]
		});
		// What a column goes to: the type's fields here, but for files.
		expect(look.fields?.map((f) => f.key)).toEqual([
			'email',
			'company',
			'skills',
			'about',
			'comments'
		]);
		expect(look.wrong).toEqual([
			{ line: 3, title: 'Alan Turing', all: false, what: ['Email'], why: [LEFT_OUT] }
		]);
		expect(look.examples?.[1]).toEqual({
			title: 'Alan Turing',
			cells: { email: 'nonsense', company: 'Bletchley' },
			leftOut: ['email']
		});
	});

	it('goes where the form chose, and is taken in when told', async () => {
		space();
		adds({ add: 2 }, [
			{ what: 'add', title: 'Ada', left_out: {} },
			{ what: 'add', title: 'Alan', left_out: { email: LEFT_OUT } }
		]);
		const chosen: [string, string][] = [
			['signature', SIGNATURE],
			['column.0', 'title'],
			['column.1', 'f.company'],
			['column.2', 'f.email'],
			['column.3', ''],
			['column.4', ''],
			['existing', 'skip'],
			['existing', 'update'], // the last of a name counts, as Starlette read it
			['do', 'import']
		];
		const look = await sendTable(chosen);
		expect(posted().map((s) => s.redirect)).toEqual(['error']);
		// What the page reads first is no upload.
		expect(stub.sent.find((s) => s.method === 'GET')?.redirect).toBe('follow');
		expect(posted()[0].json).toEqual({
			type: 'typ_person',
			existing: 'update',
			dry: false,
			rows: [
				{ title: 'Ada', cells: { email: 'ada@example.test', company: 'Lovelace' } },
				{ title: 'Alan', cells: { email: 'nonsense', company: 'Turing' } }
			]
		});
		expect(look).toMatchObject({ real: true, existing: 'update', counts: { add: 2 } });
		expect(look.wrong?.map((x) => x.line)).toEqual([3]);
	});

	it('another file’s columns start again; a column for nothing here goes nowhere', async () => {
		space();
		adds({ add: 1 }, [{ what: 'add', title: 'Ada', left_out: {} }]);
		const other = 'Skills,Name\nred; blue,Ada\n';
		const look = await sendTable(
			[
				['signature', SIGNATURE],
				['column.0', 'f.email'],
				['column.1', 'f.email']
			],
			{ csv: other }
		);
		expect(look.columns?.map((c) => c.going)).toEqual(['f.skills', 'title']);
		const signature = look.signature as string;
		// Not chosen at all, or for something that is not there: nothing is sent.
		stub.sent.length = 0;
		for (const nothing of ['f.papers', 'f.notes', 'f.nothing', 'title2'])
			expect(
				await sendTable(
					[
						['signature', signature],
						['column.0', 'f.skills'],
						['column.1', nothing],
						['do', 'import']
					],
					{ csv: other }
				)
			).toMatchObject({ titled: false, columns: [{ going: 'f.skills' }, { going: '' }] });
		expect(posted()).toEqual([]);
	});

	it('an owner’s own fields are taken in in their private space alone', async () => {
		space();
		adds({ add: 2 }, [
			{ what: 'add', title: 'Ada Lovelace', left_out: {} },
			{ what: 'add', title: 'Alan Turing', left_out: {} }
		]);
		const own = await sendTable([], { spaceId: 'spc_me' });
		expect(own.columns?.at(-1)?.going).toBe('f.notes');
		expect(own.own).toEqual([]);
		const sent = posted('POST /v1/spaces/spc_me/import')[0].json as { rows: object[] };
		expect(sent.rows[0]).toEqual({
			title: 'Ada Lovelace',
			cells: { email: 'ada@example.test', company: 'Analytical', notes: 'first' }
		});
		// Elsewhere nothing goes there, nor into what is alike: others would see it.
		const shared = await sendTable([], { csv: CSV.replace('Notes', 'Remarks') });
		expect(shared.columns?.at(-1)).toMatchObject({ name: 'Remarks', going: '' });
		expect(shared.own).toEqual(['Notes']);
	});

	it.each([
		['', 'There is nothing in this file.'],
		['Name\n', 'There is only one line in this file: the names of the columns.'],
		['PK\x03\x04 and so on', 'This is a spreadsheet. Save it as CSV first, and choose that file.'],
		['Name\n"' + 'x'.repeat(200_000), 'This is not a CSV file: line 2 is wrong.']
	])('a file that is no table: %j', async (csv, problem) => {
		space();
		expect(await sendTable([['do', 'import']], { csv })).toEqual({ problem });
		expect(posted()).toEqual([]);
	});

	it('without a file, or with a browser’s empty file input: nothing yet', async () => {
		space();
		expect(await sendTable([['do', 'import']], { csv: null })).toEqual({});
		const empty =
			`--${BOUNDARY}\r\nContent-Disposition: form-data; name="file"; filename=""\r\n` +
			`Content-Type: application/octet-stream\r\n\r\n\r\n--${BOUNDARY}--\r\n`;
		const answer = (await onTable.default(
			event(empty, { space_id: 'spc_org' }, 'type=typ_person')
		)) as {
			look: TableLook;
		};
		expect(answer.look).toEqual({});
		expect(posted()).toEqual([]);
	});

	it('kb-api refusing the rows is said; anything else is an error', async () => {
		space();
		stub.answers[IMPORT] = refused(422, 'bad_cells', 'There is no field “nothing”.');
		expect(await sendTable([])).toEqual({ problem: 'There is no field “nothing”.' });
		stub.answers[IMPORT] = refused(503, 'unavailable', 'Not now.');
		expect(await status(sendTable([]))).toBe(503);
		stub.answers[IMPORT] = refused(409, 'changed', 'The type changed meanwhile.');
		expect(await status(sendTable([]))).toBe(409);
	});

	it('only who may add entries there takes a table in', async () => {
		space({ write: false });
		expect(await status(sendTable([['do', 'import']]))).toBe(403);
		const [place] = placesOf(treeOf({ write: false }));
		const load = (type: string) =>
			tablePage({
				locals: (event(formOf([]), {}) as { locals: App.Locals }).locals,
				parent: async () => ({ place }),
				url: new URL(`http://kb.test/kb/spaces/spc_org/entries/import?type=${type}`)
			} as never);
		expect(await status(load('typ_person'))).toBe(403);
		space();
		for (const type of ['typ_nothing', '', 'x'])
			expect(await status(sendTable([], { type }))).toBe(404);
		space({}, [{ ...PERSON, retired: true }]);
		expect(await status(sendTable([]))).toBe(404);
		expect(posted()).toEqual([]);
	});
});

const FILE = {
	format: 'pacod-kb space',
	version: 1,
	exported_at: '2026-12-01T10:00:00+00:00',
	space: { id: 'spc_sales', name: 'Sales', kind: 'workspace' },
	types: [
		{
			id: 'typ_supplier',
			key: 'supplier',
			definition: {
				name: 'Supplier',
				plural: 'Suppliers',
				title_label: 'Name',
				fields: [{ key: 'city', label: 'City', kind: 'text' }]
			}
		}
	],
	entries: [
		{ id: 'ent_bolt', type: 'typ_supplier', title: 'Bolt', values: { city: ['not', 'text'] } },
		{ id: 'ent_x', type: 'typ_supplier', title: '', values: {} },
		{ id: 'ent_nut', type: 'typ_gone', title: 'Nut', values: {} }
	],
	elsewhere: {}
};

const TAKE = 'POST /v1/spaces/spc_org/import/space';

async function sendFile(
	pairs: [string, string][],
	data: string | null = JSON.stringify(FILE)
): Promise<SpaceLook> {
	const form = formOf(pairs);
	if (data !== null) form.append('file', new File([data], 'sales.json'));
	const answer = (await onSpace.default(event(form, { space_id: 'spc_org' }))) as {
		look: SpaceLook;
	};
	return answer.look;
}

describe('a space as one file', () => {
	it('is looked at: what it would do, what of it is left out and why', async () => {
		space();
		stub.answers[TAKE] = ok({
			counts: { add: 1, wrong: 1, skip: 1 },
			types: [{ name: 'Supplier', key: 'supplier', made: true }],
			entries: [
				{ what: 'add', title: 'Bolt', type: 'supplier', left_out: { city: 'This is a text.' } },
				{
					what: 'wrong',
					title: '',
					type: 'supplier',
					left_out: { title: 'This has 1 to 200 characters.' }
				},
				{ what: 'skip', title: 'Nut', type: 'thing', left_out: { values: 'None.', other: 'x' } }
			]
		});
		const look = await sendFile([]);
		expect(posted(TAKE).map((s) => s.json)).toEqual([{ file: FILE, existing: 'skip', dry: true }]);
		expect(look).toEqual({
			from: { name: 'Sales', day: '2026-12-01' },
			real: false,
			existing: 'skip',
			counts: { add: 1, wrong: 1, skip: 1 },
			types: [{ name: 'Supplier', key: 'supplier', made: true }],
			wrong: [
				{ type: 'Supplier', title: 'Bolt', all: false, what: ['City'], why: ['This is a text.'] },
				{
					type: 'Supplier',
					title: '',
					all: true,
					what: ['Name'],
					why: ['Name: This has 1 to 200 characters.']
				},
				// A type the file does not have: its fields have no names, the entry's are its own.
				{
					type: '',
					title: 'Nut',
					all: false,
					what: ['All', 'other'],
					why: ['All: None.', 'other: x']
				}
			],
			more: 0
		});
	});

	it('is taken in when told, as it says to do with what is there', async () => {
		space();
		stub.answers[TAKE] = ok({ counts: { add: 3 }, types: [], entries: [] });
		const look = await sendFile([
			['existing', 'update'],
			['do', 'import']
		]);
		expect(posted(TAKE).map((s) => s.redirect)).toEqual(['error']);
		expect(posted(TAKE)[0].json).toEqual({ file: FILE, existing: 'update', dry: false });
		expect(look).toMatchObject({ real: true, existing: 'update', counts: { add: 3 } });
	});

	it.each([
		['Name;City\r\nBolt;Sofia\r\n', 'This is not a file that a space was exported as.'],
		['{"format": "something"}', 'This is not a file that a space was exported as.'],
		[
			JSON.stringify({ ...FILE, version: 2 }),
			'This file was exported by another version of the knowledge base.'
		]
	])('a file that is not one: %j', async (data, problem) => {
		space();
		expect(await sendFile([['do', 'import']], data)).toEqual({ problem });
		expect(await sendFile([], null)).toEqual({});
		expect(posted(TAKE)).toEqual([]);
	});

	it('kb-api refusing the file is said; anything else is an error', async () => {
		space();
		const said = 'This is not a file that a space was exported as (types.0.key: Field required).';
		stub.answers[TAKE] = refused(422, 'bad_file', said);
		expect(await sendFile([])).toEqual({ problem: said });
		stub.answers[TAKE] = refused(500, 'oops', 'Something went wrong.');
		expect(await status(sendFile([]))).toBe(500);
		stub.answers[TAKE] = refused(409, 'changed', 'The space changed meanwhile.');
		expect(await status(sendFile([]))).toBe(409);
	});

	it('is kept as a download, named after the space and the day', async () => {
		space();
		stub.answers['GET /v1/spaces/spc_org/export'] = ok(FILE);
		const answer = await exportFile(event(formOf([]), { space_id: 'spc_org' }));
		const day = new Date();
		const today = [day.getFullYear(), day.getMonth() + 1, day.getDate()]
			.map((n, i) => String(n).padStart(i ? 2 : 4, '0'))
			.join('-');
		expect(Object.fromEntries(answer.headers)).toEqual({
			'content-type': 'application/json',
			'content-disposition': `attachment; filename="acme-${today}.json"`,
			'cache-control': 'no-store',
			'x-content-type-options': 'nosniff'
		});
		const text = await answer.text();
		expect(JSON.parse(text)).toEqual(FILE);
		expect(text.startsWith('{\n "format": "pacod-kb space",\n "version": 1,')).toBe(true);
	});

	it('only those who define the space’s types move it', async () => {
		space({ define: false });
		stub.answers['GET /v1/spaces/spc_org/export'] = ok(FILE);
		expect(await status(sendFile([['do', 'import']]))).toBe(403);
		expect(await status(exportFile(event(formOf([]), { space_id: 'spc_org' })))).toBe(403);
		const [place] = placesOf(treeOf({ define: false }));
		expect(await status(spacePage({ parent: async () => ({ place }) } as never))).toBe(403);
		expect(stub.sent.filter((s) => s.method !== 'GET' || s.path.endsWith('/export'))).toEqual([]);
	});
});
