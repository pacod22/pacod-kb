<!-- The catalogue's section (broker/index.html): read after the page is drawn, since the pipeline
     may take long to read it, and filtered here as the person types (the router's filter, which
     htmx asked the server for at each change). While it is read again after a change, the last
     one read stays. -->
<script lang="ts">
	import { catalogueOf } from '#lib/broker/broker.ts';
	import CatalogueTable from './CatalogueTable.svelte';

	let { catalogue }: { catalogue: Promise<unknown> } = $props();

	let q = $state('');
	let kind = $state('');
	let usable = $state(false);
	/** The last catalogue read, and whether another is on its way. */
	let last = $state<{ data: unknown } | null>(null);
	let reading = $state(true);

	$effect(() => {
		let current = true;
		reading = true;
		const shown = (data: unknown) => {
			if (!current) return;
			last = { data };
			reading = false;
		};
		// A stream cut on its way rejects: said as the catalogue's failure.
		catalogue.then(shown, () =>
			shown({ items: [], broker_error: 'it did not reach the page; reload it' })
		);
		return () => {
			current = false;
		};
	});

	const view = $derived(last === null ? null : catalogueOf(last.data, { q, kind, usable }));
</script>

<section class="section-card">
	<div class="sc-header">
		<h2>Catalogue</h2>
		<span class="hint">
			Models and embeddings the broker lists, and how the gateway offers them
		</span>
	</div>
	<div class="sc-body stack">
		<form class="row" onsubmit={(e) => e.preventDefault()}>
			<input
				type="search"
				class="sm grow"
				placeholder="Filter by name, provider, tag…"
				aria-label="Filter the catalogue"
				bind:value={q}
			/>
			<select class="sm" aria-label="Kind" bind:value={kind}>
				<option value="">Models and embeddings</option>
				<option value="model">Models</option>
				<option value="embedding">Embeddings</option>
			</select>
			<label class="check">
				<input type="checkbox" bind:checked={usable} /> <span>Usable now</span>
			</label>
			{#if reading}<span class="spinner" aria-label="Loading"></span>{/if}
		</form>
		<div id="broker-catalogue">
			{#if view === null}
				<p class="muted">Reading the catalogue…</p>
				<noscript><p class="hint">The catalogue is read by the page's script.</p></noscript>
			{:else}
				<CatalogueTable {view} />
			{/if}
		</div>
	</div>
</section>
