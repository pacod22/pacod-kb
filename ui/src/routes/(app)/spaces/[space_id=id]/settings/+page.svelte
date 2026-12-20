<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import { policyOf } from '#lib/api/levels.ts';
	import { doneText } from '#lib/levels/done.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const place = $derived(data.place);
	const policy = $derived(policyOf(place.space));
	// An organisation's name is pacod-id's administrators'; a shared space's the project's.
	const renamable = $derived(
		place.kind === 'organisation' ? place.idAdmin : place.kind === 'workspace'
	);
	const SWITCHES: ['keep_history' | 'advanced' | 'reading_options', string, string][] = [
		[
			'keep_history',
			'Keep earlier versions',
			'A replaced document’s earlier versions are kept, for searches as of a day gone by.'
		],
		[
			'advanced',
			'Advanced mode',
			'Documents may be read for entries by an AI model, of this space’s types.'
		],
		[
			'reading_options',
			'Reading options',
			'Its forms offer the document type, conversion, language check and JSON handling (and, to kb’s editors, skipping the security scan).'
		]
	];
</script>

<svelte:head>
	<title>{place.title} · pacod-kb</title>
</svelte:head>

<SpaceHeading {place} current="settings" />
<Messages done={doneText(page.url)} error={form?.error} />

{#if place.space.may.curate}
	<section class="section-card">
		<div class="sc-header"><h2>Policy</h2></div>
		<div class="sc-body">
			<form method="post" action="?/policy" class="stack" use:enhance={stays()}>
				{#each SWITCHES as [key, label, hint] (key)}
					<label class="check">
						<input type="checkbox" name={key} value="true" checked={policy[key]} />
						<span><strong>{label}</strong>: {hint}</span>
					</label>
				{/each}
				<div class="row">
					<button class="btn btn-sm" type="submit">Save the policy</button>
				</div>
			</form>
		</div>
	</section>
{/if}

{#if renamable}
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
{/if}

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
