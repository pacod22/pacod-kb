<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Messages from '#lib/components/Messages.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import ProposedDocument from '#lib/components/sharing/ProposedDocument.svelte';
	import ProposedEntry from '#lib/components/sharing/ProposedEntry.svelte';
	import { truncate } from '#lib/entries/fields.ts';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	// After a refused approval, the proposal as it is now.
	const view = $derived(form?.view ?? data.view);
	const p = $derived(view.proposal);
	const place = $derived(view.place);
</script>

<svelte:head>
	<title>{truncate(p.title, 40)} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/spaces')}>Spaces</a>
			<span aria-hidden="true">/</span>
			<a href={at('/spaces/review')}>Review</a>
			<span aria-hidden="true">/</span>
			<span class="break">{p.title}</span>
		</nav>
		<h1 class="page-title break">{p.title}</h1>
		{#if p.kind === 'entry'}
			<div class="row tight small muted">
				<TypeIcon name={p.type.icon} size={14} />
				{p.type.name}
			</div>
		{/if}
		<p class="page-subtitle">
			Proposed for {place.kind === 'organisation' ? place.organisation.name : place.title}
			by {p.made_by.name || 'someone'} on {p.made_at.slice(0, 10)}.
		</p>
	</div>
</header>

<Messages done={doneText(page.url)} error={form?.error} />

{#if p.note}
	<section class="section-card">
		<div class="sc-header"><h2>What {p.made_by.name || 'they'} says</h2></div>
		<div class="sc-body"><div class="pre-wrap break">{p.note}</div></div>
	</section>
{/if}

<!-- Anew for each answer: the choices are kb-api's, not what was ticked before. -->
{#key view}
	{#if p.kind === 'document'}
		<ProposedDocument proposal={p} />
	{:else}
		<ProposedEntry proposal={p} {place} names={view.names} fields={view.fields} />
	{/if}
{/key}

<details class="history">
	<summary class="small muted">Decline it</summary>
	<form method="post" action="?/decline" class="stack-sm" use:enhance={stays()}>
		<div class="field">
			<label for="reason">Why</label>
			<textarea id="reason" name="reason" rows="2" maxlength="2000"></textarea>
		</div>
		<div><button class="btn btn-sm btn-quiet danger" type="submit">Decline</button></div>
	</form>
</details>
