<!-- The prompts (ai_management.html's last tab, _llm_prompts_panel.html). -->
<script lang="ts">
	import PromptsPanel from '#lib/components/ai/PromptsPanel.svelte';
	import type { Said } from '#lib/pipeline/ai.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<PromptsPanel listed={data.prompts} said={(form ?? null) as Said | null} />
