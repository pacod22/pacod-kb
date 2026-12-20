<!-- Ingest (pipeline/ingest.html, _ingest_space.html): where a document goes, the shared project or
     a space, and the forms that add it. The shared forms are the page's own actions, an editor's (a
     viewer sees them, their buttons disabled); the job one starts is shown with its status until
     another is started. A space's forms post to the space's own addresses as plain forms, as the
     Python UI's did: done, the browser goes on to its Documents; refused, Ingest is drawn there again
     with why (`error`). The tabs switch with scripts, as Python's did: without them the URL form is
     the one shown. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import KindIcon from '#lib/components/levels/KindIcon.svelte';
	import { at } from '#lib/paths.ts';
	import type { Outcome } from '#lib/pipeline/dashboard.ts';
	import type { IngestData } from '#lib/pipeline/ingest.ts';
	import { startsJob, type Running } from '#lib/pipeline/started.ts';
	import JobStatus from './JobStatus.svelte';
	import { stays } from '#lib/stays.ts';

	let {
		data,
		said = null,
		error = null
	}: { data: IngestData; said?: Outcome | null; error?: string | null } = $props();

	const running: Running = $state({ busy: null, started: null });
	const result = $derived(running.started ?? said);
	const locked = $derived(data.editor ? undefined : 'Editors only');

	type Tab = 'url' | 'bulk' | 'file';
	const TABS: [Tab, string][] = [
		['url', 'URL'],
		['bulk', 'Bulk URLs'],
		['file', 'File upload']
	];
	let tab: Tab = $state('url');
	let urlJson = $state(false);
	let fileJson = $state(false);

	const DOC_TYPES: [string, string[]][] = [
		['Legal', ['legal_code', 'regulation', 'directive', 'decision', 'circular']],
		['Content', ['article', 'paper', 'report', 'document', 'guide']],
		['General', ['generic', 'web_page']]
	];

	/** As the Python UI's script sent a space's files: those of each picker, a picker left empty
	 * sending nothing, and the folder each came from, in their order. */
	function withPaths(event: FormDataEvent & { currentTarget: HTMLFormElement }) {
		const sent = event.formData;
		sent.delete('files');
		sent.delete('paths');
		const paths: string[] = [];
		for (const picker of event.currentTarget.querySelectorAll<HTMLInputElement>('input[type=file]'))
			for (const file of picker.files ?? []) {
				sent.append('files', file);
				paths.push(file.webkitRelativePath);
			}
		for (const path of paths) sent.append('paths', path);
	}
</script>

{#snippet docType(id: string)}
	<div class="field">
		<label for={id}>Document type</label>
		<select {id} name="doc_type">
			{#each DOC_TYPES as [group, types] (group)}
				<optgroup label={group}>
					{#each types as type (type)}
						<option value={type} selected={type === 'generic'}>{type}</option>
					{/each}
				</optgroup>
			{/each}
		</select>
	</div>
{/snippet}

{#snippet sourceVersion(id: string, today: string)}
	<div class="field">
		<label for={id}>Source version</label>
		<input type="text" {id} name="source_version" placeholder="YYYY-MM" value={today} />
	</div>
{/snippet}

{#snippet supersedes(prefix: string, offer: NonNullable<IngestData['offer']>)}
	<div class="field">
		<label for="{prefix}-supersedes">Supersedes</label>
		<select id="{prefix}-supersedes" name="supersedes" aria-describedby="{prefix}-supersedes-hint">
			<option value="">— New document —</option>
			{#each offer.documents as doc, i (i)}
				<option value={doc.value} selected={offer.prefill === doc.value}>{doc.text}</option>
			{/each}
		</select>
		<p class="hint" id="{prefix}-supersedes-hint">Leave blank for a new document.</p>
	</div>
{/snippet}

{#snippet choices(name: string, prefix: string, options: [string, string, string][])}
	<div class="row loose">
		{#each options as [suffix, value, label], i (suffix)}
			<label class="check">
				<input type="radio" {name} id="{prefix}-{suffix}" {value} checked={i === 0} />
				{label}
			</label>
		{/each}
	</div>
{/snippet}

{#snippet conversion(prefix: string, hint: string)}
	<div class="config-row">
		<div>
			<div class="config-label">Conversion</div>
			<div class="config-hint">{hint}</div>
		</div>
		{@render choices('llm_convert', prefix, [
			['conv-auto', 'auto', 'Auto'],
			['conv-det', 'false', 'Deterministic'],
			['conv-ai', 'true', 'AI (LLM)']
		])}
	</div>
{/snippet}

{#snippet security(prefix: string, on: boolean, bypass: boolean)}
	<div class="config-row">
		<div>
			<div class="config-label">Security scan</div>
			<div class="config-hint">
				Auto: scan {on ? 'is ON' : 'is OFF'} globally.
				{#if bypass}Bypass for known-safe content only.{/if}
			</div>
		</div>
		{@render choices('trusted', prefix, [
			['sec-auto', 'auto', 'Auto'],
			['sec-bypass', 'true', 'Bypass (trusted)']
		])}
	</div>
{/snippet}

{#snippet language(prefix: string, hint: string)}
	<div class="config-row">
		<div>
			<div class="config-label">Language validation</div>
			<div class="config-hint">{hint}</div>
		</div>
		{@render choices('validate_language', prefix, [
			['lang-auto', 'auto', 'Auto'],
			['lang-on', 'true', 'Enforce'],
			['lang-off', 'false', 'Skip']
		])}
	</div>
{/snippet}

{#snippet json(prefix: string, shown: boolean)}
	<div class="config-row" class:hidden={!shown} id="{prefix}-json-opts">
		<div>
			<div class="config-label">JSON handling</div>
		</div>
		{@render choices('json_convert', prefix, [
			['json-md', 'true', 'Convert to Markdown'],
			['json-raw', 'false', 'Store as raw JSON']
		])}
	</div>
{/snippet}

<!-- A shared space's options, sent to kb-api with its files or page: those of the shared project's
     forms but its source version and what a new document supersedes (kb-api keeps a replaced one's
     history itself). -->
{#snippet sharedOptions(prefix: string)}
	<div class="grid-form">{@render docType(`${prefix}-doc-type`)}</div>
	<div class="opts-group">
		<div class="opts-header">Options</div>
		{@render conversion(prefix, 'Auto follows the global dashboard setting.')}
		{@render security(prefix, data.offer?.settings.security ?? false, true)}
		{@render language(
			prefix,
			`Auto: validation ${data.offer?.settings.language ? 'is ON' : 'is OFF'} globally.`
		)}
		{@render json(prefix, true)}
	</div>
{/snippet}

{#snippet submit(label: string, busy: boolean)}
	<div class="row">
		<button type="submit" class="btn btn-primary" disabled={!data.editor} title={locked}>
			{label}
			{#if busy}<span class="spinner" aria-hidden="true"></span>{/if}
		</button>
	</div>
{/snippet}

<svelte:head>
	<title>Ingest · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Ingest document</h1>
		{#if data.place}
			<p class="page-subtitle">
				Add files, a folder or a web page to a space. They are listed in its Documents, and in
				Documents here.
			</p>
		{:else}
			<p class="page-subtitle">
				Upload files, add URLs, or queue bulk URL ingestion with runtime-safe options.
			</p>
		{/if}
	</div>
	{#if data.shared}
		<div class="page-actions">
			<a href={at('/pipeline/')} class="btn btn-sm">← Dashboard</a>
		</div>
	{/if}
</header>
<Messages done={data.done} {error} />
{#if data.trouble}
	<div class="notice warn" role="status">
		<Icon name="circle-alert" />
		<div class="notice-text">
			<span>Spaces cannot be offered just now: {data.trouble}</span>
		</div>
	</div>
{/if}

{#if data.groups.length}
	<section class="section-card">
		<div class="sc-body">
			<form method="get" action={at('/pipeline/ingest')} class="row">
				<label class="strong" for="ingest-where">Where</label>
				<select
					id="ingest-where"
					name="where"
					class="sm"
					onchange={(event) => event.currentTarget.form?.requestSubmit()}
				>
					{#if data.shared}
						<option value="shared" selected={!data.place}>
							Shared{#if data.offer?.settings.project}{` · ${data.offer.settings.project}`}{/if}
						</option>
					{/if}
					{#each data.groups as [organisation, group], i (i)}
						<optgroup label={organisation}>
							{#each group as p (p.id)}
								<option value={p.id} selected={data.place?.id === p.id}>{p.title}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
				<noscript><button class="btn btn-sm" type="submit">Choose</button></noscript>
			</form>
		</div>
	</section>
{/if}

{#if data.place}
	{@const place = data.place}
	<section class="section-card">
		<div class="sc-header">
			<h2 class="row tight"><KindIcon kind={place.kind} /> {place.title}</h2>
			<a class="btn btn-sm" href={at(`/spaces/${place.id}/documents`)}>Its documents</a>
		</div>
		<div class="sc-body">
			<form
				method="post"
				action={at(`/spaces/${place.id}/files`)}
				enctype="multipart/form-data"
				class="stack"
				id="add-files"
				onformdata={withPaths}
			>
				<div class="row">
					<label class="row tight small">
						Files <input class="sm" type="file" name="files" multiple aria-label="Files" />
					</label>
					<label class="row tight small">
						or a folder <input
							class="sm"
							type="file"
							name="files"
							webkitdirectory
							multiple
							aria-label="A folder, with everything in it"
						/>
					</label>
				</div>
				{#if place.kind === 'shared'}
					{@render sharedOptions('space-files')}
				{:else}
					<div class="stack-sm" role="radiogroup" aria-label="How to read them">
						<label class="check">
							<input type="radio" name="mode" value="basic" checked />
							<span><strong>Basic</strong>: read and kept, for searches</span>
						</label>
						<label class="check">
							<input type="radio" name="mode" value="advanced" />
							<span>
								<strong>Advanced</strong>: an AI model also reads each file, its name and its
								folders, and fills in entries of this space's types
							</span>
						</label>
					</div>
					{#if place.kind === 'private'}
						<p class="hint">
							Advanced mode sends these files to the AI provider; Basic mode sends nothing of your
							own space to AI.
						</p>
					{/if}
					<p class="hint">
						In Advanced mode, what the AI model is sent and answers is kept in this knowledge base's
						log for a while (90 days unless its administrators chose otherwise), where its
						administrators can read it.
					</p>
				{/if}
				<div class="row">
					<label class="check">
						<input type="checkbox" name="replace" value="true" /> Replace files of the same name
					</label>
					<button class="btn btn-sm btn-primary push" type="submit">
						<Icon name="upload" size={14} /> Upload
					</button>
				</div>
			</form>
			<form method="post" action={at(`/spaces/${place.id}/pages`)} class="stack">
				{#if place.kind === 'shared'}{@render sharedOptions('space-page')}{/if}
				<div class="row">
					<input
						class="sm grow"
						type="url"
						name="url"
						required
						placeholder="https://"
						aria-label="Address of a web page"
					/>
					<label class="check"><input type="checkbox" name="replace" value="true" /> Replace</label>
					<button class="btn btn-sm push" type="submit">
						<Icon name="globe" size={14} /> Add a web page
					</button>
				</div>
			</form>
		</div>
	</section>
{:else if !data.offer}
	<div class="empty">There is no space you may add documents to.</div>
{:else}
	{@const offer = data.offer}
	<section class="section-card">
		<div class="sc-header"><h2>Supported inputs</h2></div>
		<div class="sc-body">
			<div class="row loose top">
				<div class="stack-xs">
					<span class="caption">File formats</span>
					<div class="row tight">
						{#each ['PDF', 'DOCX', 'DOC', 'HTML', 'MD', 'TXT', 'JSON'] as format (format)}
							<span class="fmt-badge">{format}</span>
						{/each}
					</div>
				</div>
				<div class="stack-xs">
					<span class="caption">Languages</span>
					<span class="muted small">BG · HR · DE · EN · MK · RU · SR · SL</span>
				</div>
			</div>
		</div>
	</section>

	<div class="stack">
		<div class="tabs pills" id="ingestTabs" role="tablist" aria-label="Ingest source">
			{#each TABS as [key, label] (key)}
				<button
					type="button"
					class="tab"
					id="ingest-tab-{key}"
					role="tab"
					aria-selected={tab === key}
					aria-controls="tab-{key}"
					onclick={() => (tab = key)}
				>
					{label}
				</button>
			{/each}
		</div>

		<div
			id="tab-url"
			class="section-card"
			class:hidden={tab !== 'url'}
			role="tabpanel"
			aria-labelledby="ingest-tab-url"
		>
			<div class="sc-body">
				<form
					class="stack"
					method="post"
					action="?/ingest"
					use:enhance={stays(startsJob(running, 'ingest'))}
				>
					<input type="hidden" name="ingest_type" value="url" />
					<div class="field">
						<label for="url-url">URL</label>
						<input
							type="url"
							id="url-url"
							name="url"
							placeholder="https://example.com/document"
							oninput={(event) =>
								(urlJson = event.currentTarget.value.toLowerCase().split('?')[0].endsWith('.json'))}
						/>
					</div>
					<div class="grid-form">
						{@render docType('url-doc-type')}
						{@render sourceVersion('url-source-version', offer.today)}
					</div>
					{@render supersedes('url', offer)}
					<div class="opts-group">
						<div class="opts-header">Options</div>
						{@render conversion('url', 'Auto follows the global dashboard setting.')}
						{@render security('url', offer.settings.security, true)}
						{@render language(
							'url',
							`Auto: validation ${offer.settings.language ? 'is ON' : 'is OFF'} globally.`
						)}
						{@render json('url', urlJson)}
					</div>
					{@render submit('Ingest', running.busy === 'ingest')}
				</form>
			</div>
		</div>

		<div
			id="tab-bulk"
			class="section-card"
			class:hidden={tab !== 'bulk'}
			role="tabpanel"
			aria-labelledby="ingest-tab-bulk"
		>
			<div class="sc-body">
				<form
					class="stack"
					method="post"
					action="?/urls"
					use:enhance={stays(startsJob(running, 'urls'))}
				>
					<div class="field">
						<label for="bulk-urls">URLs</label>
						<textarea
							id="bulk-urls"
							class="mono"
							name="urls_text"
							rows="8"
							aria-describedby="bulk-urls-hint"
							placeholder={'https://example.com/doc1\nhttps://example.com/doc2'}></textarea>
						<p class="hint" id="bulk-urls-hint">One per line.</p>
					</div>
					<div class="grid-form">
						{@render docType('bulk-doc-type')}
						{@render sourceVersion('bulk-source-version', offer.today)}
					</div>
					<div class="opts-group">
						<div class="opts-header">Options</div>
						{@render conversion('bulk', 'Applied to all URLs. Auto follows the global setting.')}
						{@render security('bulk', offer.settings.security, false)}
						{@render language(
							'bulk',
							'Applied to all URLs. Auto follows the global dashboard setting.'
						)}
					</div>
					{@render submit('Ingest all', running.busy === 'urls')}
				</form>
			</div>
		</div>

		<div
			id="tab-file"
			class="section-card"
			class:hidden={tab !== 'file'}
			role="tabpanel"
			aria-labelledby="ingest-tab-file"
		>
			<div class="sc-body">
				<form
					class="stack"
					method="post"
					action="?/ingest"
					enctype="multipart/form-data"
					use:enhance={stays(startsJob(running, 'ingest'))}
				>
					<input type="hidden" name="ingest_type" value="file" />
					<div class="field">
						<label for="file-file">File</label>
						<input
							type="file"
							id="file-file"
							name="file"
							accept=".pdf,.docx,.doc,.html,.htm,.md,.txt,.json"
							onchange={(event) => {
								const chosen = event.currentTarget.files?.[0];
								fileJson = !!chosen && chosen.name.toLowerCase().endsWith('.json');
							}}
						/>
						<p class="hint">PDF · DOCX · DOC · HTML · MD · TXT · JSON</p>
					</div>
					<div class="grid-form">
						{@render docType('file-doc-type')}
						{@render sourceVersion('file-source-version', offer.today)}
					</div>
					{@render supersedes('file', offer)}
					<div class="opts-group">
						<div class="opts-header">Options</div>
						{@render conversion('file', 'Auto follows the global dashboard setting.')}
						{@render security('file', offer.settings.security, true)}
						{@render language(
							'file',
							`Auto: validation ${offer.settings.language ? 'is ON' : 'is OFF'} globally.`
						)}
						{@render json('file', fileJson)}
					</div>
					{@render submit('Ingest', running.busy === 'ingest')}
				</form>
			</div>
		</div>
	</div>

	<div id="ingest-result">
		{#if result?.job}
			{#key result.job}
				<JobStatus id={result.job} job={null} />
			{/key}
		{:else if result}
			<Messages error={result.message ?? null} />
		{/if}
	</div>
{/if}
