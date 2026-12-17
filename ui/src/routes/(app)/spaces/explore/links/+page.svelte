<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ExploreHeading from '#lib/components/explore/ExploreHeading.svelte';
	import ForceGraph from '#lib/components/explore/ForceGraph.svelte';
	import Legend from '#lib/components/explore/Legend.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const named = $derived(new Map(data.graph.nodes.map((n) => [n.id, n])));
	const count = $derived(data.graph.nodes.length);
	// Once there is a picture, the list that says the same need not be open.
	let shown = $state(false);
	onMount(() => (shown = true));

	const choose = (event: Event & { currentTarget: HTMLSelectElement }) =>
		event.currentTarget.form?.requestSubmit();
</script>

<svelte:head>
	<title>Links · pacod-kb</title>
</svelte:head>

<ExploreHeading current="links" />
{#if data.about}
	<div class="row tight">
		<span class="chip">
			Around <TypeIcon name={data.about.icon} size={14} />
			<a class="strong break" href={at(`/spaces/entries/${data.about.id}`)}>{data.about.title}</a>
			<a href={at('/spaces/explore/links')} aria-label="Show everything">
				<Icon name="x" size={12} />
			</a>
		</span>
	</div>
{:else}
	<form class="toolbar-row" method="get" action={at('/spaces/explore/links')}>
		<select class="sm" name="space" aria-label="Where" onchange={choose}>
			<option value="">Everywhere</option>
			{#each data.places as p (p.id)}
				<option value={p.id} selected={p.id === data.space}>{p.name}</option>
			{/each}
		</select>
		<select class="sm" name="type" aria-label="What" onchange={choose}>
			<option value="">Everything</option>
			{#each data.kinds as [key, name] (key)}
				<option value={key} selected={key === data.type}>{name}</option>
			{/each}
		</select>
		<noscript><button class="btn btn-sm" type="submit">Show</button></noscript>
	</form>
{/if}

{#if !data.graph.links.length}
	<div class="empty">
		{#if data.about}
			It leads to nothing, and nothing leads to it.
		{:else}
			No entry leads to another one here. Types with a link field can: a project to its people, for
			example.
		{/if}
	</div>
{:else}
	<section class="section-card">
		<div class="sc-body">
			{#key data.graph}
				<ForceGraph nodes={data.graph.nodes} links={data.graph.links} icons={data.icons}>
					{#snippet legend()}<Legend used={data.used} />{/snippet}
				</ForceGraph>
			{/key}
			<div hidden>
				<svg aria-hidden="true">
					{#each data.icons as name, i (name)}
						<symbol id="icon-{i}" viewBox="0 0 24 24"><TypeIcon {name} size={24} /></symbol>
					{/each}
				</svg>
			</div>
			{#if data.leftOut}
				<p class="small muted">
					Only the {count} with the most links are here, of {count + data.leftOut}. Choose a space
					or a type to see others.
				</p>
			{/if}
			{#if data.alone}
				<p class="small muted">{data.alone} more {data.alone === 1 ? 'has' : 'have'} no links.</p>
			{/if}
			<details open={!shown}>
				<summary class="small muted">As a list</summary>
				<div class="table-shell">
					<table class="compact stack-table">
						<thead><tr><th>From</th><th>By</th><th>To</th></tr></thead>
						<tbody>
							{#each data.graph.links as x, i (i)}
								{@const [a, b] = [named.get(x.source)!, named.get(x.target)!]}
								<tr>
									<td data-label="From">
										<a class="row tight" href={a.href}>
											<TypeIcon name={a.icon} size={14} /> <span class="break">{a.title}</span>
										</a>
									</td>
									<td data-label="By" class="muted">{x.by}</td>
									<td data-label="To">
										<a class="row tight" href={b.href}>
											<TypeIcon name={b.icon} size={14} /> <span class="break">{b.title}</span>
										</a>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</details>
		</div>
	</section>
{/if}
