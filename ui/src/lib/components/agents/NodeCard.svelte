<!-- One capability's card on the Agent editor's canvas (_editor.html's .agent-node, pacod-ap's
     NodeCard): its name, the model it reads with, its kind, its switch when it may be switched
     off, its issues; and where the edges meet it. Svelte Flow places it. -->
<script lang="ts" module>
	import type { Node } from '@xyflow/svelte';
	import type { Side } from '#lib/agents/canvas.ts';

	export type CardData = {
		label: string;
		chip: string | null;
		category: string;
		kind: string;
		enabled: boolean;
		toggleable: boolean;
		errors: number;
		warnings: number;
		current: boolean;
		handles: { side: Side; type: 'source' | 'target' }[];
	};
	export type CardNode = Node<CardData, 'card'>;

	/** What a card's buttons do, given by the canvas (not in a card's data: Svelte Flow's data is
	 * kept cloneable, and its development build warns of a function there). */
	export interface CardActions {
		onselect: (id: string) => void;
		ontoggle: (id: string) => void;
	}
	export const ACTIONS = Symbol('agent-card-actions');
</script>

<script lang="ts">
	import { getContext } from 'svelte';
	import { Handle, Position, type NodeProps } from '@xyflow/svelte';
	import NodeCount from './NodeCount.svelte';

	let { id, data }: NodeProps<CardNode> = $props();
	const actions = getContext<CardActions>(ACTIONS);

	const POSITION = {
		top: Position.Top,
		bottom: Position.Bottom,
		left: Position.Left,
		right: Position.Right
	};
</script>

<div
	class="agent-node"
	data-category={data.category}
	data-enabled={data.enabled ? 'true' : 'false'}
	aria-current={data.current ? 'true' : undefined}
>
	<button class="agent-node-main" type="button" onclick={() => actions.onselect(id)}>
		<span class="agent-node-label">{data.label}</span>
		{#if data.chip}<span class="agent-node-chip">{data.chip}</span>{/if}
		<span class="agent-node-cat">{data.kind}</span>
	</button>
	<span class="agent-node-side">
		{#if data.toggleable}
			<button
				class="agent-switch nodrag nopan"
				type="button"
				aria-pressed={data.enabled ? 'true' : 'false'}
				aria-label="{data.label} runs"
				onclick={(event) => {
					event.stopPropagation();
					actions.ontoggle(id);
				}}
			></button>
		{/if}
		<NodeCount errors={data.errors} warnings={data.warnings} />
	</span>
	{#each data.handles as handle (handle.side)}
		<Handle
			type={handle.type}
			position={POSITION[handle.side]}
			id={handle.side}
			isConnectable={false}
			class="agent-handle"
			aria-hidden="true"
		/>
	{/each}
</div>
