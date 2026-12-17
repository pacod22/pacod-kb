<!-- The page of a type's form, a space's or the installation's (web/templates/entries/
     type_form.html, installation_type_form.html): what the form shows is the type, or the form
     as it was sent back. -->
<script lang="ts">
	import { page } from '$app/state';
	import Messages from '#lib/components/Messages.svelte';
	import type { Shown } from '#lib/entries/types.ts';
	import { doneText } from '#lib/levels/done.ts';
	import type { Place } from '#lib/levels/places.ts';
	import { at } from '#lib/paths.ts';
	import TypeForm from './TypeForm.svelte';

	let {
		place,
		shown,
		writesFiles,
		targets,
		error
	}: {
		/** Null: the installation's. */
		place: Place | null;
		shown: Shown;
		writesFiles: boolean;
		targets: { key: string; plural: string }[];
		error?: string | null;
	} = $props();
	const list = $derived(at(place ? `/spaces/${place.id}/types` : '/spaces/types'));
</script>

<svelte:head>
	<title>{shown.of.plural || 'A new type'} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/spaces')}>Spaces</a>
			<span aria-hidden="true">/</span>
			{#if place}
				<span>{place.organisation.name}</span>
				<span aria-hidden="true">/</span>
				<a href={at(`/spaces/${place.id}`)}>
					{place.kind === 'organisation' ? 'For everyone' : place.title}
				</a>
				<span aria-hidden="true">/</span>
				<a href={list}>Types</a>
			{:else}
				<a href={list}>Types of entries</a>
			{/if}
		</nav>
		<h1 class="page-title break">{shown.typeId ? shown.of.plural : 'A new type of entry'}</h1>
		<p class="page-subtitle">
			{place
				? 'What you want to keep of each one, field by field.'
				: 'For every space of the installation: what to keep of each one, field by field.'}
		</p>
	</div>
</header>

<Messages done={doneText(page.url)} {error} />
<!-- Made again whenever what it shows changes: another type, or a save refused. -->
{#key shown}
	<TypeForm {shown} {writesFiles} {targets} installation={place === null} cancel={list} />
{/key}
