<!-- What a reading found and left to a person: each with its quote, how sure the reader was and
     why, to accept or decline. Nothing of it is saved before. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { EntryBrief, Suggestion } from '#lib/api/levels.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import { stays } from '#lib/stays.ts';

	let { waiting }: { waiting: Suggestion[] } = $props();
</script>

{#snippet to(e: EntryBrief | null | undefined)}
	{#if e}<a href={at(`/spaces/entries/${e.id}`)}>{e.title}</a>{/if}
{/snippet}

<section class="section-card" id="waiting">
	<div class="sc-header">
		<h2>Waiting for you</h2>
		<span class="small muted">{waiting.length}</span>
	</div>
	<div class="sc-body stack">
		<p class="small muted">
			What the reader found but was not sure enough of, and what differs from an entry there
			already. Nothing of it is saved until it is accepted.
		</p>
		<ul class="list-plain stack">
			{#each waiting as s (s.id)}
				<li class="stack-xs">
					<div>
						{#if s.kind === 'value'}
							{@render to(s.entry)}, <strong>{s.field}</strong>: “{s.value}”{s.before
								? ` in place of “${s.before}”`
								: ''}
						{:else if s.kind === 'relation'}
							{@render to(s.entry)} › <strong>{s.field}</strong> → {@render to(s.to)}
						{:else if s.kind === 'same_as'}
							Is <strong>{s.title}</strong> ({s.type_name}) the same as {@render to(s.entry)}?
						{:else}
							A new {s.type_name}: <strong>{s.title}</strong>
						{/if}
					</div>
					{#if (s.kind === 'entry' || s.kind === 'same_as') && (Object.keys(s.values ?? {}).length || s.links)}
						{@const values = Object.entries(s.values ?? {})}
						<div class="small">
							{#each values as [label, value], i (label)}<span class="nowrap">
									<strong>{label}</strong>: {value}
								</span>{i < values.length - 1 ? '; ' : ''}{/each}{#if s.links}{values.length
									? '; '
									: ''}{s.links} link{s.links !== 1 ? 's' : ''}{/if}
						</div>
					{/if}
					{#if s.quote}<blockquote class="small">“{s.quote}”</blockquote>{/if}
					<p class="small muted">
						{Math.round(s.confidence * 100)}% sure{s.why ? `: ${s.why}` : ''}
					</p>
					{#if s.may_decide}
						<div class="row tight">
							<form method="post" action="?/decide" use:enhance={stays()}>
								<input type="hidden" name="suggestion" value={s.id} />
								<button class="btn btn-sm" type="submit" name="decision" value="accept">
									<Icon name="check" size={14} />
									{s.kind === 'same_as' ? 'The same' : 'Accept'}
								</button>
							</form>
							<form method="post" action="?/decide" use:enhance={stays()}>
								<input type="hidden" name="suggestion" value={s.id} />
								<button class="btn btn-sm btn-quiet" type="submit" name="decision" value="decline">
									<Icon name="x" size={14} />
									{s.kind === 'same_as' ? 'Not the same: make a new one' : 'Decline'}
								</button>
							</form>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</div>
</section>
