<!-- What the AI assistant answered for a step (_assist.html): why it did not, or each text it
     suggests with Apply (which puts it in the step's setting in the form, set here: Save keeps it),
     Apply all, the texts not suggested and why, and its call in Activity. -->
<script lang="ts">
	import { viewOf } from '#lib/agents/assist.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { at } from '#lib/paths.ts';
	import type { Assisted } from '#lib/server/agents.ts';

	let {
		answer,
		applied = {},
		allApplied = false,
		onapply = () => {},
		onapplyall = () => {}
	}: {
		answer: Assisted;
		/** The suggestions applied, by setting. */
		applied?: Record<string, boolean>;
		allApplied?: boolean;
		onapply?: (name: string, widget: string, value: unknown) => void;
		onapplyall?: () => void;
	} = $props();

	/** The view; an answer Python could not draw (fields that are no dict) cannot be read. */
	const view = $derived.by(() => {
		try {
			return { ok: true as const, view: viewOf(answer.suggestion, answer.titles, answer.widgets) };
		} catch {
			return { ok: false as const };
		}
	});
</script>

{#if answer.error}<p class="agent-assist-error">{answer.error}</p>{/if}
{#if !view.ok}
	<p class="agent-assist-error">The assistant's answer cannot be read.</p>
{:else if view.view}
	{@const v = view.view}
	{#if v.notes !== null}<p class="agent-assist-notes">{v.notes}</p>{/if}
	{#each v.suggestions as s, i (i)}
		<div class="agent-suggestion" data-field={s.name}>
			<div class="agent-suggestion-head">
				<span>{s.title}</span>
				<button
					class="btn btn-xs"
					type="button"
					hidden={applied[s.name]}
					onclick={() => onapply(s.name, s.widget, s.value)}
				>
					Apply
				</button>
				<span class="agent-applied" hidden={!applied[s.name]}>
					<Icon name="check" size={11} />Applied
				</span>
			</div>
			{#if s.list}
				<ul class="agent-suggestion-text">
					{#each s.list as [key, text], j (j)}<li><code>{key}</code>: {text}</li>{/each}
				</ul>
			{:else}
				<pre class="agent-suggestion-text">{s.text}</pre>
			{/if}
		</div>
	{/each}
	{#if v.all}
		<button class="btn btn-xs btn-quiet" type="button" disabled={allApplied} onclick={onapplyall}>
			<Icon name="check" size={12} />Apply all
		</button>
	{/if}
	{#each v.issues as issue, i (i)}<p class="agent-assist-error">{issue}</p>{/each}
	{#if v.none}<p class="agent-assist-notes">The assistant suggested no change.</p>{/if}
	<p class="agent-faint">
		{v.model} · <a href={at(v.run)}>this call in Activity</a>
	</p>
{/if}
