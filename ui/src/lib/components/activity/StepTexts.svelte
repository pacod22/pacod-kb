<!-- A step's whole texts (activity/_step.html): what it was given and gave back, and the AI call it
     made, each in full. -->
<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { StepTexts } from '#lib/activity/activity.ts';
	import { at } from '#lib/paths.ts';

	let { texts }: { texts: StepTexts } = $props();
</script>

{#snippet part(title: string, text: string, danger = false)}
	<section class="stack-xs">
		<h3 class="caption" class:text-danger={danger}>{title}</h3>
		<pre class="doc-body-pre">{text}</pre>
	</section>
{/snippet}

<div class="stack-sm">
	{#if texts.erased}
		<div class="notice info" role="status">
			<Icon name="info" />
			<div class="notice-text">
				Its texts were blanked when a document, an entry or a space it held was erased.
			</div>
		</div>
	{/if}
	{#if texts.error !== null}{@render part('Error', texts.error, true)}{/if}
	{#if texts.ai}
		{@const ai = texts.ai}
		<p class="small muted">
			AI call <a href={at('/pipeline/ai-management')}>#{ai.id}</a> · {ai.purpose} ·
			<code class="small">{ai.model}</code>{#if ai.finish !== null}{` · ${ai.finish}`}{/if}
		</p>
		{#if ai.system !== null}{@render part('System prompt', ai.system)}{/if}
		{#if ai.request !== null}{@render part('Request', ai.request)}{/if}
		{#if ai.response !== null}{@render part('Response', ai.response)}{/if}
		{#if ai.error !== null}{@render part('Error', ai.error, true)}{/if}
	{/if}
	{#if texts.given !== null}{@render part('Given', texts.given)}{/if}
	{#if texts.answered !== null}{@render part('Answered', texts.answered)}{/if}
	{#if texts.none}
		<p class="small muted">No texts were kept for this step.</p>
	{/if}
</div>
