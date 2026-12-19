<!-- A job's page (pipeline/job_detail.html): its status, looked at again until it is over;
     Restart and Delete unless it runs, as the page found it. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import JobStatus from '#lib/components/pipeline/JobStatus.svelte';
	import { atLeast } from '#lib/nav.ts';
	import { at } from '#lib/paths.ts';
	import { settled } from '#lib/pipeline/jobs.ts';
	import { head } from '#lib/python.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const job = $derived(data.job);
	const may = $derived(atLeast(data.person.role, 'editor'));
</script>

<svelte:head>
	<title>Job {head(job.job_id, 12)} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/pipeline/jobs')}>Jobs</a><span aria-hidden="true">/</span>
		</nav>
		<h1 class="page-title">Job detail</h1>
		<p class="page-subtitle"><code>{job.job_id}</code></p>
	</div>
	<div class="page-actions">
		<a class="btn btn-sm" href={at('/pipeline/jobs')}>
			<Icon name="arrow-left" size={14} /> Back to jobs
		</a>
		{#if may && settled(job)}
			<form method="post" action="?/restart" use:enhance={stays()}>
				<button class="btn btn-sm" type="submit">
					<Icon name="refresh-cw" size={14} /> Restart
				</button>
			</form>
			<form method="post" action="?/delete" use:enhance={stays()}>
				<button class="btn btn-sm danger" type="submit">
					<Icon name="trash" size={14} /> Delete
				</button>
			</form>
		{/if}
	</div>
</header>

<Messages error={form?.message ?? null} />

<section class="section-card">
	<div class="sc-body">
		{#key job.job_id}
			<JobStatus id={job.job_id} {job} />
		{/key}
	</div>
</section>
