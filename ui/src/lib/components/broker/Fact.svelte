<!-- One of a resource's facts (broker/_macros.html reputation, price, status), or a dash. -->
<script lang="ts">
	import type { FactsView } from '#lib/broker/broker.ts';

	let { facts, which }: { facts: FactsView; which: 'reputation' | 'price' | 'status' } = $props();
</script>

{#if which === 'reputation' && facts.reputation}
	<span class="num">{facts.reputation.score}</span>
	<span class="muted xs">
		{facts.reputation.label}{#if facts.reputation.providers}{' '}· provider's{/if}
	</span>
{:else if which === 'price' && facts.price !== null}
	<span class="nowrap">{facts.price}</span>
{:else if which === 'status' && facts.status}
	<span class="badge {facts.status.tone}">{facts.status.text}</span>
{:else}
	<span class="muted">—</span>
{/if}
