/**
 * Where each capability's card stands on the Agent editor's canvas (web/routers/agents.py
 * `_canvas`): the agent's own column in the middle (what it reads, the agent, what it saves), the
 * tools that may be switched off to its left, the rest to its right, the agent's row level with
 * the middle of the sides. The Python UI drew the edges as SVG paths; here they are the cards
 * they join and the sides they meet, drawn by Svelte Flow: the column's own straight, the tools'
 * and policies' (used as the agent sees fit) curved and dashed.
 */

export const ROW = 100;
export const CARD_W = 200;
export const CARD_H = 60;
export const GAP = 100;

const MIDDLE = ['input', 'generate', 'output'];

export type Side = 'top' | 'bottom' | 'left' | 'right';

export interface Placed {
	id: string;
	category: string;
	toggleable: boolean;
}

export interface Link {
	source: string;
	target: string;
	sourceHandle: Side;
	targetHandle: Side;
	kind: 'flow' | 'uses';
}

export interface Layout {
	at: Record<string, [number, number]>;
	handles: Record<string, Side[]>;
	edges: Link[];
	width: number;
	height: number;
}

export function layOut(nodes: Placed[]): Layout {
	// sort() is stable, as Python's sorted().
	const middle = nodes
		.filter((n) => MIDDLE.includes(n.category))
		.sort((a, b) => MIDDLE.indexOf(a.category) - MIDDLE.indexOf(b.category));
	const others = nodes.filter((n) => !MIDDLE.includes(n.category));
	const left = others.filter((n) => n.toggleable);
	const right = others.filter((n) => !n.toggleable);
	const rows = Math.max(left.length, right.length, 3);
	const centre = ((rows - 1) * ROW) / 2; // ROW is even: Python's // the same
	const xMid = CARD_W + GAP;
	const xRight = 2 * (CARD_W + GAP);
	const at: Record<string, [number, number]> = {};
	const handles: Record<string, Side[]> = {};
	middle.forEach((n, i) => {
		at[n.id] = [xMid, [0, centre, 2 * centre][Math.min(i, 2)]];
		handles[n.id] = ['top', 'bottom'];
	});
	const edges: Link[] = [];
	for (let i = 0; i + 1 < middle.length; i++) {
		edges.push({
			source: middle[i].id,
			target: middle[i + 1].id,
			sourceHandle: 'bottom',
			targetHandle: 'top',
			kind: 'flow'
		});
	}
	const agent = middle.find((n) => n.category === 'generate');
	for (const [side, x, cards] of [
		['left', 0, left],
		['right', xRight, right]
	] as const) {
		const top = centre - ((cards.length - 1) * ROW) / 2;
		cards.forEach((n, i) => {
			at[n.id] = [x, top + i * ROW];
			handles[n.id] = [side === 'left' ? 'right' : 'left'];
			if (agent)
				edges.push({
					source: agent.id,
					target: n.id,
					sourceHandle: side,
					targetHandle: side === 'left' ? 'right' : 'left',
					kind: 'uses'
				});
		});
	}
	if (agent) {
		if (left.length) handles[agent.id].push('left');
		if (right.length) handles[agent.id].push('right');
	}
	const places = Object.values(at);
	const most = (values: number[]) => Math.max(0, ...values); // places are not negative
	const width = most(places.map(([x]) => x)) + CARD_W;
	const height = most(places.map(([, y]) => y)) + CARD_H;
	return { at, handles, edges, width, height };
}
