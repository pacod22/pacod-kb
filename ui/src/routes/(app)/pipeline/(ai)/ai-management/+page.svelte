<!-- The gateway and the models (ai_management.html's first tab). -->
<script lang="ts">
	import GatewayPanel from '#lib/components/ai/GatewayPanel.svelte';
	import ModelsPanel from '#lib/components/ai/ModelsPanel.svelte';
	import type { Said } from '#lib/pipeline/ai.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const said = $derived((form ?? null) as Said | null);
</script>

<div class="stack-lg">
	<GatewayPanel status={data.gateway} conn={data.conn} {said} />
	<ModelsPanel llm={data.llm} {said} />
</div>
