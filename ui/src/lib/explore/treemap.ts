/**
 * How much is where, as a treemap (web/static/explore.js treemap): each space a box, each type of
 * entry in it a tile, the larger the more there is. Plain numbers, laid out by d3-hierarchy, for
 * Treemap.svelte to place.
 */
import { hierarchy, treemap, type HierarchyNode } from 'd3-hierarchy';
import type { MapOrganisation, MapSpace, Part } from '#lib/levels/explore.ts';

export interface Box {
	left: number;
	top: number;
	width: number;
	height: number;
}

export interface Tile extends Box {
	part: Part;
	/** What it says when one points at it: its name, how many, and how many for agents. */
	title: string;
	/** Whether there is room for its name and count; without, they are only its title. */
	named: boolean;
	/** Whether there is room too for how many AI agents may read, when they may. */
	marked: boolean;
}

/** A space, its tiles placed inside it. */
export interface Group extends Box {
	space: MapSpace;
	tiles: Tile[];
}

export interface Treemap {
	height: number;
	groups: Group[];
}

type Datum = { children: MapSpace[] } | MapSpace | Part;

/** The treemap of an organisation's spaces as wide as `width` (pixels), and as high as it is. */
export function treemapOf(data: MapOrganisation, width: number): Treemap {
	const total = data.spaces.reduce((n, s) => n + s.parts.reduce((m, p) => m + p.count, 0), 0);
	// What is nearly nothing is still there to see.
	const least = Math.max(total * 0.02, 1);
	const height = Math.round(width < 500 ? 360 : Math.min(width * 0.45, 460));
	const set = (d: HierarchyNode<Datum>, value: number) => ((d as { value?: number }).value = value);
	const root = hierarchy<Datum>(
		{ children: data.spaces },
		(d) => ('children' in d && d.children) || ('parts' in d ? d.parts : undefined)
	)
		.sum((d) => ('count' in d && d.count ? Math.max(d.count, least) : 0))
		.each((d) => {
			if (!d.children && !d.value) set(d, least);
		});
	// An empty space is a leaf: its weight is not in the sums above it yet.
	root.eachAfter((d) => {
		if (d.children)
			set(
				d,
				d.children.reduce((n, c) => n + c.value!, 0)
			);
	});
	root.sort((a, b) => b.value! - a.value!);
	const laid = treemap<Datum>()
		.size([width, height])
		.round(true)
		.paddingInner(3)
		.paddingTop((d) => (d.depth === 1 ? 30 : 0))
		.paddingRight((d) => (d.depth === 1 ? 4 : 0))
		.paddingBottom((d) => (d.depth === 1 ? 4 : 0))
		.paddingLeft((d) => (d.depth === 1 ? 4 : 0))(root);

	const groups = (laid.children ?? []).map((space) => ({
		left: space.x0,
		top: space.y0,
		width: space.x1 - space.x0,
		height: space.y1 - space.y0,
		space: space.data as MapSpace,
		tiles: (space.children ?? []).map((node) => {
			const part = node.data as Part;
			const [w, h] = [node.x1 - node.x0, node.y1 - node.y0];
			const agents = part.published;
			return {
				left: node.x0 - space.x0,
				top: node.y0 - space.y0,
				width: w,
				height: h,
				part,
				title: `${part.name}: ${part.count}${agents ? `, ${agents} for agents` : ''}`,
				named: w > 56 && h > 24,
				marked: Boolean(agents) && w > 72 && h > 44
			};
		})
	}));
	return { height, groups };
}
