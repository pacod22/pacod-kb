<!-- One AI call (_ai_interaction_detail.html), as a page. -->
<script lang="ts">
	import CallDetail from '#lib/components/ai/CallDetail.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<section class="section-card">
	<CallDetail call={data.call} />
</section>
