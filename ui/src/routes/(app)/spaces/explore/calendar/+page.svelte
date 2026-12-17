<script lang="ts">
	import ExploreHeading from '#lib/components/explore/ExploreHeading.svelte';
	import Month from '#lib/components/entries/Month.svelte';
	import { linkTo } from '#lib/entries/views.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const link = $derived(
		linkTo(at('/spaces/explore/calendar'), { month: data.month, space: data.space })
	);
	const choose = (event: Event & { currentTarget: HTMLSelectElement }) =>
		event.currentTarget.form?.requestSubmit();
</script>

<svelte:head>
	<title>Calendar · pacod-kb</title>
</svelte:head>

<ExploreHeading current="calendar" />
<form class="toolbar-row" method="get" action={at('/spaces/explore/calendar')}>
	<input type="hidden" name="month" value={data.month} />
	<select class="sm" name="space" aria-label="Where" onchange={choose}>
		<option value="">Everywhere</option>
		{#each data.places as p (p.id)}
			<option value={p.id} selected={p.id === data.space}>{p.name}</option>
		{/each}
	</select>
	<noscript><button class="btn btn-sm" type="submit">Show</button></noscript>
</form>
<Month
	name={data.name}
	weeks={data.weeks}
	goingOn={data.goingOn}
	before={data.before}
	after={data.after}
	{link}
	icons
/>
{#if data.nothing}<p class="small muted">Nothing is in {data.name}.</p>{/if}
