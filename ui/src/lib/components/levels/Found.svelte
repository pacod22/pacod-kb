<!-- What reading a document for entries (Advanced mode) found, and what became of it. While that
     is under way, its page asks for itself again (the document's page). -->
<script lang="ts">
	import type { Extraction } from '#lib/api/levels.ts';
	import { reading, readingMeta, readingSoFar } from '#lib/levels/found.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import FoundAgent from './FoundAgent.svelte';
	import FoundRounds from './FoundRounds.svelte';

	let {
		extraction: x,
		open = 0,
		admin = false
	}: { extraction: Extraction; open?: number; admin?: boolean } = $props();
	const r = $derived(x.report);
</script>

<section class="section-card" id="found">
	<div class="sc-header"><h2>Found in it</h2></div>
	<div class="sc-body stack">
		{#if reading(x.status)}
			<p class="muted">The reader, an AI agent, is reading it for entries{readingSoFar(x)}.</p>
		{:else if x.status === 'failed'}
			<div class="notice bad" role="alert">
				<Icon name="circle-alert" />
				<div class="notice-text"><span>It could not be read for entries: {x.error}</span></div>
			</div>
		{/if}
		{#if r && r.agent}
			<FoundAgent report={r} {open} />
		{:else if r}
			<FoundRounds report={r} />
		{/if}
		{#if x.model || x.input_tokens}
			<p class="small muted">{readingMeta(x)}</p>
		{/if}
		{#if admin}
			<p class="small">
				<a href={at(`/activity/runs/${x.id}`)}>
					<Icon name="activity" size={14} /> Every step of this reading, in Activity
				</a>
			</p>
		{/if}
	</div>
</section>
