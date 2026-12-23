<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import DocumentsTable from '#lib/components/levels/DocumentsTable.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import { asking } from '#lib/forms.ts';
	import { againAsked, againSaid } from '#lib/levels/again.ts';
	import { erasedSaid } from '#lib/levels/erased.ts';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import { stays } from '#lib/stays.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const place = $derived(data.place);
	// What the last form here came to: read again, or erased (their names); else the address's.
	const said = $derived(
		form && 'again' in form && form.again
			? againSaid(form.again)
			: form && 'erased' in form && form.erased
				? erasedSaid(form.erased)
				: doneText(page.url)
	);
	// Those that failed and may be read again from the copies of their files kept.
	const failed = $derived(data.docs.filter((d) => d.may_read_again).length);

	// Documents chosen to be erased: kept while the list is looked at again, but for those that
	// went or can no longer be erased.
	let chosen = $state<string[]>([]);
	const erasable = $derived(data.docs.filter((d) => d.may_erase));
	$effect(() => {
		const here = new Set(erasable.map((d) => d.id));
		const kept = untrack(() => chosen).filter((id) => here.has(id));
		if (kept.length !== untrack(() => chosen).length) chosen = kept;
	});
	const pick = (status: string) => {
		chosen = erasable.filter((d) => d.status === status).map((d) => d.id);
	};
	const failedHere = $derived(erasable.some((d) => d.status === 'failed'));
	const heldHere = $derived(erasable.some((d) => d.status === 'held'));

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
<Messages done={said} error={form && 'error' in form ? form.error : null} />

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

{#if erasable.length}
	<form
		id="erase-documents"
		method="post"
		action="?/erase"
		class="row tight"
		use:enhance={stays(
			asking(() =>
				chosen.length
					? `Erase ${chosen.length === 1 ? 'this document' : `these ${chosen.length} documents`} for good? It cannot be undone.`
					: null
			)
		)}
	>
		<button class="btn btn-sm btn-quiet danger" type="submit" disabled={!chosen.length}>
			<Icon name="trash" size={14} /> Erase the chosen
		</button>
		<span class="small muted">
			{chosen.length
				? chosen.length === 1
					? '1 chosen'
					: `${chosen.length} chosen`
				: 'Choose the documents to erase'}
		</span>
		{#if failedHere}
			<button class="btn btn-sm btn-quiet" type="button" onclick={() => pick('failed')}>
				Choose the failed ones
			</button>
		{/if}
		{#if heldHere}
			<button class="btn btn-sm btn-quiet" type="button" onclick={() => pick('held')}>
				Choose the held ones
			</button>
		{/if}
	</form>
{/if}

<div id="documents">
	<DocumentsTable docs={data.docs} form={erasable.length ? 'erase-documents' : null} bind:chosen />
</div>
