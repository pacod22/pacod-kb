<!-- A job's status (pipeline/job_status.html): its badge, progress, and the error or what it left.
     Until the job is over it is looked at again every 2 s, through `jobs/[job_id]/+server.ts`, as
     the Python UI's fragment polled itself (what each look found: `looked`); a look sent elsewhere
     (signed out) ends them. `job`: the job as the page's load found it, or null
     when a page has only just started it (a pending badge until the first look). Give a page a new
     component for another job ({#key}): what it looked at is kept in its own state. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { Job } from '#lib/api/pipeline.ts';
	import Messages from '#lib/components/Messages.svelte';
	import { at } from '#lib/paths.ts';
	import { looked, over, statusOf } from '#lib/pipeline/jobs.ts';

	let { id, job: first = null }: { id: string; job?: Job | null } = $props();

	let job: Job | null = $state(untrack(() => first));
	let gone = $state(false);
	let ended = $state(false);
	let looks = $state(0);

	const status = $derived(job ? statusOf(job) : null);

	$effect(() => {
		void looks;
		if (gone || ended || (job && over(job))) return;
		let left = false;
		const again = setTimeout(async () => {
			// A redirect is not followed (`manual`): it means the person may no longer look.
			const answer = await fetch(at(`/pipeline/jobs/${encodeURIComponent(id)}`), {
				headers: { accept: 'application/json' },
				redirect: 'manual'
			}).catch(() => null);
			const body = answer?.ok ? await answer.json().catch(() => null) : null;
			if (left) return;
			const seen = looked(
				answer && { status: answer.status, redirected: answer.type === 'opaqueredirect' },
				body
			);
			if (seen.kind === 'gone') gone = true;
			else if (seen.kind === 'ended') ended = true;
			else if (seen.kind === 'job') job = seen.job;
			looks += 1;
		}, 2000);
		return () => {
			left = true;
			clearTimeout(again);
		};
	});
</script>

<div id="job-{id}" class="stack-sm">
	{#if gone}
		<Messages error="Job not found" />
	{:else if job && status}
		<div class="row">
			<span class="job-badge job-{job.status}">{job.status}</span>
			<code class="small">{id}</code>
			{#if status.spinner}
				<span class="spinner" aria-hidden="true"></span>
			{/if}
		</div>
		{#if status.progress}
			{#if status.progress.percent !== null}
				<div class="row nowrap">
					<span
						class="meter"
						role="progressbar"
						aria-label="Job progress"
						aria-valuemin="0"
						aria-valuemax="100"
						aria-valuenow={Number(status.progress.percent)}
					>
						<span style="width: {status.progress.percent}%"></span>
					</span>
					<span class="muted xs">{status.progress.percent}%</span>
				</div>
			{/if}
			{#if status.progress.message}
				<p class="muted xs">{status.progress.message}</p>
			{/if}
		{/if}
		{@const outcome = status.outcome}
		{#if outcome?.kind === 'error'}
			<Messages error={outcome.text} />
		{:else if outcome}
			<div class="stack-xs">
				{#if outcome.kind === 'scan'}
					{#if outcome.lines === null}
						<p class="muted small">Nothing processed (dropzone was empty).</p>
					{:else}
						<ul class="list-plain stack-xs small">
							{#each outcome.lines as f, i (i)}
								<li>
									<code>{f.name}</code> —
									{#if f.how === 'ingested'}
										<span class="text-success">ingested</span>
										<code class="muted">{f.doc}</code>
										<span class="muted">({f.chunks} chunks)</span>
									{:else if f.how === 'skipped'}
										<span class="muted">already known</span>
										<code class="muted">{f.doc}</code>
									{:else if f.how === 'sent'}
										<span class="text-success">sent to kb-api</span>
										<code class="muted">{f.doc}</code>
									{:else if f.how === 'waiting'}
										<span class="muted">waits for kb-api</span>
									{:else}
										<span class="text-danger">error</span>
										<span class="muted">{f.error}</span>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
				{:else if outcome.kind === 'urls'}
					<p class="row small">
						{#if outcome.ingested}<span class="text-success strong">
								{outcome.ingested} ingested
							</span>{/if}
						{#if outcome.skipped}<span class="muted">{outcome.skipped} skipped</span>{/if}
						{#if outcome.failed}<span class="text-danger">{outcome.failed} failed</span>{/if}
					</p>
					{#if outcome.lines.length > 0}
						<ul class="list-plain stack-xs small">
							{#each outcome.lines as u, i (i)}
								<li>
									<span class="break-all">{u.name}</span> —
									{#if u.how === 'ingested'}
										<span class="text-success">ingested</span>
										<code class="muted">{u.doc}</code>
										<span class="muted">({u.chunks} chunks)</span>
									{:else if u.how === 'skipped'}
										<span class="muted">already known</span>
									{:else}
										<span class="text-danger">error</span>
										<span class="muted">{u.error}</span>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
				{:else if outcome.kind === 'doc'}
					<p class="small">
						<span class="text-success">Done.</span>
						<code class="muted">{outcome.doc}</code>
						{#if outcome.chunks !== null}
							<span class="muted"> · {outcome.chunks} chunks</span>
						{/if}
					</p>
				{:else if outcome.kind === 'counts'}
					<p class="muted small">{outcome.ok} ok, {outcome.errors} errors</p>
				{:else}
					<pre>{outcome.text}</pre>
				{/if}
			</div>
		{/if}
	{:else}
		<div class="row">
			<span class="job-badge job-pending">pending</span>
			<code class="small">{id}</code>
			<span class="spinner" aria-hidden="true"></span>
		</div>
	{/if}
	{#if ended}
		<p class="muted xs">No longer looked at: reload the page.</p>
	{/if}
</div>
