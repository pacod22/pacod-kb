// What AI agents may read, against a stub kb-api (test_web_publishing.py): what the pages send
// kb-api, what they make of its answers, and what never reaches it. kb-api's own rules (what a
// publication may hold, who may put an entry in one) are its answers here.
import { describe, expect, it } from 'vitest';
import type { Contents, Publication } from '#lib/api/levels.ts';
import { BLANK } from '#lib/levels/publishing.ts';
import { placesOf } from '#lib/levels/places.ts';
import {
	actions as onAgents,
	load as agentsPage
} from '../../routes/(app)/spaces/[space_id=id]/agents/+page.server.ts';
import { load as listPage } from '../../routes/(app)/spaces/[space_id=id]/published/+page.server.ts';
import {
	actions as onNew,
	load as newPage
} from '../../routes/(app)/spaces/[space_id=id]/published/new/+page.server.ts';
import { POST as preview } from '../../routes/(app)/spaces/[space_id=id]/published/preview/+server.ts';
import {
	actions as onOne,
	load as onePage
} from '../../routes/(app)/spaces/publications/[publication_id=id]/+page.server.ts';
import {
	actions as onEdit,
	load as editPage
} from '../../routes/(app)/spaces/publications/[publication_id=id]/edit/+page.server.ts';
import { event, formOf, ok, refused, stubKbApi, treeOf, viewing } from './stub-kb-api.ts';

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

// Acme's curators look after its publications; the stub's default person only reads.
const CURATOR = { curate: true };

/** A page under /kb/spaces/<id>, its space as the layout found it. */
function under(spaceId: string, may = {}) {
	const place = placesOf(treeOf(may)).find((p) => p.id === spaceId)!;
	return {
		...(viewing(`/spaces/${spaceId}`) as object),
		params: { space_id: spaceId },
		parent: async () => ({ place })
	} as never;
}

const pageOf = (id: string) =>
	({
		...(viewing(`/spaces/publications/${id}`) as object),
		params: { publication_id: id }
	}) as never;

const TYPES = {
	types: [
		{ id: 'typ_term', plural: 'Terms', icon: 'book', entries: 2, retired: false },
		// No longer offered, and nothing of it: not to choose.
		{ id: 'typ_gone', plural: 'Gones', icon: 'tag', entries: 0, retired: true },
		{ id: 'typ_old', plural: 'Olds', icon: 'tag', entries: 1, retired: true },
		{ id: 'typ_sup', plural: 'Suppliers', icon: 'truck', entries: 0, retired: false }
	]
};

const CONTENTS: Contents = {
	entries: 2,
	documents: 0,
	waiting: 1,
	types: [{ id: 'typ_term', name: 'Terms', icon: 'book', entries: 2, kept_back: ['Phone'] }],
	some: [],
	all: 3
};

const ANN = { id: 'ent_ann', title: 'Ann', space: 'spc_org', type: null };
const PUB: Publication = {
	id: 'pub_terms',
	space: 'spc_org',
	title: 'Our terms',
	summary: 'Words we use.',
	rule: { ...BLANK, types: ['typ_term'], tags: ['radio'], items: ['ent_ann'] },
	version: 2,
	changed_at: '2026-12-10T10:00:00+00:00',
	...CONTENTS,
	may: true,
	made_at: '2026-12-01T10:00:00+00:00',
	made_by: { sub: 'usr_c', name: 'Curator' },
	changed_by: { sub: 'usr_c', name: 'Curator' },
	named: [ANN]
};

function answering(may = {}) {
	stub.answers['GET /v1/spaces'] = ok(treeOf(may));
	stub.answers['GET /v1/spaces/spc_org/types'] = ok(TYPES);
	stub.answers['GET /v1/publications/pub_terms'] = ok(PUB);
	stub.answers['POST /v1/spaces/spc_org/publications/preview'] = ok(CONTENTS);
}

// ---- a space's ---------------------------------------------------------------------------------

describe('what is published of a space', () => {
	it('is listed, with the names of the types that are there or can be', async () => {
		const listed = {
			publications: [{ ...PUB, refused: '' }],
			may: false,
			scope: '',
			announced: 'announced'
		};
		stub.answers['GET /v1/spaces/spc_org/publications'] = ok(listed);
		stub.answers['GET /v1/spaces/spc_org/types'] = ok(TYPES);
		expect(await listPage(under('spc_org'))).toEqual({
			...listed,
			names: { typ_term: 'Terms', typ_old: 'Olds', typ_sup: 'Suppliers' }
		});
	});

	it('is no page of a private space, nor of one the person does not read', async () => {
		expect(await status(listPage(under('spc_me')))).toBe(404);
		expect(await status(listPage(under('spc_org', { read: false })))).toBe(404);
		expect(stub.sent).toEqual([]);
	});
});

describe('the form of a new publication', () => {
	it('starts blank, with the types to choose and what that would hold', async () => {
		answering(CURATOR);
		const shown = await newPage(under('spc_org', CURATOR));
		expect(shown).toMatchObject({
			publication: { id: '', version: 0, title: '', summary: '', rule: BLANK, named: [] },
			seen: CONTENTS
		});
		expect((shown as { types: { id: string }[] }).types.map((t) => t.id)).toEqual([
			'typ_term',
			'typ_old',
			'typ_sup'
		]);
		expect(sent()).toContainEqual([
			'POST',
			'/v1/spaces/spc_org/publications/preview',
			{ rule: BLANK }
		]);
	});

	it('says when what it asks for is no choice that can be published', async () => {
		answering(CURATOR);
		stub.answers['POST /v1/spaces/spc_org/publications/preview'] = refused(
			422,
			'empty',
			'Choose what it is to hold.'
		);
		expect(await newPage(under('spc_org', CURATOR))).toMatchObject({ seen: null });
	});

	it('is for those who look after the space', async () => {
		expect(await status(newPage(under('spc_org')))).toBe(403);
		expect(await status(newPage(under('spc_me', CURATOR)))).toBe(404);
		expect(stub.sent).toEqual([]);
	});
});

describe('publishing', () => {
	const asked: [string, string][] = [
		['title', 'Our terms'],
		['summary', 'Words we use.'],
		['part', 'some'],
		['types', 'typ_term'],
		['tags', ' radio, ,other '],
		['documents', '1'],
		['items', 'ent_ann'],
		['without', 'ent_cable'],
		['version', '7']
	];
	const rule = {
		whole: false,
		types: ['typ_term'],
		tags: ['radio', 'other'],
		documents: true,
		items: ['ent_ann'],
		without: ['ent_cable']
	};

	it('sends what the form asks for, and goes to what was published', async () => {
		answering(CURATOR);
		stub.answers['POST /v1/spaces/spc_org/publications'] = ok({ id: 'pub_new' }, 201);
		const posting = onNew.save(event(formOf(asked), { space_id: 'spc_org' }));
		await expect(posting).rejects.toMatchObject(landed('/publications/pub_new?done=published'));
		expect(sent()).toEqual([
			[
				'POST',
				'/v1/spaces/spc_org/publications',
				{ title: 'Our terms', summary: 'Words we use.', rule, version: 7 }
			]
		]);
	});

	it('refused, shows the form again as it was sent: what is wrong, what it would hold', async () => {
		answering(CURATOR);
		stub.answers['POST /v1/spaces/spc_org/publications'] = refused(
			422,
			'invalid',
			'Check the fields.',
			{ title: 'This has 1 to 120 characters.' }
		);
		const form = formOf([...asked.filter(([k]) => k !== 'title'), ['title', '  ']]);
		expect(await onNew.save(event(form, { space_id: 'spc_org' }))).toEqual({
			status: 422,
			data: {
				error: 'Title: This has 1 to 120 characters.',
				again: { title: '  ', summary: 'Words we use.', rule, version: 7, id: '', named: [] },
				seen: CONTENTS
			}
		});
		expect(sent().at(-1)).toEqual(['POST', '/v1/spaces/spc_org/publications/preview', { rule }]);
		stub.answers['POST /v1/spaces/spc_org/publications'] = refused(
			409,
			'taken',
			'Another publication here has this name.'
		);
		expect(await onNew.save(event(formOf(asked), { space_id: 'spc_org' }))).toMatchObject({
			status: 409,
			data: { error: 'Another publication here has this name.' }
		});
	});

	it('is for those who look after the space, and not in a private one', async () => {
		answering();
		expect(await status(onNew.save(event(formOf(asked), { space_id: 'spc_org' })))).toBe(403);
		answering(CURATOR);
		expect(await status(onNew.save(event(formOf(asked), { space_id: 'spc_me' })))).toBe(404);
		expect(sent()).toEqual([]);
	});
});

describe('a publication', () => {
	it('is shown with its space and the names of its types', async () => {
		answering();
		const shown = await onePage(pageOf('pub_terms'));
		expect(shown).toMatchObject({
			place: { id: 'spc_org' },
			publication: PUB,
			names: { typ_term: 'Terms', typ_old: 'Olds', typ_sup: 'Suppliers' }
		});
	});

	it('is none that kb-api does not show, nor one of a private space', async () => {
		stub.answers['GET /v1/publications/pub_none'] = refused(404, 'not_found', 'No such thing.');
		expect(await status(onePage(pageOf('pub_none')))).toBe(404);
		answering();
		stub.answers['GET /v1/publications/pub_terms'] = ok({ ...PUB, space: 'spc_me' });
		expect(await status(onePage(pageOf('pub_terms')))).toBe(404);
	});

	it('is changed from its form, with the version it was made from', async () => {
		answering(CURATOR);
		const shown = await editPage(pageOf('pub_terms'));
		expect(shown).toMatchObject({
			publication: {
				id: 'pub_terms',
				version: 2,
				title: 'Our terms',
				summary: 'Words we use.',
				rule: PUB.rule,
				named: [ANN]
			},
			seen: CONTENTS
		});
		stub.sent = [];
		stub.answers['PUT /v1/publications/pub_terms'] = ok({ id: 'pub_terms' });
		const form = formOf([
			['title', 'All'],
			['part', 'whole'],
			['without', 'ent_ann'],
			['version', '2']
		]);
		await expect(onEdit.save(event(form, { publication_id: 'pub_terms' }))).rejects.toMatchObject(
			landed('/publications/pub_terms?done=saved')
		);
		expect(sent()).toEqual([
			['GET', '/v1/publications/pub_terms', null],
			[
				'PUT',
				'/v1/publications/pub_terms',
				{
					title: 'All',
					summary: '',
					rule: { ...BLANK, whole: true, without: ['ent_ann'] },
					version: 2
				}
			]
		]);
	});

	it('changed by someone else meanwhile, keeps the form and what it names', async () => {
		answering(CURATOR);
		stub.answers['PUT /v1/publications/pub_terms'] = refused(
			409,
			'changed',
			'Someone changed this meanwhile.'
		);
		const form = formOf([
			['title', 'Old'],
			['part', 'whole'],
			['items', 'ent_ann'],
			['version', 'x1']
		]);
		expect(await onEdit.save(event(form, { publication_id: 'pub_terms' }))).toMatchObject({
			status: 409,
			data: {
				error: 'Someone changed this meanwhile.',
				again: { id: 'pub_terms', title: 'Old', version: 0, named: [ANN] }
			}
		});
	});

	it('is changed only by those who look after its space', async () => {
		answering();
		expect(await status(editPage(pageOf('pub_terms')))).toBe(403);
		const form = formOf([
			['title', 'x'],
			['part', 'whole']
		]);
		expect(await status(onEdit.save(event(form, { publication_id: 'pub_terms' })))).toBe(403);
		expect(sent().filter(([m]) => m !== 'GET')).toEqual([]);
	});

	it('is unpublished, back to its space’s list; kb-api says who may', async () => {
		answering(CURATOR);
		stub.answers['DELETE /v1/publications/pub_terms'] = ok({});
		await expect(
			onOne.end(event(formOf([]), { publication_id: 'pub_terms' }))
		).rejects.toMatchObject(landed('/spc_org/published?done=unpublished'));
		expect(sent()).toEqual([
			['GET', '/v1/publications/pub_terms', null],
			['DELETE', '/v1/publications/pub_terms', null]
		]);
		stub.answers['DELETE /v1/publications/pub_terms'] = refused(403, 'not_allowed', 'No.');
		expect(await status(onOne.end(event(formOf([]), { publication_id: 'pub_terms' })))).toBe(403);
	});
});

describe('one entry or document in a publication', () => {
	const put = (item: string, how: string) =>
		onOne.items(
			event(
				formOf([
					['item', item],
					['how', how]
				]),
				{ publication_id: 'pub_terms' }
			)
		);

	it('is put in, or held back, back on its own page', async () => {
		stub.answers['POST /v1/publications/pub_terms/items'] = ok({});
		await expect(put('ent_ann', 'in')).rejects.toMatchObject(landed('/entries/ent_ann?done=in'));
		await expect(put('doc_plan', 'out')).rejects.toMatchObject(
			landed('/documents/doc_plan?done=out')
		);
		expect(sent()).toEqual([
			['POST', '/v1/publications/pub_terms/items', { id: 'ent_ann', how: 'in' }],
			['POST', '/v1/publications/pub_terms/items', { id: 'doc_plan', how: 'out' }]
		]);
	});

	it('the last one is not taken out: the publication says to unpublish it', async () => {
		stub.answers['POST /v1/publications/pub_terms/items'] = refused(
			409,
			'empty',
			'It would hold nothing.'
		);
		await expect(put('ent_ann', 'out')).rejects.toMatchObject(
			landed('/publications/pub_terms?done=last')
		);
	});

	it('is refused as kb-api refuses it', async () => {
		stub.answers['POST /v1/publications/pub_terms/items'] = refused(404, 'not_found', 'No.');
		expect(await status(put('ent_gone', 'in'))).toBe(404);
		stub.answers['POST /v1/publications/pub_terms/items'] = refused(403, 'not_allowed', 'No.');
		expect(await status(put('ent_ann', 'in'))).toBe(403);
	});

	it('is an entry or a document, in or out, or nothing is sent', async () => {
		const cases = [
			['typ_x', 'in'],
			['ent_ann', 'sideways'],
			['ent_ann', ''],
			['ent_a;b', 'in'],
			['doc_', 'in'],
			['', 'out']
		];
		for (const [item, how] of cases) expect(await status(put(item, how)), item + how).toBe(404);
		expect(stub.sent).toEqual([]);
	});
});

describe('what the form would hold, as it changes', () => {
	const asking = (spaceId: string, pairs: [string, string][]) =>
		preview({
			...(event(formOf(pairs), { space_id: spaceId }) as object)
		} as never);

	it('is what kb-api says of the rule the form asks for', async () => {
		answering(CURATOR);
		const answer = await asking('spc_org', [
			['part', 'some'],
			['tags', 'radio, other'],
			['documents', '1']
		]);
		expect(await answer.json()).toEqual({ seen: CONTENTS });
		expect(sent()).toEqual([
			[
				'POST',
				'/v1/spaces/spc_org/publications/preview',
				{ rule: { ...BLANK, tags: ['radio', 'other'], documents: true } }
			]
		]);
	});

	it('is nothing when it is no choice that can be published', async () => {
		answering(CURATOR);
		stub.answers['POST /v1/spaces/spc_org/publications/preview'] = refused(
			422,
			'invalid',
			'Too long.'
		);
		const answer = await asking('spc_org', [['tags', 'x'.repeat(200)]]);
		expect([answer.status, await answer.json()]).toEqual([200, { seen: null }]);
	});

	it('is for those who look after the space', async () => {
		answering();
		expect(await status(asking('spc_org', [['part', 'whole']]))).toBe(403);
		answering(CURATOR);
		expect(await status(asking('spc_me', [['part', 'whole']]))).toBe(404);
		stub.answers['POST /v1/spaces/spc_org/publications/preview'] = refused(
			503,
			'unavailable',
			'kb-api is busy.'
		);
		expect(await status(asking('spc_org', [['part', 'whole']]))).toBe(503);
		stub.answers['POST /v1/spaces/spc_org/publications/preview'] = refused(
			409,
			'changed',
			'The space changed meanwhile.'
		);
		expect(await status(asking('spc_org', [['part', 'whole']]))).toBe(409);
	});
});

// ---- one's private space -----------------------------------------------------------------------

describe('the agents that work for the person', () => {
	const told = { on: false, possible: true, ...CONTENTS };
	const switching = (spaceId: string, on: string) =>
		onAgents.switch(event(formOf([['on', on]]), { space_id: spaceId }));

	it('are told whether they may read the private space, and what they would get', async () => {
		stub.answers['GET /v1/spaces/spc_me/agents'] = ok(told);
		expect(await agentsPage(under('spc_me'))).toEqual({ seen: told });
	});

	it('are let in, and out', async () => {
		stub.answers['GET /v1/spaces'] = ok(treeOf());
		stub.answers['PUT /v1/spaces/spc_me/agents'] = ok({});
		await expect(switching('spc_me', 'yes')).rejects.toMatchObject(
			landed('/spc_me/agents?done=agents-on')
		);
		await expect(switching('spc_me', '')).rejects.toMatchObject(
			landed('/spc_me/agents?done=agents-off')
		);
		await expect(switching('spc_me', 'Yes')).rejects.toMatchObject(
			landed('/spc_me/agents?done=agents-off')
		);
		expect(sent()).toEqual([
			['PUT', '/v1/spaces/spc_me/agents', { on: true }],
			['PUT', '/v1/spaces/spc_me/agents', { on: false }],
			['PUT', '/v1/spaces/spc_me/agents', { on: false }]
		]);
	});

	it('have no such switch in any other space', async () => {
		stub.answers['GET /v1/spaces'] = ok(treeOf(CURATOR));
		expect(await status(agentsPage(under('spc_org', CURATOR)))).toBe(404);
		for (const space of ['spc_org', 'spc_none'])
			expect(await status(switching(space, 'yes')), space).toBe(404);
		stub.answers['GET /v1/spaces'] = ok(treeOf({ read: false }));
		expect(await status(switching('spc_me', 'yes'))).toBe(404);
		expect(sent()).toEqual([]);
	});
});
