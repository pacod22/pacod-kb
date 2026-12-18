<!-- A run's step (activity/run.html): its line, and its whole texts once it is first opened, asked
     of `runs/[run_id]/steps/[step_id]` (JSON). A redirect is not followed (`manual`): it means the
     person may no longer look, and following it would start a sign-in. Python's htmx showed nothing
     when the step could not be read; this says so. -->
<script lang="ts">
	import Messages from '#lib/components/Messages.svelte';
	import type { StepLine, StepTexts as Texts } from '#lib/activity/activity.ts';
	import { at } from '#lib/paths.ts';
	import StepTexts from './StepTexts.svelte';

	let { path, step }: { path: string; step: StepLine } = $props();

	let texts: Texts | null = $state(null);
	let trouble: string | null = $state(null);
	let asked = false;

	async function opened(event: Event & { currentTarget: HTMLDetailsElement }) {
		if (!event.currentTarget.open || asked) return;
		asked = true;
		const answer = await fetch(at(`${path}/steps/${encodeURIComponent(step.id)}`), {
			headers: { accept: 'application/json' },
			redirect: 'manual'
		}).catch(() => null);
		const body = answer?.ok ? await answer.json().catch(() => null) : null;
		if (body) texts = body;
		else
			trouble =
				answer?.status === 404
					? 'There is no such step: it may have been deleted.'
					: 'The step cannot be read just now: close it and open it again.';
		if (!body) asked = false;
	}
</script>

<details class="history" ontoggle={opened}>
	<summary class="spread">
		<span class="row nowrap grow">
			<span class="muted xs">{step.seq}</span>
			<span class="fmt-badge">{step.kind}</span>
			<strong class="truncate">{step.name}</strong>
			{#if step.model !== null}<code class="small truncate hide-narrow">{step.model}</code>{/if}
		</span>
		<span class="row nowrap">
			{#if step.tokens !== null}<span class="small muted hide-narrow">{step.tokens}</span>{/if}
			{#if step.cost !== null}<span class="small muted hide-narrow">{step.cost}</span>{/if}
			<span class="small muted">{step.time}</span>
			<span class="meter w-sm {step.meter}" aria-hidden="true">
				<span style="margin-left: {step.bar.left}%; width: {step.bar.width}%"></span>
			</span>
			{#if step.erased}<span class="badge neutral">erased</span>{/if}
			<span class="badge {step.tone}">{step.status}</span>
		</span>
	</summary>
	{#if step.preview !== null}
		<p class="small muted break">{step.preview}</p>
	{/if}
	<div class="history-body">
		{#if texts}
			<StepTexts {texts} />
		{:else if trouble}
			<Messages error={trouble} />
		{/if}
	</div>
</details>
