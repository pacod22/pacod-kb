// What goes from one space to another, against a stub kb-api (test_web_sharing.py): what the
// pages send kb-api, what they make of its answers, and what never reaches it. kb-api's own rules
// (who may propose, decide, recover) are its answers here.
import { describe, expect, it } from 'vitest';
import type { CountedSpace, EntryType, SharingTarget, SpaceTree } from '#lib/api/levels.ts';
import { load as documentShare } from '../../routes/(app)/spaces/documents/[document_id=id]/share/+page.server.ts';
import { actions as onDocumentShare } from '../../routes/(app)/spaces/documents/[document_id=id]/share/+page.server.ts';
import { actions as onEntry } from '../../routes/(app)/spaces/entries/[entry_id=id]/+page.server.ts';
import {
	actions as onEntryShare,
	load as entryShare
} from '../../routes/(app)/spaces/entries/[entry_id=id]/share/+page.server.ts';
import { load as leaversPage } from '../../routes/(app)/spaces/[space_id=id]/leavers/+page.server.ts';
import {
	actions as onLeaver,
	load as leaverPage
} from '../../routes/(app)/spaces/leavers/[leaver_id=id]/+page.server.ts';
import { GET as proposedFile } from '../../routes/(app)/spaces/proposals/[proposal_id=id]/files/[document_id=id]/+server.ts';
import {
	actions as onProposal,
	load as proposalPage
} from '../../routes/(app)/spaces/proposals/[proposal_id=id]/+page.server.ts';
import { load as reviewPage } from '../../routes/(app)/spaces/review/+page.server.ts';
import { event, field, formOf, ok, refused, stubKbApi, treeOf, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();

async function status(call: unknown): Promise<number> {
	try {
		await call;
		return 200;
	} catch (e) {
		return (e as { status: number }).status;
	}
}

/** What reached kb-api besides the spaces it was asked for. */
const sent = () =>
	stub.sent.filter((s) => s.path !== '/v1/spaces').map((s) => [s.method, s.path, s.json] as const);

const landed = (location: string) => ({ status: 303, location: `/kb/spaces${location}` });

/** Acme with a workspace, Sales (spc_sales), and one the person only reads (spc_read). */
function tree(): SpaceTree {
	const acme = treeOf();
	const node = acme.organisations[0];
	const workspace = (id: string, name: string, write: boolean): CountedSpace => ({
		...node,
		id,
		kind: 'workspace',
		name,
		may: { ...node.may, write }
	});
	node.workspaces = [workspace('spc_sales', 'Sales', true), workspace('spc_read', 'Read', false)];
	return acme;
}

const target = (space: string, more: Partial<SharingTarget> = {}): SharingTarget => ({
	space,
	kind: 'workspace',
	name: space,
	decides: false,
	copied: false,
	copy: null,
	behind: false,
	proposal: null,
	declined: null,
	...more
});

const brief = (id: string, space: string) => ({
	id,
	title: id,
	space,
	type: { id: 'typ_sup', key: 'sup', name: 'Supplier', icon: 'truck' }
});

const doc = (id: string, fieldKey: string | null, status = 'ok') => ({
	id,
	space: 'spc_me',
	entry: 'ent_bolt',
	field: fieldKey,
	name: `${id}.md`,
	status
});

// Ada's Bolt, in her private space: a note only she sees, two files, a link to Nuts beside it
// and one to an entry elsewhere.
const BOLT = {
	id: 'ent_bolt',
	title: 'Bolt',
	space: 'spc_me',
	type: {
		id: 'typ_sup',
		name: 'Supplier',
		fields: [
			field('city', 'text'),
			field('see', 'link'),
			field('papers', 'file'),
			field('notes', 'text', { shown_to: 'owner', label: 'Notes' }),
			field('secret', 'file', { shown_to: 'owner', label: 'Secret' })
		]
	},
	values: { city: 'Sofia', notes: 'Nightingale' },
	links: { see: [brief('ent_nuts', 'spc_me'), brief('ent_there', 'spc_sales')] },
	files: [
		doc('doc_offer', 'papers'),
		doc('doc_draft', 'papers'),
		doc('doc_new', 'papers', 'reading')
	],
	sharing: [
		target('spc_org', { kind: 'organisation', name: 'Acme', copied: true }),
		target('spc_sales', { name: 'Sales' })
	],
	copies: [],
	originals: []
};

const entryPage = (id: string, path = 'share') =>
	({ ...(viewing(`/spaces/entries/${id}/${path}`) as object), params: { entry_id: id } }) as never;

// ---- the share form ----------------------------------------------------------------------------

describe('the page that shares an entry', () => {
	it('offers the first space that lacks it, and tells what goes along and what stays', async () => {
		stub.answers['GET /v1/entries/ent_bolt'] = ok(BOLT);
		stub.answers['GET /v1/spaces'] = ok(tree());
		const shown = await entryShare(entryPage('ent_bolt'));
		expect(shown).toMatchObject({
			kind: 'entries',
			source: { id: 'ent_bolt', title: 'Bolt', sharing: BOLT.sharing },
			place: { id: 'spc_me' },
			// Acme has it as it is.
			first: 'spc_sales',
			elsewhere: true,
			staying: ['Notes']
		});
		const { along, files } = shown as { along: { id: string }[]; files: { id: string }[] };
		expect(along.map((x) => x.id)).toEqual(['ent_nuts']);
		// Not one still being read.
		expect(files.map((x) => x.id)).toEqual(['doc_offer', 'doc_draft']);
	});

	it('is no page where it cannot go anywhere, or of a space the person does not see', async () => {
		stub.answers['GET /v1/entries/ent_bolt'] = ok({ ...BOLT, sharing: [] });
		stub.answers['GET /v1/spaces'] = ok(tree());
		expect(await status(entryShare(entryPage('ent_bolt')))).toBe(404);
		stub.answers['GET /v1/entries/ent_bolt'] = ok({ ...BOLT, space: 'spc_gone' });
		expect(await status(entryShare(entryPage('ent_bolt')))).toBe(404);
	});

	it('names a document by its title, or its name when it has none; nothing goes along', async () => {
		stub.answers['GET /v1/documents/doc_barley'] = ok({
			...doc('doc_barley', null),
			title: '',
			sharing: [target('spc_sales')]
		});
		stub.answers['GET /v1/spaces'] = ok(tree());
		const shown = await documentShare({
			...(viewing('/spaces/documents/doc_barley/share') as object),
			params: { document_id: 'doc_barley' }
		} as never);
		expect(shown).toMatchObject({
			kind: 'documents',
			source: { title: 'doc_barley.md' },
			first: 'spc_sales',
			along: [],
			elsewhere: false,
			staying: [],
			files: []
		});
	});
});

describe('proposing', () => {
	const asked = formOf([
		['space', 'spc_org'],
		['space', 'spc_sales'],
		['files_shown', 'doc_offer'],
		['files_shown', 'doc_draft'],
		['file', 'doc_offer'],
		['also', 'ent_nuts'],
		['note', 'Good.']
	]);
	const body = {
		source: 'ent_bolt',
		space: 'spc_sales',
		note: 'Good.',
		leave_out: ['doc_draft'],
		also: ['ent_nuts']
	};

	it('sends where to, with the files not ticked left out, and goes back to it', async () => {
		stub.answers['POST /v1/proposals'] = ok({ proposals: ['prp_1', 'prp_2'], decides: false }, 201);
		const posting = onEntryShare.default(event(asked, { entry_id: 'ent_bolt' }));
		await expect(posting).rejects.toMatchObject(landed('/entries/ent_bolt?done=proposed'));
		expect(sent()).toEqual([['POST', '/v1/proposals', body]]);
	});

	it('goes on to the proposal when the person decides there', async () => {
		stub.answers['POST /v1/proposals'] = ok({ proposals: ['prp_1', 'prp_2'], decides: true }, 201);
		const posting = onEntryShare.default(event(asked, { entry_id: 'ent_bolt' }));
		await expect(posting).rejects.toMatchObject(landed('/proposals/prp_1?done=yours'));
	});

	it('brings a document back to its page', async () => {
		stub.answers['POST /v1/proposals'] = ok({ proposals: ['prp_1'], decides: false }, 201);
		const posting = onDocumentShare.default(
			event(formOf([['space', 'spc_sales']]), { document_id: 'doc_barley' })
		);
		await expect(posting).rejects.toMatchObject(landed('/documents/doc_barley?done=proposed'));
		expect(sent()).toEqual([
			[
				'POST',
				'/v1/proposals',
				{ source: 'doc_barley', space: 'spc_sales', note: '', leave_out: [], also: [] }
			]
		]);
	});

	it('comes back to the form as it was sent when kb-api refuses it', async () => {
		for (const code of [409, 422]) {
			stub.answers['POST /v1/proposals'] = refused(code, 'type_retired', 'Its type is gone.');
			expect(await onEntryShare.default(event(asked, { entry_id: 'ent_bolt' }))).toMatchObject({
				status: code,
				data: { error: 'Its type is gone.', typed: body }
			});
		}
	});

	it('ends with kb-api’s refusal otherwise: one who only reads it', async () => {
		stub.answers['POST /v1/proposals'] = refused(403, 'not_allowed', 'You may not do this.');
		expect(await status(onEntryShare.default(event(asked, { entry_id: 'ent_bolt' })))).toBe(403);
	});
});

// ---- deciding ----------------------------------------------------------------------------------

const SUPPLIER = {
	id: 'typ_sup',
	name: 'Supplier',
	icon: 'truck',
	fields: [field('city', 'text'), field('notes', 'text', { shown_to: 'owner' })]
} as unknown as EntryType;

const PROPOSED = {
	id: 'prp_1',
	space: 'spc_sales',
	kind: 'entry',
	title: 'Bolt',
	revision: 3,
	type: SUPPLIER,
	chosen: '',
	compare: []
};

const proposal = (query = '') =>
	({
		...(viewing(`/spaces/proposals/prp_1${query}`) as object),
		params: { proposal_id: 'prp_1' }
	}) as never;

describe('a proposal', () => {
	it('is asked for with the type and the entry chosen, the last of each, and its fields here', async () => {
		stub.answers['GET /v1/proposals/prp_1'] = ok(PROPOSED);
		stub.answers['GET /v1/spaces'] = ok(tree());
		const shown = await proposalPage(proposal('?type=typ_a&into=ent_a&type=typ_sup&into=ent_b'));
		const asked = stub.sent.find((s) => s.path === '/v1/proposals/prp_1')!;
		expect(Object.fromEntries(asked.query)).toEqual({ type: 'typ_sup', into: 'ent_b' });
		expect(shown).toMatchObject({
			view: { proposal: PROPOSED, place: { id: 'spc_sales' }, names: { spc_sales: 'Acme / Sales' } }
		});
		// A workspace: not the field only its owner sees.
		const { fields } = (shown as { view: { fields: { key: string }[] } }).view;
		expect(fields.map((f) => f.key)).toEqual(['city']);
	});

	it('is no page for who does not decide on it', async () => {
		stub.answers['GET /v1/proposals/prp_1'] = refused(404, 'not_found', 'No such proposal.');
		expect(await status(proposalPage(proposal()))).toBe(404);
	});

	it('asks a document of nothing but itself', async () => {
		stub.answers['GET /v1/proposals/prp_1'] = ok({ ...PROPOSED, kind: 'document', type: null });
		stub.answers['GET /v1/spaces'] = ok(tree());
		expect(await proposalPage(proposal())).toMatchObject({ view: { fields: [] } });
	});
});

describe('approving', () => {
	const asked = formOf([
		['revision', '3'],
		['type', 'typ_sup'],
		['into', 'ent_there'],
		['version', '4'],
		['pick.title', 'now'],
		['pick.city', 'now'],
		['pick.city', 'proposed'],
		['files_shown', 'doc_offer'],
		['files_shown', 'doc_draft'],
		['file', 'doc_draft']
	]);
	const approving = () => onProposal.approve(event(asked, { proposal_id: 'prp_1' }));

	it('sends what was chosen, and goes to what is there now', async () => {
		stub.answers['POST /v1/proposals/prp_1/approve'] = ok({ kind: 'entry', id: 'ent_copy' });
		await expect(approving()).rejects.toMatchObject(landed('/entries/ent_copy?done=approved'));
		expect(sent()).toEqual([
			[
				'POST',
				'/v1/proposals/prp_1/approve',
				{
					revision: 3,
					type: 'typ_sup',
					into: 'ent_there',
					version: 4,
					picks: { title: 'now', city: 'proposed' },
					leave_out: ['doc_offer'],
					replace: false
				}
			]
		]);
	});

	it('goes to a document, and puts it in the place of another when asked', async () => {
		stub.answers['POST /v1/proposals/prp_1/approve'] = ok({ kind: 'document', id: 'doc_copy' });
		const posting = onProposal.approve(
			event(
				formOf([
					['revision', '1'],
					['replace', '1']
				]),
				{ proposal_id: 'prp_1' }
			)
		);
		await expect(posting).rejects.toMatchObject(landed('/documents/doc_copy?done=approved'));
		expect(sent()[0][2]).toMatchObject({ revision: 1, version: 0, replace: true, picks: {} });
	});

	it('comes back with the proposal as it is now, for the type and entry the form chose', async () => {
		for (const code of [409, 422]) {
			stub.sent = [];
			stub.answers['POST /v1/proposals/prp_1/approve'] = refused(code, 'changed', 'It changed.');
			stub.answers['GET /v1/proposals/prp_1'] = ok({ ...PROPOSED, revision: 4 });
			stub.answers['GET /v1/spaces'] = ok(tree());
			expect(await approving()).toMatchObject({
				status: code,
				data: { error: 'It changed.', view: { proposal: { revision: 4 } } }
			});
			const again = stub.sent.find((s) => s.method === 'GET' && s.path === '/v1/proposals/prp_1')!;
			expect(Object.fromEntries(again.query)).toEqual({ type: 'typ_sup', into: 'ent_there' });
		}
	});

	it('goes to Review when it was decided or withdrawn meanwhile', async () => {
		stub.answers['POST /v1/proposals/prp_1/approve'] = refused(404, 'not_found', 'Gone.');
		await expect(approving()).rejects.toMatchObject(landed('/review?done=decided'));
		expect(sent()).toHaveLength(1);
		// Refused, and gone by the time it is asked for again.
		stub.answers['POST /v1/proposals/prp_1/approve'] = refused(409, 'changed', 'It changed.');
		stub.answers['GET /v1/proposals/prp_1'] = refused(404, 'not_found', 'Gone.');
		await expect(approving()).rejects.toMatchObject(landed('/review?done=decided'));
	});

	it('ends with kb-api’s refusal otherwise', async () => {
		stub.answers['POST /v1/proposals/prp_1/approve'] = refused(403, 'not_allowed', 'No.');
		expect(await status(approving())).toBe(403);
		stub.answers['POST /v1/proposals/prp_1/approve'] = refused(409, 'changed', 'It changed.');
		stub.answers['GET /v1/proposals/prp_1'] = refused(403, 'not_allowed', 'No.');
		expect(await status(approving())).toBe(403);
	});
});

describe('declining', () => {
	const declining = () =>
		onProposal.decline(
			event(
				formOf([
					['reason', 'first'],
					['reason', 'We have <b>them</b>']
				]),
				{ proposal_id: 'prp_1' }
			)
		);

	it('sends why, and goes back to Review', async () => {
		stub.answers['POST /v1/proposals/prp_1/decline'] = ok({ declined: 'prp_1' });
		await expect(declining()).rejects.toMatchObject(landed('/review?done=declined'));
		expect(sent()).toEqual([
			['POST', '/v1/proposals/prp_1/decline', { reason: 'We have <b>them</b>' }]
		]);
	});

	it('says no more than that it was decided meanwhile; ends with any other refusal', async () => {
		stub.answers['POST /v1/proposals/prp_1/decline'] = refused(404, 'not_found', 'Gone.');
		await expect(declining()).rejects.toMatchObject(landed('/review?done=decided'));
		stub.answers['POST /v1/proposals/prp_1/decline'] = refused(403, 'not_allowed', 'No.');
		expect(await status(declining())).toBe(403);
	});
});

describe('withdrawing', () => {
	const withdrawing = (to: string) =>
		onProposal.withdraw(event(formOf([['to', to]]), { proposal_id: 'prp_1' }));

	it('goes back to the page it was done on, without asking for the proposal', async () => {
		stub.answers['DELETE /v1/proposals/prp_1'] = ok({ withdrawn: 'prp_1' });
		// Who made it does not decide on it: its page is none of theirs.
		stub.answers['GET /v1/proposals/prp_1'] = refused(404, 'not_found', 'No.');
		for (const [to, page] of [
			['ent_bolt', '/entries/ent_bolt'],
			['doc_barley', '/documents/doc_barley'],
			['', '/review'],
			['spc_x', '/review']
		]) {
			stub.sent = [];
			await expect(withdrawing(to)).rejects.toMatchObject(landed(`${page}?done=withdrawn`));
			expect(sent()).toEqual([['DELETE', '/v1/proposals/prp_1', null]]);
		}
	});

	it('withdraws nothing for a page that is none', async () => {
		for (const to of ['ent_', 'doc_X', 'ent_a b']) expect(await status(withdrawing(to))).toBe(404);
		expect(stub.sent).toEqual([]);
	});

	it('ends with kb-api’s refusal', async () => {
		stub.answers['DELETE /v1/proposals/prp_1'] = refused(404, 'not_found', 'No such proposal.');
		expect(await status(withdrawing('ent_bolt'))).toBe(404);
	});
});

describe('erasing everywhere', () => {
	it('erases it and its copies, and goes to its type’s list', async () => {
		stub.answers['GET /v1/entries/ent_bolt'] = ok({ ...BOLT, space: 'spc_sales' });
		stub.answers['POST /v1/entries/ent_bolt/erase-everywhere'] = ok({ erased: 'ent_bolt' }, 202);
		const posting = onEntry['erase-everywhere'](event(new FormData(), { entry_id: 'ent_bolt' }));
		await expect(posting).rejects.toMatchObject(
			landed('/spc_sales/entries?type=typ_sup&done=erased-everywhere')
		);
		expect(sent().map(([method, path]) => [method, path])).toEqual([
			['GET', '/v1/entries/ent_bolt'],
			['POST', '/v1/entries/ent_bolt/erase-everywhere']
		]);
	});

	it('is for an organisation’s curators: kb-api says so', async () => {
		stub.answers['GET /v1/entries/ent_bolt'] = ok(BOLT);
		stub.answers['POST /v1/entries/ent_bolt/erase-everywhere'] = refused(403, 'not_allowed', 'No.');
		const posting = onEntry['erase-everywhere'](event(new FormData(), { entry_id: 'ent_bolt' }));
		expect(await status(posting)).toBe(403);
	});
});

describe('Review', () => {
	it('shows what waits, what was proposed, the news, and the spaces’ names', async () => {
		const found = { to_decide: [{ id: 'prp_1' }], mine: [{ id: 'prp_2' }] };
		const news = { entries: [{ id: 'ent_bolt', since: '2026-12-01' }] };
		stub.answers['GET /v1/proposals'] = ok(found);
		stub.answers['GET /v1/watched'] = ok(news);
		stub.answers['GET /v1/spaces'] = ok(tree());
		expect(await reviewPage(viewing('/spaces/review'))).toMatchObject({
			...found,
			news: news.entries,
			names: { spc_org: 'Acme / For everyone', spc_sales: 'Acme / Sales' }
		});
	});
});

// ---- what someone left -------------------------------------------------------------------------

const LEFT = {
	id: 'spc_ada',
	person: { sub: 'usr_ada', name: 'ada' },
	organisation: 'spc_org',
	entries: [{ id: 'ent_bolt', taken: [] }],
	documents: [{ id: 'doc_barley', status: 'ok', taken: ['spc_sales'] }]
};

const leaver = () =>
	({
		...(viewing('/spaces/leavers/spc_ada') as object),
		params: { leaver_id: 'spc_ada' }
	}) as never;

describe('who left', () => {
	it('are listed for an organisation’s curators; kb-api refuses anyone else', async () => {
		const page = {
			...(viewing('/spaces/spc_org/leavers') as object),
			params: { space_id: 'spc_org' }
		} as never;
		stub.answers['GET /v1/spaces/spc_org/leavers'] = ok({ leavers: [{ id: 'spc_ada' }] });
		expect(await leaversPage(page)).toEqual({ leavers: [{ id: 'spc_ada' }] });
		stub.answers['GET /v1/spaces/spc_org/leavers'] = refused(403, 'not_allowed', 'No.');
		expect(await status(leaversPage(page))).toBe(403);
	});

	it('shows what one left, and the organisation’s spaces the person writes in', async () => {
		stub.answers['GET /v1/leavers/spc_ada'] = ok(LEFT);
		stub.answers['GET /v1/spaces'] = ok(tree());
		const shown = (await leaverPage(leaver())) as {
			place: { id: string };
			targets: { id: string }[];
			titles: Record<string, string>;
		};
		expect(shown.place.id).toBe('spc_org');
		// Not the person's own private space, nor one they only read.
		expect(shown.targets.map((p) => p.id)).toEqual(['spc_org', 'spc_sales']);
		expect(shown.titles).toMatchObject({ spc_sales: 'Sales', spc_me: 'Your private space' });
	});

	it('is no page of an organisation the person does not see', async () => {
		stub.answers['GET /v1/leavers/spc_ada'] = ok({ ...LEFT, organisation: 'spc_other' });
		stub.answers['GET /v1/spaces'] = ok(tree());
		expect(await status(leaverPage(leaver()))).toBe(404);
	});
});

describe('copying out what someone left', () => {
	const asked = formOf([
		['to', 'spc_org'],
		['to', 'spc_sales'],
		['id', 'ent_bolt'],
		['id', 'doc_barley']
	]);
	const copying = () => onLeaver.default(event(asked, { leaver_id: 'spc_ada' }));

	it('sends where to and what, and comes back to the page', async () => {
		stub.answers['POST /v1/leavers/spc_ada/recover'] = ok({ recovered: 2 });
		await expect(copying()).rejects.toMatchObject(landed('/leavers/spc_ada?done=recovered'));
		expect(sent()).toEqual([
			[
				'POST',
				'/v1/leavers/spc_ada/recover',
				{ space: 'spc_sales', ids: ['ent_bolt', 'doc_barley'] }
			]
		]);
	});

	it('comes back with what was chosen when kb-api refuses it', async () => {
		stub.answers['POST /v1/leavers/spc_ada/recover'] = refused(409, 'taken', 'barley.md is there.');
		expect(await copying()).toMatchObject({
			status: 409,
			data: { error: 'barley.md is there.', to: 'spc_sales', chosen: ['ent_bolt', 'doc_barley'] }
		});
		stub.answers['POST /v1/leavers/spc_ada/recover'] = refused(404, 'not_found', 'No.');
		expect(await status(copying())).toBe(404);
	});
});

// ---- a file proposed ---------------------------------------------------------------------------

describe('a file that was proposed', () => {
	const looking = () =>
		proposedFile({
			...(viewing('/spaces/proposals/prp_1/files/doc_offer') as object),
			params: { proposal_id: 'prp_1', document_id: 'doc_offer' }
		} as never);

	it('is a download, whatever kb-api says it is', async () => {
		stub.answers['GET /v1/proposals/prp_1/files/doc_offer'] = ok('Steel.');
		const answer = await looking();
		expect(answer.headers.get('content-type')).toBe('application/octet-stream');
		expect(answer.headers.get('content-disposition')).toBe('attachment');
		expect(answer.headers.get('x-content-type-options')).toBe('nosniff');
		expect(await answer.text()).toBe('"Steel."');
	});

	it('is no file for who does not decide on it', async () => {
		stub.answers['GET /v1/proposals/prp_1/files/doc_offer'] = refused(404, 'not_found', 'No.');
		expect(await status(looking())).toBe(404);
	});
});
