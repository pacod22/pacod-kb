<!-- What a page says about the last change: done (`?done=`), or why it was refused. -->
<script lang="ts">
	import Icon from './Icon.svelte';

	let { done = null, error = null }: { done?: string | null; error?: string | null } = $props();
</script>

{#if done}
	<div class="notice good" role="status">
		<Icon name="circle-check" />
		<div class="notice-text"><span>{done}</span></div>
	</div>
{/if}
{#if error}
	<div class="notice bad" role="alert">
		<Icon name="circle-alert" />
		<div class="notice-text"><span class="pre-wrap">{error}</span></div>
	</div>
{/if}
