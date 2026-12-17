<!-- Which entries lead to which (web/static/explore.js graph): laid out once it is seen, as wide
     as the picture; moved by dragging, made larger or smaller with its buttons or ctrl and the
     wheel. Its icons are the page's <symbol id="icon-N">, N the place of the name in `icons`. The
     list beside it says the same. -->
<script lang="ts">
	import { onMount, tick, type Snippet } from 'svelte';
	import {
		LABEL,
		allOf,
		layOut,
		short,
		unitOf,
		unnamedAt,
		zoomOf,
		type Laid,
		type Pair,
		type View
	} from '#lib/explore/graph.ts';
	import type { GraphNode, Tie } from '#lib/levels/explore.ts';
	import Icon from '../Icon.svelte';

	let {
		nodes,
		links,
		icons,
		legend
	}: { nodes: GraphNode[]; links: Tie[]; icons: string[]; legend: Snippet } = $props();

	// There once the page runs scripts (`shown`).
	let picture = $state<SVGSVGElement>();
	let shown = $state(false);
	// d3 has moved these objects: they are kept as they are, never made Svelte's state.
	let laid = $state.raw<{ nodes: Laid[]; pairs: Pair[] } | null>(null);
	let view = $state.raw<View | null>(null);
	let unit = $state(1);
	let unnamed = $state.raw(new Set<string>());
	let picked = $state.raw<Laid | null>(null);
	let from = $state.raw<{ x: number; y: number; view: View } | null>(null);
	// The width of the whole picture, and the unit names were last fitted at.
	let whole = $state(0);
	let named: number | undefined;

	// A finger moves the picture once there is more of it than is seen; before, the page.
	const zoomed = $derived(view !== null && view.width < whole * 0.99);

	function look(next: View) {
		view = next;
		unit = unitOf(next, picture!.clientWidth, picture!.clientHeight);
		if (laid && unit !== named) unnamed = unnamedAt(laid.nodes, (named = unit));
	}

	function all() {
		if (!laid) return;
		const next = allOf(laid.nodes, picture!.clientWidth, picture!.clientHeight);
		whole = next.width;
		look(next);
	}

	function zoom(by: number, atX = 0.5, atY = 0.5) {
		const next = view && zoomOf(view, by, atX, atY);
		if (next) look(next);
	}

	function near(n: Laid): boolean {
		return picked !== null && picked.near.has(n.id);
	}

	function down(event: PointerEvent) {
		const moves = event.pointerType === 'mouse' || zoomed;
		if (!view || !moves || event.button !== 0) return;
		if (event.target instanceof Element && event.target.closest('a')) return;
		from = { x: event.clientX, y: event.clientY, view };
		picture!.setPointerCapture(event.pointerId);
	}

	function move(event: PointerEvent) {
		if (!from) return;
		const { x, y, width, height } = from.view;
		look({
			x: x - (event.clientX - from.x) * unit,
			y: y - (event.clientY - from.y) * unit,
			width,
			height
		});
	}

	onMount(() => {
		let gone = false;
		let watching: ResizeObserver | undefined;
		// Not passive, so that the browser does not make the page larger meanwhile.
		const wheel = (event: WheelEvent) => {
			if (!event.ctrlKey && !event.metaKey) return; // else the page is scrolled
			event.preventDefault();
			const box = picture!.getBoundingClientRect();
			zoom(
				Math.exp(event.deltaY * 0.005),
				(event.clientX - box.left) / box.width,
				(event.clientY - box.top) / box.height
			);
		};
		shown = true;
		// Measured once it is there.
		tick().then(() => {
			if (gone || !picture) return;
			const shape = Math.sqrt(picture.clientWidth / picture.clientHeight) || 1;
			laid = layOut({ nodes, links }, shape);
			all();
			watching = new ResizeObserver(() => view && look(view));
			watching.observe(picture);
			picture.addEventListener('wheel', wheel, { passive: false });
		});
		return () => {
			gone = true;
			watching?.disconnect();
			picture?.removeEventListener('wheel', wheel);
		};
	});
</script>

<div class="spread">
	{@render legend()}
	<div class="row tight" hidden={!shown}>
		<button type="button" class="icon-button" aria-label="Larger" onclick={() => zoom(0.75)}>
			<Icon name="plus" />
		</button>
		<button type="button" class="icon-button" aria-label="Smaller" onclick={() => zoom(1 / 0.75)}>
			<Icon name="minus" />
		</button>
		<button type="button" class="btn btn-sm" onclick={all}>All of it</button>
	</div>
</div>
{#if shown}
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<svg
		bind:this={picture}
		class="graph"
		class:picked={picked !== null}
		class:zoomed
		class:moving={from !== null}
		role="img"
		aria-label="The entries and their links, which the list below names"
		viewBox={view ? `${view.x} ${view.y} ${view.width} ${view.height}` : undefined}
		style:--unit={unit}
		onpointerdown={down}
		onpointermove={move}
		onpointerup={() => (from = null)}
		onpointercancel={() => (from = null)}
	>
		{#if laid}
			{#each laid.pairs as pair (pair.key)}
				<line
					class="graph-link"
					class:near={picked !== null && (pair.source === picked || pair.target === picked)}
					x1={pair.source.x}
					y1={pair.source.y}
					x2={pair.target.x}
					y2={pair.target.y}
				>
					<title>{pair.says.join('\n')}</title>
				</line>
			{/each}
			{#each laid.nodes as n (n.id)}
				<a
					class="graph-node level-{n.level}"
					class:about={n.about}
					class:near={near(n)}
					class:unnamed={unnamed.has(n.id)}
					href={n.href}
					onpointerenter={() => (picked = n)}
					onfocus={() => (picked = n)}
					onpointerleave={() => (picked = null)}
					onblur={() => (picked = null)}
				>
					<title>{`${n.title}\n${n.type}, ${n.space}`}</title>
					<g transform="translate({n.x} {n.y})">
						<circle r={n.r} />
						<use
							href="#icon-{icons.indexOf(n.icon)}"
							x={-n.r * 0.55}
							y={-n.r * 0.55}
							width={n.r * 1.1}
							height={n.r * 1.1}
						/>
						<text y={n.r} dy="1.2em">{short(n.title, LABEL)}</text>
					</g>
				</a>
			{/each}
		{/if}
	</svg>
{/if}
