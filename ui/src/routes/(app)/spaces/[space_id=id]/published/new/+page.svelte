<script lang="ts">
	import PublicationForm from '#lib/components/levels/PublicationForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	// A refused save: the form again as it was sent.
	const shown = $derived(form?.again ?? data.publication);
	const seen = $derived(form?.again ? form.seen : data.seen);
</script>

<svelte:head>
	<title>Publish · pacod-kb</title>
</svelte:head>

{#key shown}
	<PublicationForm
		place={data.place}
		publication={shown}
		types={data.types}
		{seen}
		error={form?.error ?? null}
	/>
{/key}
