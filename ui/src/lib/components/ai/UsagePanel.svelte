<!-- LLM usage and costs (pipeline/_usage_costs_panel.html): the filters (a GET form, so they work
     without scripts, where Python's was htmx's), the hour, day, week and month so far, the trend by
     model, and the tables. The model select lists all models as Jinja drew them; in a browser it
     then keeps to the provider chosen, as the panel's script did. The chart is pacod-gw's. -->
<script lang="ts">
	import TimeChart from '#lib/components/charts/TimeChart.svelte';
	import { at } from '#lib/paths.ts';
	import {
		BUCKETS,
		chartOf,
		chartValue,
		figuresOf,
		modelChoicesOf,
		usageChoicesOf,
		usageRowsOf,
		type UsageFilters
	} from '#lib/pipeline/ai.ts';

	let {
		overview,
		summary,
		filters
	}: { overview: unknown; summary: unknown; filters: UsageFilters } = $props();

	const choices = $derived(usageChoicesOf(summary, filters));
	const figures = $derived(figuresOf(overview));
	const chart = $derived(chartOf(summary, choices.metric));
	const providers = $derived(usageRowsOf(summary, 'by_provider', 'provider'));
	const purposes = $derived(usageRowsOf(summary, 'by_purpose', 'purpose'));
	const models = $derived(usageRowsOf(summary, 'by_model', 'model'));
	const users = $derived(usageRowsOf(summary, 'by_user', 'user_id'));

	/** Shown: the script's work begins once the page is in a browser. */
	let live = $state(false);
	$effect(() => {
		live = true;
	});
	// What the person picks; the filters in the address until then.
	let provider = $state<string | null>(null);
	let model = $state<string | null>(null);
	const picked = $derived(
		modelChoicesOf(summary, provider ?? filters.provider, model ?? filters.model)
	);
</script>

<section id="usage-costs-panel" class="section-card">
	<div class="sc-header"><h2>LLM usage &amp; costs (priced by the AI gateway)</h2></div>
	<div class="sc-body">
		<form class="grid-form" method="get" action={at('/pipeline/usage/summary')}>
			<div class="field">
				<label for="usage-bucket">Bucket</label>
				<select id="usage-bucket" class="sm" name="bucket">
					{#each BUCKETS as b (b)}
						<option value={b} selected={choices.bucket === b}>{b}</option>
					{/each}
				</select>
			</div>
			<div class="field">
				<label for="usage-metric">Metric</label>
				<select id="usage-metric" class="sm" name="metric">
					<option value="cost" selected={choices.metric === 'cost'}>Cost</option>
					<option value="tokens" selected={choices.metric === 'tokens'}>Tokens</option>
				</select>
			</div>
			<div class="field">
				<label for="usage-provider-filter">Provider</label>
				<select
					id="usage-provider-filter"
					class="sm"
					name="provider"
					onchange={(e) => (provider = e.currentTarget.value)}
				>
					<option value="" selected={live && picked.provider === ''}>All providers</option>
					{#each choices.providers as p, i (i)}
						<option value={p} selected={live ? picked.provider === p : filters.provider === p}>
							{p}
						</option>
					{/each}
				</select>
			</div>
			<div class="field">
				<label for="usage-model-filter">Model</label>
				<select
					id="usage-model-filter"
					class="sm"
					name="model"
					onchange={(e) => (model = e.currentTarget.value)}
				>
					<option value="">All models</option>
					{#if live}
						{#each picked.models as m, i (i)}
							<option value={m} selected={picked.model === m}>{m}</option>
						{/each}
					{:else}
						{#each choices.models as m, i (i)}
							<option value={m} selected={filters.model === m}>{m}</option>
						{/each}
					{/if}
				</select>
			</div>
			<div class="field">
				<label for="usage-range-start">Range start (ISO)</label>
				<input
					id="usage-range-start"
					class="sm"
					name="range_start"
					value={filters.range_start}
					placeholder="2026-01-01T00:00:00Z"
				/>
			</div>
			<div class="field">
				<label for="usage-range-end">Range end (ISO)</label>
				<input
					id="usage-range-end"
					class="sm"
					name="range_end"
					value={filters.range_end}
					placeholder="2026-06-28T23:59:59Z"
				/>
			</div>
			<div class="row end span-all">
				<button class="btn btn-sm" type="submit">Apply filters</button>
			</div>
		</form>

		<ul class="figures">
			{#each figures as f (f.label)}
				<li class="stat-card">
					<span class="stat-label">{f.label}</span>
					<span class="stat-value">${f.cost ?? ''}</span>
					<span class="stat-note">{f.tokens ?? ''} tokens</span>
					<span class="stat-note">{f.calls} calls</span>
				</li>
			{/each}
		</ul>

		<figure class="stack-sm">
			<figcaption class="caption">Trend chart</figcaption>
			<TimeChart
				label="LLM usage per bucket, stacked by model"
				labels={chart.labels}
				series={chart.series}
				stacked
				format={chartValue(choices.metric)}
			/>
		</figure>

		<div class="grid-2">
			{@render table('By provider', providers, false)}
			{@render table('By purpose', purposes, false)}
		</div>
		{@render table('By model', models, true, true)}
		{@render table('Top users', users, true)}
	</div>
</section>

{#snippet table(title: string, rows: ReturnType<typeof usageRowsOf>, tokens: boolean, code = false)}
	<div class="table-wrap">
		<table class="compact">
			<thead>
				<tr>
					<th>{title}</th><th class="num">Cost</th>
					{#if tokens}<th class="num">In</th><th class="num">Out</th><th class="num">
							Cached
						</th>{/if}
					<th class="num">Calls</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row, i (i)}
					<tr>
						<td>
							{#if code}<code>{row.name}</code>{:else}{row.name}{/if}
						</td>
						<td class="num">${row.cost ?? ''}</td>
						{#if tokens}
							<td class="num">{row.input}</td>
							<td class="num">{row.output}</td>
							<td class="num">{row.cached}</td>
						{/if}
						<td class="num">{row.calls}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}
