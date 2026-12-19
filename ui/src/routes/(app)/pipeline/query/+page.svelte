<!-- Search (pipeline/query.html): hybrid search over the active project. The form posts to this
     page's one action, so it works without scripts; in a browser the answer comes below it and
     the form keeps what was typed, as htmx swapped only the results. A search asked while one is
     on its way is not sent (htmx dropped it). The answer is dropped when the top bar switches
     project: the Python UI reloaded the page. -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { untrack } from 'svelte';
	import QueryResults from '#lib/components/pipeline/QueryResults.svelte';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();

	const active = $derived(data.bar?.active ?? '');
	// The project active when the answer came, read once: the answer shows while it still is.
	const answered = $derived({ answer: form ?? null, project: untrack(() => active) });
	const answer = $derived(answered.project === active ? answered.answer : null);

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

<svelte:head>
	<title>Search · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Search</h1>
		<p class="page-subtitle">
			Hybrid semantic plus keyword retrieval across the active project scope.
		</p>
	</div>
</header>

<section class="section-card">
	<div class="sc-body">
		<form method="post" class="grid-form" use:enhance={stays(asking)}>
			<div class="field span-all">
				<label for="query-text">Query</label>
				<input
					type="text"
					id="query-text"
					name="query"
					defaultValue={form?.query ?? ''}
					placeholder="Enter query..."
					required
				/>
			</div>
			<div class="field">
				<label for="query-top-k">Top K</label>
				<input
					type="number"
					id="query-top-k"
					name="top_k"
					defaultValue={form?.topK ?? '5'}
					min="1"
					max="20"
					title="Top K"
				/>
			</div>
			<div>
				<button type="submit" class="btn btn-primary">
					Search
					{#if searching}<span class="spinner" aria-hidden="true"></span>{/if}
				</button>
			</div>
		</form>
	</div>
</section>

<div id="results">
	<QueryResults {answer} />
</div>
