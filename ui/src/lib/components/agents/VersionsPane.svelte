<!-- The Versions tab (agents/_versions.html): every version, newest first, with what can be done
     with it, and the deployment log. A version is never changed once made. Roll back and Load
     into draft ask first, and are answered as the editor's other changes are. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import type { Versions } from '#lib/agents/versions.ts';
	import Icon from '#lib/components/Icon.svelte';

	let {
		versions,
		revision,
		shown,
		answer
	}: {
		versions: Versions;
		/** The draft's revision, which loading a version is made over. */
		revision: number;
		shown: boolean;
		/** The editor's answer to a change; `keepsForm`: the change leaves the draft, and the
		 * form's changes not saved, as they are. */
		answer: (keepsForm: boolean) => SubmitFunction;
	} = $props();

	/** Asked first; a change not wanted sends nothing. The question is read when the form is
	 * sent: `enhance` keeps the function it was first given, and a row's form is kept for the row
	 * in its place, which a new version moves down. */
	const asking =
		(question: () => string, keepsForm: boolean): SubmitFunction =>
		(submitted) => {
			if (!confirm(question())) {
				submitted.cancel();
				return;
			}
			return answer(keepsForm)(submitted);
		};
</script>

<div class="agent-pane" data-agent-pane="versions" hidden={!shown}>
	<div id="agent-versions" class="agent-versions">
		<h2 class="agent-pane-title"><Icon name="history" size={14} />Versions</h2>
		{#if !versions.versions.length}
			<p class="agent-faint">No versions.</p>
		{/if}
		{#each versions.versions as v, i (i)}
			<article class="agent-version">
				<p class="agent-version-head">
					<strong>v{v.number}</strong>
					<span class="agent-faint">{v.kind}</span>
					{#if v.prod}<span class="agent-state good">PROD</span>{/if}
					{#if v.dev}<span class="agent-state warn">DEV</span>{/if}
				</p>
				<p class="agent-version-when">{v.when}{v.by !== null ? ` · ${v.by}` : ''}</p>
				{#if v.note !== null}<p class="agent-version-note">{v.note}</p>{/if}
				<div class="agent-version-actions">
					{#if v.mayRollBack}
						<form
							method="POST"
							action="?/rollback"
							use:enhance={asking(
								() => `Roll back to v${v.number}? Readings from now on run it.`,
								true
							)}
						>
							<input type="hidden" name="version_id" value={v.id} />
							<button class="btn btn-xs" type="submit">
								<Icon name="rotate-ccw" size={12} />Roll back
							</button>
						</form>
					{/if}
					<form
						method="POST"
						action="?/load"
						use:enhance={asking(
							() => `Make the draft a copy of v${v.number}? Changes not saved are lost.`,
							false
						)}
					>
						<input type="hidden" name="version_id" value={v.id} />
						<input type="hidden" name="revision" value={revision} />
						<button class="btn btn-xs btn-quiet" type="submit">
							<Icon name="file-down" size={12} />Load into draft
						</button>
					</form>
				</div>
			</article>
		{/each}

		<h3 class="agent-sub-title">Deployment log</h3>
		{#if !versions.log.length}
			<p class="agent-faint">Nothing was deployed yet.</p>
		{:else}
			<ul class="agent-log">
				{#each versions.log as line, i (i)}
					<li>
						<strong>{line.action}</strong>{line.number !== null ? ` v${line.number}` : ''} · {line.when}{line.by !==
						null
							? ` · ${line.by}`
							: ''}{#if line.note !== null}: <em>{line.note}</em>{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>
