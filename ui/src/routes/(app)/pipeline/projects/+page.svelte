<!-- The projects (pipeline/projects.html): each with its collection, documents and date, the
     active one marked; an editor makes another the active one here, or opens its page. Why the
     list or an activation failed is said above it. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import { equal, shown } from '#lib/jinja.ts';
	import { atLeast } from '#lib/nav.ts';
	import { at } from '#lib/paths.ts';
	import {
		collectionOf,
		counted,
		createdOf,
		field,
		listOf,
		projectPath,
		type Refusal
	} from '#lib/pipeline/projects.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();

	const editor = $derived(atLeast(data.person.role, 'editor'));
	const list = $derived(listOf(data.listed));
	const error = $derived((form as Refusal | null | undefined)?.message ?? data.problem);
</script>

<svelte:head>
	<title>Projects · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Projects</h1>
		<p class="page-subtitle">Switch context between isolated document collections.</p>
	</div>
	{#if editor}
		<div class="page-actions">
			<a href={at('/pipeline/projects/new')} class="btn btn-sm btn-primary">
				<Icon name="plus" /> Create project
			</a>
		</div>
	{/if}
</header>

<Messages {error} />

<section class="section-card">
	<div class="sc-header">
		<h2>Projects</h2>
		{#if list.projects.length > 0}
			<span class="hint">{counted(list.projects.length, 'project')}</span>
		{/if}
	</div>
	{#if list.projects.length === 0}
		<div class="sc-body">
			{#if editor}
				<p class="muted">
					No projects defined yet. Use <a href={at('/pipeline/projects/new')}>Create project</a> to add
					one.
				</p>
			{:else}
				<p class="muted">No projects defined yet.</p>
			{/if}
		</div>
	{:else}
		<div class="table-wrap">
			<table class="compact">
				<thead>
					<tr>
						<th>Name</th>
						<th>Collection</th>
						<th class="num table-col-docs">Docs</th>
						<th class="hide-narrow table-col-created">Created</th>
						<th class="table-col-project-actions"><span class="visually-hidden">Actions</span></th>
					</tr>
				</thead>
				<tbody>
					{#each list.projects as p, i (i)}
						{@const slug = field(p, 'slug')}
						{@const active = equal(slug, list.active)}
						<tr>
							<td>
								<div class="row tight">
									<span class="strong">{shown(field(p, 'name'))}</span>
									{#if active}<span class="badge good">active</span>{/if}
								</div>
							</td>
							<td><span class="fmt-badge">{collectionOf(p)}</span></td>
							<td class="num muted">{shown(field(p, 'doc_count'))}</td>
							<td class="muted nowrap hide-narrow">{createdOf(p)}</td>
							<td>
								<div class="row tight end nowrap">
									{#if editor}
										{#if !active}
											<form method="post" action="?/activate" use:enhance={stays()}>
												<input type="hidden" name="project" value={shown(slug)} />
												<button type="submit" class="btn btn-xs" title="Make this project active">
													Activate
												</button>
											</form>
										{/if}
										<a
											href={projectPath(slug, 'view')}
											class="btn btn-xs"
											title="View project details and maintenance tasks"
										>
											View
										</a>
									{:else}
										<span class="muted xs">Editor role required</span>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>
