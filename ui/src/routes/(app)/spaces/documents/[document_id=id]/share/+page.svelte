<script lang="ts">
	import ShareForm from '#lib/components/sharing/ShareForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<ShareForm {...data} {form} />
