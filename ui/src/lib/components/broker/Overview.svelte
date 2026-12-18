<!-- What the broker says of the models kb uses, and of the gateway's models linked to a broker
     resource (broker/_overview.html). -->
<script lang="ts">
	import { overviewOf } from '#lib/broker/broker.ts';
	import { at } from '#lib/paths.ts';
	import Fact from './Fact.svelte';
	import Notice from './Notice.svelte';

	let { overview }: { overview: unknown } = $props();

	const ov = $derived(overviewOf(overview));
</script>

<div id="broker-overview">
	<div class="stack-lg">
		{#if ov.unconfigured}
			<Notice tone="info">
				No broker is configured: set its address above, or <code>BROKER_URL</code> for the pipeline.
			</Notice>
		{:else if ov.brokerError !== null}
			<Notice tone="warn">The broker's facts are unavailable: {ov.brokerError}.</Notice>
		{/if}
		{#if ov.gatewayError !== null}
			<Notice tone="warn">
				The AI gateway's model list is unavailable ({ov.gatewayError}), so no model can be linked to
				the broker.
			</Notice>
		{/if}

		<section class="section-card">
			<div class="sc-header">
				<h2>Models kb uses</h2>
				<a href={at('/pipeline/ai-management')} class="btn btn-xs btn-quiet">
					Change in AI Management
				</a>
			</div>
			{#if ov.inUse === null}
				<div class="sc-body"><p class="muted">No model is configured.</p></div>
			{:else}
				<div class="table-shell">
					<table class="compact stack-table">
						<thead>
							<tr>
								<th>Use</th><th>Model</th><th>Broker resource</th><th>Reputation</th><th>
									Price
								</th><th>Status</th>
							</tr>
						</thead>
						<tbody>
							{#each ov.inUse as u, i (i)}
								<tr>
									<td data-label="Use">{u.use}</td>
									<td data-label="Model">
										<code>{u.name}</code>{#if u.uses !== null}{' '}<span class="muted">→</span>
											<code>{u.uses}</code>{/if}
										{#if u.mark === 'off'}
											<span class="badge neutral">off</span>
										{:else if u.mark === 'unlisted'}
											<span class="badge warn">not in the gateway's list</span>
										{/if}
									</td>
									<td data-label="Broker resource">
										{#if u.resource !== null}
											<code class="xs">{u.resource}</code>
										{:else}
											<span class="muted">not linked</span>
										{/if}
									</td>
									<td data-label="Reputation"><Fact facts={u.facts} which="reputation" /></td>
									<td data-label="Price"><Fact facts={u.facts} which="price" /></td>
									<td data-label="Status"><Fact facts={u.facts} which="status" /></td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</section>

		<section class="section-card">
			<div class="sc-header">
				<h2>Gateway models on the broker</h2>
				<span class="hint">Models the gateway links to a broker resource</span>
			</div>
			{#if ov.linked === null}
				<div class="sc-body">
					<p class="muted">
						No model in the gateway's list names a broker resource. The gateway's admin links them,
						by accepting the broker's proposals in its model discovery.
					</p>
				</div>
			{:else}
				<div class="table-shell">
					<table class="compact stack-table">
						<thead>
							<tr>
								<th>Model</th><th>Broker resource</th><th>Provider</th><th>Reputation</th><th>
									Price
								</th><th>Status</th>
							</tr>
						</thead>
						<tbody>
							{#each ov.linked as row, i (i)}
								<tr>
									<td data-label="Model">
										<code>{row.id}</code>
										{#each row.usedAs as role, j (j)}<span class="badge info">{role}</span>{/each}
									</td>
									<td data-label="Broker resource">
										<code class="xs">{row.resource}</code>
										{#if row.known === 'unknown'}
											<div class="xs muted">unknown to the broker</div>
										{:else if row.known !== null}
											<div class="xs muted">{row.known.name}</div>
										{/if}
									</td>
									<td data-label="Provider">{row.provider}</td>
									<td data-label="Reputation"><Fact facts={row.facts} which="reputation" /></td>
									<td data-label="Price"><Fact facts={row.facts} which="price" /></td>
									<td data-label="Status"><Fact facts={row.facts} which="status" /></td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</section>
	</div>
</div>
