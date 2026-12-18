<!-- Usage and costs (ai_management.html's second tab, _usage_costs_panel.html). -->
<script lang="ts">
	import UsagePanel from '#lib/components/ai/UsagePanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<UsagePanel overview={data.overview} summary={data.summary} filters={data.filters} />
