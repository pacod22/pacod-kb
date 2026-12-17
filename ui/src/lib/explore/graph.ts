/**
 * Which entries lead to which, as a picture (web/static/explore.js graph): where each entry is,
 * laid out by d3-force, which names there is room for, and what of it is seen. Plain numbers for
 * ForceGraph.svelte to draw; d3 moves the objects given to it, so they are never Svelte's state.
 */
import {
	forceCollide,
	forceLink,
	forceManyBody,
	forceSimulation,
	forceX,
	forceY,
	type SimulationNodeDatum
} from 'd3-force';
import type { GraphNode, Tie } from '#lib/levels/explore.ts';

/** How long a name may be in the picture, in characters. */
export const LABEL = 24;
// The size of a name on screen, about: a letter's width, a line.
const LETTER = 6.5;
const LINE = 16;

export function short(text: string, most: number): string {
	return text.length > most ? text.slice(0, most - 1).trimEnd() + '…' : text;
}

/** An entry where it is drawn: `near`, itself and the entries it is linked with; `r`, its size. */
export interface Laid extends GraphNode, SimulationNodeDatum {
	x: number;
	y: number;
	near: Set<string>;
	r: number;
}

/** Two entries linked, whichever leads to the other and by however many fields: `says` each. */
export interface Pair {
	key: string;
	source: Laid;
	target: Laid;
	says: string[];
}

/** The entries laid out for a picture as wide as `shape` times its height, and their links. */
export function layOut(data: { nodes: GraphNode[]; links: Tie[] }, shape: number) {
	const nodes = data.nodes.map((n) => ({ ...n, near: new Set([n.id]), r: 0 }) as Laid);
	const byId = new Map(nodes.map((n) => [n.id, n]));
	// Two entries may lead to each other, by several fields.
	const pairs = new Map<string, { key: string; source: string; target: string; says: string[] }>();
	for (const link of data.links) {
		const key = [link.source, link.target].sort().join(' ');
		if (!pairs.has(key))
			pairs.set(key, { key, source: link.source, target: link.target, says: [] });
		const [from, to] = [byId.get(link.source)!, byId.get(link.target)!];
		pairs.get(key)!.says.push(`${from.title} → ${to.title} (${link.by})`);
		from.near.add(link.target);
		to.near.add(link.source);
	}
	const links = [...pairs.values()];
	for (const n of nodes) n.r = Math.min(11 + Math.sqrt(n.near.size - 1) * 1.5, 18);

	forceSimulation(nodes)
		.force(
			'link',
			forceLink<Laid, (typeof links)[number]>(links)
				.id((n) => n.id)
				.distance(80)
		)
		.force('charge', forceManyBody().strength(-240).distanceMax(500))
		.force('x', forceX().strength(0.06 / shape))
		.force('y', forceY().strength(0.06 * shape))
		.force(
			'apart',
			forceCollide<Laid>((n) => n.r + 16)
		)
		.stop()
		.tick(300);
	// forceLink has put the entries themselves in place of their ids.
	return { nodes, pairs: links as unknown as Pair[] };
}

/** The entries whose names would cover others' at `unit` (the picture's units to a pixel): the
 * one it is around keeps its name, then the most linked. */
export function unnamedAt(nodes: Laid[], unit: number): Set<string> {
	const ranked = [...nodes].sort(
		(a, b) => Number(b.about) - Number(a.about) || b.near.size - a.near.size
	);
	const taken: { left: number; right: number; top: number; bottom: number }[] = [];
	const unnamed = new Set<string>();
	for (const n of ranked) {
		const half = (short(n.title, LABEL).length * LETTER) / 2;
		const top = (n.y + n.r) / unit;
		const box = { left: n.x / unit - half, right: n.x / unit + half, top, bottom: top + LINE };
		const free = taken.every(
			(t) => box.right < t.left || box.left > t.right || box.bottom < t.top || box.top > t.bottom
		);
		if (free) taken.push(box);
		else unnamed.add(n.id);
	}
	return unnamed;
}

/** What of the picture is seen, in its own units. */
export interface View {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** The whole of it in a picture `width` by `height` pixels; a few entries need not fill it. */
export function allOf(nodes: Laid[], width: number, height: number): View {
	const room = 60;
	const xs = nodes.map((n) => n.x);
	const ys = nodes.map((n) => n.y);
	const left = Math.min(...xs) - room;
	const top = Math.min(...ys) - room;
	const [w0, h0] = [Math.max(...xs) + room - left, Math.max(...ys) + room - top];
	const w = Math.max(w0, width * 0.8);
	const h = Math.max(h0, height * 0.8);
	return { x: left - (w - w0) / 2, y: top - (h - h0) / 2, width: w, height: h };
}

/** `view` made `by` times as large, kept in place at `atX`, `atY` (parts of its width and height);
 * null beyond what is worth seeing. */
export function zoomOf(view: View, by: number, atX = 0.5, atY = 0.5): View | null {
	const [width, height] = [view.width * by, view.height * by];
	if (width < 150 || width > 20000) return null;
	return {
		x: view.x + (view.width - width) * atX,
		y: view.y + (view.height - height) * atY,
		width,
		height
	};
}

/** The picture's units to a pixel, when `view` is seen in `width` by `height` pixels: names keep
 * their size on screen. */
export function unitOf(view: View, width: number, height: number): number {
	return Math.max(view.width / width, view.height / height) || 1;
}
