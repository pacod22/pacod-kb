<!-- A space's documents: name, state, who added them and when. -->
<script lang="ts">
	import type { DocumentRow } from '#lib/api/levels.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import DocBadges from './DocBadges.svelte';

	let { docs }: { docs: DocumentRow[] } = $props();
</script>

{#if docs.length === 0}
	<div class="empty">Nothing is here yet.</div>
{:else}
	<div class="table-shell">
		<table class="compact stack-table">
			<thead>
				<tr>
					<th>Name</th>
					<th class="table-col-status">Status</th>
					<th>Added by</th>
					<th class="table-col-date">Added</th>
				</tr>
			</thead>
			<tbody>
				{#each docs as d (d.id)}
					<tr>
						<td data-label="Name">
							<span class="row tight">
								<Icon name={d.web ? 'globe' : 'file-text'} size={14} />
								<a class="strong break" href={at(`/spaces/documents/${d.id}`)}>{d.title}</a>
							</span>
							{#if d.title !== d.name || d.path}
								<div class="small muted break">{d.path ? `${d.path}/` : ''}{d.name}</div>
							{/if}
							{#if d.vectors === false}<div class="small muted">Keyword search only</div>{/if}
							{#if d.error}<div class="small text-danger break">{d.error}</div>{/if}
						</td>
						<td data-label="Status"><DocBadges status={d.status} read={d.read_for_entries} /></td>
						<td data-label="Added by" class="muted">{d.added_by.name || '—'}</td>
						<td data-label="Added" class="muted nowrap">{d.added_at.slice(0, 10)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
