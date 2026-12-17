<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import DocumentsTable from '#lib/components/levels/DocumentsTable.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const place = $derived(data.place);

	// While a document is read, read for entries or erased, look again in a moment.
	$effect(() => {
		if (!data.busy) return;
		const again = setTimeout(() => invalidate('kb:documents'), 3000);
		return () => clearTimeout(again);
	});
</script>

<svelte:head>
	<title>Documents in {place.title} · pacod-kb</title>
</svelte:head>

<SpaceHeading {place} current="documents" />
<Messages done={doneText(page.url)} />

{#if place.space.may.write}
	<div class="row">
		<a class="btn btn-sm btn-primary" href={at(`/pipeline/ingest?where=${place.id}`)}>
			<Icon name="upload" size={14} /> Add documents
		</a>
	</div>
{/if}

<div id="documents"><DocumentsTable docs={data.docs} /></div>
