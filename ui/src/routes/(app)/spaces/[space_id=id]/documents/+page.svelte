<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import DocumentsTable from '#lib/components/levels/DocumentsTable.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import { asking } from '#lib/forms.ts';
	import { againAsked, againSaid } from '#lib/levels/again.ts';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import { stays } from '#lib/stays.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const place = $derived(data.place);
	// Those that failed and may be read again from the copies of their files kept.
	const failed = $derived(data.docs.filter((d) => d.may_read_again).length);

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
<Messages
	done={form && 'again' in form && form.again ? againSaid(form.again) : doneText(page.url)}
	error={form && 'error' in form ? form.error : null}
/>

{#if place.space.may.write}
	<div class="row">
		<a class="btn btn-sm btn-primary" href={at(`/pipeline/ingest?where=${place.id}`)}>
			<Icon name="upload" size={14} /> Add documents
		</a>
		{#if failed}
			<form method="post" action="?/again" use:enhance={stays(asking(againAsked(data.docs)))}>
				<button class="btn btn-sm" type="submit">
					<Icon name="refresh-cw" size={14} /> Read the failed ones again ({failed})
				</button>
			</form>
		{/if}
	</div>
{/if}

<div id="documents"><DocumentsTable docs={data.docs} /></div>
