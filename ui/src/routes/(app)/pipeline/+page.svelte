<!-- The pipeline's dashboard (pipeline/index.html): the documents counted, the workflow's links,
     maintenance, and the configuration. A maintenance job started here is shown with its status
     until another is started (kept in the page, so a switch pressed meanwhile does not hide it).
     A viewer sees every form disabled, as an editor sees the admins' switches. -->
<script lang="ts">
	import { applyAction, enhance, type SubmitFunction } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import ConfigSwitch from '#lib/components/pipeline/ConfigSwitch.svelte';
	import JobStatus from '#lib/components/pipeline/JobStatus.svelte';
	import { atLeast } from '#lib/nav.ts';
	import { at } from '#lib/paths.ts';
	import {
		activeProjectOf,
		collectionOptions,
		converterWithoutGateway,
		isOn,
		projectOptions,
		type Option,
		type Outcome,
		type Which
	} from '#lib/pipeline/dashboard.ts';
	import { shown, truthy } from '#lib/jinja.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const role = $derived(data.person.role);
	const editor = $derived(atLeast(role, 'editor'));
	const admin = $derived(atLeast(role, 'admin'));
	const adminOnly = $derived(admin ? null : 'Admin only');
	const editorsOnly = $derived(editor ? null : 'Editors only');

	const settings = $derived(data.settings);
	const activeProject = $derived(activeProjectOf(settings));
	const collections = $derived(collectionOptions(data.cols, settings));
	const projects = $derived(projectOptions(data.projects, settings));

	const said = $derived(form as Outcome | null | undefined);
	const errorOf = (which: Which) => (said?.which === which ? (said.message ?? null) : null);

	const MAINTENANCE = new Set<Which>(['rebuild', 'scan', 'watch', 'regenerate', 'convert']);
	/** The last maintenance action's outcome: its job, or why there is none. */
	let started: Outcome | null = $state(null);
	const result = $derived(started ?? (said && MAINTENANCE.has(said.which) ? said : null));
	let busy: Which | null = $state(null);

	const maintenance =
		(which: Which, question?: string): SubmitFunction =>
		({ cancel }) => {
			if (question && !confirm(question)) {
				cancel();
				return;
			}
			busy = which;
			return async ({ result: answer }) => {
				busy = null;
				if (answer.type === 'success' || answer.type === 'failure')
					started = (answer.data as Outcome | undefined) ?? { which, message: 'It was refused.' };
				else await applyAction(answer);
			};
		};

	/** A picker whose switch was refused shows the project or collection still active again. */
	const picker =
		(select: () => HTMLSelectElement | undefined, options: () => Option[]): SubmitFunction =>
		() =>
		async ({ result: answer, update }) => {
			await update({ reset: false });
			if (answer.type !== 'failure') return;
			await invalidateAll();
			const element = select();
			const active = options().findLast((o) => o.selected) ?? options()[0];
			if (element && active) element.value = active.value;
		};

	let collectionSelect: HTMLSelectElement | undefined = $state();
	let projectSelect: HTMLSelectElement | undefined = $state();
</script>

<svelte:head>
	<title>Dashboard · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Dashboard</h1>
		{#if truthy(activeProject)}
			<p class="page-subtitle">
				Active project: <span class="badge neutral">{shown(activeProject)}</span>
			</p>
		{:else}
			<p class="page-subtitle">Quick actions, live status, and runtime configuration.</p>
		{/if}
	</div>
	<div class="page-actions">
		<a href={at('/pipeline/jobs')} class="btn btn-sm">Recent jobs</a>
	</div>
</header>

<ul class="figures">
	<li>
		<a class="stat-card s-total" href={at('/pipeline/documents')}>
			<span class="stat-label">Total</span>
			<span class="stat-value">{data.counts.total}</span>
		</a>
	</li>
	<li>
		<a class="stat-card s-active" href={at('/pipeline/documents?status=active')}>
			<span class="stat-label">Active</span>
			<span class="stat-value">{data.counts.active}</span>
		</a>
	</li>
	<li>
		<a class="stat-card s-muted" href={at('/pipeline/documents?status=superseded')}>
			<span class="stat-label">Superseded</span>
			<span class="stat-value">{data.counts.superseded}</span>
		</a>
	</li>
	<li>
		<a class="stat-card s-danger" href={at('/pipeline/documents?status=error')}>
			<span class="stat-label">Errors</span>
			<span class="stat-value">{data.counts.errored}</span>
		</a>
	</li>
</ul>

<div class="grid-2">
	<section class="section-card">
		<div class="sc-header"><h2>Workflow</h2></div>
		<div class="sc-body">
			<div class="action-list">
				<a href={at('/pipeline/ingest')} class="btn btn-primary">
					<Icon name="plus" /> Ingest document
				</a>
				<a href={at('/pipeline/query')} class="btn">Search knowledge base</a>
				<a href={at('/pipeline/documents')} class="btn">Browse documents</a>
				<a href={at('/pipeline/export')} class="btn" data-sveltekit-reload>Export JSON</a>
				{#if admin}
					<a href={at('/pipeline/ai-management')} class="btn">AI Management</a>
				{/if}
			</div>
		</div>
	</section>

	<section class="section-card">
		<div class="sc-header"><h2>Maintenance</h2></div>
		<fieldset disabled={!editor} title={editorsOnly ?? undefined}>
			<div class="sc-body">
				<div class="row">
					<form method="post" action="?/scan" use:enhance={maintenance('scan')}>
						<button class="btn" type="submit">
							Scan dropzone
							{#if busy === 'scan'}<span class="spinner" aria-hidden="true"></span>{/if}
						</button>
					</form>
					<form method="post" action="?/watch" use:enhance={maintenance('watch')}>
						<button class="btn" type="submit">
							Run watch
							{#if busy === 'watch'}<span class="spinner" aria-hidden="true"></span>{/if}
						</button>
					</form>
				</div>
				<p class="hint">
					<strong>Scan dropzone</strong> ingests new files dropped in the watch folder.
					<strong>Run watch</strong> re-fetches watched URLs and re-ingests any that changed.
				</p>
				<hr />
				{#if truthy(activeProject)}
					<div class="row">
						<form method="post" action="?/regenerate" use:enhance={maintenance('regenerate')}>
							<input type="hidden" name="project" value={shown(activeProject)} />
							<button
								class="btn"
								type="submit"
								title="Regenerate document list from Qdrant collection"
							>
								Regenerate from DB
								{#if busy === 'regenerate'}<span class="spinner" aria-hidden="true"></span>{/if}
							</button>
						</form>
						<form method="post" action="?/convert" use:enhance={maintenance('convert')}>
							<input type="hidden" name="project" value={shown(activeProject)} />
							<button class="btn" type="submit" title="Convert documents without indexing">
								Convert no-index
								{#if busy === 'convert'}<span class="spinner" aria-hidden="true"></span>{/if}
							</button>
						</form>
					</div>
					<p class="hint">
						<strong>Regenerate from DB</strong> reconstructs the documents list from Qdrant
						collection data.
						<strong>Convert no-index</strong> parses and converts documents without sending to vector
						database.
					</p>
					<hr />
				{/if}
				<div class="row">
					<form
						method="post"
						action="?/rebuild"
						use:enhance={maintenance(
							'rebuild',
							'Rebuild the full index from scratch? This clears all existing vector embeddings and keyword index, then re-indexes every document. It may take a while.'
						)}
					>
						<button class="btn danger" type="submit">
							Rebuild full index
							{#if busy === 'rebuild'}<span class="spinner" aria-hidden="true"></span>{/if}
						</button>
					</form>
				</div>
				<p class="hint">
					Destroys and rebuilds the Qdrant vector store and FTS5 keyword index from the stored
					documents. Use after upgrading the embedding model.
				</p>
			</div>
		</fieldset>
	</section>
</div>

<div id="action-result">
	{#if result?.job}
		{#key result.job}
			<JobStatus id={result.job} job={null} />
		{/key}
	{:else if result}
		<Messages error={result.message ?? null} />
	{/if}
</div>

<section class="section-card">
	<div class="sc-header"><h2>Configuration</h2></div>
	<ConfigSwitch
		id="security-toggle"
		action="?/security"
		label="Content security scan"
		on={isOn(settings, 'content_security_enabled', true)}
		states={['ON', 'OFF']}
		titles={[
			'Content security scan is ON — click to disable',
			'Content security scan is OFF — click to enable'
		]}
		locked={adminOnly}
		error={errorOf('security')}
	>
		{#snippet hint()}
			Blocks prompt injection and spam in ingested documents before they reach the index.
		{/snippet}
	</ConfigSwitch>
	<ConfigSwitch
		id="converter-toggle"
		action="?/converter"
		label="Document conversion"
		on={isOn(settings, 'llm_converter_enabled', false)}
		states={['AI (LLM)', 'Deterministic']}
		titles={[
			'Conversion: AI (LLM) — click to switch to Deterministic',
			'Conversion: Deterministic — click to switch to AI (LLM)'
		]}
		locked={adminOnly}
		error={errorOf('converter')}
	>
		{#snippet hint()}
			Deterministic uses rule-based extraction; AI sends the document through the AI gateway for
			format cleanup.
			{#if converterWithoutGateway(settings)}<span class="text-warning">
					The AI gateway is not set up — documents keep their deterministic parse.
				</span>{/if}
		{/snippet}
	</ConfigSwitch>
	<ConfigSwitch
		id="language-toggle"
		action="?/language"
		label="Language validation"
		on={isOn(settings, 'language_validation_enabled', true)}
		states={['ON', 'OFF']}
		titles={[
			'Language validation is ON - click to disable',
			'Language validation is OFF - click to enable'
		]}
		locked={editorsOnly}
		error={errorOf('language')}
	>
		{#snippet hint()}
			Rejects unsupported detected languages during ingest. Toggle off only when intentionally
			ingesting other languages.
		{/snippet}
	</ConfigSwitch>

	<div id="project-selector" class="config-row">
		<div>
			<div class="config-label">Active project</div>
			<div class="config-hint">
				Scopes document ingest, browse, and search to this project's Qdrant collection.
			</div>
		</div>
		<fieldset disabled={!editor} title={editorsOnly ?? undefined}>
			<form
				method="post"
				action="?/project"
				use:enhance={picker(
					() => projectSelect,
					() => projects
				)}
			>
				<select name="project" class="sm" aria-label="Active project" bind:this={projectSelect}>
					{#each projects as p, i (i)}
						<option value={p.value} selected={p.selected}>{p.label}</option>
					{/each}
				</select>
				<button type="submit" class="btn btn-sm">Switch</button>
				<a href={at('/pipeline/projects')} class="btn btn-sm">Manage</a>
				{#if errorOf('project')}<span class="text-danger small">{errorOf('project')}</span>{/if}
			</form>
		</fieldset>
	</div>

	<div id="collection-selector" class="config-row">
		<div>
			<div class="config-label">Active collection</div>
			<div class="config-hint">
				Qdrant collection used for vector search. Switching does not affect the FTS5 keyword index.
			</div>
		</div>
		<fieldset disabled={!editor} title={editorsOnly ?? undefined}>
			<form
				method="post"
				action="?/collection"
				use:enhance={picker(
					() => collectionSelect,
					() => collections
				)}
			>
				<select
					name="collection"
					class="sm"
					aria-label="Active collection"
					bind:this={collectionSelect}
				>
					{#each collections as c, i (i)}
						<option value={c.value} selected={c.selected}>{c.label}</option>
					{/each}
				</select>
				<button type="submit" class="btn btn-sm">Switch</button>
				{#if errorOf('collection')}<span class="text-danger small">
						{errorOf('collection')}
					</span>{/if}
			</form>
		</fieldset>
	</div>
</section>
