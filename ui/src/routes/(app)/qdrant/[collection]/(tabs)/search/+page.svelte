<!-- A collection's semantic search (the Search tab of qdrant/collection.html). The form posts to
     this page's one action, so it works without scripts; in a browser the answer comes below it
     and the form keeps what was typed, as htmx swapped only the results. A search asked while one
     is on its way is not sent. -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import Notice from '#lib/components/broker/Notice.svelte';
	import SearchHits from '#lib/components/qdrant/SearchHits.svelte';
	import type { Searched } from '#lib/server/qdrant.ts';
	import { stays } from '#lib/stays.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	const answer = $derived(form as Searched | null | undefined);

	let searching = $state(false);
	const asking: SubmitFunction = ({ cancel }) => {
		if (searching) return cancel();
		searching = true;
		return async ({ update }) => {
			await update({ reset: false, refreshAll: false });
			searching = false;
		};
	};
</script>

<section class="section-card mw-prose">
	<div class="sc-header"><h2>Semantic search</h2></div>
	<div class="sc-body">
		<form method="post" class="stack" use:enhance={stays(asking)}>
			<div class="field">
				<label for="search-query">Query</label>
				<!-- svelte-ignore a11y_autofocus -->
				<input
					type="text"
					id="search-query"
					name="query"
					defaultValue={answer?.query ?? ''}
					placeholder="Enter your question or phrase…"
					required
					autofocus
				/>
			</div>
			<div class="row loose">
				<div class="field">
					<label for="search-top-k">Top K</label>
					<input
						type="number"
						class="sm w-xs"
						id="search-top-k"
						name="top_k"
						defaultValue={answer?.topK ?? '10'}
						min="1"
						max="50"
					/>
				</div>
				<label class="check">
					<input
						type="checkbox"
						name="include_historical"
						value="true"
						defaultChecked={answer?.historical ?? false}
					/>
					Include superseded
				</label>
			</div>
			<div>
				<button type="submit" class="btn btn-primary btn-sm">
					{#if searching}<span class="spinner" aria-hidden="true"></span>{/if}
					Search
				</button>
			</div>
		</form>
	</div>
</section>

<div id="search-results">
	{#if answer?.error}
		<Notice tone="bad"><span>{answer.error}</span></Notice>
	{:else if answer?.results}
		<SearchHits results={answer.results} query={answer.query} />
	{/if}
</div>
