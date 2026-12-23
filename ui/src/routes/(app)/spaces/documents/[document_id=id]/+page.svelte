<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import DocBadges from '#lib/components/levels/DocBadges.svelte';
	import ForAgents from '#lib/components/levels/ForAgents.svelte';
	import Found from '#lib/components/levels/Found.svelte';
	import Shared from '#lib/components/sharing/Shared.svelte';
	import Waiting from '#lib/components/levels/Waiting.svelte';
	import { asking } from '#lib/forms.ts';
	import { doneText } from '#lib/levels/done.ts';
	import { reading } from '#lib/levels/found.ts';
	import { webAddress } from '#lib/levels/places.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const doc = $derived(data.doc);
	const place = $derived(data.place);
	const underWay = $derived(doc.extraction !== null && reading(doc.extraction.status));
	const address = $derived(doc.web ? webAddress(doc.name) : null);

	// While it is being read for entries, look again in a moment.
	$effect(() => {
		if (!underWay) return;
		const again = setTimeout(() => invalidate('kb:document'), 4000);
		return () => clearTimeout(again);
	});
</script>

<svelte:head>
	<title>{doc.title.length > 40 ? `${doc.title.slice(0, 37)}...` : doc.title} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/spaces')}>Spaces</a>
			<span aria-hidden="true">/</span>
			<span>{place.organisation.name}</span>
			<span aria-hidden="true">/</span>
			<a href={at(`/spaces/${place.id}${data.entry ? '' : '/documents'}`)}>
				{place.kind === 'organisation' ? 'For everyone' : place.title}
			</a>
			{#if data.entry}
				<span aria-hidden="true">/</span>
				<a class="break" href={at(`/spaces/entries/${data.entry.id}`)}>{data.entry.title}</a>
			{/if}
		</nav>
		<h1 class="page-title break">{doc.title}</h1>
		<div class="row tight"><DocBadges status={doc.status} read={doc.read_for_entries} /></div>
	</div>
	{#if doc.status !== 'erasing'}
		<div class="page-actions">
			{#if doc.status === 'ok' || doc.status === 'held'}
				<a
					class="btn btn-sm"
					href={at(`/spaces/documents/${doc.id}/original`)}
					data-sveltekit-reload
				>
					<Icon name="download" size={14} /> Original
				</a>
				<a
					class="btn btn-sm"
					href={at(`/spaces/documents/${doc.id}/markdown`)}
					data-sveltekit-reload
				>
					<Icon name="download" size={14} /> Markdown
				</a>
			{/if}
			{#if doc.may_read_for_entries && doc.status === 'ok' && !doc.entry && !doc.web && !underWay}
				<form
					method="post"
					action="?/extract"
					use:enhance={stays(
						asking(
							'An AI model reads this file, its name and its folders, and fills in entries of this space’s types. Go on?'
						)
					)}
				>
					<button class="btn btn-sm" type="submit">
						<Icon name="sparkles" size={14} />
						{doc.extraction ? 'Read it again for entries' : 'Read for entries'}
					</button>
				</form>
			{/if}
			{#if doc.may_read_again}
				<!-- In Advanced mode, once read it is read for entries: AI that is paid for. -->
				<form
					method="post"
					action="?/again"
					use:enhance={stays(
						doc.mode === 'advanced'
							? asking(
									'Once it is read again, an AI model reads this file, its name and its folders for entries, as Advanced mode has it. Go on?'
								)
							: undefined
					)}
				>
					<button class="btn btn-sm" type="submit">
						<Icon name="refresh-cw" size={14} /> Read again
					</button>
				</form>
			{/if}
			{#if doc.sharing.length && doc.status === 'ok'}
				<a class="btn btn-sm" href={at(`/spaces/documents/${doc.id}/share`)}>
					<Icon name="share-2" size={14} /> Share
				</a>
			{/if}
			{#if doc.may_write && !doc.entry && !doc.web && !underWay}
				<a class="btn btn-sm" href={at(`/pipeline/ingest?replaces=${doc.id}`)}>
					<Icon name="upload" size={14} /> New version
				</a>
			{/if}
			{#if doc.may_write}
				<form
					method="post"
					action="?/erase"
					use:enhance={stays(asking('Erase this for good? It cannot be undone.'))}
				>
					<button class="btn btn-sm btn-quiet danger" type="submit">
						<Icon name="trash" size={14} /> Erase
					</button>
				</form>
			{/if}
		</div>
	{/if}
</header>

<Messages done={doneText(page.url)} error={form?.error} />
{#if doc.error}
	<div class="notice bad" role="alert">
		<Icon name="circle-alert" />
		<div class="notice-text"><span>{doc.error}</span></div>
	</div>
{/if}
{#if doc.status === 'held'}
	<div class="notice warn" role="status">
		<Icon name="triangle-alert" />
		<div class="notice-text">
			<p>
				The security scan held this back: it looks like spam, or like text meant to mislead an AI.
				It can be read here, but no search finds it.
			</p>
		</div>
	</div>
{/if}

<section class="section-card">
	<div class="sc-body">
		<dl class="facts">
			<dt>{doc.web ? 'Web page' : 'File'}</dt>
			<dd>
				{#if address}
					<a href={address} target="_blank" rel="noopener noreferrer" class="break">{doc.name}</a>
				{:else}
					<span class="break">{doc.name}</span>
				{/if}
			</dd>
			{#if doc.path}<dt>Folder</dt>
				<dd><span class="break">{doc.path}</span></dd>{/if}
			{#if doc.mode === 'advanced'}<dt>Read</dt>
				<dd>Advanced: also for entries</dd>{/if}
			{#if doc.vectors === false}<dt>Search</dt>
				<dd>Keyword search only: not in the vector store</dd>{/if}
			<dt>Added</dt>
			<dd>{doc.added_at.slice(0, 10)}{doc.added_by.name ? `, by ${doc.added_by.name}` : ''}</dd>
		</dl>
	</div>
</section>

{#if data.waiting.length}<Waiting waiting={data.waiting} />{/if}
{#if doc.extraction}<Found
		extraction={doc.extraction}
		open={data.waiting.length}
		admin={data.admin}
	/>{/if}

<Shared kind="documents" source={doc} here={place.id} />
<ForAgents item={doc} {place} />

{#if doc.text}
	<section class="section-card">
		<div class="sc-header"><h2>Text</h2></div>
		<div class="sc-body"><pre class="doc-body-pre">{doc.text}</pre></div>
	</section>
{/if}
