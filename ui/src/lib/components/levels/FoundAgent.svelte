<!-- The report of the reader as an agent (kb_api/extracting.py report()): on a document's page,
     and in the Agent editor's Test tab. A test saved nothing and put nothing to anyone: it says
     what would have been. -->
<script lang="ts">
	import type { Report } from '#lib/api/levels.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';

	let {
		report: r,
		tested = false,
		open = 0
	}: {
		report: Report;
		/** Shown where a test is the point (the Test tab): no word that it is one. */
		tested?: boolean;
		/** Of what it left to a person, how much still waits (the document's page). */
		open?: number;
	} = $props();

	const BECAME: Record<string, string> = {
		made: 'made',
		completed: 'there already; given what it lacked',
		same: 'there already; nothing to add',
		linked: 'in a space above: linked to, left as it is',
		waiting: 'waits for a decision',
		not_saved: 'not saved',
		reported: 'not saved: too unsure',
		unknown: 'no such type here'
	};
	const WOULD_BECOME: Record<string, string> = {
		made: 'would be made',
		completed: 'there already; would be given what it lacks',
		same: 'there already; nothing to add',
		linked: 'in a space above: would be linked to, left as it is',
		waiting: 'would wait for a decision',
		not_saved: 'would not be saved',
		reported: 'would not be saved: too unsure',
		unknown: 'no such type here'
	};
	const LINKED: Record<string, string> = {
		linked: 'linked',
		there: 'linked already',
		waiting: 'waits for a decision',
		not_saved: 'not linked',
		reported: 'not linked: too unsure'
	};
	const WOULD_LINK: Record<string, string> = {
		linked: 'would be linked',
		there: 'linked already',
		waiting: 'would wait for a decision',
		not_saved: 'would not be linked',
		reported: 'would not be linked: too unsure'
	};
	const STOPPED: Record<string, string> = {
		turns: 'The reader used all the turns its budget allows.',
		cost: 'The reader spent what its budget allows.',
		length: 'The conversation grew too long to go on.',
		words: 'The reader stopped without finishing.',
		error: 'A turn of the reader failed.'
	};

	const became = $derived(r.test ? WOULD_BECOME : BECAME);
	const linked = $derived(r.test ? WOULD_LINK : LINKED);
	const waits = $derived(r.test ? 'would wait' : 'waits');
	const n = $derived(r.suggestions ?? 0);
</script>

{#if r.test && !tested}
	<p class="small muted">
		A test: nothing was saved, and nothing was put to anyone. This is what would have been.
	</p>
{/if}
{#if r.summary}<p>{r.summary}</p>{/if}
{#if r.stopped}
	<div class="notice warn" role="status">
		<Icon name="triangle-alert" />
		<div class="notice-text">
			<span>
				{STOPPED[r.stopped] ?? r.stopped}{r.stopped === 'error' && r.error ? ` ${r.error}` : ''} What
				passed the checks {r.test ? 'would have been' : 'was'} saved.
			</span>
		</div>
	</div>
{/if}
{#if r.plan}
	<details class="small">
		<summary>How the reader went about it</summary>
		<p>{r.plan}</p>
	</details>
{/if}
{#if r.entries?.length}
	<div class="table-shell">
		<table class="compact stack-table">
			<thead><tr><th>Entry</th><th>Type</th><th>What became of it</th><th>Notes</th></tr></thead>
			<tbody>
				{#each r.entries as e, i (i)}
					<tr>
						<td data-label="Entry" class="break">
							{#if e.entry}<a href={at(`/spaces/entries/${e.entry.id}`)}>{e.entry.title}</a>
							{:else}{e.title || '(no title)'}{/if}
						</td>
						<td data-label="Type">{e.type_name}</td>
						<td data-label="What became of it">
							{became[e.what] ?? e.what}{e.what === 'linked' && e.where ? ` (${e.where})` : ''}
						</td>
						<td data-label="Notes" class="small">
							{#each Object.entries(e.suggested ?? {}) as [label, value] (label)}
								<div><strong>{label}</strong>: “{value}” {waits} for a decision</div>
							{/each}
							{#each Object.entries(e.left_out ?? {}) as [label, why] (label)}
								<div><strong>{label}</strong> left out: {why}</div>
							{/each}
							{#if e.note}<div>{e.note}</div>{/if}
							{#if e.why}
								<div class="muted">{Math.round((e.confidence ?? 0) * 100)}% sure: {e.why}</div>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else}
	<p class="muted">Nothing in it was found for this space’s types.</p>
{/if}
{#if r.links?.length}
	<div>
		<p class="small"><strong>Relations</strong></p>
		<ul class="small list-plain stack-xs">
			{#each r.links as l, i (i)}
				<li>
					{l.source} › <strong>{l.field_label}</strong> → {l.target}: {linked[l.what] ??
						l.what}{l.note ? ` (${l.note})` : ''}
				</li>
			{/each}
		</ul>
	</div>
{/if}
{#if n}
	<p class="small">
		{n} decision{n !== 1 ? 's' : ''}
		{#if r.test}would be left to a person.{:else}{n !== 1 ? 'were' : 'was'} left to a person{#if open}:
				{open} still wait{open === 1 ? 's' : ''}, see Waiting for you{:else}; none waits any more{/if}.{/if}
	</p>
{/if}
{#if r.issues?.length}
	<div>
		<p class="small"><strong>The second opinion found</strong></p>
		<ul class="small list-plain stack-xs">
			{#each r.issues as issue, i (i)}
				<li>
					{#if issue.entry}“{issue.entry}”{issue.field ? `, ${issue.field}` : ''}:
					{/if}{issue.detail}
				</li>
			{/each}
		</ul>
	</div>
{/if}
