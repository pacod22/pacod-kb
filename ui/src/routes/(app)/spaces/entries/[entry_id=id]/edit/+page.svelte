<script lang="ts">
	import { page } from '$app/state';
	import EntryForm from '#lib/components/entries/EntryForm.svelte';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Change {data.entry.type.name} · pacod-kb</title>
</svelte:head>

{#key data.entry.id}
	<EntryForm
		place={data.place}
		of={data.entry.type}
		entry={data.entry}
		fields={data.fields}
		names={data.names}
		sent={form}
		done={doneText(page.url)}
		cancel={at(`/spaces/entries/${data.entry.id}`)}
	/>
{/key}
