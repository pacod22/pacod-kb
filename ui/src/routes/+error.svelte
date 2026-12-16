<!-- Any page that could not be drawn: kb-api unreachable or unable to decide (503), sign-in not
     set up (503), a page that is not there (404). Outside the shell, which needs the person. -->
<script lang="ts">
	import { page } from '$app/state';
	import { AuthCard } from '@pacod/ui';
	import { at } from '#lib/paths.ts';

	const title = $derived(
		page.status === 404
			? 'Not found'
			: page.status === 503
				? 'Not available right now'
				: 'Something went wrong'
	);
</script>

<svelte:head>
	<title>{title} · pacod-kb</title>
</svelte:head>

<AuthCard
	{title}
	subtitle={page.error?.message ?? ''}
	brand="kb"
	wordmark="pacod-kb · Knowledge Base"
>
	{#if page.status === 503 || page.status === 502}
		<p class="small muted">Try again in a moment.</p>
	{/if}
	<p><a href={at('/')} data-sveltekit-reload>Back to kb</a></p>
</AuthCard>
