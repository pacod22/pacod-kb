<!-- A collection's points (qdrant/_browse.html). The filters are a GET form and the next page a
     link, so both work without scripts and the address holds them; the ticks are the export's GET
     form. Deleting a point (one, a document's, or the superseded ones) is an editor's; the
     superseded ones an admin's. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Notice from '#lib/components/broker/Notice.svelte';
	import { actionHere, asking } from '#lib/forms.ts';
	import { at } from '#lib/paths.ts';
	import { PAGE_SIZES, browseQuery, rowOf, titlesOf } from '#lib/qdrant/qdrant.ts';
	import type { Said } from '#lib/server/qdrant.ts';
	import { stays } from '#lib/stays.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	/** How many points one export may name: each is a part of its address, which has a limit. */
	const MOST = 300;

	const base = $derived(at(`/qdrant/${encodeURIComponent(page.params.collection ?? '')}`));
	const b = $derived(data.browse);
	const rows = $derived(data.points.map(rowOf));
	const titles = $derived(titlesOf(data.points));
	const said = $derived(form as Said | null | undefined);
	const saidBy = (which: string) => (said?.which === which ? said : null);
	const browse = (parts: [string, string][]) => `${base}?${browseQuery(parts)}`;
	const pointPath = (id: string) => `${base}/points/${encodeURIComponent(id)}`;

	// ---- The ticks, the rows' filter and the counts, as the Python UI's script ----

	let scripted = $state(false);
	let table: HTMLTableElement | undefined = $state();
	let filter = $state('');
	let chosen = $state(0);
	onMount(() => (scripted = true));

	const boxes = (selector: string) =>
		table ? [...table.querySelectorAll<HTMLInputElement>(selector)] : [];
	const SHOWN_BOXES = 'tr.browse-row:not(.hidden) .pt-check';

	function recount() {
		const ticked = boxes('.pt-check:checked').length;
		chosen = ticked;
		const all = table?.querySelector<HTMLInputElement>('#select-all-pts');
		if (all) {
			const visible = boxes(SHOWN_BOXES).length;
			all.indeterminate = ticked > 0 && ticked < visible;
			all.checked = visible > 0 && ticked === visible;
		}
	}

	function toggleAll(event: Event) {
		const on = (event.currentTarget as HTMLInputElement).checked;
		for (const box of boxes(SHOWN_BOXES)) box.checked = on;
		recount();
	}

	function filterRows(q: string) {
		const lq = q.toLowerCase();
		for (const row of table ? table.querySelectorAll<HTMLElement>('tr.browse-row') : []) {
			const hide = lq ? !(row.textContent ?? '').toLowerCase().includes(lq) : false;
			// A class, not the hidden attribute: the phone layout sets display on the rows.
			row.classList.toggle('hidden', hide);
			const box = row.querySelector<HTMLInputElement>('.pt-check');
			if (hide && box) box.checked = false;
		}
		recount();
	}

	// As it is typed, and rows drawn anew (another page, or a point deleted) filtered as the rest.
	$effect(() => {
		void data.points;
		void table;
		filterRows(filter);
	});

	/** The row's point, unless what was clicked is a control of its own. */
	function opened(event: Event): string | undefined {
		const target = event.target as HTMLElement;
		const row = target.closest<HTMLElement>('tr.browse-row');
		if (!row || target.closest('a, button, input, label')) return undefined;
		return row.dataset.href;
	}
	function onclick(event: MouseEvent) {
		const href = opened(event);
		if (href) goto(href);
	}
	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		const href = opened(event);
		if (!href) return;
		event.preventDefault();
		goto(href);
	}

	const submitNow = (event: Event) =>
		(event.currentTarget as HTMLInputElement | HTMLSelectElement).form?.requestSubmit();
</script>

<div class="stack">
	<datalist id="doc-title-list">
		{#each titles as t, i (i)}<option value={t}>{t}</option>{/each}
	</datalist>

	<form class="toolbar-wrap" method="get" action={base} data-sveltekit-reset="false">
		<div class="toolbar-row">
			<label class="check">
				<!-- Unticked, the box sends nothing: then "false" is what is sent. -->
				<input type="hidden" name="active_only" value="false" />
				<input
					type="checkbox"
					name="active_only"
					value="true"
					checked={b.activeOnly === 'true'}
					onchange={submitNow}
				/>
				Active only
			</label>
		</div>

		<div class="toolbar-row">
			<input
				type="text"
				class="sm toolbar-grow"
				name="doc_title"
				value={b.docTitle}
				list="doc-title-list"
				aria-label="Document title"
				placeholder="Filter by document title…"
				title="Enter or select a document title to filter its points"
			/>
			{#if b.docTitle}
				<a
					class="btn btn-sm"
					href={browse([['active_only', b.activeOnly]])}
					title="Clear document filter"
					aria-label="Clear document filter"
				>
					<Icon name="x" size={14} />
				</a>
			{/if}
			<button type="submit" class="btn btn-sm">Filter</button>
		</div>

		<div class="toolbar-row">
			<select
				name="page_size"
				class="sm w-auto"
				onchange={submitNow}
				title="Points per page"
				aria-label="Points per page"
			>
				{#each PAGE_SIZES as opt (opt)}
					<option value={opt} selected={b.pageSize === opt}>
						{opt}{opt !== 'all' ? ' pts' : ''}
					</option>
				{/each}
			</select>
			{#if scripted}
				<input
					type="text"
					class="sm w-md"
					placeholder="Search visible rows..."
					aria-label="Search visible rows"
					bind:value={filter}
				/>
			{/if}
			<span class="muted xs">{rows.length} shown</span>
			<noscript><button type="submit" class="btn btn-sm">Show</button></noscript>
		</div>
	</form>

	{#if b.docTitle}
		<Notice tone="info"><span>Filtered to document <strong>{b.docTitle}</strong></span></Notice>
	{/if}

	{#if saidBy('point')}
		<Notice tone={saidBy('point')!.tone}><span>{saidBy('point')!.message}</span></Notice>
	{/if}

	{#if !rows.length}
		<p class="muted small">No points found.</p>
	{:else}
		<div class="table-shell">
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<table class="compact stack-table" bind:this={table} {onclick} {onkeydown} onchange={recount}>
				<thead>
					<tr>
						<th class="table-col-check">
							{#if scripted}
								<input
									type="checkbox"
									id="select-all-pts"
									onclick={toggleAll}
									title="Select all on this page"
									aria-label="Select all on this page"
								/>
							{/if}
						</th>
						<th>Chunk ID</th>
						<th>Document</th>
						<th>Heading path</th>
						<th class="hide-narrow">Seq</th>
						<th class="hide-narrow">Method</th>
						<th>Valid until</th>
						<th><span class="visually-hidden">Actions</span></th>
					</tr>
				</thead>
				<tbody>
					<!-- Keyed by place and id: a row that moves after a deletion is drawn anew, unticked. -->
					{#each rows as p, i (`${i} ${p.id}`)}
						<tr
							class="browse-row table-click-row"
							tabindex="0"
							role="link"
							data-href={pointPath(p.id)}
							aria-label="Open point {p.chunkTitle}"
						>
							<td class="table-col-check" data-label="Select">
								<input
									type="checkbox"
									class="pt-check"
									form="qdrant-export"
									name="point_ids"
									value={p.id}
									aria-label="Select point {p.chunkTitle}"
								/>
							</td>
							<td data-label="Chunk ID">
								<a href={pointPath(p.id)} class="mono xs" title={p.chunkTitle}>{p.chunk}</a>
							</td>
							<td data-label="Document">
								<a
									title="Filter to this document ({p.titleFull})"
									href={browse([
										['doc_title', p.titleFull],
										['active_only', b.activeOnly]
									])}
								>
									{p.title}
								</a>
							</td>
							<td data-label="Heading path">
								<span class="small heading-truncate" title={p.trail}>{p.trail}</span>
							</td>
							<td data-label="Seq" class="muted small">{p.sequence}</td>
							<td data-label="Method">
								<span class="badge {p.method.tone}">{p.method.text}</span>
							</td>
							<td data-label="Valid until">
								<span class="badge {p.valid.tone}">{p.valid.text}</span>
							</td>
							<td data-label="Actions" class="num">
								<div class="row tight nowrap end">
									<a href={pointPath(p.id)} class="btn btn-xs">View</a>
									{#if data.editor}
										<form
											method="post"
											action={actionHere(page.url, 'deletePoint')}
											use:enhance={stays(asking('Delete this point?'))}
										>
											<input type="hidden" name="point" value={p.id} />
											<button
												type="submit"
												class="btn btn-xs btn-quiet danger"
												title="Delete this point"
												aria-label="Delete this point"
											>
												<Icon name="x" size={14} />
											</button>
										</form>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}

	<div class="row">
		<form id="qdrant-export" method="get" action={`${base}/export`} data-sveltekit-reload>
			<button
				type="submit"
				class="btn btn-sm"
				disabled={chosen === 0 || chosen > MOST}
				title={chosen > MOST ? `At most ${MOST} at a time` : undefined}
			>
				Export selected ({chosen})
			</button>
		</form>
		{#if chosen > MOST}
			<span class="muted xs">At most {MOST} at a time: export the document’s instead.</span>
		{/if}
		{#if b.docTitle}
			<a href={`${base}/export?${browseQuery([['doc_title', b.docTitle]])}`} class="btn btn-sm">
				Export all for this document
			</a>
		{/if}
	</div>

	<div class="row loose">
		{#if data.next}
			<a
				class="btn btn-sm"
				href={browse([
					['offset', data.next],
					['active_only', b.activeOnly],
					['doc_title', b.docTitle],
					['page_size', b.pageSize]
				])}
			>
				Next {b.pageSize} →
			</a>
		{:else}
			<small class="muted">End of results.</small>
		{/if}
	</div>

	{#if data.editor}
		<section class="section-card mw-prose">
			<div class="sc-header"><h2>Bulk delete</h2></div>
			<div class="sc-body">
				{#if saidBy('bulk')}
					<Notice tone={saidBy('bulk')!.tone}><span>{saidBy('bulk')!.message}</span></Notice>
				{/if}
				<form
					method="post"
					action={actionHere(page.url, 'deletePoints')}
					class="stack-sm"
					use:enhance={stays(asking('This will permanently delete matching points. Proceed?'))}
				>
					<div class="row nowrap">
						<input
							type="text"
							class="sm mono grow"
							name="doc_id"
							aria-label="doc_id"
							placeholder="doc_id (full SHA-256 hex)"
						/>
						<button type="submit" class="btn btn-sm danger" name="mode" value="doc_id">
							Delete by doc_id
						</button>
					</div>
					{#if data.admin}
						<div>
							<button type="submit" class="btn btn-sm btn-danger" name="mode" value="superseded">
								Delete all superseded
							</button>
						</div>
					{/if}
				</form>
			</div>
		</section>
	{/if}
</div>
