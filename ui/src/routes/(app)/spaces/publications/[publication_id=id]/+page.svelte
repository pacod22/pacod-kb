<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import Contents from '#lib/components/levels/Contents.svelte';
	import PublishedCrumbs from '#lib/components/levels/PublishedCrumbs.svelte';
	import { truncate } from '#lib/entries/fields.ts';
	import { asking } from '#lib/forms.ts';
	import { doneText } from '#lib/levels/done.ts';
	import { laterToo, partOf } from '#lib/levels/publishing.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data }: PageProps = $props();
	const place = $derived(data.place);
	const p = $derived(data.publication);
	const named = $derived(new Map(p.named.map((x) => [x.id, x])));
	const chosen = $derived([
		{ label: 'One by one', ids: p.rule.items },
		{ label: 'Not in it', ids: p.rule.without }
	]);
</script>

<svelte:head>
	<title>{truncate(p.title, 40)} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<PublishedCrumbs {place} />
		<h1 class="page-title break">{p.title}</h1>
		{#if p.summary}<p class="page-subtitle break">{p.summary}</p>{/if}
	</div>
	{#if p.may}
		<div class="page-actions">
			<a class="btn btn-sm" href={at(`/spaces/publications/${p.id}/edit`)}>
				<Icon name="pencil" size={14} /> Change
			</a>
			<form
				method="post"
				action="?/end"
				use:enhance={stays(
					asking('Unpublish this? Agents cannot read it any more. Nothing is erased.')
				)}
			>
				<button class="btn btn-sm btn-quiet danger" type="submit">
					<Icon name="eye-off" size={14} /> Unpublish
				</button>
			</form>
		</div>
	{/if}
</header>

<Messages done={doneText(page.url)} />

<section class="section-card">
	<div class="sc-header"><h2>What agents read</h2></div>
	<div class="sc-body"><Contents seen={p} /></div>
</section>

<section class="section-card">
	<div class="sc-body">
		<dl class="facts">
			<dt>Which part</dt>
			<dd>
				{partOf(p.rule, data.names)}{#if laterToo(p.rule)}, also what is added later{/if}
			</dd>
			{#each chosen as { label, ids } (label)}
				{#if ids.length}
					<dt>{label}</dt>
					<dd>
						<span class="row tight">
							{#each ids.filter((x) => named.has(x)) as x, i (i)}
								{@const item = named.get(x)!}
								<a class="chip" href={at(`/spaces/${item.type ? 'entries' : 'documents'}/${x}`)}>
									<span class="break">{item.title}</span>
								</a>
							{/each}
						</span>
					</dd>
				{/if}
			{/each}
			<dt>Published</dt>
			<dd>
				{p.made_at.slice(0, 10)}{#if p.made_by.name}, by {p.made_by.name}{/if}{#if p.version > 1};
					changed {p.changed_at.slice(0, 10)}{#if p.changed_by.name}{' '}by {p.changed_by
							.name}{/if}{/if}
			</dd>
		</dl>
	</div>
</section>
