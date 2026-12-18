<!-- One AI call (pipeline/_ai_interaction_detail.html): its facts, the run it was made in, and what
     it was sent and answered. Drawn in the calls' dialog (with Close) or as its own page (with the
     way back). A call made for a space shows no texts: they are Activity's. -->
<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { at } from '#lib/paths.ts';
	import { callOf } from '#lib/pipeline/ai.ts';
	import * as py from '#lib/python.ts';

	interface Props {
		call: unknown;
		/** In the dialog: what Close does. */
		onclose?: () => void;
	}

	let { call, onclose }: Props = $props();
	const x = $derived(callOf(call));
</script>

<div class="dialog-head">
	<h2 id="aiInteractionModalTitle" class="row">
		<span class="truncate">Interaction #{x.id}</span>
		{#if x.ok}<span class="badge good">ok</span>{:else}<span class="badge bad">error</span>{/if}
	</h2>
	{#if onclose}
		<button type="button" class="btn btn-quiet" onclick={onclose}>Close</button>
	{:else}
		<a class="btn btn-quiet" href={at('/pipeline/ai-interactions')}>All calls</a>
	{/if}
</div>
<div class="dialog-body">
	<dl class="facts">
		{#each x.facts as [label, value, kind] (label)}
			<dt>{label}</dt>
			<dd>
				{#if kind === 'code'}<code class="break">{value}</code>{:else if kind === 'small'}<code
						class="small break"
					>
						{value}
					</code>{:else}{value}{/if}
			</dd>
		{/each}
	</dl>

	<p class="small">
		<a href={at(`/activity/of-call/${py.quote(x.id, '')}`)}>
			<Icon name="activity" size={14} /> The run it was made in, in Activity
		</a>
	</p>
	{#if x.level}
		<div class="notice info" role="status">
			<Icon name="info" />
			<div class="notice-text">
				A call made for a space: what it was sent and answered is shown in Activity, with the run it
				was made in.
			</div>
		</div>
	{/if}

	{#if x.error !== null}
		<section class="stack-xs">
			<h3 class="caption text-danger">Error</h3>
			<pre class="doc-body-pre">{x.error}</pre>
		</section>
	{/if}

	{#each x.texts as [label, text] (label)}
		<section class="stack-xs">
			<h3 class="caption">{label}</h3>
			<pre class="doc-body-pre">{text}</pre>
		</section>
	{/each}
</div>
{#if onclose}
	<div class="dialog-foot">
		<button type="button" class="btn btn-sm" onclick={onclose}>Close</button>
	</div>
{/if}
