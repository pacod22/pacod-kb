<!-- kb's home, the Python UI's index.html. -->
<script lang="ts">
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Home · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Knowledge Base</h1>
		<p class="page-subtitle">
			Mobile-friendly operations for ingest, search, and versioned knowledge workflows.
		</p>
	</div>
</header>

<ul class="figures">
	{#if data.person.levels}
		<li>
			<a class="stat-card" href={at('/spaces')}>
				<span class="stat-title">Spaces</span>
				<span class="stat-note">Your organisations, workspaces and private space.</span>
			</a>
		</li>
	{/if}
	<li>
		<a class="stat-card" href={at('/pipeline')}>
			<span class="stat-title">Dashboard</span>
			<span class="stat-note">Document counts, quick actions, job history.</span>
		</a>
	</li>
	<li>
		<a class="stat-card" href={at('/pipeline/ingest')}>
			<span class="stat-title">Ingest</span>
			<span class="stat-note">Add a URL or file to the knowledge base.</span>
		</a>
	</li>
	<li>
		<a class="stat-card" href={at('/pipeline/query')}>
			<span class="stat-title">Search</span>
			<span class="stat-note">Hybrid semantic + keyword search across all documents.</span>
		</a>
	</li>
	<li>
		<a class="stat-card" href={at('/pipeline/documents')}>
			<span class="stat-title">Documents</span>
			<span class="stat-note">Browse, filter, and re-index ingested documents.</span>
		</a>
	</li>
	{#if data.qdrant}
		<li>
			<a class="stat-card" href={at('/qdrant')}>
				<span class="stat-title">Qdrant</span>
				<span class="stat-note">Manage collections, aliases, and snapshots.</span>
			</a>
		</li>
	{/if}
</ul>
