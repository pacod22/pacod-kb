<!-- A collection's search results (qdrant/_search_results.html): each hit's heading path, text and
     where it is from, and its score: a reranker's relevance from 0 to 1, or an RRF score shown
     against the best. -->
<script lang="ts">
	import Notice from '#lib/components/broker/Notice.svelte';
	import { hitsOf } from '#lib/qdrant/qdrant.ts';

	let { results, query }: { results: unknown[]; query: string } = $props();

	const found = $derived(hitsOf(results));
</script>

{#if !found}
	<Notice tone="info"><p>No results for <em>{query}</em>.</p></Notice>
{:else}
	<div class="stack-sm">
		<p class="muted small">
			{results.length} results for <em>{query}</em>
			· {found.reranked ? 'ranked by reranker relevance' : 'ranked by rank fusion (RRF)'}
		</p>
		{#each found.hits as h, i (i)}
			<article class="card q-hit {h.tone}">
				<div class="row top nowrap loose">
					<div class="grow stack-xs">
						{#if h.trail !== null}<div class="q-result-breadcrumb">{h.trail}</div>{/if}
						<div class="small q-result-text">{h.text}</div>
						<div class="row tight q-result-meta">
							<span class="mono" title={h.chunkTitle}>{h.chunk}</span>
							<span title={h.sourceTitle}>{h.source}</span>
							{#if h.superseded !== null}<span class="badge neutral">{h.superseded}</span>{/if}
						</div>
					</div>
					<div class="stack-xs num">
						<div><span class="badge {h.tone}" title={h.scoreTitle}>{h.pct}%</span></div>
						<span class="meter" aria-hidden="true"><span style:width="{h.width}%"></span></span>
						<div class="q-result-rank">#{i + 1}</div>
					</div>
				</div>
			</article>
		{/each}
	</div>
{/if}
