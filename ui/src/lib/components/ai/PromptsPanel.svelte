<!-- The prompts' texts (pipeline/_llm_prompts_panel.html). Each form saves its prompt through the
     page's `?/prompt`, the prompt named in the form (Python posted to the prompt's own address).
     One the reading agent's published version sets is shown, not changed. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Messages from '#lib/components/Messages.svelte';
	import { at } from '#lib/paths.ts';
	import { promptsOf, type Said } from '#lib/pipeline/ai.ts';
	import { stays } from '#lib/stays.ts';

	let { listed, said }: { listed: unknown; said: Said | null } = $props();

	const prompts = $derived(promptsOf(listed));
	const mine = $derived(said?.which === 'prompt' ? said : null);
</script>

<section id="llm-prompts-panel" class="section-card">
	<div class="sc-header"><h2>Prompts</h2></div>
	<div class="sc-body">
		<Messages done={mine?.saved ? 'Saved.' : null} error={mine?.message ?? null} />

		<p class="config-hint">
			Configure prompt templates used by the application. Placeholders shown in each description are
			required for that template.
		</p>

		{#each prompts as p, i (i)}
			<div class="opts-group">
				<div class="opts-header spread">
					<span>{p.label}</span>
					<span class="badge {p.badge.tone}">{p.badge.text}</span>
				</div>
				<div class="opts-body">
					<p class="config-hint">{p.description}</p>
					<form
						class="stack-sm"
						method="post"
						action="?/prompt"
						use:enhance={stays(
							() =>
								({ update }) =>
									update({ reset: false })
						)}
					>
						<input type="hidden" name="prompt" value={p.id} />
						<label for="prompt-{p.id}">Template</label>
						<textarea
							id="prompt-{p.id}"
							class="mono"
							rows="6"
							name="value"
							readonly={p.managed}
							value={p.value}></textarea>
						{#if p.managed}
							<p class="hint">
								Set by the reading agent's published version: change it in the <a
									href={at('/agents/reader')}
								>
									Agent editor
								</a>.
							</p>
						{:else}
							<div class="row end">
								<button class="btn btn-sm btn-primary" type="submit">Save</button>
							</div>
						{/if}
					</form>
				</div>
			</div>
		{/each}
	</div>
</section>
