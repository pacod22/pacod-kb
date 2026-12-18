<!-- A run (activity/run.html): what it is, and its steps one after the other, each with its bar on
     the run's timeline; a step's whole texts come when it is opened. -->
<script lang="ts">
	import Messages from '#lib/components/Messages.svelte';
	import Step from '#lib/components/activity/Step.svelte';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const run = $derived(data.run);
</script>

<svelte:head>
	<title>{run.title} · Activity · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<p class="caption"><a href={at('/activity')}>Activity</a></p>
		<h1 class="page-title row">
			<span class="truncate">{run.title}</span>
			<span class="badge {run.tone}">{run.status}</span>
		</h1>
		<p class="page-subtitle">
			{run.kind}{#if run.level}, in a space{/if}.
		</p>
	</div>
</header>

<div class="stack-lg">
	<section class="section-card">
		<div class="sc-body">
			<dl class="facts">
				<dt>Run</dt>
				<dd><code class="small break">{run.id}</code></dd>
				<dt>Started</dt>
				<dd>{run.started}</dd>
				{#if run.actor !== null}
					<dt>Person</dt>
					<dd><code class="small break">{run.actor}</code></dd>
				{/if}
				{#if run.agent !== null}
					<dt>AI agent</dt>
					<dd><code class="small break">{run.agent}</code></dd>
				{/if}
				{#if run.project !== null}
					<dt>Project</dt>
					<dd><code class="small break">{run.project}</code></dd>
				{/if}
				{#if run.doc !== null}
					<dt>Document</dt>
					<dd><code class="small break">{run.doc}</code></dd>
				{/if}
				<dt>Steps</dt>
				<dd>{run.steps}</dd>
				<dt>Tokens</dt>
				<dd>{run.tokens}</dd>
				<dt>Cost</dt>
				<dd>{run.cost}</dd>
				<dt>Time</dt>
				<dd>{run.time}</dd>
			</dl>
			<Messages error={run.error} />
		</div>
	</section>

	<section class="section-card">
		<div class="sc-header">
			<h2>Steps</h2>
			<span class="small muted">Open a step for what it was given and what it gave back.</span>
		</div>
		<div class="sc-body">
			{#if !data.steps.length}
				<div class="empty">No steps were recorded.</div>
			{/if}
			<ol class="list">
				{#each data.steps as step, i (i)}
					<li><Step path={data.path} {step} /></li>
				{/each}
			</ol>
		</div>
	</section>
</div>
