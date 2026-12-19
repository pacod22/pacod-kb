<!-- A project's form (pipeline/project_form.html): a new one's name, description and collection,
     or an existing one's collection, which only an inactive project without documents may change.
     A viewer is told an editor is needed. A refused change keeps what was sent, and an existing
     project is looked at again, as the Python UI did: it may have become active meanwhile. -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import { shown } from '#lib/jinja.ts';
	import { at } from '#lib/paths.ts';
	import type { Dict, ProjectFields } from '#lib/pipeline/projects.ts';
	import { stays } from '#lib/stays.ts';

	interface Props {
		editor: boolean;
		error: string | null;
		/** The project whose collection is changed; none, a new one is made. */
		project?: Dict | null;
		values: Partial<ProjectFields>;
		/** Why its collection cannot be changed; none, it can. */
		blocks?: string[];
	}

	let { editor, error, project = null, values, blocks = [] }: Props = $props();

	const title = $derived(project ? 'Edit project' : 'Create project');
	const blocked = $derived(blocks.length > 0);

	const sent: SubmitFunction =
		() =>
		async ({ result, update }) => {
			await update({ reset: false });
			if (result.type === 'failure' && project) await invalidateAll();
		};
</script>

<svelte:head>
	<title>{title} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">{title}</h1>
		{#if project}
			<p class="page-subtitle">
				Update collection for <strong>{shown(project.name)}</strong> (<code>
					{shown(project.slug)}
				</code>).
			</p>
		{:else}
			<p class="page-subtitle">Create a new project with its own collection.</p>
		{/if}
	</div>
	<div class="page-actions">
		<a href={at('/pipeline/projects')} class="btn btn-sm">
			<Icon name="arrow-left" /> Back to projects
		</a>
	</div>
</header>

<Messages {error} />

<section class="section-card mw-prose">
	<div class="sc-header"><h2>{project ? 'Project settings' : 'New project'}</h2></div>
	<div class="sc-body">
		{#if editor}
			<form method="post" class="stack" use:enhance={stays(sent)}>
				{#if project}
					<div class="field">
						<label for="project-name">Project</label>
						<input type="text" id="project-name" value={shown(project.name)} disabled />
						<p class="hint">Slug: <code>{shown(project.slug)}</code></p>
					</div>
					<div class="field">
						<label for="project-collection">Collection name</label>
						<input
							type="text"
							id="project-collection"
							name="collection_name"
							value={values.collection_name ?? ''}
							disabled={blocked}
							required
						/>
						{#if blocked}
							<p class="hint text-danger">
								Edit is allowed only for inactive projects with no documents.
							</p>
						{:else}
							<p class="hint">Changing the collection re-targets this project's vector storage.</p>
						{/if}
					</div>
					{#if blocked}
						<div class="notice warn" role="status">
							<Icon name="triangle-alert" />
							<div class="notice-text">
								<strong>Cannot edit:</strong>
								<ul>
									{#each blocks as reason, i (i)}<li>{reason}</li>{/each}
								</ul>
							</div>
						</div>
					{/if}
				{:else}
					<div class="field">
						<label for="project-name">Name</label>
						<input
							type="text"
							id="project-name"
							name="name"
							value={values.name ?? ''}
							placeholder="e.g. Legal Research"
							required
						/>
					</div>
					<div class="field">
						<label for="project-description">
							Description
							<span class="faint">(optional)</span>
						</label>
						<input
							type="text"
							id="project-description"
							name="description"
							value={values.description ?? ''}
							placeholder="Short description"
						/>
					</div>
					<div class="field">
						<label for="project-collection">
							Collection name
							<span class="faint">(optional)</span>
						</label>
						<input
							type="text"
							id="project-collection"
							name="collection_name"
							value={values.collection_name ?? ''}
							placeholder="defaults to project slug"
						/>
					</div>
				{/if}

				<div class="row">
					<button type="submit" class="btn btn-sm btn-primary" disabled={blocked}>
						{project ? 'Save' : 'Create project'}
					</button>
					<a href={at('/pipeline/projects')} class="btn btn-sm">Cancel</a>
				</div>
			</form>
		{:else}
			<p class="muted">Editor role required to modify project settings.</p>
		{/if}
	</div>
</section>
