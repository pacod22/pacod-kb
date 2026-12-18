<!-- The reading agent's capabilities on a canvas (_editor.html's .agent-canvas, pacod-ap's
     Canvas): Svelte Flow over a dotted ground, the cards where `layOut` puts them (web/routers/
     agents.py `_canvas`), never dragged or wired by hand. Dragging the ground moves the view, the
     wheel zooms where the pointer is; the view is kept for the tab's session under the Python
     UI's key, else fitted (32 px around, never past 1:1). Each card's size and handles are given,
     so the server draws the cards and edges too, at 1:1 from the corner (it knows no canvas's
     size), as the Python UI's page stood before its script ran. -->
<script lang="ts" module>
	/** A capability as its card shows it. */
	export interface CanvasStep {
		id: string;
		label: string;
		chip: string | null;
		category: string;
		kind: string;
		enabled: boolean;
		toggleable: boolean;
		errors: number;
		warnings: number;
	}
</script>

<script lang="ts">
	import '@xyflow/svelte/dist/base.css';
	import { setContext } from 'svelte';
	import {
		Background,
		BackgroundVariant,
		Position,
		SvelteFlow,
		type Edge,
		type FitViewOptions,
		type Viewport
	} from '@xyflow/svelte';
	import { CARD_H, CARD_W, layOut, type Side } from '#lib/agents/canvas.ts';
	import NodeCard, { ACTIONS, type CardActions, type CardNode } from './NodeCard.svelte';
	import Zoom from './Zoom.svelte';

	let {
		steps,
		current,
		onselect,
		ontoggle
	}: {
		steps: CanvasStep[];
		current: string | null;
		onselect: (id: string) => void;
		ontoggle: (id: string) => void;
	} = $props();

	const VIEW_KEY = 'kb-agent-view';
	const MIN_ZOOM = 0.3;
	const MAX_ZOOM = 2;
	const FIT: FitViewOptions = { padding: '32px', maxZoom: 1, minZoom: MIN_ZOOM };
	const HANDLE = 6;
	const POSITION = {
		top: Position.Top,
		bottom: Position.Bottom,
		left: Position.Left,
		right: Position.Right
	};
	// Where a handle stands on its card, for the server's drawing of the edges.
	const SPOT: Record<Side, [number, number]> = {
		top: [CARD_W / 2 - HANDLE / 2, -HANDLE / 2],
		bottom: [CARD_W / 2 - HANDLE / 2, CARD_H - HANDLE / 2],
		left: [-HANDLE / 2, CARD_H / 2 - HANDLE / 2],
		right: [CARD_W - HANDLE / 2, CARD_H / 2 - HANDLE / 2]
	};
	const nodeTypes = { card: NodeCard };
	setContext<CardActions>(ACTIONS, {
		onselect: (id) => onselect(id),
		ontoggle: (id) => ontoggle(id)
	});

	const layout = $derived(layOut(steps));

	const nodes: CardNode[] = $derived(
		steps.map((s) => {
			const [x, y] = layout.at[s.id];
			const handles = layout.handles[s.id].map((side) => ({
				side,
				type: layout.edges.some((e) => e.source === s.id && e.sourceHandle === side)
					? ('source' as const)
					: ('target' as const)
			}));
			return {
				id: s.id,
				type: 'card',
				position: { x, y },
				width: CARD_W,
				height: CARD_H,
				draggable: false,
				selectable: false,
				connectable: false,
				deletable: false,
				focusable: false,
				handles: handles.map((h) => ({
					id: h.side,
					type: h.type,
					position: POSITION[h.side],
					x: SPOT[h.side][0],
					y: SPOT[h.side][1],
					width: HANDLE,
					height: HANDLE
				})),
				data: { ...s, current: s.id === current, handles }
			};
		})
	);

	const edges: Edge[] = $derived(
		layout.edges.map((e) => ({
			id: `${e.source}-${e.target}`,
			source: e.source,
			target: e.target,
			sourceHandle: e.sourceHandle,
			targetHandle: e.targetHandle,
			type: e.kind === 'flow' ? 'straight' : 'default',
			class: e.kind,
			selectable: false,
			focusable: false,
			deletable: false
		}))
	);

	function kept(): Viewport | undefined {
		try {
			const view = JSON.parse(sessionStorage.getItem(VIEW_KEY) ?? 'null');
			if (
				view &&
				typeof view.k === 'number' &&
				typeof view.x === 'number' &&
				typeof view.y === 'number'
			)
				return { x: view.x, y: view.y, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.k)) };
		} catch {
			// not kept
		}
		return undefined;
	}

	function keep(view: Viewport) {
		try {
			sessionStorage.setItem(VIEW_KEY, JSON.stringify({ x: view.x, y: view.y, k: view.zoom }));
		} catch {
			// not kept
		}
	}

	const start = typeof sessionStorage === 'undefined' ? undefined : kept();
</script>

<div class="agent-canvas" aria-label="The reading agent's capabilities">
	<SvelteFlow
		{nodes}
		{edges}
		{nodeTypes}
		fitView={!start}
		fitViewOptions={FIT}
		initialViewport={start}
		minZoom={MIN_ZOOM}
		maxZoom={MAX_ZOOM}
		nodesDraggable={false}
		nodesConnectable={false}
		nodesFocusable={false}
		edgesFocusable={false}
		elementsSelectable={false}
		zoomOnDoubleClick={false}
		proOptions={{ hideAttribution: true }}
		onmoveend={(_event, view) => keep(view)}
	>
		<Background variant={BackgroundVariant.Dots} gap={20} size={1} />
		<Zoom fit={FIT} />
	</SvelteFlow>
</div>
