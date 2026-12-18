<!-- The broker's models and embeddings as filtered (broker/_catalogue.html): each marked by how
     the gateway offers it. -->
<script lang="ts">
	import type { CatalogueView } from '#lib/broker/broker.ts';
	import Fact from './Fact.svelte';
	import Notice from './Notice.svelte';

	let { view }: { view: CatalogueView } = $props();
</script>

{#if view.brokerError !== null}
	<Notice tone="warn">The catalogue is unavailable: {view.brokerError}.</Notice>
{:else}
	{#if view.gatewayError !== null}
		<Notice tone="warn">
			The AI gateway's model list is unavailable ({view.gatewayError}): nothing can be marked
			usable.
		</Notice>
	{/if}
	<p class="hint">
		{view.shown} of {view.total} shown.
		{#if view.truncated}
			The broker lists more than kb reads (1000 per kind); narrow it with Search below.
		{/if}
		Models not in the gateway are added by the gateway's admin (its model discovery takes the broker's
		proposals).
	</p>
	{#if view.rows.length === 0}
		<div class="empty">
			{view.total ? 'Nothing matches.' : 'The broker lists no models or embeddings.'}
		</div>
	{:else}
		<div class="table-shell">
			<table class="compact stack-table">
				<thead>
					<tr>
						<th>Name</th><th>Kind</th><th>Provider</th><th>Price</th><th>Reputation</th><th>
							Status
						</th><th>In the gateway</th>
					</tr>
				</thead>
				<tbody>
					{#each view.rows as item, i (i)}
						<tr>
							<td data-label="Name">
								<span class="strong">{item.name}</span>
								<div class="xs muted mono">{item.id}</div>
							</td>
							<td data-label="Kind">{item.kind}</td>
							<td data-label="Provider">{item.provider}</td>
							<td data-label="Price"><Fact facts={item.facts} which="price" /></td>
							<td data-label="Reputation"><Fact facts={item.facts} which="reputation" /></td>
							<td data-label="Status"><Fact facts={item.facts} which="status" /></td>
							<td data-label="In the gateway">
								{#if item.call !== null}
									<span class="badge good">usable</span> <code class="xs">{item.call}</code>
								{:else}
									<span class="badge neutral">not in the gateway</span>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
{/if}
