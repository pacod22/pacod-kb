<!-- What an entry has in a field, the entries it leads to included; nothing when it has nothing
     there (see holds()). In lists (`short`), three of those it leads to at most. -->
<script lang="ts">
	import type { EntryBrief, EntryField } from '#lib/api/levels.ts';
	import Named from './Named.svelte';
	import Value from './Value.svelte';

	let {
		field,
		entry,
		names = {},
		here = '',
		short = false,
		tagLink
	}: {
		field: EntryField;
		entry: { values: Record<string, unknown>; links: Record<string, EntryBrief[]> };
		names?: Record<string, string>;
		here?: string;
		short?: boolean;
		tagLink?: (key: string, tag: string) => string;
	} = $props();

	const linked = $derived(field.kind === 'link' ? (entry.links[field.key] ?? []) : []);
	const shown = $derived(short ? linked.slice(0, 3) : linked);
</script>

{#if field.kind === 'link'}
	{#if linked.length}<span class="row tight">
			{#each shown as x (x.id)}<Named
					entry={x}
					{names}
					{here}
				/>{/each}{#if short && linked.length > 3}<span class="muted small">
					+{linked.length - 3}
				</span>{/if}
		</span>{/if}
{:else if Object.hasOwn(entry.values, field.key)}
	<Value {field} value={entry.values[field.key]} {short} {tagLink} />
{/if}
