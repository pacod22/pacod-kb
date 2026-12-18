<!-- The AI calls (pipeline/_ai_interactions_panel.html): every LLM call with its timing, tokens and
     cost, filtered by a GET form and paged by links, so both work without scripts. A row is a link
     to the call's own page; in a browser the call opens in a dialog over the list instead, the
     address the call's (SvelteKit's shallow routing), and Back or Close returns to the list. -->
<script lang="ts">
	import { goto, preloadData, pushState } from '$app/navigation';
	import { page } from '$app/state';
	import CallDetail from './CallDetail.svelte';
	import { at } from '#lib/paths.ts';
	import { callRowOf, callsOf, callsPagingOf, items, type CallFilters } from '#lib/pipeline/ai.ts';
	import * as jinja from '#lib/jinja.ts';

	let { listed, filters }: { listed: unknown; filters: CallFilters } = $props();

	const s = $derived(jinja.truthy(listed) ? (listed as Record<string, unknown>) : {});
	const rows = $derived(callsOf(listed).map(callRowOf));
	const paging = $derived(callsPagingOf(listed, filters, rows.length));
	const providers = $derived((items(s.provider_options ?? []) ?? []).map(jinja.shown));
	const purposes = $derived((items(s.purpose_options ?? []) ?? []).map(jinja.shown));

	const shown = $derived(page.state.call ?? null);
	let dialog = $state<HTMLDialogElement>();
	let downOnBackdrop = false;

	$effect(() => {
		if (!dialog) return;
		if (shown && !dialog.open) dialog.showModal();
		if (!shown && dialog.open) dialog.close();
	});

	const detail = (id: string) => at(`/pipeline/ai-interactions/detail/${encodeURIComponent(id)}`);

	async function open(event: MouseEvent, href: string) {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		const result = await preloadData(href);
		if (result.type === 'loaded' && result.status === 200 && 'call' in result.data)
			pushState(href, { call: result.data.call as Record<string, unknown> });
		else await goto(href);
	}

	function closed() {
		if (page.state.call) history.back();
	}
</script>

<section id="ai-interactions-panel" class="section-card">
	<div class="sc-header">
		<h2>AI Interactions — detailed call log</h2>
		<span class="badge neutral">{paging.total} total</span>
	</div>
	<div class="sc-body">
		<p class="small muted">
			Every individual LLM call (document conversion, content-security screening, price extraction,
			…) is recorded here with its prompts, response, timing, tokens, and cost. Tap a row to inspect
			the full request and response.
		</p>

		<form class="grid-form" method="get" action={at('/pipeline/ai-interactions')}>
			<div class="field">
				<label for="ai-filter-provider">Provider</label>
				<select id="ai-filter-provider" class="sm" name="provider">
					<option value="">All providers</option>
					{#each providers as p, i (i)}
						<option value={p} selected={filters.provider === p}>{p}</option>
					{/each}
				</select>
			</div>
			<div class="field">
				<label for="ai-filter-purpose">Purpose</label>
				<select id="ai-filter-purpose" class="sm" name="purpose">
					<option value="">All purposes</option>
					{#each purposes as p, i (i)}
						<option value={p} selected={filters.purpose === p}>{p}</option>
					{/each}
				</select>
			</div>
			<div class="field">
				<label for="ai-filter-status">Status</label>
				<select id="ai-filter-status" class="sm" name="status">
					<option value="">Any</option>
					<option value="ok" selected={filters.status === 'ok'}>ok</option>
					<option value="error" selected={filters.status === 'error'}>error</option>
				</select>
			</div>
			<div class="field">
				<label for="ai-filter-turn">Turn / doc id</label>
				<input
					id="ai-filter-turn"
					class="sm"
					name="turn_id"
					value={filters.turn_id}
					placeholder="turn id"
				/>
			</div>
			<div class="row">
				<button class="btn btn-sm" type="submit">Apply</button>
			</div>
		</form>

		<div class="list">
			{#each rows as r, i (i)}
				<a
					class="ai-interaction-item row nowrap"
					href={detail(r.id)}
					aria-current={shown && jinja.shown(shown.id) === r.id ? 'true' : undefined}
					onclick={(e) => open(e, detail(r.id))}
				>
					<span class="small muted hide-narrow">{r.time ?? ''}</span>
					<code class="small truncate grow">{r.model}</code>
					<span class="fmt-badge hide-narrow">{r.purpose}</span>
					{#if r.level}<span class="badge info hide-narrow">space</span>{/if}
					<span class="small muted hide-narrow">{r.tokens ?? ''} tok</span>
					<span class="small muted hide-narrow">{r.duration} ms</span>
					<span class="small">
						{#if r.cost === null}<span class="muted">not priced</span>{:else}${r.cost}{/if}
					</span>
					{#if r.ok}<span class="badge good">ok</span>{:else}<span class="badge bad">
							error
						</span>{/if}
				</a>
			{:else}
				<div class="muted small">No interactions recorded yet.</div>
			{/each}
		</div>

		<div class="spread">
			<span class="small muted">Showing {paging.shown} of {paging.total}</span>
			<div class="row tight">
				{#if paging.newer !== null}
					<a class="btn btn-sm" href="{at('/pipeline/ai-interactions')}?{paging.newer}">← Prev</a>
				{:else}
					<button class="btn btn-sm" type="button" disabled>← Prev</button>
				{/if}
				{#if paging.older !== null}
					<a class="btn btn-sm" href="{at('/pipeline/ai-interactions')}?{paging.older}">Next →</a>
				{:else}
					<button class="btn btn-sm" type="button" disabled>Next →</button>
				{/if}
			</div>
		</div>
	</div>

	<dialog
		class="wide"
		id="aiInteractionModal"
		aria-labelledby="aiInteractionModalTitle"
		bind:this={dialog}
		onclose={closed}
		onpointerdown={(e) => (downOnBackdrop = e.target === dialog)}
		onclick={(e) => {
			if (downOnBackdrop && e.target === dialog) dialog?.close();
			downOnBackdrop = false;
		}}
	>
		{#if shown}
			<div id="ai-interaction-detail">
				<CallDetail call={shown} onclose={() => dialog?.close()} />
			</div>
		{/if}
	</dialog>
</section>
