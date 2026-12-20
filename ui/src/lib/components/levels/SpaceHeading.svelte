<!-- A space's heading: where it is, its name, what it is for, and its pages. -->
<script lang="ts">
	import { at } from '#lib/paths.ts';
	import { tabsOf, type Place } from '#lib/levels/places.ts';

	let { place, current }: { place: Place; current: string } = $props();
	const tabs = $derived(tabsOf(place));
	const org = $derived(place.organisation.name);
</script>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/spaces')}>Spaces</a>
			<span aria-hidden="true">/</span>
			<span>{org}</span>
			{#if place.kind === 'workspace'}
				<span aria-hidden="true">/</span>
				<span>{place.space.name}</span>
			{/if}
		</nav>
		<h1 class="page-title">{place.title}</h1>
		<p class="page-subtitle">
			{#if place.kind === 'organisation'}
				For everyone in {org}.
			{:else if place.kind === 'private'}
				Only you see what is here{place.space.for_agents
					? ', and the AI agents that work for you, as you allowed them.'
					: ', and it goes to no AI provider.'} If you leave {org}, it is locked, and erased after
				30 days. Until then those who look after {org} can copy things out of it, but for fields that
				only you see. The knowledge base's administrators see the names of its documents in their list
				of documents, not what they hold.
			{:else if place.kind === 'shared'}
				One of the shared knowledge base's projects, for everyone with a role in the knowledge base:
				its editors add documents on <a href={at('/pipeline/ingest')}>Ingest</a>, and what the
				pipeline's own tools add to the project shows here too. A replaced document's earlier
				versions are kept as its history.
			{:else}
				A workspace of {org}.
			{/if}
		</p>
	</div>
</header>
{#if tabs.length > 1}
	<nav class="tabs line" aria-label={place.title}>
		{#each tabs as tab (tab.key)}
			<a
				class="tab"
				href={at(`/spaces/${place.id}${tab.path}`)}
				aria-current={current === tab.key ? 'page' : undefined}
			>
				{tab.name}
			</a>
		{/each}
	</nav>
{/if}
