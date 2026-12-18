<!-- The agent's own settings in the side panel (_editor.html's agent pane): its name and
     description, what publishing the draft would change, the draft's revision. -->
<script lang="ts">
	import { revisionLine, type DraftModel, type Editor } from '#lib/agents/editor.ts';

	let {
		editor,
		model = $bindable(),
		shown
	}: { editor: Editor; model: DraftModel; shown: boolean } = $props();

	const line = $derived(revisionLine(editor.reader));
</script>

<div class="agent-pane" data-agent-pane="agent" hidden={!shown}>
	<input type="hidden" name="meta.present" value="1" />
	<h2 class="agent-pane-title">Agent settings</h2>
	<div class="field">
		<label for="agent-meta-name">Display name</label>
		<input
			id="agent-meta-name"
			class="sm"
			name="meta.name"
			maxlength="100"
			bind:value={model.name}
		/>
	</div>
	<div class="field">
		<label for="agent-meta-description">Description</label>
		<textarea
			id="agent-meta-description"
			name="meta.description"
			rows="4"
			maxlength="1000"
			bind:value={model.description}></textarea>
	</div>
	<p class="agent-faint">
		The name and description are kept with the draft and go out with it when you publish.
	</p>
	<div class="agent-rule"><span>Publishing</span></div>
	{#if editor.changes === null}
		<p class="agent-faint">
			The draft has errors: what publishing it would change shows once they are fixed.
		</p>
	{:else if editor.changes.length}
		<p class="agent-sub-title">Publishing the draft would change:</p>
		<ul class="agent-changes">
			{#each editor.changes as change, i (i)}<li>{change}</li>{/each}
		</ul>
	{:else}
		<p class="agent-faint">The draft reads as the published version does.</p>
	{/if}
	<p class="agent-faint">
		Draft revision {line.revision}{#if line.saved !== null}, saved {line.saved}{#if line.by !== null}{' '}by
				<code>{line.by}</code>{/if}{/if}.
	</p>
</div>
