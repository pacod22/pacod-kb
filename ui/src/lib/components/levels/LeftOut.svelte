<!-- What of a file's rows, or of its entries, is left out, and why (the imports' what_is_left_out).
     `titleLabel`: a table's rows, by their line; else a space's file's entries, by their type. -->
<script lang="ts">
	import type { LeftOut } from '#lib/levels/taken.ts';

	let {
		said,
		rows,
		more = 0,
		titleLabel = null
	}: { said: string; rows: LeftOut[]; more?: number; titleLabel?: string | null } = $props();
</script>

<section class="section-card">
	<div class="sc-header"><h2>{said}</h2></div>
	<div class="table-wrap">
		<table class="compact stack-table">
			<thead>
				<tr>
					{#if titleLabel !== null}
						<th class="num">Line</th>
						<th>{titleLabel}</th>
					{:else}
						<th>Entry</th>
						<th>Type</th>
					{/if}
					<th>What</th>
					<th>Why</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as x, n (n)}
					<tr>
						{#if titleLabel !== null}
							<td data-label="Line" class="num">{x.line}</td>
							<td data-label={titleLabel} class="break">{x.title || '—'}</td>
						{:else}
							<td data-label="Entry" class="break">{x.title || '—'}</td>
							<td data-label="Type">{x.type || '—'}</td>
						{/if}
						<td data-label="What">
							{#if x.all}<span class="badge bad">all of it</span>{:else}{x.what.join(', ')}{/if}
						</td>
						<td data-label="Why" class="break">
							{#each x.why as why, m (m)}<div>{why}</div>{/each}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#if more > 0}
		<div class="sc-body"><p class="small muted">And {more} more.</p></div>
	{/if}
</section>
