<!-- A page the person may not see, or that is not there, inside the shell (the Python UI's
     spaces/refused.html): kb-api's own sentence, and the way back. A refusal of the whole request
     (kb-api unreachable, a role missing) has no shell: the root +error.svelte draws that. -->
<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { at } from '#lib/paths.ts';

	const levelsOnly = $derived(!page.data.person?.role);
</script>

<svelte:head>
	<title>Not here · pacod-kb</title>
</svelte:head>

<div class="notice warn" role="alert">
	<Icon name="triangle-alert" />
	<div class="notice-text"><p>{page.error?.message}</p></div>
</div>
<p>
	{#if levelsOnly || page.url.pathname.startsWith(at('/spaces'))}
		<a class="btn btn-sm" href={at('/spaces')}><Icon name="arrow-left" size={14} /> Your spaces</a>
	{:else}
		<a class="btn btn-sm" href={at('/')}><Icon name="arrow-left" size={14} /> Home</a>
	{/if}
</p>
