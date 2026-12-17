<script lang="ts">
	import TypeFormPage from '#lib/components/entries/TypeFormPage.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<TypeFormPage
	place={null}
	shown={form?.shown ?? data.shown}
	writesFiles={data.writesFiles}
	targets={data.targets}
	error={form?.error}
/>
