<!-- The files that go along, each to be left out (sharing/_macros.html files). `href`: where one
can be looked at; `leaveOut`: those not ticked. One that changed since it was proposed does not
come along. -->
<script lang="ts">
	import Icon from '../Icon.svelte';

	let {
		found,
		href,
		download = false,
		leaveOut = []
	}: {
		found: { id: string; name: string; stale?: boolean }[];
		href: (id: string) => string;
		/** Whether `href` is a download rather than a page. */
		download?: boolean;
		leaveOut?: string[];
	} = $props();
</script>

<ul class="list-plain stack-xs">
	{#each found as d (d.id)}
		<li class="row tight">
			{#if d.stale}
				<Icon name="paperclip" size={14} /> <span class="break muted">{d.name}</span>
				<span class="small muted">changed since it was proposed, so it does not come along</span>
			{:else}
				<input type="hidden" name="files_shown" value={d.id} />
				<label class="check">
					<input type="checkbox" name="file" value={d.id} checked={!leaveOut.includes(d.id)} />
					<span class="break">{d.name}</span>
				</label>
				<a
					class="small nowrap"
					href={href(d.id)}
					aria-label="Look at {d.name}"
					data-sveltekit-reload={download ? '' : undefined}
				>
					look at it
				</a>
			{/if}
		</li>
	{/each}
</ul>
