<!-- A search's hits (broker/_search_results.html). Listings are other providers' words: drawn as
     text, their addresses never followed. -->
<script lang="ts">
	import type { SearchView } from '#lib/broker/broker.ts';
	import Fact from './Fact.svelte';
	import Notice from './Notice.svelte';

	let { view }: { view: SearchView } = $props();
</script>

{#if view.error !== null}
	<Notice tone="warn">The search failed: {view.error}.</Notice>
{:else if view.none}
	<div class="empty">No hits.</div>
{:else if view.hits.length > 0}
	<p class="hint">
		{view.hits.length} hit(s). Listings and addresses are written by their providers.
	</p>
	<div class="table-shell">
		<table class="compact stack-table">
			<thead>
				<tr>
					<th>Name</th><th>Kind</th><th>Provider</th><th>Price</th><th>Reputation</th><th>
						Status
					</th><th>Interfaces</th>
				</tr>
			</thead>
			<tbody>
				{#each view.hits as hit, i (i)}
					<tr>
						<td data-label="Name">
							<span class="strong">{hit.name}</span>
							{#if hit.summary !== null}<div class="xs muted break">{hit.summary}</div>{/if}
							<div class="xs muted mono">{hit.id}</div>
						</td>
						<td data-label="Kind">{hit.kind}</td>
						<td data-label="Provider">{hit.provider}</td>
						<td data-label="Price"><Fact facts={hit.facts} which="price" /></td>
						<td data-label="Reputation"><Fact facts={hit.facts} which="reputation" /></td>
						<td data-label="Status"><Fact facts={hit.facts} which="status" /></td>
						<td data-label="Interfaces">
							{#each hit.interfaces as i2, j (j)}
								<div class="xs break">
									<span class="muted">{i2.protocol}</span> <code>{i2.url}</code>
								</div>
							{/each}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
