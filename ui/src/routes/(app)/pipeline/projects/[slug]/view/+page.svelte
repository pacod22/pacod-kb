<!-- A project's page (pipeline/project_detail.html): what it is, and an editor's tasks for it. A
     job started here is shown with its status below them, and a refused activation or deletion
     above (in its place: `answers`). Deleting asks twice: its button is in a fold, so a browser without scripts (where the
     Python UI's button did nothing) cannot delete with one click, and the browser asks first. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import JobStatus from '#lib/components/pipeline/JobStatus.svelte';
	import { shown, truthy } from '#lib/jinja.ts';
	import { atLeast } from '#lib/nav.ts';
	import { at } from '#lib/paths.ts';
	import type { Outcome } from '#lib/pipeline/dashboard.ts';
	import {
		collectionOf,
		createdOf,
		projectPath,
		viewBlocks,
		type Refusal
	} from '#lib/pipeline/projects.ts';
	import { answers, startsJob, type Running } from '#lib/pipeline/started.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();

	const project = $derived(data.project);
	const editor = $derived(atLeast(data.person.role, 'editor'));
	const admin = $derived(atLeast(data.person.role, 'admin'));
	const active = $derived(project.slug === data.active);
	const blocks = $derived(viewBlocks(project, data.active));
	const documents = $derived(truthy(project.doc_count) ? shown(project.doc_count) : '0');

	/** A job's outcome names its job; a refused activation or deletion does not. */
	const answered = $derived(form as (Partial<Outcome> & Partial<Refusal>) | null | undefined);
	const refusal = $derived(answered && !answered.which ? (answered.message ?? null) : null);

	const running: Running = $state({ busy: null, started: null });
	const result = $derived(running.started ?? (answered?.which ? (answered as Outcome) : null));
	const job = (which: 'regenerate' | 'convert') => startsJob(running, which);

	const question = () =>
		`Delete project "${shown(project.name)}" and ALL its documents?\n\n` +
		`This will:\n` +
		`• Remove all stored documents\n` +
		`• Delete the Qdrant collection\n` +
		`• Purge the document archive\n\n` +
		`This action cannot be undone.\n\n` +
		`Are you absolutely sure?`;
</script>

<svelte:head>
	<title>{shown(project.name)} - Project · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/pipeline/projects')}>Projects</a><span aria-hidden="true">/</span>
		</nav>
		<h1 class="page-title">{shown(project.name)}</h1>
		<p class="page-subtitle row">
			<span class="badge neutral">{shown(project.slug)}</span>
			<span>Collection: <code>{collectionOf(project)}</code></span>
			{#if active}<span class="badge good">active</span>{/if}
		</p>
	</div>
	<div class="page-actions">
		<a href={at('/pipeline/projects')} class="btn btn-sm">
			<Icon name="arrow-left" /> Back to projects
		</a>
	</div>
</header>

<Messages error={refusal} />

<div class="grid-2">
	<section class="section-card">
		<div class="sc-header"><h2>Project Details</h2></div>
		<div class="config-row">
			<div>
				<div class="config-label">Name</div>
				<div class="config-hint">Project identifier</div>
			</div>
			<div class="break">{shown(project.name)}</div>
		</div>
		<div class="config-row">
			<div>
				<div class="config-label">Slug</div>
				<div class="config-hint">Unique key</div>
			</div>
			<div><code class="fmt-badge">{shown(project.slug)}</code></div>
		</div>
		<div class="config-row">
			<div>
				<div class="config-label">Collection</div>
				<div class="config-hint">Qdrant collection name</div>
			</div>
			<div><code class="fmt-badge">{collectionOf(project)}</code></div>
		</div>
		<div class="config-row">
			<div>
				<div class="config-label">Documents</div>
				<div class="config-hint">Total in project</div>
			</div>
			<div><span class="badge info">{documents}</span></div>
		</div>
		<div class="config-row">
			<div>
				<div class="config-label">Created</div>
				<div class="config-hint">Project creation date</div>
			</div>
			<div class="muted small nowrap">{createdOf(project)}</div>
		</div>
		{#if truthy(project.description)}
			<div class="config-row">
				<div>
					<div class="config-label">Description</div>
					<div class="config-hint">Project notes</div>
				</div>
				<div class="muted break">{shown(project.description)}</div>
			</div>
		{/if}
	</section>

	<div class="stack">
		<section class="section-card">
			<div class="sc-header"><h2>Maintenance Tasks</h2></div>
			<div class="sc-body">
				{#if editor}
					{#if !active}
						<div class="stack-xs">
							<form method="post" action="?/activate" use:enhance={stays(answers(running))}>
								<button type="submit" class="btn btn-sm btn-wide">Activate Project</button>
							</form>
							<p class="hint">Make this the active project for document management.</p>
						</div>
					{:else}
						<Messages done="This is the active project" />
					{/if}
					<hr />

					<div class="stack-xs">
						<form method="post" action="?/regenerate" use:enhance={stays(job('regenerate'))}>
							<button type="submit" class="btn btn-sm btn-wide">
								<Icon name="refresh-cw" /> Regenerate from Vector DB
								{#if running.busy === 'regenerate'}<span class="spinner" aria-hidden="true"
									></span>{/if}
							</button>
						</form>
						<p class="hint">Reconstruct documents list from Qdrant collection.</p>
					</div>
					<hr />

					<div class="stack-xs">
						<form method="post" action="?/convert" use:enhance={stays(job('convert'))}>
							<button type="submit" class="btn btn-sm btn-wide">
								<Icon name="file-text" /> Convert Without Index
								{#if running.busy === 'convert'}<span class="spinner" aria-hidden="true"
									></span>{/if}
							</button>
						</form>
						<p class="hint">Parse and convert dropzone files without indexing.</p>
					</div>
					<hr />

					{#if blocks.length > 0}
						<div class="stack-xs">
							<button class="btn btn-sm btn-wide" disabled>Edit Collection</button>
							<p class="hint">
								<strong>Cannot edit:</strong> Only inactive projects with no documents can be edited.
							</p>
							<ul class="hint">
								{#each blocks as reason, i (i)}<li>{reason}</li>{/each}
							</ul>
						</div>
					{:else}
						<div class="stack-xs">
							<a href={projectPath(project.slug, 'edit')} class="btn btn-sm btn-wide">
								Edit Collection
							</a>
							<p class="hint">Update the Qdrant collection name for this project.</p>
						</div>
					{/if}

					{#if admin}
						<hr />
						<div class="stack-xs">
							<details class="stack-xs">
								<summary class="btn btn-sm btn-wide danger">
									<Icon name="trash" /> Delete Project
								</summary>
								<form
									method="post"
									action="?/delete"
									use:enhance={stays(answers(running, question))}
								>
									<button type="submit" class="btn btn-sm danger">Delete it for good</button>
								</form>
							</details>
							<p class="hint">
								<strong>Permanent action:</strong> Removes all documents and collection data.
							</p>
						</div>
					{/if}
				{:else}
					<p class="muted">Editor role required to manage project maintenance tasks.</p>
				{/if}
			</div>
		</section>

		<div id="action-result">
			{#if result?.job}
				{#key result.job}
					<JobStatus id={result.job} job={null} />
				{/key}
			{:else if result}
				<Messages error={result.message ?? null} />
			{/if}
		</div>
	</div>
</div>
