<!-- The search's section (broker/index.html): a GET form, so the address holds the search and it
     works without scripts; its results are the page's (the load asks the broker). -->
<script lang="ts">
	import { navigating } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { KINDS, kindText, searchOf, type SearchQuery } from '#lib/broker/broker.ts';
	import { at } from '#lib/paths.ts';
	import Notice from './Notice.svelte';
	import SearchResults from './SearchResults.svelte';

	let { search }: { search: SearchQuery & { found: unknown } } = $props();

	const view = $derived(
		search.refused === null ? searchOf(search.found ?? {}, search.searched) : null
	);
	const busy = $derived(navigating.to?.url.pathname === at('/broker'));
</script>

<section class="section-card">
	<div class="sc-header">
		<h2>Search</h2>
		<span class="hint">
			Anything the broker lists: models, MCP servers, agents, tools, datasets
		</span>
	</div>
	<div class="sc-body stack">
		<form class="row" action={at('/broker')} method="get" data-sveltekit-reset="false">
			<input
				type="search"
				name="q"
				class="sm grow"
				maxlength="200"
				placeholder="Words, a kind, or both: e.g. legal german"
				aria-label="Search the broker"
				value={search.q}
			/>
			<select name="kind" class="sm" aria-label="Kind">
				<option value="">Any kind</option>
				{#each KINDS as k (k)}
					<option value={k} selected={search.kind === k}>{kindText(k)}</option>
				{/each}
			</select>
			<button type="submit" class="btn btn-sm" disabled={busy}>
				<Icon name="search" /> Search
			</button>
			{#if busy}<span class="spinner" aria-label="Searching"></span>{/if}
		</form>
		<div id="broker-search-results">
			{#if search.refused !== null}
				<Notice tone="warn">{search.refused}</Notice>
			{:else if view !== null}
				<SearchResults {view} />
			{/if}
		</div>
	</div>
</section>
