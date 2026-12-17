<script lang="ts">
	import { page } from '$app/state';
	import EntryForm from '#lib/components/entries/EntryForm.svelte';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Add {data.of.name} · pacod-kb</title>
</svelte:head>

{#key data.of.id}
	<EntryForm
		place={data.place}
		of={data.of}
		fields={data.fields}
		names={data.names}
		sent={form}
		done={doneText(page.url)}
		cancel={at(`/spaces/${data.place.id}/entries?type=${data.of.id}`)}
	/>
{/key}
