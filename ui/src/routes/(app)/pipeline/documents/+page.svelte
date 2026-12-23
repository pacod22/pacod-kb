<!-- Documents (pipeline/documents.html): the shared project's documents for those with a kb role,
     and the spaces' documents the person sees, filtered by state; the spaces' rows looked at again
     every 3 s while any is under way. The ticks are one form's (`chosen`): an editor's Delete posts
     it (asked first), Export Sources and its CSV get it, so both work without scripts (where the
     Python UI's buttons needed them). With scripts, the filter, Select all and the counts work on
     the table as the Python UI's script did, and a row opens its document. -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { goto, invalidateAll } from '$app/navigation';
	import { onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import Reindex from '#lib/components/pipeline/Reindex.svelte';
	import SpaceRows from '#lib/components/pipeline/SpaceRows.svelte';
	import { shown, truthy } from '#lib/jinja.ts';
	import { atLeast } from '#lib/nav.ts';
	import { at } from '#lib/paths.ts';
	import type { Outcome } from '#lib/pipeline/dashboard.ts';
	import {
		TABS,
		badgeOf,
		documentPath,
		documentsCounted,
		got,
		headOf,
		ingestedOf,
		shownOf,
		spacesLooked,
		titleOf
	} from '#lib/pipeline/documents.ts';
	import { field } from '#lib/pipeline/projects.ts';
	import { erasedSaid } from '#lib/levels/erased.ts';
	import type { Erasing, Refusal } from '#lib/server/documents.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();

	const editor = $derived(atLeast(data.person.role, 'editor'));
	// The tab goes with every form, so a page answered without scripts stays on it.
	const keep = $derived(data.status ? `?status=${encodeURIComponent(data.status)}&` : '?');

	/** A re-index's answer names its job's document; a refused deletion does not; a deletion done
	 * names those being erased. */
	const answered = $derived(
		form as (Partial<Outcome> & Partial<Refusal> & Partial<Erasing>) | null | undefined
	);
	const reindexed = $derived(answered?.which === 'reindex' ? (answered as Outcome) : null);
	const refusal = $derived(
		answered && !answered.which && answered.message !== undefined ? (answered as Refusal) : null
	);
	const erasedNow = $derived(answered?.erasing?.length ? erasedSaid(answered.erasing) : null);

	// The spaces' rows, as last looked at (the page's own until then).
	let space = $derived(data.space);
	// Spaces' documents the person may erase are chosen with the shared ones, in one form.
	const erasing = $derived(space.rows.some((d) => d.may_erase));
	const choosing = $derived(data.shared || erasing);
	let ended = $state(false);
	let looks = $state(0);
	$effect(() => {
		void looks;
		if (!space.busy || ended) return;
		let left = false;
		const again = setTimeout(async () => {
			const query = data.status ? `?status=${encodeURIComponent(data.status)}` : '';
			// A redirect is not followed (`manual`): it means the person may no longer look.
			const answer = await fetch(at(`/pipeline/documents/spaces${query}`), {
				headers: { accept: 'application/json' },
				redirect: 'manual'
			}).catch(() => null);
			const body = answer?.ok ? await answer.json().catch(() => null) : null;
			if (left) return;
			const seen = spacesLooked(
				answer && { status: answer.status, redirected: answer.type === 'opaqueredirect' },
				body
			);
			if (seen.kind === 'ended') ended = true;
			else if (seen.kind === 'rows') space = { rows: seen.rows, busy: seen.busy };
			looks += 1;
		}, 3000);
		return () => {
			left = true;
			clearTimeout(again);
		};
	});

	const total = $derived(data.manifests.length + space.rows.length);

	// ---- The ticks, the filter and the counts: on the table, as the Python UI's script ----

	let scripted = $state(false);
	let table: HTMLTableElement | undefined = $state();
	let filter = $state('');
	let chosen = $state(0);
	onMount(() => (scripted = true));

	const boxes = (selector: string) =>
		table ? [...table.querySelectorAll<HTMLInputElement>(selector)] : [];
	const SHOWN_BOXES = 'tbody tr.doc-row:not(.hidden) .doc-check';

	function recount() {
		const ticked = boxes('.doc-check:checked').length;
		chosen = ticked;
		const all = table?.querySelector<HTMLInputElement>('#select-all');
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
		for (const row of table ? table.querySelectorAll<HTMLElement>('tr.doc-row') : []) {
			const hide = lq ? !(row.textContent ?? '').toLowerCase().includes(lq) : false;
			// A class, not the hidden attribute: the phone layout sets display on the rows.
			row.classList.toggle('hidden', hide);
			const box = row.querySelector<HTMLInputElement>('.doc-check');
			if (hide && box) box.checked = false;
		}
		recount();
	}

	// As it is typed, and rows drawn anew (the spaces' looked at again, the list loaded again)
	// filtered as the rest.
	$effect(() => {
		void space.rows;
		void data.manifests;
		filterRows(filter);
	});

	const label = $derived(scripted ? (chosen > 0 ? `(${chosen} selected)` : '(all)') : '');

	/** The row's document, unless what was clicked is a control of its own. */
	function opened(event: Event): string | undefined {
		const target = event.target as HTMLElement;
		const row = target.closest<HTMLElement>('tr.doc-row');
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

	/** Delete asks first. Done, the list is loaded again and says which are being erased; refused,
	 * some may be gone all the same: the list is loaded again too. A redirect (signed out) is
	 * followed; an answer that never came is said by `stays`. */
	const deleting: SubmitFunction = ({ cancel }) => {
		if (
			!confirm(
				`Delete ${chosen === 1 ? 'the selected document, with its' : `the ${chosen} selected documents, with their`} past versions? All index data and files will be permanently removed.`
			)
		) {
			cancel();
			return;
		}
		return async ({ result, update }) => {
			if (result.type === 'failure') {
				await update({ reset: false });
				await invalidateAll();
			} else await update();
		};
	};
</script>

<svelte:head>
	<title>Documents · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Documents</h1>
		{#if !data.shared}
			<p class="page-subtitle">The documents of your spaces.</p>
		{:else if truthy(data.activeProject)}
			<p class="page-subtitle">
				Project: <strong>{shown(data.activeProject)}</strong>, and the spaces' documents
			</p>
		{:else}
			<p class="page-subtitle">Browse, filter, and maintain ingested knowledge sources.</p>
		{/if}
	</div>
	<div class="page-actions">
		<a href={at('/pipeline/ingest')} class="btn btn-sm btn-primary">
			<Icon name="upload" size={14} /> Add
		</a>
		{#if (data.shared && editor) || erasing}
			<button
				type="submit"
				form="chosen"
				id="bulk-delete-btn"
				class="btn btn-sm btn-danger"
				class:hidden={scripted && chosen === 0}
			>
				<Icon name="trash" size={14} /> Delete{#if scripted}{' '}(<span id="sel-count">
						{chosen}
					</span>){/if}
			</button>
		{/if}
		{#if data.shared}
			<a href={at('/pipeline/export')} class="btn btn-sm">
				<Icon name="download" size={14} /> Export JSON
			</a>
		{/if}
	</div>
</header>

{#if choosing}
	<!-- Exports are downloads: the browser gets them itself (`data-sveltekit-reload`). -->
	<form
		id="chosen"
		method="post"
		action="{keep}/delete"
		data-sveltekit-reload
		use:enhance={stays(deleting)}
	></form>
{/if}

<section class="section-card">
	<div class="sc-body">
		<div class="toolbar-wrap">
			<div class="toolbar-row">
				<input
					type="text"
					id="doc-filter"
					class="sm toolbar-grow"
					placeholder="Filter visible rows..."
					aria-label="Filter visible rows"
					bind:value={filter}
				/>
				{#if data.shared}
					<div class="toolbar-actions">
						<button
							type="submit"
							form="chosen"
							formmethod="get"
							formaction={at('/pipeline/export/sources')}
							id="export-sources-btn"
							class="btn btn-sm"
						>
							Export Sources <span id="export-sel-label">{label}</span>
						</button>
						<button
							type="submit"
							form="chosen"
							formmethod="get"
							formaction={at('/pipeline/export/sources/csv')}
							id="export-sources-csv-btn"
							class="btn btn-sm"
						>
							Export Sources CSV <span id="export-sel-label-csv">{label}</span>
						</button>
					</div>
				{/if}
			</div>

			<div class="tabs pills" role="group" aria-label="Status filter">
				{#each TABS as [value, word] (value)}
					<a
						href={at(`/pipeline/documents${value ? `?status=${value}` : ''}`)}
						class="tab"
						aria-current={data.status === value ? 'page' : undefined}
					>
						{word}
					</a>
				{/each}
			</div>
		</div>
	</div>
</section>

<div id="bulk-delete-result">
	<Messages done={erasedNow} />
	{#if refusal}
		<div class="notice {refusal.warn ? 'warn' : 'bad'}" role={refusal.warn ? 'status' : 'alert'}>
			<Icon name={refusal.warn ? 'triangle-alert' : 'circle-alert'} />
			<div class="notice-text">{refusal.message}</div>
		</div>
	{/if}
</div>
{#if data.trouble}
	<div class="notice warn" role="status">
		<Icon name="circle-alert" />
		<div class="notice-text">
			<span>The spaces' documents cannot be shown just now: {data.trouble}</span>
		</div>
	</div>
{/if}

{#if data.manifests.length === 0 && space.rows.length === 0}
	<div class="empty">No documents found.</div>
{:else}
	<div class="stack-sm">
		<div class="table-shell">
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<table
				class="compact stack-table"
				id="docs-table"
				bind:this={table}
				{onclick}
				{onkeydown}
				onchange={recount}
			>
				<thead>
					<tr>
						{#if choosing}
							<th class="table-col-check">
								<input
									type="checkbox"
									id="select-all"
									title="Select all"
									aria-label="Select all"
									onclick={toggleAll}
								/>
							</th>
						{/if}
						{#if data.shared}
							<th class="table-col-doc">Doc ID</th>
						{/if}
						<th>Title</th>
						<th>Where</th>
						{#if data.shared}
							<th class="table-col-type">Type</th>
							<th class="table-col-lang">Lang</th>
							<th class="table-col-chunks num">Chunks</th>
						{/if}
						<th class="table-col-status">Status</th>
						<th class="table-col-date">Ingested</th>
						<th class="table-col-actions"><span class="visually-hidden">Actions</span></th>
					</tr>
				</thead>
				<SpaceRows rows={space.rows} shared={data.shared} {choosing} />
				<tbody id="docs-tbody">
					<!-- Keyed by place and id: a row that moves after a deletion is drawn anew, unticked. -->
					{#each data.manifests as m, i (`${i} ${shown(field(m, 'doc_id'))}`)}
						{@const id = field(m, 'doc_id')}
						{@const [tone, word] = badgeOf(m)}
						<tr
							class="doc-row table-click-row"
							data-href={documentPath(id)}
							tabindex="0"
							role="link"
							aria-label="Open document {shownOf(m, 'title', 'Untitled')}"
						>
							<td class="table-col-check" data-label="Select">
								<!-- A past version is its document's history: deleted with it, not alone. -->
								{#if !truthy(got(m, 'valid_until', undefined))}
									<input
										type="checkbox"
										class="doc-check"
										name="doc_ids"
										form="chosen"
										value={shown(id)}
									/>
								{/if}
							</td>
							<td data-label="Doc ID">
								<code class="xs" title={shown(id)}>{headOf(id, 8)}</code>
							</td>
							<td data-label="Title">
								<span class="strong">{titleOf(m)}</span>
								{#if truthy(got(m, 'valid_until', undefined))}
									<span class="badge neutral">superseded</span>
								{/if}
							</td>
							<td data-label="Where" class="small">Shared</td>
							<td data-label="Type">
								<span class="fmt-badge">{shownOf(m, 'doc_type', '—')}</span>
							</td>
							<td data-label="Lang" class="muted mono xs">{shownOf(m, 'language', '—')}</td>
							<td data-label="Chunks" class="num muted">{shownOf(m, 'chunk_count', 0)}</td>
							<td data-label="Status"><span class="badge {tone}">{word}</span></td>
							<td data-label="Ingested" class="muted nowrap">{ingestedOf(m)}</td>
							<td data-label="Actions">
								<div class="row tight end nowrap">
									<a href={documentPath(id)} class="btn btn-xs">View</a>
									<a
										href={documentPath(id, '/download/original')}
										class="btn btn-xs"
										title="Download original source file"
									>
										Src
									</a>
									<a
										href={documentPath(id, '/download/markdown')}
										class="btn btn-xs"
										title="Download Markdown"
									>
										MD
									</a>
									{#if editor}
										<Reindex
											doc={shown(id)}
											action="{keep}/reindex"
											outcome={reindexed?.doc === shown(id) ? reindexed : null}
										/>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="muted xs">{documentsCounted(total)}</p>
	</div>
{/if}
