// The pictures under Explore as web/static/explore.js drew them: what it placed where, for these
// cases, is written here as it answered (run with the vendored d3 of web/static/d3). While the port
// was written, 1500 random treemaps and 300 random graphs were laid out by both and agreed.
import { describe, expect, it } from 'vitest';
import type { MapOrganisation, Part } from '#lib/levels/explore.ts';
import { allOf, layOut, short, unitOf, unnamedAt, zoomOf, type Laid } from './graph.ts';
import { treemapOf, type Box } from './treemap.ts';

const part = (name: string, count: number, published: number, href: string): Part => ({
	name,
	icon: 'tag',
	count,
	published,
	href
});

const ACME: MapOrganisation = {
	id: 'org',
	name: 'Acme',
	spaces: [
		{
			name: 'For everyone',
			kind: 'organisation',
			href: '/kb/spaces/spc_org',
			parts: [part('Jobs', 12, 0, 'j'), part('Documents', 3, 3, 'd')]
		},
		{ name: 'Your private space', kind: 'private', href: '/kb/spaces/spc_me', parts: [] },
		{
			name: 'Sales',
			kind: 'workspace',
			href: '/kb/spaces/spc_sales',
			parts: [part('People', 120, 40, 'p'), part('Terms', 1, 0, 't')]
		}
	]
};

const at = (b: Box) => [b.left, b.top, b.width, b.height];

describe('a treemap', () => {
	it('is as explore.js laid it out: the largest first, the least still there', () => {
		const laid = treemapOf(ACME, 760);
		expect(laid.height).toBe(342);
		expect(
			laid.groups.map((g) => [
				g.space.name,
				at(g),
				g.tiles.map((t) => [t.title, at(t), t.named, t.marked])
			])
		).toEqual([
			[
				'Sales',
				[0, 0, 664, 342],
				[
					['People: 120, 40 for agents', [4, 30, 641, 308], true, true],
					['Terms: 1', [648, 30, 12, 308], false, false]
				]
			],
			[
				'For everyone',
				[667, 0, 93, 289],
				[
					['Jobs: 12', [4, 30, 85, 203], true, false],
					['Documents: 3, 3 for agents', [4, 236, 85, 49], true, true]
				]
			],
			// An empty space is there too.
			['Your private space', [667, 292, 93, 50], []]
		]);
	});

	it('is as high as its width allows', () => {
		expect([499, 500, 1022, 1100].map((w) => treemapOf(ACME, w).height)).toEqual([
			360, 225, 460, 460
		]);
	});
});

const node = (id: string, title: string, about = false) => ({
	id,
	title,
	type: 'Job',
	icon: id === 'ent_d' ? 'star' : 'tag',
	level: 'workspace' as const,
	space: 'Sales',
	about,
	href: `/kb/spaces/entries/${id}`
});

const GRAPH = {
	nodes: [
		node('ent_b', 'Bee'),
		node('ent_a', 'Ant'),
		node('ent_c', 'A rather long title for a cicada', true),
		node('ent_d', 'Dragonfly')
	],
	links: [
		{ source: 'ent_a', target: 'ent_b', by: 'See also' },
		{ source: 'ent_b', target: 'ent_a', by: 'People' },
		{ source: 'ent_c', target: 'ent_b', by: 'See also' },
		{ source: 'ent_d', target: 'ent_c', by: 'Owner' }
	]
};

describe('a graph', () => {
	const shape = Math.sqrt(800 / 576);

	it('is as explore.js laid it out', () => {
		const laid = layOut(GRAPH, shape);
		expect(laid.nodes.map((n) => [n.id, n.x, n.y, n.r])).toEqual([
			['ent_b', 60.655623577258034, -33.83801893951792, 13.121320343559642],
			['ent_a', -24.529025268652425, 1.278233766229464, 12.5],
			['ent_c', -19.855853311289355, -56.152703246035266, 13.121320343559642],
			['ent_d', 29.06962667434986, 20.673558731135042, 12.5]
		]);
		const view = allOf(laid.nodes, 800, 576);
		expect(view).toEqual({
			x: -301.93670084569715,
			y: -248.1395722574501,
			width: 640,
			height: 460.8
		});
		expect(unitOf(view, 800, 576)).toBe(0.8);
		expect(unnamedAt(laid.nodes, 0.8)).toEqual(new Set());
	});

	it('draws two entries linked once, saying each link', () => {
		const { nodes, pairs } = layOut(GRAPH, shape);
		expect(pairs.map((p) => [p.source.id, p.target.id, p.says])).toEqual([
			['ent_a', 'ent_b', ['Ant → Bee (See also)', 'Bee → Ant (People)']],
			['ent_c', 'ent_b', ['A rather long title for a cicada → Bee (See also)']],
			['ent_d', 'ent_c', ['Dragonfly → A rather long title for a cicada (Owner)']]
		]);
		// The entries themselves, where they are drawn.
		expect(pairs[0].source).toBe(nodes[1]);
		expect(nodes.map((n) => [...n.near].sort())).toEqual([
			['ent_a', 'ent_b', 'ent_c'],
			['ent_a', 'ent_b'],
			['ent_b', 'ent_c', 'ent_d'],
			['ent_c', 'ent_d']
		]);
	});

	it('leaves out names that would cover others: the one it is around keeps its own', () => {
		const { nodes } = layOut(GRAPH, shape);
		// Seen from far away, every name is on the others.
		expect(unnamedAt(nodes, 10)).toEqual(new Set(['ent_b', 'ent_a', 'ent_d']));
		const none = nodes.map((n) => ({ ...n, about: false }) as Laid);
		// Then the most linked, the first of them if as many.
		expect(unnamedAt(none, 10)).toEqual(new Set(['ent_a', 'ent_c', 'ent_d']));
	});

	it('is zoomed within bounds, where it is pointed at', () => {
		const view = { x: 0, y: 0, width: 400, height: 200 };
		expect(zoomOf(view, 0.5, 0, 1)).toEqual({ x: 0, y: 100, width: 200, height: 100 });
		expect(zoomOf(view, 0.5)).toEqual({ x: 100, y: 50, width: 200, height: 100 });
		expect(zoomOf(view, 0.3)).toBeNull();
		expect(zoomOf(view, 51)).toBeNull();
	});

	it('cuts long names short', () => {
		expect(short('A rather long title for a cicada', 24)).toBe('A rather long title for…');
		expect(short('Twenty-three letters a  b', 24)).toBe('Twenty-three letters a…');
		expect(short('Exactly twenty-four lett', 24)).toBe('Exactly twenty-four lett');
	});
});
