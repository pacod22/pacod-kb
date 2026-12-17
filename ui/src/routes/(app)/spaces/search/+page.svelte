<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import KindIcon from '#lib/components/levels/KindIcon.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const named = $derived(new Map(data.places.map((p) => [p.id, p])));
</script>

<svelte:head>
	<title>Search · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Search</h1>
		<p class="page-subtitle">
			Everything you may read: your spaces{data.person.role ? ' and the shared projects' : ''}.
		</p>
	</div>
</header>

<Messages error={data.error} />

<section class="section-card">
	<div class="sc-body">
		<form method="get" class="grid-form">
			<div class="field span-all">
				<label for="q">What are you looking for?</label>
				<!-- svelte-ignore a11y_autofocus -->
				<input
					type="search"
					id="q"
					name="q"
					value={data.q}
					maxlength="4000"
					required
					autofocus={!data.q}
				/>
			</div>
			<div class="field">
				<label for="where">Where</label>
				<select id="where" name="where">
					<option value="">Everywhere</option>
					{#each data.places as place (place.id)}
						<option value={place.id} selected={place.id === data.where}>{place.name}</option>
					{/each}
				</select>
			</div>
			<div><button type="submit" class="btn btn-primary">Search</button></div>
		</form>
	</div>
</section>

{#if data.results !== null}
	{#if !data.results.length && !data.entries.length}
		<p class="muted">Nothing was found.</p>
	{/if}
	{#if data.entries.length}
		<div class="list">
			{#each data.entries as e (e.id)}
				<a href={at(`/spaces/entries/${e.id}`)}>
					<span class="spread">
						<span class="row tight">
							<TypeIcon name={e.type.icon} /> <span class="strong break">{e.title}</span>
							<span class="small muted">{e.type.name}</span>
						</span>
						<span class="small muted nowrap">{named.get(e.space)?.name ?? ''}</span>
					</span>
				</a>
			{/each}
		</div>
	{/if}
	{#if data.results.length}
		<div class="stack-sm">
			{#each data.results as r, i (i)}
				{@const place = r.space ? named.get(r.space) : undefined}
				<article class="card">
					<div class="spread top">
						{#if r.space}
							{#if r.entry}
								<a class="strong break row tight" href={at(`/spaces/entries/${r.entry.id}`)}>
									<TypeIcon name={r.entry.type.icon} />
									{r.title}
								</a>
							{:else}
								<a class="strong break" href={at(`/spaces/documents/${r.document}`)}>{r.title}</a>
							{/if}
							<span class="small muted row tight nowrap">
								{#if place}<KindIcon kind={place.kind} /> {place.name}{/if}
							</span>
						{:else}
							<a class="strong break" href={at(`/pipeline/documents/${r.document}`)}>{r.title}</a>
							<span class="small muted row tight nowrap"><Icon name="folders" /> {r.project}</span>
						{/if}
					</div>
					{#if r.whereIn}<div class="q-result-breadcrumb">{r.whereIn}</div>{/if}
					<div class="pre-wrap break small clamp">{r.passage}</div>
				</article>
			{/each}
		</div>
	{/if}
{/if}
