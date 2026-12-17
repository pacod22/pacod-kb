<!-- A search's results (pipeline/_query_results.html): why there are none, "No results.", or a
     card for each: its heading path, its score, its text and where in its document it is. -->
<script lang="ts">
	import Messages from '#lib/components/Messages.svelte';
	import { cardOf, foundOf, type Found } from '#lib/pipeline/search.ts';
	import type { Searched } from '#lib/server/search.ts';

	let { answer }: { answer: Searched | null } = $props();
	// A refusal carries no results: its notice is drawn first.
	const found: Found = $derived(answer ? foundOf(answer.results) : { kind: 'none' });
</script>

{#if answer?.error}
	<Messages error={answer.error} />
{:else if found.kind === 'empty'}
	<p class="muted">No results.</p>
{:else if found.kind === 'items'}
	<div class="stack-sm">
		{#each found.items as r, i (i)}
			{@const card = cardOf(r)}
			<article class="card">
				<div class="spread top">
					<span class="q-result-breadcrumb">{card.trail}</span>
					<span class="badge {card.badge.tone}" title={card.badge.title}>{card.badge.text}</span>
				</div>
				<pre>{card.text}</pre>
				<p class="q-result-meta">
					doc: <span class="mono">{card.source}…</span> · bytes {card.bytes}
				</p>
			</article>
		{/each}
	</div>
{/if}
