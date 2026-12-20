<!-- A shared document's page (pipeline/document.html): its state, where it came from, its
     lifecycle and its converted text. Its links and forms name it by its manifest's id, as the
     Python UI's did (the address may be the start of it: the pipeline finds a document by one). An editor re-indexes it (the job's status shown under the
     header). The document of a shared space it is (`row`), kb-api's, is opened, given a new
     version and deleted there, through kb-api; deleting asks twice: its button is in a fold, and the
     browser asks first (the Python UI's button needed scripts). A refused deletion is said in place
     of what the re-index said (`answers`). A past version is none of them: it is history. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import JobStatus from '#lib/components/pipeline/JobStatus.svelte';
	import { truncate } from '#lib/entries/fields.ts';
	import { shown, truthy } from '#lib/jinja.ts';
	import { atLeast } from '#lib/nav.ts';
	import { at } from '#lib/paths.ts';
	import type { Outcome } from '#lib/pipeline/dashboard.ts';
	import {
		badgeOf,
		bodyCounts,
		documentPath,
		eventsOf,
		got,
		headOf,
		shownOf,
		sizeText,
		sourceOf
	} from '#lib/pipeline/documents.ts';
	import { field } from '#lib/pipeline/projects.ts';
	import { answers, startsJob, type Running } from '#lib/pipeline/started.ts';
	import type { Refusal } from '#lib/server/documents.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();

	const m = $derived(data.manifest);
	const id = $derived(field(m, 'doc_id'));
	const editor = $derived(atLeast(data.person.role, 'editor'));
	const [tone, word] = $derived(badgeOf(m, true));
	const source = $derived(sourceOf(m));
	const events = $derived(eventsOf(m));
	const by = $derived(data.supersededBy);
	const row = $derived(data.row);

	/** A re-index's answer names its job; a refused deletion does not. */
	const answered = $derived(form as (Partial<Outcome> & Partial<Refusal>) | null | undefined);
	const refusal = $derived(answered && !answered.which ? (answered.message ?? null) : null);

	const running: Running = $state({ busy: null, started: null });
	const result = $derived(running.started ?? (answered?.which ? (answered as Outcome) : null));

	let expanded = $state(false);
	let copied = $state(false);
	// No clipboard (a page served over plain http elsewhere than localhost) or none allowed: the
	// button does nothing, where Python's script failed in the console.
	function copy() {
		navigator.clipboard?.writeText(shown(id)).then(
			() => {
				copied = true;
				setTimeout(() => (copied = false), 1200);
			},
			() => {}
		);
	}

	const question =
		'Delete this document permanently, with its past versions? All index data and files will be removed. This cannot be undone.';
</script>

<svelte:head>
	<title>{truncate(shown(field(m, 'title')), 40)} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/pipeline/documents')}>Documents</a>
			<span aria-hidden="true">/</span>
			<span>{headOf(id, 8)}</span>
		</nav>
		<h1 class="page-title">{shown(field(m, 'title'))}</h1>
		<div class="row tight">
			<span class="badge {tone}">{word}</span>
			<span class="badge neutral">{shownOf(m, 'doc_type', '—')}</span>
			<span class="badge neutral">{shownOf(m, 'language', '—')}</span>
			<span class="badge neutral">{shownOf(m, 'extraction_method', '—')}</span>
		</div>
	</div>
	<div class="page-actions">
		<a
			href={documentPath(id, '/download/original')}
			class="btn btn-sm"
			title="Download original source file"
		>
			<Icon name="download" size={14} /> Source
		</a>
		<a href={documentPath(id, '/download/markdown')} class="btn btn-sm" title="Download Markdown">
			<Icon name="download" size={14} /> MD
		</a>
		{#if editor}
			<form method="post" action="?/reindex" use:enhance={stays(startsJob(running, 'reindex'))}>
				<input type="hidden" name="doc_id" value={shown(id)} />
				<button type="submit" class="btn btn-sm">
					<Icon name="refresh-cw" size={14} /> Re-index
					{#if running.busy}<span class="spinner" aria-hidden="true"></span>{/if}
				</button>
			</form>
			{#if row}
				<a href={at(`/pipeline/ingest?replaces=${encodeURIComponent(row.id)}`)} class="btn btn-sm">
					<Icon name="upload" size={14} /> New version
				</a>
				<details>
					<summary class="btn btn-sm danger"><Icon name="trash" size={14} /> Delete</summary>
					<form method="post" action="?/delete" use:enhance={stays(answers(running, question))}>
						<input type="hidden" name="doc_id" value={shown(id)} />
						<button type="submit" class="btn btn-sm danger">Delete it for good</button>
					</form>
				</details>
			{/if}
		{/if}
		{#if row}
			<a href={at(`/spaces/documents/${row.id}`)} class="btn btn-sm">
				<Icon name="book-open" size={14} /> In its space
			</a>
		{/if}
	</div>
</header>
<div id="reindex-result">
	{#if result?.job}
		{#key result.job}<JobStatus id={result.job} job={null} />{/key}
	{:else if result}
		<Messages error={result.message ?? null} />
	{/if}
</div>
<Messages error={refusal} />

{#if truthy(got(m, 'supersedes', undefined))}
	{@const before = field(m, 'supersedes')}
	<div class="notice info" role="status">
		<Icon name="info" />
		<div class="notice-text">
			<p>
				This document supersedes
				<a href={documentPath(before)} class="mono">{headOf(before, 12)}…</a>
			</p>
		</div>
	</div>
{/if}
{#if by}
	<div class="notice warn" role="status">
		<Icon name="triangle-alert" />
		<div class="notice-text">
			<p>
				Superseded by
				<a href={documentPath(field(by, 'doc_id'))} class="mono">
					{headOf(field(by, 'doc_id'), 12)}…
				</a>
				— <em>{truncate(shown(field(by, 'title')), 60)}</em>
			</p>
		</div>
	</div>
{/if}
{#if truthy(got(m, 'error', undefined))}
	<div class="notice bad" role="alert">
		<Icon name="circle-alert" />
		<div class="notice-text">
			<p><strong>Error:</strong> {shown(field(m, 'error'))}</p>
		</div>
	</div>
{/if}

<section class="section-card">
	<div class="sc-header"><h2>Document metadata</h2></div>
	<div class="sc-body">
		<dl class="facts">
			<dt>Doc ID</dt>
			<dd>
				<span class="row tight">
					<code class="break-all" id="doc-id-val">{shown(id)}</code>
					<button type="button" class="btn btn-xs" onclick={copy}>{copied ? '✓' : 'Copy'}</button>
				</span>
			</dd>

			<dt>Source</dt>
			<dd>
				{#if source.link}
					<a href={source.link} target="_blank" rel="noopener" class="break">{source.text}</a>
				{:else}
					<span class="break">{source.text}</span>
				{/if}
			</dd>

			{#if truthy(got(m, 'source_version', undefined))}
				<dt>Version</dt>
				<dd>{shown(field(m, 'source_version'))}</dd>
			{/if}

			<dt>SHA-256</dt>
			<dd><code class="xs muted break-all">{shownOf(m, 'source_sha256', '—')}</code></dd>

			<dt>Converter</dt>
			<dd>{shownOf(m, 'converter', '—')}</dd>

			<dt>Chunks</dt>
			<dd><strong>{shownOf(m, 'chunk_count', 0)}</strong></dd>

			{#if data.sourceSize !== null}
				<dt>Source size</dt>
				<dd class="muted">{sizeText(data.sourceSize)}</dd>
			{/if}

			<dt>Retrieved at</dt>
			<dd class="muted">{shownOf(m, 'retrieved_at', '—')}</dd>

			<dt>Converted at</dt>
			<dd class="muted">{shownOf(m, 'converted_at', '—')}</dd>

			{#if truthy(got(m, 'valid_until', undefined))}
				<dt>Valid until</dt>
				<dd><span class="badge neutral">{shown(field(m, 'valid_until'))}</span></dd>
			{/if}
		</dl>
	</div>
</section>

{#if events.length > 0}
	<section class="section-card">
		<div class="sc-header"><h2>Lifecycle events</h2></div>
		<div class="table-wrap">
			<table class="compact">
				<thead>
					<tr>
						<th>Event</th>
						<th>When</th>
						<th>Detail</th>
					</tr>
				</thead>
				<tbody>
					{#each events as ev, i (i)}
						<tr>
							<td><span class="badge {ev.tone}">{ev.word}</span></td>
							<td class="muted nowrap">{ev.at}</td>
							<td class="break">{ev.detail}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
{/if}

<section class="section-card">
	<div class="sc-header">
		<h2>Document content</h2>
		<div class="row loose">
			<span class="hint">{bodyCounts(data.body)}</span>
			<button type="button" class="btn btn-xs" onclick={() => (expanded = !expanded)}>
				{expanded ? 'Collapse' : 'Expand'}
			</button>
		</div>
	</div>
	<div class="sc-body">
		{#if data.body}
			<pre
				id="doc-body"
				class="doc-body-pre"
				style:max-height={expanded ? 'none' : null}>{data.body}</pre>
		{:else}
			<p class="muted small">No content available.</p>
		{/if}
	</div>
</section>
