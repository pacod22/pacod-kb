<!-- The spaces' documents on Documents (pipeline/_space_rows.html), as kb-api showed them to the
     person: a document they may not open (another's private space, to an administrator) by its
     name only, and no link. `shared`: the table has the shared documents' columns too.
     `choosing`: it has the Select column; a row the person may erase has a box of the page's form
     (`chosen`), its value the space and the document (`spc_…/doc_…`). -->
<script lang="ts">
	import type { PlacedDocument } from '#lib/api/levels.ts';
	import { truncate } from '#lib/entries/fields.ts';
	import { at } from '#lib/paths.ts';
	import { whereText } from '#lib/pipeline/documents.ts';
	import { head } from '#lib/python.ts';
	import DocBadges from '../levels/DocBadges.svelte';
	import KindIcon from '../levels/KindIcon.svelte';

	let {
		rows,
		shared,
		choosing = shared
	}: { rows: PlacedDocument[]; shared: boolean; choosing?: boolean } = $props();
</script>

<tbody id="space-docs">
	{#each rows as d (d.id)}
		{@const href = at(`/spaces/documents/${d.id}`)}
		<tr
			class="doc-row"
			class:table-click-row={d.may_read}
			data-href={d.may_read ? href : undefined}
			tabindex={d.may_read ? 0 : undefined}
			role={d.may_read ? 'link' : undefined}
			aria-label={d.may_read ? `Open document ${d.title}` : undefined}
		>
			{#if choosing}
				<td class="table-col-check" data-label="Select">
					{#if d.may_erase}
						<input
							type="checkbox"
							class="doc-check"
							name="space_docs"
							form="chosen"
							value="{d.where.id}/{d.id}"
							aria-label="Select {d.title}"
						/>
					{/if}
				</td>
			{/if}
			{#if shared}
				<td data-label="Doc ID" class="muted">—</td>
			{/if}
			<td data-label="Title">
				<span class="strong break">{truncate(d.title, 70)}</span>
				{#if d.title !== d.name || d.path}
					<div class="small muted break">{d.path ? `${d.path}/` : ''}{d.name}</div>
				{/if}
				{#if d.error}<div class="small text-danger break">{d.error}</div>{/if}
			</td>
			<td data-label="Where" class="small">
				<span class="row tight"><KindIcon kind={d.where.kind} /> {whereText(d.where)}</span>
			</td>
			{#if shared}
				<td data-label="Type"><span class="fmt-badge">{d.web ? 'web page' : 'file'}</span></td>
				<td data-label="Lang" class="muted">—</td>
				<td data-label="Chunks" class="num muted">—</td>
			{/if}
			<td data-label="Status"><DocBadges status={d.status} read={d.read_for_entries} /></td>
			<td data-label="Ingested" class="muted nowrap">{head(d.added_at, 10)}</td>
			<td data-label="Actions">
				{#if d.may_read}
					<div class="row tight end nowrap"><a {href} class="btn btn-xs">View</a></div>
				{/if}
			</td>
		</tr>
	{/each}
</tbody>
