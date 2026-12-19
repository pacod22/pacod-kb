<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import Contents from '#lib/components/levels/Contents.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import { doneText } from '#lib/levels/done.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data }: PageProps = $props();
	const seen = $derived(data.seen);
</script>

<svelte:head>
	<title>AI agents · pacod-kb</title>
</svelte:head>

<SpaceHeading place={data.place} current="agents" />
<Messages done={doneText(page.url)} />

<section class="section-card">
	<div class="sc-header">
		<h2><Icon name="bot" /> Agents that work for you</h2>
		{#if seen.on}<span class="badge good">may read this space</span>{:else}<span
				class="badge neutral"
			>
				may not read this space
			</span>{/if}
	</div>
	<div class="sc-body">
		{#if !seen.possible}
			<p>
				<Icon name="info" size={14} /> This knowledge base is not told whom an agent works for, so no
				agent reads this space, whatever you choose here. Whoever runs it can set that up.
			</p>
		{/if}
		<p>
			With this on, an AI agent you ask something may look for the answer here too, not only in what
			is published. It may do so only while it answers you. It never does for somebody else, nor
			when it works by itself, for example on a schedule.
		</p>
		<p>What it reads here leaves this space:</p>
		<ul>
			<li>the AI provider the agent uses gets it;</li>
			<li>
				it stays in your conversation with the agent, which the administrators of that application
				may be able to read;
			</li>
			<li>it stays in the records of the AI gateway, where that keeps what agents read.</li>
			<li>
				it stays in this knowledge base's own log of what agents asked and were given, for a while
				(90 days unless its administrators chose otherwise), where its administrators can read it.
			</li>
		</ul>
		<p>You can switch it off at any time. That does not take back what agents have read before.</p>
		<form method="post" action="?/switch" use:enhance={stays()}>
			<input type="hidden" name="on" value={seen.on ? '' : 'yes'} />
			{#if seen.on}
				<button class="btn btn-sm" type="submit">Switch off</button>
			{:else}
				<button class="btn btn-sm btn-primary" type="submit">Let my agents read this space</button>
			{/if}
		</form>
	</div>
</section>

<section class="section-card">
	<div class="sc-header"><h2>{seen.on ? 'What they get' : 'What they would get'}</h2></div>
	<div class="sc-body"><Contents {seen} /></div>
</section>
