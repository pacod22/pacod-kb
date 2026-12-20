<script lang="ts">
	import Ingest from '#lib/components/pipeline/Ingest.svelte';

	let { data } = $props();
</script>

<Ingest {data} />
