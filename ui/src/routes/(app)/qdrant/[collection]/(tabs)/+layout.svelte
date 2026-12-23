<!-- A collection's header and tabs (qdrant/collection.html): each tab a page of its own, so the tabs
     are links that work without scripts and each page reads only what it shows. -->
<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { at } from '#lib/paths.ts';
	import { statusBadge } from '#lib/qdrant/qdrant.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const base = $derived(at(`/qdrant/${encodeURIComponent(page.params.collection ?? '')}`));
	// A space's collection is read, not managed here: it changes with the space's documents.
	const tabs = $derived([
		['Browse', base],
		['Search', `${base}/search`],
		...(data.space ? [] : [['Manage', `${base}/manage`]])
	] as const);
	const status = $derived(statusBadge(data.info.status));
</script>

<svelte:head>
	<title>{page.params.collection} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/qdrant')}>Collections</a><span aria-hidden="true">/</span>
		</nav>
		<h1 class="page-title">{page.params.collection}</h1>
		{#if data.space}
			<p class="page-subtitle">
				{data.space.label}’s collection, read only.
				{#if data.space.kind === 'private'}Each look into it is recorded in kb-api’s audit log.{/if}
			</p>
		{:else}
			<p class="page-subtitle">Collection details, browsing, search, and management.</p>
		{/if}
	</div>
	<div class="page-actions">
		<a href={at('/qdrant')} class="btn btn-sm"><Icon name="arrow-left" /> Collections</a>
	</div>
</header>

<ul class="figures">
	<li>
		<div class="stat-card">
			<span class="stat-label">Points</span>
			<span class="stat-value">{data.info.points}</span>
		</div>
	</li>
	<li>
		<div class="stat-card">
			<span class="stat-label">Indexed vectors</span>
			<span class="stat-value">{data.info.indexed_vectors}</span>
		</div>
	</li>
	<li>
		<div class="stat-card">
			<span class="stat-label">Status</span>
			<span class="stat-value">
				<span class="badge {status.tone}">{status.text}</span>
			</span>
		</div>
	</li>
</ul>

<nav class="tabs line" aria-label="Collection views">
	{#each tabs as [label, href] (href)}
		<a class="tab" {href} aria-current={page.url.pathname === href ? 'page' : undefined}>{label}</a>
	{/each}
</nav>

{@render children()}
