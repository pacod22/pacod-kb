<!-- kb's Qdrant collections (qdrant/collections.html): a new one (an editor's), and each with its
     points, its export and, for an admin, its deletion. A collection a project owns goes with its
     project (the pipeline refuses it here), so it offers none. `?deleted=`: a collection Manage
     has just deleted. An admin sees the spaces' collections below, read only, through kb-api. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Notice from '#lib/components/broker/Notice.svelte';
	import { asking, keeping } from '#lib/forms.ts';
	import { at } from '#lib/paths.ts';
	import { DISTANCES } from '#lib/qdrant/qdrant.ts';
	import type { Said } from '#lib/server/qdrant.ts';
	import { stays } from '#lib/stays.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const said = $derived(form as Said | null | undefined);
	const saidBy = (which: string) => (said?.which === which ? said : null);
	const path = (name: string) => at(`/qdrant/${encodeURIComponent(name)}`);
</script>

<svelte:head>
	<title>Collections · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Qdrant collections</h1>
		<p class="page-subtitle">Create, inspect, and manage vector collections.</p>
	</div>
</header>

{#if data.editor}
	<section class="section-card">
		<div class="sc-header"><h2>Create collection</h2></div>
		<div class="sc-body">
			<form method="post" action="?/create" class="grid-form" use:enhance={stays(keeping)}>
				<div class="field">
					<label for="create-name">Name</label>
					<input
						type="text"
						class="sm"
						id="create-name"
						name="name"
						required
						placeholder={data.listing.prefix ? `${data.listing.prefix}…` : undefined}
					/>
				</div>
				<div class="field">
					<label for="create-dims">Dims</label>
					<input type="number" class="sm" id="create-dims" name="vector_size" value="1024" />
				</div>
				<div class="field">
					<label for="create-distance">Distance</label>
					<select class="sm" id="create-distance" name="distance">
						{#each DISTANCES as d (d)}<option>{d}</option>{/each}
					</select>
				</div>
				<div>
					<button type="submit" class="btn btn-sm btn-primary">Create</button>
				</div>
			</form>
			{#if saidBy('create')}
				<Notice tone={saidBy('create')!.tone}><span>{saidBy('create')!.message}</span></Notice>
			{/if}
		</div>
	</section>
{/if}

{#if data.deleted}
	<Notice tone="warn"><span>Collection {data.deleted} deleted.</span></Notice>
{/if}

{#if saidBy('delete')}
	<Notice tone={saidBy('delete')!.tone === 'good' ? 'warn' : 'bad'}>
		<span>{saidBy('delete')!.message}</span>
	</Notice>
{/if}

{#if !data.listing.collections.length}
	<div class="empty">No collections.</div>
{:else}
	<div class="table-shell">
		<table class="compact">
			<thead>
				<tr>
					<th>Name</th>
					<th class="num">Points</th>
					<th>Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each data.listing.collections as c (c.name)}
					<tr>
						<td><a class="mono" href={path(c.name)}>{c.name}</a></td>
						<td class="num">{c.points}</td>
						<td>
							<div class="row tight">
								<a
									href={`${path(c.name)}/export`}
									class="btn btn-xs"
									title="Export all points as JSON"
								>
									Export all
								</a>
								{#if c.project}
									<span class="muted xs">the project {c.project}’s</span>
								{:else if data.admin}
									<form
										method="post"
										action="?/delete"
										use:enhance={stays(asking(`Delete collection '${c.name}'?`))}
									>
										<input type="hidden" name="collection" value={c.name} />
										<button type="submit" class="btn btn-xs btn-quiet danger">Delete</button>
									</form>
								{:else}
									<span class="muted xs">admin only</span>
								{/if}
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

{#if data.admin}
	<section class="section-card">
		<div class="sc-header">
			<h2>Spaces’ collections</h2>
			<span class="muted xs">
				Each organisation, workspace and private space keeps its own. Read only; a look into a
				private space’s is recorded.
			</span>
		</div>
		<div class="sc-body">
			{#if data.spacesUnread}
				<Notice tone="warn"><span>{data.spacesUnread}</span></Notice>
			{:else if !data.spaces?.length}
				<div class="empty">No space keeps anything in the vector store yet.</div>
			{:else}
				<div class="table-shell">
					<table class="compact">
						<thead>
							<tr>
								<th>Space</th>
								<th>Collection</th>
								<th class="num">Points</th>
							</tr>
						</thead>
						<tbody>
							{#each data.spaces as c (c.name)}
								<tr>
									<td>{c.label}</td>
									<td><a class="mono" href={path(c.name)}>{c.name}</a></td>
									<td class="num">{c.points}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	</section>
{/if}
