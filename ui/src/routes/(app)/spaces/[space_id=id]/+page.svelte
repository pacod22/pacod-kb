<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const place = $derived(data.place);
</script>

<svelte:head>
	<title>{place.title} · pacod-kb</title>
</svelte:head>

<SpaceHeading {place} current="overview" />
<Messages done={doneText(page.url)} />

{#if data.types.length}
	<ul class="figures">
		{#each data.types as t (t.id)}
			<li>
				<a class="stat-card" href={at(`/spaces/${place.id}/entries?type=${t.id}`)}>
					<span class="stat-title type-title">
						<TypeIcon name={t.icon} size={18} /> <span>{t.plural}</span>
					</span>
					<span class="stat-note">
						{t.entries}
						{t.entries === 1 ? 'entry' : 'entries'}{t.retired ? ', no longer offered' : ''}
					</span>
				</a>
			</li>
		{/each}
	</ul>
{:else}
	<div class="empty">
		<span>Here will be contacts, projects, or whatever you want to keep in order.</span>
		{#if place.space.may.define}
			<a class="btn btn-sm btn-primary" href={at(`/spaces/${place.id}/types/new`)}>
				<Icon name="plus" size={14} /> Make a first type
			</a>
		{:else}
			<span>Nobody has set that up yet.</span>
		{/if}
	</div>
{/if}

{#if data.latest.length}
	<section class="section-card">
		<div class="sc-header"><h2>Changed last</h2></div>
		<div class="sc-body">
			<div class="list">
				{#each data.latest as e (e.id)}
					<a href={at(`/spaces/entries/${e.id}`)}>
						<span class="spread">
							<span class="row tight">
								<TypeIcon name={e.type.icon} /> <span class="strong break">{e.title}</span>
								<span class="small muted">{e.type.name}</span>
							</span>
							<span class="small muted nowrap">
								{e.changed_at.slice(0, 10)}{e.changed_by.name ? `, ${e.changed_by.name}` : ''}
							</span>
						</span>
					</a>
				{/each}
			</div>
		</div>
	</section>
{/if}
