<!-- The AI calls (ai_management.html's third tab, _ai_interactions_panel.html). -->
<script lang="ts">
	import CallsPanel from '#lib/components/ai/CallsPanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<CallsPanel listed={data.state} filters={data.filters} />
