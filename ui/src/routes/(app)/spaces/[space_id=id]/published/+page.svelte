<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import { doneText } from '#lib/levels/done.ts';
	import { amountOf, partOf } from '#lib/levels/publishing.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const place = $derived(data.place);
</script>

<svelte:head>
	<title>Published · pacod-kb</title>
</svelte:head>

<SpaceHeading {place} current="published" />
<Messages done={doneText(page.url)} />

<div class="spread">
	<p class="config-hint">
		What AI agents may read of this space. They get nothing else, and never the fields that are for
		people only.{#if place.kind === 'organisation'}{' '}Agents of the workspaces read what is
			published here too.{:else if place.kind === 'shared'}{' '}Every agent of every organisation
			reads what is published here, as the shared knowledge base. It is not announced on the broker.{/if}
	</p>
	{#if data.may}
		<a class="btn btn-sm btn-primary nowrap" href={at(`/spaces/${place.id}/published/new`)}>
			<Icon name="plus" size={14} /> Publish something
		</a>
	{/if}
</div>

{#each data.publications as p (p.id)}
	<section class="section-card">
		<div class="sc-header">
			<h2><a class="plain-link break" href={at(`/spaces/publications/${p.id}`)}>{p.title}</a></h2>
			<span class="small muted nowrap">{amountOf(p)}</span>
		</div>
		<div class="sc-body">
			{#if data.announced !== 'off' && place.kind !== 'shared'}
				<div class="row tight">
					{#if p.refused}
						<span class="badge warn">not on the broker</span>
						<span class="small break">It says: {p.refused}</span>
					{:else if data.announced === 'announced'}
						<span class="badge good">on the broker</span>
					{:else}
						<span class="badge neutral">not on the broker yet</span>
					{/if}
				</div>
			{/if}
			{#if p.summary}<p class="break">{p.summary}</p>{/if}
			<p class="small muted break">
				{partOf(p.rule, data.names)}{#if p.waiting}. {p.waiting} not given to agents yet{/if}.
			</p>
		</div>
	</section>
{:else}
	<div class="empty">
		<Icon name="bot" size={20} />
		<span>Nothing is published: agents read nothing of this space.</span>
	</div>
{/each}

{#if data.scope}
	<p class="config-hint">
		To connect an agent, an administrator gives its service account the role <code>kb.agent</code>
		at <code class="break">{data.scope}</code> in pacod-id.
	</p>
{/if}
