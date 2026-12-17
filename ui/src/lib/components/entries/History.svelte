<!-- Who changed what, asked for the first time it is opened (web/templates/entries/_history.html).
     `summary`: the line it is folded into. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { EntryVersion } from '#lib/api/levels.ts';
	import { truncate } from '#lib/entries/fields.ts';

	let { url, summary }: { url: string; summary: Snippet } = $props();
	let versions = $state<EntryVersion[] | null>(null);
	let failed = $state(false);

	async function opened(event: Event) {
		if (!(event.currentTarget as HTMLDetailsElement).open || versions) return;
		failed = false;
		try {
			const answer = await fetch(url);
			if (!answer.ok) throw new Error(String(answer.status));
			versions = await answer.json();
		} catch {
			failed = true;
		}
	}
</script>

<details class="history" ontoggle={opened}>
	<summary class="small muted">{@render summary()}</summary>
	<div class="history-body">
		{#if versions}
			<div class="table-shell">
				<table class="compact stack-table">
					<thead><tr><th>When</th><th>Who</th><th>What</th></tr></thead>
					<tbody>
						{#each versions as v (v.version)}
							<tr>
								<td data-label="When" class="muted nowrap">
									{v.at.slice(0, 16).replace('T', ' ')} UTC
								</td>
								<td data-label="Who">{v.by.name || '—'}</td>
								<td data-label="What">
									{#each v.changes as c, i (i)}
										<div class="small break">
											<span class="muted">{c.field}:</span>
											{#if c.before}<del>{truncate(c.before, 200)}</del>{/if}
											{#if c.after}<ins>{truncate(c.after, 200)}</ins>{/if}
										</div>
									{:else}
										<span class="small muted">{v.version === 1 ? 'Added' : '—'}</span>
									{/each}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else if failed}
			<p class="small text-danger">That did not work. Close it and open it again in a moment.</p>
		{/if}
	</div>
</details>
