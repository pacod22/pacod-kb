<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import { doneText } from '#lib/levels/done.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const place = $derived(data.place);
</script>

<svelte:head>
	<title>{place.title} · pacod-kb</title>
</svelte:head>

<SpaceHeading {place} current="settings" />
<Messages done={doneText(page.url)} error={form?.error} />

<section class="section-card">
	<div class="sc-header"><h2>Name</h2></div>
	<div class="sc-body">
		<form method="post" action="?/rename" class="row" use:enhance={stays()}>
			<input
				class="sm w-lg"
				type="text"
				name="name"
				maxlength="80"
				required
				value={place.space.name}
				aria-label="Name"
			/>
			<button class="btn btn-sm" type="submit">Rename</button>
		</form>
		{#if place.kind === 'organisation'}
			<p class="config-hint">The other pacod products show the new name too.</p>
		{/if}
	</div>
</section>

{#if place.removable}
	<section class="section-card">
		<div class="sc-header"><h2>Remove</h2></div>
		<div class="sc-body">
			{#if place.kind === 'organisation'}
				<p class="config-hint">
					Takes the organisation out of the knowledge base. It must have no workspaces, entries or
					documents, in its members' private spaces included. The other pacod products keep it.
				</p>
			{:else}
				<p class="config-hint">Erases the workspace and everything in it. This cannot be undone.</p>
			{/if}
			<form method="post" action="?/remove" class="row" use:enhance={stays()}>
				<input
					class="sm w-lg"
					type="text"
					name="name"
					required
					autocomplete="off"
					placeholder="Type its name to confirm"
					aria-label="Type its name to confirm"
				/>
				<button class="btn btn-sm btn-danger" type="submit">
					<Icon name="trash" size={14} /> Remove
				</button>
			</form>
		</div>
	</section>
{/if}
