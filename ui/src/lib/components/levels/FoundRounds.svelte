<!-- The report of the fixed reader, which read in rounds: readings made before the reader became
     an agent. -->
<script lang="ts">
	import type { Report } from '#lib/api/levels.ts';
	import { at } from '#lib/paths.ts';

	let { report: r }: { report: Report } = $props();

	const BECAME: Record<string, string> = {
		add: 'made',
		fill: 'there already; empty fields filled in',
		same: 'there already; nothing to add',
		wrong: 'not saved',
		unknown: 'no such type here'
	};
</script>

{#if r.summary}<p>{r.summary}</p>{/if}
{#if r.routed}
	{#if r.routed.by === 'model'}
		<div>
			<p class="small"><strong>Read for</strong>{r.routed.widened ? ', at first' : ''}:</p>
			<ul class="small list-plain stack-xs">
				{#each r.routed.types as t, i (i)}
					<li><strong>{t.name}</strong>{t.why ? `: ${t.why}` : ''}</li>
				{/each}
			</ul>
			{#if r.routed.widened}
				<p class="small muted">
					The check found something of another type, so the next round read for every type.
				</p>
			{/if}
		</div>
	{:else}
		<p class="small muted">
			The types it holds could not be picked first, so it was read for every type.
		</p>
	{/if}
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
						<td data-label="What became of it">{BECAME[e.what] ?? e.what}</td>
						<td data-label="Notes" class="small">
							{#each Object.entries(e.left_out ?? {}) as [label, why] (label)}
								<div><strong>{label}</strong> left out: {why}</div>
							{/each}
							{#each Object.entries(e.doubts ?? {}) as [label, why] (label)}
								<div><strong>{label}</strong> not verified: {why}</div>
							{/each}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else}
	<p class="muted">Nothing in it matched one of this space’s types.</p>
{/if}
{#if r.missing?.length}
	<div>
		<p class="small"><strong>The check found more it holds, not saved:</strong></p>
		<ul class="small list-plain stack-xs">
			{#each r.missing as m, i (i)}<li>{m}</li>{/each}
		</ul>
	</div>
{/if}
{#if r.truncated}<p class="small muted">The file is long: only its beginning was read.</p>{/if}
{#if r.review_error}
	<p class="small muted">The second look at the entries could not be had: {r.review_error}</p>
{/if}
