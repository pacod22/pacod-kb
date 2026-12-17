<script lang="ts">
	import { page } from '$app/state';
	import Messages from '#lib/components/Messages.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const place = $derived(data.place);
</script>

<svelte:head>
	<title>Who left {place.title} · pacod-kb</title>
</svelte:head>

<SpaceHeading {place} current="leavers" />
<Messages done={doneText(page.url)} />

<p class="config-hint">
	Their private spaces are locked, and erased for good on the day shown. Until then you can copy
	things out of them, but for what is in fields that only they saw. The log keeps who looked and
	what was copied.
</p>

{#if data.leavers.length}
	<div class="table-shell">
		<table class="compact stack-table">
			<thead>
				<tr>
					<th>Who</th>
					<th>What is there</th>
					<th class="table-col-date">Left</th>
					<th class="table-col-date">Erased on</th>
				</tr>
			</thead>
			<tbody>
				{#each data.leavers as x (x.id)}
					<tr>
						<td data-label="Who">
							<a class="strong break" href={at(`/spaces/leavers/${x.id}`)}>
								{x.person.name || 'Someone'}
							</a>
						</td>
						<td data-label="What is there" class="muted">
							{x.entries}
							{x.entries === 1 ? 'entry' : 'entries'}, {x.documents}
							{x.documents === 1 ? 'document' : 'documents'}
						</td>
						<td data-label="Left" class="muted nowrap">{(x.locked_at ?? '').slice(0, 10)}</td>
						<td data-label="Erased on" class="nowrap">{(x.erase_after ?? '').slice(0, 10)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else}
	<div class="empty">Nobody has left anything behind.</div>
{/if}
