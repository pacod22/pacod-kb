<!-- The canvas's view (_editor.html's .agent-controls): zoom in, zoom out, fit. Inside Svelte
     Flow, whose view it moves. -->
<script lang="ts">
	import { useSvelteFlow, type FitViewOptions } from '@xyflow/svelte';
	import Icon from '#lib/components/Icon.svelte';

	let { fit }: { fit: FitViewOptions } = $props();

	const flow = useSvelteFlow();
</script>

<div class="agent-controls" role="group" aria-label="The canvas's view">
	<button type="button" title="Zoom in" aria-label="Zoom in" onclick={() => flow.zoomIn()}>
		<Icon name="plus" size={14} />
	</button>
	<button type="button" title="Zoom out" aria-label="Zoom out" onclick={() => flow.zoomOut()}>
		<Icon name="minus" size={14} />
	</button>
	<button
		type="button"
		title="Fit the view"
		aria-label="Fit the view"
		onclick={() => flow.fitView(fit)}
	>
		<Icon name="scan" size={14} />
	</button>
</div>
