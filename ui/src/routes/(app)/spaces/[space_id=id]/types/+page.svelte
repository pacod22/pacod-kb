<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import { fieldsOf } from '#lib/entries/types.ts';
	import { asking } from '#lib/forms.ts';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data }: PageProps = $props();
	const place = $derived(data.place);
</script>

<svelte:head>
	<title>Types in {place.title} · pacod-kb</title>
</svelte:head>

<SpaceHeading {place} current="types" />
<Messages done={doneText(page.url)} />

<section class="section-card">
	<div class="sc-header">
		<h2>Made here</h2>
		<a class="btn btn-sm btn-primary" href={at(`/spaces/${place.id}/types/new`)}>
			<Icon name="plus" size={14} /> Make a type
		</a>
	</div>
	<div class="sc-body">
		{#if data.own.length}
			<div class="list">
				{#each data.own as t (t.id)}
					<div class="spread">
						<div class="stack-xs">
							<a class="strong row tight" href={at(`/spaces/${place.id}/types/${t.id}`)}>
								<TypeIcon name={t.icon} />
								{t.plural}
							</a>
							<span class="small muted break">{t.title_label}{fieldsOf(t)}</span>
						</div>
						<form
							method="post"
							action="?/remove"
							use:enhance={stays(
								asking('Offer this type no more? Its entries stay, but nobody can add one.')
							)}
						>
							<input type="hidden" name="type" value={t.id} />
							<button class="btn btn-sm btn-quiet danger" type="submit">
								<Icon name="trash" size={14} /> Remove
							</button>
						</form>
					</div>
				{/each}
			</div>
		{:else}
			<p class="muted small">None yet.</p>
		{/if}
		{#if place.kind === 'organisation'}
			<p class="config-hint">
				What is made here is there in all workspaces and private spaces of {place.organisation.name} too.
			</p>
		{/if}
	</div>
</section>

{#if data.others.length}
	<section class="section-card">
		<div class="sc-header"><h2>From elsewhere</h2></div>
		<div class="sc-body">
			<div class="list">
				{#each data.others as t (t.id)}
					<div class="stack-xs">
						<span class="spread">
							<span class="strong row tight"><TypeIcon name={t.icon} /> {t.plural}</span>
							{#if t.space === null && place.idAdmin}
								<a class="small" href={at(`/spaces/types/${t.id}`)}>of this installation</a>
							{:else}
								<span class="small muted">
									{t.space === null ? 'of this installation' : `of ${place.organisation.name}`}
								</span>
							{/if}
						</span>
						<span class="small muted break">{t.title_label}{fieldsOf(t)}</span>
					</div>
				{/each}
			</div>
		</div>
	</section>
{/if}
