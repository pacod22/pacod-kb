<!-- Explore's heading and its pages (web/templates/explore/_macros.html heading). -->
<script lang="ts">
	import { at } from '#lib/paths.ts';

	let { current }: { current: 'map' | 'links' | 'calendar' } = $props();
	const TABS = [
		['map', '', 'Where'],
		['links', '/links', 'Links'],
		['calendar', '/calendar', 'When']
	] as const;
</script>

<header class="page-header">
	<div>
		<h1 class="page-title">Explore</h1>
		<p class="page-subtitle">Everything you may read, in one picture.</p>
	</div>
</header>
<nav class="tabs line" aria-label="Explore">
	{#each TABS as [key, path, name] (key)}
		<a
			class="tab"
			href={at(`/spaces/explore${path}`)}
			aria-current={current === key ? 'page' : undefined}
		>
			{name}
		</a>
	{/each}
</nav>
