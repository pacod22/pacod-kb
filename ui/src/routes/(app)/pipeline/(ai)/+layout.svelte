<!-- AI Management's tabs (pipeline/ai_management.html): each a page at the Python UI's own
     address, so the tabs are links that work without scripts, each page loads only what it shows,
     and the two filter forms (both with a `provider`) never meet. An admin's alone: each load and
     action asks it itself (#lib/server/ai.ts). -->
<script lang="ts">
	import { page } from '$app/state';
	import { at } from '#lib/paths.ts';

	let { children } = $props();

	const TABS = [
		['Gateway & models', '/pipeline/ai-management'],
		['Usage & costs', '/pipeline/usage/summary'],
		['Interactions', '/pipeline/ai-interactions'],
		['Prompts', '/pipeline/settings/llm-prompts']
	] as const;

	const current = (path: string) =>
		page.url.pathname === at(path) || page.url.pathname.startsWith(`${at(path)}/`);
</script>

<svelte:head>
	<title>AI Management · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">AI Management</h1>
		<p class="page-subtitle">The AI gateway, the models kb uses, prompts, usage and costs.</p>
	</div>
</header>

<nav class="tabs line" aria-label="AI management">
	{#each TABS as [label, path] (path)}
		<a class="tab" href={at(path)} aria-current={current(path) ? 'page' : undefined}>{label}</a>
	{/each}
</nav>

{@render children()}
