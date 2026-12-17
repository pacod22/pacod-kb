// Explore's pages against a stub kb-api (test_web_views.py test_the_map, test_the_links,
// test_when_everything_is; test_web_publishing.py test_explore_marks_what_agents_may_read): what
// they ask kb-api, and what they show of its answers, for whom.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CountedSpace, EntryBrief, Graph, Overview, SpaceTree } from '#lib/api/levels.ts';
import { iso } from '#lib/entries/days.ts';
import { load as calendarPage } from '../../routes/(app)/spaces/explore/calendar/+page.server.ts';
import { load as linksPage } from '../../routes/(app)/spaces/explore/links/+page.server.ts';
import { load as mapPage } from '../../routes/(app)/spaces/explore/+page.server.ts';
import type { PageData as MapData } from '../../routes/(app)/spaces/explore/$types';
import type { PageData as Calendar } from '../../routes/(app)/spaces/explore/calendar/$types';
import type { PageData as Links } from '../../routes/(app)/spaces/explore/links/$types';
import { ok, refused, stubKbApi, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();

function counted(id: string, kind: CountedSpace['kind'], name: string, read = true): CountedSpace {
	const may = { read, write: read, define: false, curate: false, members: false };
	return {
		id,
		kind,
		organisation_id: 'spc_org',
		name,
		ready: true,
		for_agents: false,
		may,
		documents: read ? 0 : null,
		entries: read ? 0 : null,
		waiting: 0
	};
}

/** Acme, the person's private space in it, and two workspaces: Other, which a viewer of Sales
 * may not read, and Sales. */
function tree({ other = true } = {}): SpaceTree {
	return {
		organisations: [
			{
				...counted('spc_org', 'organisation', 'Acme'),
				workspaces: [
					counted('spc_other', 'workspace', 'Other', other),
					counted('spc_sales', 'workspace', 'Sales')
				],
				private: counted('spc_me', 'private', ''),
				leavers: 0
			}
		],
		id_admin: false,
		shared: false
	};
}

const held = (
	space: string,
	types: [key: string, name: string, entries: number, published?: number][],
	documents = 0,
	documentsPublished = 0
): Overview['spaces'][number] => ({
	space,
	types: types.map(([key, name, entries, published = 0]) => ({
		id: `typ_${key}`,
		key,
		name,
		icon: key === 'ant' ? 'bug' : 'briefcase',
		entries,
		published
	})),
	documents,
	documents_published: documentsPublished
});

// As kb-api answers whoever asks: in its own order, and one space nobody sees any more. What a
// person may not read is left out by the page too.
const OVERVIEW: Overview = {
	spaces: [
		held('spc_sales', [['job', 'Jobs', 1]], 1),
		held('spc_other', [['job', 'Jobs', 1]]),
		held('spc_gone', [['job', 'Jobs', 7]]),
		held('spc_org', [['job', 'Jobs', 1]]),
		held('spc_me', [['job', 'Jobs', 1]])
	]
};

function sees(answers: { tree?: SpaceTree; overview?: Overview } = {}) {
	stub.answers['GET /v1/spaces'] = ok(answers.tree ?? tree());
	stub.answers['GET /v1/overview'] = ok(answers.overview ?? OVERVIEW);
}

async function status(call: unknown): Promise<number> {
	try {
		await call;
		return 200;
	} catch (e) {
		return (e as { status: number }).status;
	}
}

const map = async () => (await mapPage(viewing('/spaces/explore'))) as MapData;

describe('the map', () => {
	it('shows each space by organisation, in the order of the tree, with what it holds', async () => {
		sees();
		const data = await map();
		expect(data.organisations.map((o) => [o.id, o.name])).toEqual([['spc_org', 'Acme']]);
		const [acme] = data.organisations;
		expect(acme.spaces.map((s) => [s.name, s.kind, s.parts.map((p) => [p.name, p.count])])).toEqual(
			[
				['For everyone', 'organisation', [['Jobs', 1]]],
				['Your private space', 'private', [['Jobs', 1]]],
				['Other', 'workspace', [['Jobs', 1]]],
				[
					'Sales',
					'workspace',
					[
						['Jobs', 1],
						['Documents', 1]
					]
				]
			]
		);
		const sales = acme.spaces[3];
		expect(sales.href).toBe('/kb/spaces/spc_sales');
		expect(sales.parts.map((p) => [p.href, p.icon])).toEqual([
			['/kb/spaces/spc_sales/entries?type=typ_job', 'briefcase'],
			['/kb/spaces/spc_sales/documents', 'file-text']
		]);
		expect(data.used).toEqual(['organisation', 'private', 'workspace', 'workspace']);
		expect(data.published).toBe(false);
	});

	it('leaves out what the person may not read; a space with nothing in it is there', async () => {
		const overview = {
			spaces: [...OVERVIEW.spaces.filter((s) => s.space !== 'spc_me'), held('spc_me', [])]
		};
		sees({ tree: tree({ other: false }), overview });
		const [acme] = (await map()).organisations;
		expect(acme.spaces.map((s) => [s.name, s.parts.length])).toEqual([
			['For everyone', 1],
			['Your private space', 0],
			['Sales', 2]
		]);
	});

	it('has nothing to show to someone who may read nothing', async () => {
		sees({ tree: { organisations: [], id_admin: false, shared: false } });
		expect(await map()).toEqual({ organisations: [], used: [], published: false });
	});

	it('says how many AI agents may read, once they may read anything', async () => {
		const overview = {
			spaces: [
				held(
					'spc_sales',
					[
						['supplier', 'Suppliers', 1, 0],
						['term', 'Terms', 2, 2]
					],
					3,
					1
				)
			]
		};
		sees({ overview });
		const data = await map();
		expect(data.published).toBe(true);
		expect(
			data.organisations[0].spaces[0].parts.map((p) => [p.name, p.count, p.published])
		).toEqual([
			['Suppliers', 1, 0],
			['Terms', 2, 2],
			['Documents', 3, 1]
		]);
	});

	it('is an error when kb-api is', async () => {
		sees();
		stub.answers['GET /v1/overview'] = refused(503, 'unavailable', 'Not now.');
		expect(await status(map())).toBe(503);
	});
});

const brief = (id: string, title: string, space: string, icon = 'briefcase'): EntryBrief => ({
	id,
	title,
	space,
	type: { id: 'typ_job', key: 'job', name: 'Job', icon }
});

// Entries all over, all of which lead to one for everyone; kb-api's graph as a curator gets it.
const GRAPH: Graph = {
	nodes: [
		{ ...brief('ent_else', 'Elsewhere', 'spc_other'), chosen: true },
		{ ...brief('ent_all', 'Everyone', 'spc_org', 'star'), chosen: true },
		{ ...brief('ent_mine', 'Mine', 'spc_me'), chosen: true },
		{ ...brief('ent_sold', 'Sold', 'spc_sales'), chosen: true }
	],
	links: [
		{ source: 'ent_sold', target: 'ent_all', by: 'See also' },
		{ source: 'ent_else', target: 'ent_all', by: 'See also' },
		{ source: 'ent_mine', target: 'ent_all', by: 'See also' }
	],
	alone: 2,
	left_out: 0
};

const links = async (query = '') =>
	(await linksPage(viewing(`/spaces/explore/links${query}`))) as Links;

const asked = (path: string) =>
	stub.sent.filter((s) => s.path === path).map((s) => Object.fromEntries(s.query));

const titled = (data: Links) => [
	data.graph.nodes.map((n) => n.title),
	data.graph.links.map(
		(x) =>
			`${data.graph.nodes.find((n) => n.id === x.source)!.title} ${data.graph.nodes.find((n) => n.id === x.target)!.title}`
	)
];

describe('the links', () => {
	it('show every entry with links, with where it is and what it is', async () => {
		sees();
		stub.answers['GET /v1/graph'] = ok(GRAPH);
		const data = await links();
		expect(asked('/v1/graph')).toEqual([{ space: '', type: '', entry: '' }]);
		expect(titled(data)).toEqual([
			['Elsewhere', 'Everyone', 'Mine', 'Sold'],
			['Sold Everyone', 'Elsewhere Everyone', 'Mine Everyone']
		]);
		expect(data.graph.nodes[1]).toEqual({
			id: 'ent_all',
			title: 'Everyone',
			type: 'Job',
			icon: 'star',
			level: 'organisation',
			space: 'For everyone',
			about: false,
			href: '/kb/spaces/entries/ent_all'
		});
		expect(data.graph.nodes.map((n) => n.space)).toEqual([
			'Other',
			'For everyone',
			'Your private space',
			'Sales'
		]);
		expect(data.icons).toEqual(['briefcase', 'star']);
		expect(data.used).toEqual(['workspace', 'organisation', 'private', 'workspace']);
		expect([data.alone, data.leftOut, data.about]).toEqual([2, 0, null]);
		expect(data.places.map((p) => p.name)).toEqual([
			'Acme / For everyone',
			'Acme / Your private space',
			'Acme / Other',
			'Acme / Sales'
		]);
	});

	it('of a space or a type, as asked', async () => {
		sees();
		stub.answers['GET /v1/graph'] = ok({ ...GRAPH, left_out: 3 });
		const data = await links('?space=spc_sales&type=job');
		expect(asked('/v1/graph')).toEqual([{ space: 'spc_sales', type: 'job', entry: '' }]);
		expect([data.space, data.type, data.leftOut]).toEqual(['spc_sales', 'job', 3]);
	});

	it('around one entry: what it leads to, and what else leads there', async () => {
		sees();
		stub.answers['GET /v1/entries/ent_sold'] = ok({
			...brief('ent_sold', 'Sold', 'spc_sales'),
			type: { id: 'typ_job', icon: 'briefcase' }
		});
		stub.answers['GET /v1/graph'] = ok(GRAPH);
		const data = await links('?entry=ent_sold&space=spc_sales&type=job');
		expect(asked('/v1/graph')).toEqual([{ space: '', type: '', entry: 'ent_sold' }]);
		expect([data.space, data.type]).toEqual(['', '']);
		expect(data.about).toEqual({ id: 'ent_sold', title: 'Sold', icon: 'briefcase' });
		expect(data.graph.nodes.filter((n) => n.about).map((n) => n.title)).toEqual(['Sold']);
	});

	it('the types to choose from are those anywhere, by their names', async () => {
		const overview = {
			spaces: [held('spc_org', [['job', 'Jobs', 1]]), held('spc_sales', [['ant', 'Ants', 1]])]
		};
		sees({ overview });
		stub.answers['GET /v1/graph'] = ok(GRAPH);
		expect((await links()).kinds).toEqual([
			['ant', 'Ants'],
			['job', 'Jobs']
		]);
	});

	it('leave out the entries in spaces the person may not read, and the links to them', async () => {
		sees({ tree: tree({ other: false }) });
		stub.answers['GET /v1/graph'] = ok(GRAPH);
		const data = await links();
		expect(titled(data)).toEqual([
			['Everyone', 'Mine', 'Sold'],
			['Sold Everyone', 'Mine Everyone']
		]);
		expect(data.places.map((p) => p.id)).toEqual(['spc_org', 'spc_me', 'spc_sales']);
		expect(data.icons).toEqual(['briefcase', 'star']);
	});

	it('a space that is not theirs to see is as good as none', async () => {
		sees({ tree: tree({ other: false }) });
		stub.answers['GET /v1/graph'] = ok(GRAPH);
		for (const space of ['spc_nothing', 'spc_other', 'x'])
			expect((await links(`?space=${space}`)).space).toBe('');
		expect(asked('/v1/graph').map((q) => q.space)).toEqual(['', '', '']);
	});

	it('around an entry that is not theirs to see, or none, is a page that is not there', async () => {
		sees();
		stub.answers['GET /v1/graph'] = ok(GRAPH);
		stub.answers['GET /v1/entries/ent_else'] = refused(404, 'not_found', 'There is no such entry.');
		const answer = linksPage(viewing('/spaces/explore/links?entry=ent_else'));
		await expect(answer).rejects.toMatchObject({
			status: 404,
			body: { message: 'There is no such entry.' }
		});
		expect(await status(links('?entry=../spaces'))).toBe(404);
		expect(stub.sent.filter((s) => s.path !== '/v1/spaces').map((s) => s.path)).toEqual([
			'/v1/entries/ent_else'
		]);
	});
});

const calendar = async (query = '') =>
	(await calendarPage(viewing(`/spaces/explore/calendar${query}`))) as Calendar;

const on = (id: string, title: string, space: string, first: string, last = first) => ({
	...brief(id, title, space),
	first,
	last
});

/** The days with something on them, and what. */
const days = (data: Calendar) =>
	Object.fromEntries(
		data.weeks
			.flat()
			.filter((d) => d.entries.length)
			.map((d) => [iso(d.day), d.entries.map((e) => e.title)])
	);

describe('the calendar', () => {
	afterEach(() => vi.useRealTimers());

	it('shows what is when everywhere, in a month', async () => {
		sees();
		stub.answers['GET /v1/calendar'] = ok({
			entries: [
				on('ent_else', 'Elsewhere', 'spc_other', '2026-05-05'),
				on('ent_all', 'Everyone', 'spc_org', '2026-05-05'),
				on('ent_mine', 'Mine', 'spc_me', '2026-05-05'),
				on('ent_sold', 'Sold', 'spc_sales', '2026-05-05'),
				on('ent_long', 'Fair', 'spc_sales', '2026-04-20', '2026-06-20')
			]
		});
		const data = await calendar('?month=2026-05');
		expect(asked('/v1/calendar')).toEqual([{ first: '2026-04-27', last: '2026-05-31', space: '' }]);
		expect(days(data)).toEqual({ '2026-05-05': ['Elsewhere', 'Everyone', 'Mine', 'Sold'] });
		expect(data.goingOn.map(([e]) => e.title)).toEqual(['Fair']);
		expect([data.name, data.before, data.after, data.month, data.nothing]).toEqual([
			'May 2026',
			'2026-04',
			'2026-06',
			'2026-05',
			false
		]);
	});

	it('or in one space; one that is not theirs to see is as good as none', async () => {
		sees({ tree: tree({ other: false }) });
		stub.answers['GET /v1/calendar'] = ok({ entries: [] });
		expect((await calendar('?month=2026-05&space=spc_sales')).space).toBe('spc_sales');
		expect((await calendar('?month=2026-05&space=spc_other')).space).toBe('');
		expect(asked('/v1/calendar').map((q) => q.space)).toEqual(['spc_sales', '']);
	});

	it('says when nothing is in a month', async () => {
		sees();
		stub.answers['GET /v1/calendar'] = ok({ entries: [] });
		const data = await calendar('?month=2031-05');
		expect([data.name, data.nothing]).toEqual(['May 2031', true]);
		expect(asked('/v1/calendar')).toEqual([{ first: '2031-04-28', last: '2031-06-01', space: '' }]);
	});

	it('is this month without one, as it is in UTC', async () => {
		// Where it is still last year.
		const zone = process.env.TZ;
		process.env.TZ = 'America/Sao_Paulo';
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2027-01-01T01:30:00Z'));
		try {
			expect(new Date().getMonth()).toBe(11);
			sees();
			stub.answers['GET /v1/calendar'] = ok({ entries: [] });
			for (const month of ['', 'nonsense', '2026-13'])
				expect((await calendar(`?month=${month}`)).name).toBe('January 2027');
			expect(asked('/v1/calendar')[0]).toEqual({
				first: '2026-12-28',
				last: '2027-01-31',
				space: ''
			});
		} finally {
			if (zone === undefined) delete process.env.TZ;
			else process.env.TZ = zone;
		}
	});
});
