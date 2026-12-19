<!-- One point (qdrant/point.html): its payload's facts and its text. Deleting it is an editor's,
     asked first, and goes back to the collection's points. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Notice from '#lib/components/broker/Notice.svelte';
	import { asking } from '#lib/forms.ts';
	import { at } from '#lib/paths.ts';
	import { factsOf } from '#lib/qdrant/qdrant.ts';
	import type { Said } from '#lib/server/qdrant.ts';
	import { stays } from '#lib/stays.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const collection = $derived(page.params.collection ?? '');
	const facts = $derived(factsOf(data.point.payload));
	const said = $derived(form as Said | null | undefined);
</script>

<svelte:head>
	<title>Point detail · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/qdrant')}>Collections</a><span aria-hidden="true">/</span><a
				href={at(`/qdrant/${encodeURIComponent(collection)}`)}
			>
				{collection}
			</a><span aria-hidden="true">/</span>
		</nav>
		<h1 class="page-title">Point detail</h1>
		<p class="page-subtitle mono">UUID: {page.params.point_id}</p>
	</div>
	{#if data.editor}
		<div class="page-actions">
			<form
				method="post"
				action="?/delete"
				use:enhance={stays(asking('Delete this point permanently?'))}
			>
				<button type="submit" class="btn btn-sm danger">
					<Icon name="trash" size={14} /> Delete point
				</button>
			</form>
		</div>
	{/if}
</header>
{#if said}
	<Notice tone={said.tone}><span>{said.message}</span></Notice>
{/if}

<section class="section-card">
	<div class="sc-header"><h2>Payload</h2></div>
	<div class="sc-body">
		<dl class="facts">
			<dt class="mono">chunk_id</dt>
			<dd><code>{facts.chunk}</code></dd>

			<dt class="mono">doc_id</dt>
			<dd><code>{facts.doc}</code></dd>

			<dt class="mono">heading_path</dt>
			<dd>
				{#if facts.headings}
					<div class="row tight">
						{#each facts.headings as h, i (i)}<span class="badge neutral">{h}</span>{/each}
					</div>
				{:else}
					<span class="muted small">(none)</span>
				{/if}
			</dd>

			<dt class="mono">heading_level</dt>
			<dd><span class="badge neutral">{facts.level}</span></dd>

			<dt class="mono">sequence</dt>
			<dd>{facts.sequence}</dd>

			<dt class="mono">parent_chunk</dt>
			<dd>
				{#if facts.parent !== null}
					<code>{facts.parent}</code>
				{:else}
					<span class="muted small">(none)</span>
				{/if}
			</dd>

			<dt class="mono">byte_start</dt>
			<dd class="mono">{facts.byteStart}</dd>

			<dt class="mono">byte_end</dt>
			<dd class="mono">{facts.byteEnd}</dd>

			<dt class="mono">extraction_method</dt>
			<dd><span class="badge {facts.method.tone}">{facts.method.text}</span></dd>

			<dt class="mono">confidence</dt>
			<dd>
				<div class="row nowrap">
					<span class="meter w-sm {facts.confidence.tone}">
						<span style:width="{facts.confidence.width}%"></span>
					</span>
					<small class="muted">{facts.confidence.text}</small>
				</div>
			</dd>

			<dt class="mono">valid_until</dt>
			<dd><span class="badge {facts.valid.tone}">{facts.valid.text}</span></dd>
		</dl>
	</div>
</section>

<section class="section-card">
	<div class="sc-header">
		<h2>Embedded text</h2>
		<span class="hint">{facts.textLength} chars</span>
	</div>
	<div class="sc-body">
		<pre class="doc-body-pre">{facts.text}</pre>
	</div>
</section>
