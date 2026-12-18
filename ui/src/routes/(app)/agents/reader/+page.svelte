<!-- The reading agent (agents/reader.html): how a document added in Advanced mode is read for the
     entries it holds. Readings run its published version; a change is made in the draft, then
     published as a new version. The editor fills the page below the top bar, as pacod-ap's does;
     it is drawn anew for each revision of the draft, and the step and tab shown stay. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { viewIn } from '#lib/agents/editor.ts';
	import Editor from '#lib/components/agents/Editor.svelte';
	import Notice from '#lib/components/broker/Notice.svelte';
	import type { Answer } from '#lib/server/agents.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const answer = $derived((form ?? null) as Answer | null);

	// The step and tab shown: the address's, or (without scripts, after a change) the form's.
	let view = $state(
		untrack(() => {
			if (data.unavailable) return viewIn([], '', '');
			if (answer?.view) return viewIn(data.editor.steps, answer.view.step, answer.view.tab);
			return { step: data.editor.selected ?? '', tab: data.editor.tab };
		})
	);
</script>

<svelte:head>
	<title>Agent editor · pacod-kb</title>
</svelte:head>

{#if data.unavailable}
	<div id="agent-editor" class="agent-editor">
		<Notice tone={answer?.tone ?? 'bad'}>
			{answer?.message ??
				'The pipeline cannot be reached, or the reading agent is not set up yet. Try again in a moment.'}
		</Notice>
	</div>
{:else}
	{#key data.editor.revision}
		<Editor
			editor={data.editor}
			versions={data.versions}
			typeKeys={data.typeKeys}
			{answer}
			bind:view
		/>
	{/key}
{/if}
