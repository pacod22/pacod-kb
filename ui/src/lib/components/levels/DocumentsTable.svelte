<!-- A space's documents: name, state, who added them and when. With `form`, those the person may
erase are chosen there (`chosen`), each by a box of that form. -->
<script lang="ts">
	import type { DocumentRow } from '#lib/api/levels.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import DocBadges from './DocBadges.svelte';

	let {
		docs,
		form = null,
		chosen = $bindable([])
	}: { docs: DocumentRow[]; form?: string | null; chosen?: string[] } = $props();

	const erasable = $derived(form ? docs.filter((d) => d.may_erase).map((d) => d.id) : []);
	const choosing = $derived(erasable.length > 0);
	const all = $derived(choosing && erasable.every((id) => chosen.includes(id)));
</script>

{#if docs.length === 0}
	<div class="empty">Nothing is here yet.</div>
{:else}
	<div class="table-shell">
		<table class="compact stack-table">
			<thead>
				<tr>
					{#if choosing}
						<th class="table-col-check">
							<input
								type="checkbox"
								title="All"
								aria-label="Choose all"
								checked={all}
								indeterminate={chosen.length > 0 && !all}
								onchange={(event) => {
									chosen = event.currentTarget.checked ? [...erasable] : [];
								}}
							/>
						</th>
					{/if}
					<th>Name</th>
					<th class="table-col-status">Status</th>
					<th>Added by</th>
					<th class="table-col-date">Added</th>
				</tr>
			</thead>
			<tbody>
				{#each docs as d (d.id)}
					<tr>
						{#if choosing}
							<td class="table-col-check" data-label="Choose">
								{#if d.may_erase}
									<input
										type="checkbox"
										name="document"
										value={d.id}
										{form}
										bind:group={chosen}
										aria-label="Choose {d.title}"
									/>
								{/if}
							</td>
						{/if}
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
