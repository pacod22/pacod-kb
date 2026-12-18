<!-- A card's issues (_parts.html's node_count): the errors, else the warnings, else nothing. -->
<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	let { errors, warnings }: { errors: number; warnings: number } = $props();
</script>

<span class="agent-node-count" class:bad={errors} class:warn={!errors && warnings}>
	{#if errors}<span title="{errors} error{errors !== 1 ? 's' : ''}">
			<Icon name="circle-alert" size={11} />{errors}
		</span>{:else if warnings}<span title="{warnings} warning{warnings !== 1 ? 's' : ''}">
			<Icon name="triangle-alert" size={11} />{warnings}
		</span>{/if}
</span>
