<!-- The reading agent (agents/reader.html): how a document added in Advanced mode is read for the
     entries it holds. Readings run its published version; a change is made in the draft, then
     published as a new version. The editor fills the page below the top bar, as pacod-ap's does;
     it is drawn anew for each revision of the draft, and the step and tab shown stay, as does the
     Test tab with what it shows. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { viewIn } from '#lib/agents/editor.ts';
	import Editor from '#lib/components/agents/Editor.svelte';
	import Notice from '#lib/components/broker/Notice.svelte';
	import type { TestView } from '#lib/agents/testing.ts';
	import type { TestAnswer } from '#lib/server/agent-test.ts';
	import type { Answer } from '#lib/server/agents.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	/** What a change answered, said in the editor's banner; the Test tab's Run is said in the tab. */
	const ran = $derived(
		form && (form as { which?: unknown }).which === 'test' ? (form as TestAnswer) : null
	);
	const answer = $derived(form && !ran ? (form as Answer) : null);
	/** What the page says when the pipeline cannot show the editor: whichever answered. */
	const said = $derived(answer ?? ran);

	// The step and tab shown: the address's, or (without scripts, after a change) the form's.
	let view = $state(
		untrack(() => {
			if (data.unavailable) return viewIn([], '', '');
			if (answer?.view) return viewIn(data.editor.steps, answer.view.step, answer.view.tab);
			return { step: data.editor.selected ?? '', tab: data.editor.tab };
		})
	);
	// The Test tab's, as the page read it (without scripts, after Run too: the load runs after it).
	let test: TestView | null = $state(untrack(() => (data.unavailable ? null : data.test)));
	let testSaid = $state(untrack(() => (ran ? { tone: ran.tone, message: ran.message } : null)));

	/** The editor's data as last read. A reading again that finds the pipeline gone (after a change,
	 * or after one whose answer never came) keeps the editor drawn, its changes not saved with it,
	 * and says so: the notice is for a page whose reading found it gone with no editor drawn yet. */
	type Drawn = Extract<typeof data, { unavailable: false }>;
	let last: Drawn | null = null;
	const drawn = $derived.by(() => {
		if (!data.unavailable) last = data;
		return last;
	});
</script>

<svelte:head>
	<title>Agent editor · pacod-kb</title>
</svelte:head>

{#if drawn === null}
	<div id="agent-editor" class="agent-editor">
		<Notice tone={said?.tone ?? 'bad'}>
			{said?.message ??
				'The pipeline cannot be reached, or the reading agent is not set up yet. Try again in a moment.'}
		</Notice>
	</div>
{:else}
	{#key drawn.editor.revision}
		<Editor
			editor={drawn.editor}
			versions={drawn.versions}
			typeKeys={drawn.typeKeys}
			{answer}
			gone={data.unavailable}
			bind:view
			bind:test
			bind:testSaid
		/>
	{/key}
{/if}
