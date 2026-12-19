<!-- A document's last test reading (_test_result.html): what would have become of each entry, its
     turns, model, tokens and cost, and its run in Activity. Under way, it is asked for again
     (`test/result`) 4 s after each answer, as htmx's fragment asked for itself, until it is done or
     failed; an answer that would send the page elsewhere (signed out) ends the looks, and one that
     does not come or cannot be read leaves what is shown and is asked again. -->
<script lang="ts">
	import { resultOf, type TestLook, type TestView } from '#lib/agents/testing.ts';
	import type { Report } from '#lib/api/levels.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Notice from '#lib/components/broker/Notice.svelte';
	import FoundAgent from '#lib/components/levels/FoundAgent.svelte';
	import FoundRounds from '#lib/components/levels/FoundRounds.svelte';
	import { at } from '#lib/paths.ts';

	let { test = $bindable(), here }: { test: TestView; here: string } = $props();

	const result = $derived(resultOf(test));
	const x = $derived(result.reading);
	let ended = $state(false);
	let looks = $state(0);
	/** Looked at every this long while under way. */
	const AGAIN_MS = 4000;

	$effect(() => {
		void looks;
		if (!result.looks || ended) return;
		const { space, document } = test;
		let left = false;
		const again = setTimeout(async () => {
			const query = new URLSearchParams({ space, document });
			const answer = await fetch(`${here}/test/result?${query}`, {
				headers: { accept: 'application/json' },
				redirect: 'manual'
			}).catch(() => null);
			const body = answer?.ok ? ((await answer.json().catch(() => null)) as TestLook | null) : null;
			if (left) return;
			if (answer?.type === 'opaqueredirect') ended = true;
			else if (body && typeof body === 'object' && 'reading' in body)
				test = { ...test, reading: body.reading, error: body.error };
			looks += 1;
		}, AGAIN_MS);
		return () => {
			left = true;
			clearTimeout(again);
		};
	});
</script>

<div id="test-result" class="stack">
	{#if result.error}<Notice tone="bad">{result.error}</Notice>{/if}
	{#if !x}
		<p class="small muted">This document has not been tested yet.</p>
	{:else}
		{#if x.state === 'reading'}
			<p class="muted">Reading it with the dev version{x.soFar}…</p>
		{:else if x.state === 'failed'}
			<Notice tone="bad">{x.failed}</Notice>
		{:else}
			<p class="small">
				<strong>Tested</strong>
				{x.when}: nothing was saved and nothing put to anyone; this is what would have been.
			</p>
		{/if}
		{#if x.report && x.agent}
			<FoundAgent report={x.report as Report} tested />
		{:else if x.report}
			<FoundRounds report={x.report as Report} />
		{/if}
		{#if x.meta !== null}<p class="small muted">{x.meta}</p>{/if}
		<p class="small">
			<a href={at(x.run)}>
				<Icon name="activity" size={14} /> Every step of this test, in Activity
			</a>
		</p>
		{#if ended}<p class="small muted">No longer looked at: reload the page.</p>{/if}
	{/if}
</div>
