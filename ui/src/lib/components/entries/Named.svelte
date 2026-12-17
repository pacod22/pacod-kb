<!-- Another entry, named; with its space's name when that is not `here`, the page's. -->
<script lang="ts">
	import type { EntryBrief } from '#lib/api/levels.ts';
	import { at } from '#lib/paths.ts';
	import TypeIcon from '../levels/TypeIcon.svelte';

	let {
		entry,
		names = {},
		here = ''
	}: { entry: EntryBrief; names?: Record<string, string>; here?: string } = $props();
</script>

<a class="chip" href={at(`/spaces/entries/${entry.id}`)}>
	<TypeIcon name={entry.type.icon} size={14} /> <span class="break">{entry.title}</span>
	{#if entry.space !== here && names[entry.space]}<span class="muted small">
			{names[entry.space]}
		</span>{/if}
</a>
