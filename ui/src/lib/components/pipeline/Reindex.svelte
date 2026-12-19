<!-- A shared document's Re-index button on Documents' rows, and what it started, beside it: each
     row its own, as the Python UI's `#ri-N`. `action`: the form's address (the list's tab kept);
     `outcome`: the page's form answer for this document, without scripts. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import type { Outcome } from '#lib/pipeline/dashboard.ts';
	import { startsJob, type Running } from '#lib/pipeline/started.ts';
	import JobStatus from './JobStatus.svelte';
	import { stays } from '#lib/stays.ts';

	let {
		doc,
		action,
		outcome = null
	}: { doc: string; action: string; outcome?: Outcome | null } = $props();

	const running: Running = $state({ busy: null, started: null });
	const result = $derived(running.started ?? outcome);
</script>

<form method="post" {action} use:enhance={stays(startsJob(running, 'reindex'))}>
	<input type="hidden" name="doc_id" value={doc} />
	<button type="submit" class="btn btn-xs" title="Re-index" aria-label="Re-index">
		<Icon name="refresh-cw" size={12} />
		{#if running.busy}<span class="spinner" aria-hidden="true"></span>{/if}
	</button>
</form>
<span>
	{#if result?.job}
		{#key result.job}<JobStatus id={result.job} job={null} />{/key}
	{:else if result}
		<Messages error={result.message ?? null} />
	{/if}
</span>
