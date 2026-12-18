<script lang="ts">
	import Ingest from '#lib/components/pipeline/Ingest.svelte';

	let { data, form } = $props();
</script>

<Ingest {data} error={form?.error ?? null} />
