<!-- Bars for what takes several days, else the entries month by month
     (web/templates/entries/_timeline.html). -->
<script lang="ts">
	import type { EntryField, EntryRow } from '#lib/api/levels.ts';
	import { iso, said, type Bars, type Dated } from '#lib/entries/days.ts';
	import { holds } from '#lib/entries/fields.ts';
	import { at } from '#lib/paths.ts';
	import Held from './Held.svelte';

	let {
		bars,
		months,
		undated,
		columns,
		tagLink
	}: {
		bars: Bars<EntryRow> | null;
		months: [string, Dated<EntryRow>[]][];
		undated: EntryRow[];
		columns: EntryField[];
		tagLink: (key: string, tag: string) => string;
	} = $props();
	const shown = $derived(columns.filter((f) => f.kind !== 'date'));
</script>

{#if bars}
	<div class="bars">
		<div class="bars-scale" aria-hidden="true">
			{#each bars.ticks as [label, left] (left)}<span style:left="{left}%">{label}</span>{/each}
		</div>
		<ol class="list-plain">
			{#each bars.rows as b (b.entry.id)}
				<li class="bars-row">
					<a
						class="bars-name truncate"
						href={at(`/spaces/entries/${b.entry.id}`)}
						title={b.entry.title}
					>
						{b.entry.title}
					</a>
					<span class="bars-track">
						{#each bars.ticks as [, left] (left)}<span class="bars-line" style:left="{left}%"
							></span>{/each}
						{#if bars.today !== null}<span class="bars-line today" style:left="{bars.today}%"
							></span>{/if}
						<span
							class="bars-bar"
							style:left="{b.left}%"
							style:width="{b.width}%"
							title="{b.entry.title}: {said(b.first, b.last)}"
						></span>
					</span>
					<span class="bars-days small muted nowrap">{said(b.first, b.last)}</span>
				</li>
			{/each}
		</ol>
	</div>
{/if}
{#each months as [name, inside] (name)}
	<section class="section-card">
		<div class="sc-header"><h2>{name}</h2></div>
		<div class="sc-body">
			<ol class="list-plain chronology">
				{#each inside as [e, first, last] (e.id)}
					<li>
						<time class="small muted nowrap" datetime={iso(first)}>{said(first, last)}</time>
						<div class="entry-card">
							<a class="strong break" href={at(`/spaces/entries/${e.id}`)}>{e.title}</a>
							{#each shown as f (f.key)}
								{#if holds(f, e)}
									<div class="small row tight">
										<span class="muted">{f.label}:</span>
										<Held field={f} entry={e} short {tagLink} />
									</div>
								{/if}
							{/each}
						</div>
					</li>
				{/each}
			</ol>
		</div>
	</section>
{/each}
{#if undated.length}
	<section class="section-card">
		<div class="sc-header"><h2>Without a date</h2></div>
		<div class="sc-body">
			<span class="row tight">
				{#each undated as e (e.id)}<a class="chip" href={at(`/spaces/entries/${e.id}`)}>
						<span class="break">{e.title}</span>
					</a>{/each}
			</span>
		</div>
	</section>
{/if}
