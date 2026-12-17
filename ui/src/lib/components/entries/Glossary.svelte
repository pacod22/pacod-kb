<!-- The entries by their first letter (web/templates/entries/_glossary.html). -->
<script lang="ts">
	import type { EntryField, EntryRow } from '#lib/api/levels.ts';
	import { holds } from '#lib/entries/fields.ts';
	import { at } from '#lib/paths.ts';
	import Held from './Held.svelte';

	let {
		letters,
		text,
		columns,
		tagLink
	}: {
		letters: [string, EntryRow[]][];
		/** The field that says what an entry is. */
		text: EntryField | null;
		columns: EntryField[];
		tagLink: (key: string, tag: string) => string;
	} = $props();
	const others = $derived(columns.filter((f) => !text || f.key !== text.key));
</script>

{#if letters.length > 1}
	<nav class="row tight" aria-label="Letters">
		{#each letters as [letter], i (letter)}<a class="chip" href="#letter-{i + 1}">
				{letter}
			</a>{/each}
	</nav>
{/if}
{#each letters as [letter, inside], i (letter)}
	<section class="section-card" id="letter-{i + 1}">
		<div class="sc-header"><h2>{letter}</h2></div>
		<div class="sc-body">
			<dl class="glossary">
				{#each inside as e (e.id)}
					<dt><a class="strong break" href={at(`/spaces/entries/${e.id}`)}>{e.title}</a></dt>
					<dd>
						{#if text && Object.hasOwn(e.values, text.key)}<div class="pre-wrap break clamp">
								{String(e.values[text.key])}
							</div>{/if}
						{#each others as f (f.key)}
							{#if holds(f, e)}
								<div class="small row tight">
									<span class="muted">{f.label}:</span>
									<Held field={f} entry={e} short {tagLink} />
								</div>
							{/if}
						{/each}
					</dd>
				{/each}
			</dl>
		</div>
	</section>
{/each}
