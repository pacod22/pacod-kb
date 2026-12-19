<!-- A document proposed, for who decides on it (sharing/proposed_document.html): what it is, a look
at it, and approving it, in place of one of its name when there is one. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ProposedDocument } from '#lib/api/levels.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import { stays } from '#lib/stays.ts';

	let { proposal: p }: { proposal: ProposedDocument } = $props();
</script>

<section class="section-card">
	<div class="sc-body">
		<dl class="facts">
			<dt>{p.document.web ? 'Web page' : 'File'}</dt>
			<dd><span class="break">{p.document.name}</span></dd>
		</dl>
		{#if !p.stale}
			<div>
				<a
					class="btn btn-sm"
					href={at(`/spaces/proposals/${p.id}/files/${p.document.id}`)}
					data-sveltekit-reload
				>
					<Icon name="download" size={14} /> Look at it
				</a>
			</div>
		{/if}
	</div>
</section>

{#if p.stale}
	<div class="notice warn" role="status">
		<Icon name="triangle-alert" />
		<div class="notice-text">
			<p>
				It was changed after it was proposed. {p.made_by.name || 'Whoever proposed it'} has to propose
				it again.
			</p>
		</div>
	</div>
{:else}
	<form method="post" action="?/approve" class="stack" use:enhance={stays()}>
		<input type="hidden" name="revision" value={p.revision} />
		{#if p.copied}
			<p class="config-hint">It is there already: this one takes its place.</p>
		{:else if p.taken}
			<label class="check">
				<input type="checkbox" name="replace" value="1" /> Another document of this name is there. Put
				this one in its place.
			</label>
		{/if}
		<div>
			<button class="btn btn-primary" type="submit"><Icon name="check" size={14} /> Approve</button>
		</div>
	</form>
{/if}
