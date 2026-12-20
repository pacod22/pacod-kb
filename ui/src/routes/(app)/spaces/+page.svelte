<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import KindIcon from '#lib/components/levels/KindIcon.svelte';
	import { doneText } from '#lib/levels/done.ts';
	import { SHARED_NAME, type Place } from '#lib/levels/places.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();

	const days = $derived([...new Set(data.notices.map((n) => n.at.slice(0, 10)))].join(', '));
	const lastNotice = $derived(Math.max(...data.notices.map((n) => n.id)));
	const n = $derived(data.notices.length);
</script>

<svelte:head>
	<title>Spaces · pacod-kb</title>
</svelte:head>

{#snippet count(place: Place)}
	{@const entries = place.space.entries}
	{@const docs = place.space.documents}
	{#if place.kind === 'shared' && docs !== null}
		<span class="small muted nowrap">{docs} {docs === 1 ? 'document' : 'documents'}</span>
	{:else if entries !== null}
		<span class="small muted nowrap">
			{entries}
			{entries === 1 ? 'entry' : 'entries'}, {docs}
			{docs === 1 ? 'document' : 'documents'}
		</span>
	{/if}
{/snippet}

{#snippet line(place: Place, name: string, note: string)}
	<a href={at(`/spaces/${place.id}${place.kind === 'shared' ? '/documents' : ''}`)}>
		<span class="spread">
			<span class="row tight">
				<KindIcon kind={place.kind} />
				<span class="strong">{name}</span>
				{#if note}<span class="small muted">{note}</span>{/if}
				{#if !place.space.ready}<span class="badge info">being set up</span>{/if}
			</span>
			{@render count(place)}
		</span>
	</a>
{/snippet}

<header class="page-header">
	<div>
		<h1 class="page-title">Spaces</h1>
		<p class="page-subtitle">
			What you share with your organisations and workspaces, and what you keep for yourself.
		</p>
	</div>
	{#if data.idAdmin}
		<div class="page-actions">
			<a class="btn btn-sm" href={at('/spaces/types')}>
				<Icon name="shapes" size={14} /> Types of entries
			</a>
			<a class="btn btn-sm" href={at('/spaces/add-organisation')}>
				<Icon name="plus" size={14} /> Add an organisation
			</a>
		</div>
	{/if}
</header>

<Messages done={doneText(page.url)} error={form?.error} />
{#if n}
	<div class="notice info" role="status">
		<Icon name="info" />
		<div class="notice-text">
			<p>
				{n === 1 ? 'An entry' : `${n} entries`} you kept for yourself {n === 1 ? 'was' : 'were'} erased,
				on {days}: the person it was about asked for that.
			</p>
			<form method="post" action="?/noticesRead" use:enhance={stays()}>
				<input type="hidden" name="up_to" value={lastNotice} />
				<button class="btn btn-sm" type="submit">I have read this</button>
			</form>
		</div>
	</div>
{/if}
{#if data.waiting}
	<div class="notice info" role="status">
		<Icon name="inbox" />
		<div class="notice-text">
			<p>
				<a href={at('/spaces/review')}>
					{data.waiting === 1 ? 'One proposal waits' : `${data.waiting} proposals wait`}
				</a> for you to decide.
			</p>
		</div>
	</div>
{/if}
{#if data.news}
	<div class="notice info" role="status">
		<Icon name="newspaper" />
		<div class="notice-text">
			<p>
				There is <a href={at('/spaces/review')}>
					something new on {data.news === 1 ? 'a web page' : 'web pages'}
				</a> you keep.
			</p>
		</div>
	</div>
{/if}

{#each data.organisations as group (group[0].id)}
	{@const organisation = group[0]}
	<section class="section-card">
		<div class="sc-header">
			<h2>{organisation.space.name}</h2>
			<div class="row tight">
				{#if organisation.leavers}
					<a class="btn btn-sm" href={at(`/spaces/${organisation.id}/leavers`)}>
						<Icon name="user-x" size={14} /> Who left
					</a>
				{/if}
				{#if organisation.hasMembers}
					<a class="btn btn-sm" href={at(`/spaces/${organisation.id}/members`)}>Members</a>
				{/if}
				{#if organisation.hasSettings}
					<a class="btn btn-sm" href={at(`/spaces/${organisation.id}/settings`)}>Settings</a>
				{/if}
			</div>
		</div>
		<div class="sc-body">
			{#if organisation.readable || group.length > 1}
				<div class="list">
					{#each group as place (place.id)}
						{#if place.kind === 'organisation'}
							{#if place.readable}{@render line(place, 'For everyone', '')}{/if}
						{:else if place.kind === 'private'}
							{@render line(place, 'Your private space', 'only you')}
						{:else}
							{@render line(place, place.space.name, '')}
						{/if}
					{/each}
				</div>
			{:else}
				<p class="muted small">
					You have no role in this organisation. You see it because you administer the accounts.
				</p>
			{/if}
			{#if organisation.space.may.curate}
				<form method="post" action="?/workspace" class="row" use:enhance={stays()}>
					<input type="hidden" name="organisation" value={organisation.id} />
					<input
						class="sm w-md"
						type="text"
						name="name"
						maxlength="80"
						required
						placeholder="Name"
						aria-label="Name of the new workspace"
					/>
					<button class="btn btn-sm" type="submit">
						<Icon name="plus" size={14} /> Add a workspace
					</button>
				</form>
			{/if}
		</div>
	</section>
{:else}
	{#if !data.shared.length}
		<div class="empty">
			{#if data.idAdmin}No organisation is in the knowledge base yet. Add one to begin.
			{:else}No organisation is open to you.{/if}
		</div>
	{/if}
{/each}

{#if data.shared.length}
	<section class="section-card">
		<div class="sc-header">
			<h2>{SHARED_NAME}</h2>
			<a class="btn btn-sm" href={at('/pipeline/documents')}>All its documents</a>
		</div>
		<div class="sc-body">
			<div class="list">
				{#each data.shared as place (place.id)}
					{@render line(place, place.space.name, place.space.may.write ? '' : 'read only')}
				{/each}
			</div>
		</div>
	</section>
{/if}
