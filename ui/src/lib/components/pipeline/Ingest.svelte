<!-- Ingest (pipeline/ingest.html, _ingest_space.html): where a document goes, a space the person
     may add to, and the forms that add it there through kb-api. Its policy says what they offer:
     Basic and Advanced where its documents may be read for entries, the shared projects' reading
     options where it offers them (pacod-main proposals/pacod-kb.md).
     The forms post to the space's own addresses as plain forms, as the Python UI's did: done, the
     browser goes on to its Documents; refused, Ingest is drawn there again with why (`error`).
     With scripts, the files' form sends each file by itself (`sendEach`). -->
<script lang="ts">
	import { deserialize } from '$app/forms';
	import { goto } from '$app/navigation';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import KindIcon from '#lib/components/levels/KindIcon.svelte';
	import { at } from '#lib/paths.ts';
	import { policyOf } from '#lib/api/levels.ts';
	import { UPLOAD_MOST } from '#lib/limits.ts';
	import {
		folderOf,
		hiddenFile,
		readFirst,
		sentFile,
		type IngestData,
		type SentFile
	} from '#lib/pipeline/ingest.ts';

	let { data, error = null }: { data: IngestData; error?: string | null } = $props();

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

	/** What the person sees of an upload in progress, and of the files it could not add. */
	let sending = $state<string | null>(null);
	let lost = $state<string[]>([]);

	/**
	 * Each file goes in a request of its own, to the same action, which answers as it does to Kit's
	 * enhanced forms (`x-sveltekit-action`); `sentFile` reads each answer. Each is read first
	 * (`readFirst`: Firefox stalls sending one it cannot read). A file the browser cannot read or
	 * send, or that the server refuses, is the only one lost: it is said, and the others are added,
	 * unless the sign-in ended or the person may not add here (it stops there). While it sends, the
	 * form is not sent again: a second submit would post it whole. Without scripts the form is sent
	 * whole, as before.
	 */
	async function sendEach(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		if (sending !== null) {
			event.preventDefault();
			return;
		}
		const form = event.currentTarget;
		const picked: { file: File; path: string }[] = [];
		for (const picker of form.querySelectorAll<HTMLInputElement>('input[type=file]'))
			for (const file of picker.files ?? []) {
				const path = folderOf([file.webkitRelativePath], 0, file.name);
				if (file.name !== '' && !hiddenFile(path, file.name)) picked.push({ file, path });
			}
		if (!picked.length || !data.place) return; // the server says nothing was chosen
		event.preventDefault();
		const documents = at(`/spaces/${data.place.id}/documents`);
		const fields = new FormData(form);
		fields.delete('files');
		fields.delete('paths');
		lost = [];
		let done = 0;
		let left = 0;
		let location = '';
		try {
			for (const [index, { file, path }] of picked.entries()) {
				sending = `${index + 1} of ${picked.length}: ${file.name}`;
				const read = await readFirst(file, UPLOAD_MOST);
				if (!read) {
					lost.push(
						`${file.name}: the browser could not read it: it may have been moved, deleted or changed since it was chosen.`
					);
					continue;
				}
				let sent: SentFile;
				try {
					const body = new FormData();
					for (const [name, value] of fields) body.append(name, value);
					body.append('files', read, file.name);
					if (path) body.append('paths', path);
					const response = await fetch(form.action, {
						method: 'POST',
						body,
						headers: { 'x-sveltekit-action': 'true' }
					});
					const text = await response.text();
					let result: unknown = null;
					try {
						result = deserialize(text);
					} catch {
						// Not an action's answer: sentFile says so.
					}
					sent = sentFile(file.name, response.status, result, documents);
				} catch {
					sent = {
						added: false,
						stop: false,
						line: `${file.name}: the browser could not send it.`
					};
				}
				if (sent.added) {
					done += 1;
					location = sent.location;
					continue;
				}
				lost.push(sent.line);
				if (sent.stop) {
					left = picked.length - index - 1;
					break;
				}
			}
		} finally {
			sending = null;
		}
		if (!lost.length) return goto(location || documents);
		if (left) lost.push(`${left} ${left === 1 ? 'file was' : 'files were'} not sent after it.`);
		if (done) lost.push(`Added ${done} of ${picked.length}: see the space's Documents.`);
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

<!-- The reading options, sent to kb-api with the files or pages of a space that offers them:
     those the shared project's own forms offered but its source version and what a new document
     supersedes (kb-api keeps a replaced one's history, as the policy says). Skipping the security
     scan is offered to kb's editors alone. -->
{#snippet readingOptions(prefix: string)}
	<div class="grid-form">{@render docType(`${prefix}-doc-type`)}</div>
	<div class="opts-group">
		<div class="opts-header">Options</div>
		<div class="config-row">
			<div>
				<div class="config-label">Conversion</div>
				<div class="config-hint">Auto follows the global dashboard setting.</div>
			</div>
			{@render choices('llm_convert', prefix, [
				['conv-auto', 'auto', 'Auto'],
				['conv-det', 'false', 'Deterministic'],
				['conv-ai', 'true', 'AI (LLM)']
			])}
		</div>
		{#if data.mayTrust}
			<div class="config-row">
				<div>
					<div class="config-label">Security scan</div>
					<div class="config-hint">
						Auto: scan {data.settings?.security ? 'is ON' : 'is OFF'} globally. Bypass for known-safe
						content only.
					</div>
				</div>
				{@render choices('trusted', prefix, [
					['sec-auto', 'auto', 'Auto'],
					['sec-bypass', 'true', 'Bypass (trusted)']
				])}
			</div>
		{/if}
		<div class="config-row">
			<div>
				<div class="config-label">Language validation</div>
				<div class="config-hint">
					Auto: validation {data.settings?.language ? 'is ON' : 'is OFF'} globally.
				</div>
			</div>
			{@render choices('validate_language', prefix, [
				['lang-auto', 'auto', 'Auto'],
				['lang-on', 'true', 'Enforce'],
				['lang-off', 'false', 'Skip']
			])}
		</div>
		<div class="config-row" id="{prefix}-json-opts">
			<div>
				<div class="config-label">JSON handling</div>
			</div>
			{@render choices('json_convert', prefix, [
				['json-md', 'true', 'Convert to Markdown'],
				['json-raw', 'false', 'Store as raw JSON']
			])}
		</div>
	</div>
{/snippet}

<svelte:head>
	<title>Ingest · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Ingest document</h1>
		<p class="page-subtitle">
			Add files, a folder or web pages to a space. They are listed in its Documents, and in
			Documents here.
		</p>
	</div>
	{#if data.shared}
		<div class="page-actions">
			<a href={at('/pipeline/')} class="btn btn-sm">← Dashboard</a>
		</div>
	{/if}
</header>
<Messages done={data.done} {error} />

{#if data.groups.length && !data.replacing}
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
	{@const replacing = data.replacing}
	{@const policy = policyOf(place.space)}
	<section class="section-card">
		<div class="sc-header">
			<h2 class="row tight"><KindIcon kind={place.kind} /> {place.title}</h2>
			<a class="btn btn-sm" href={at(`/spaces/${place.id}/documents`)}>Its documents</a>
		</div>
		<div class="sc-body">
			<form
				method="post"
				action={at(
					`/spaces/${place.id}/files${replacing ? `?replaces=${encodeURIComponent(replacing.id)}` : ''}`
				)}
				enctype="multipart/form-data"
				class="stack"
				id="add-files"
				onformdata={withPaths}
				onsubmit={sendEach}
			>
				{#if replacing}
					<p>
						A new version of <strong>{replacing.name}</strong>: it keeps its name, and what it said
						before is kept as its history where the space keeps one.
					</p>
					<input type="hidden" name="replaces" value={replacing.id} />
					<label class="row tight small">
						File <input class="sm" type="file" name="files" required aria-label="File" />
					</label>
				{:else}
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
				{/if}
				{#if policy.reading_options}{@render readingOptions('space-files')}{/if}
				{#if policy.advanced}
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
				{#if sending !== null}
					<p class="hint" role="status">Adding {sending}</p>
				{/if}
				<Messages error={lost.length ? lost.join('\n') : null} />
				<div class="row">
					{#if !replacing}
						<label class="check">
							<input type="checkbox" name="replace" value="true" /> Replace files of the same name
						</label>
					{/if}
					<button class="btn btn-sm btn-primary push" type="submit" disabled={sending !== null}>
						<Icon name="upload" size={14} />
						{replacing ? 'Upload the new version' : 'Upload'}
					</button>
				</div>
			</form>
			{#if !replacing}
				<form method="post" action={at(`/spaces/${place.id}/pages`)} class="stack">
					{#if policy.reading_options}{@render readingOptions('space-page')}{/if}
					<div class="field">
						<label for="space-pages">Web pages</label>
						<textarea
							id="space-pages"
							class="mono"
							name="url"
							rows="3"
							required
							aria-describedby="space-pages-hint"
							placeholder={'https://example.com/page\nhttps://example.com/another'}></textarea>
						<p class="hint" id="space-pages-hint">One address a line.</p>
					</div>
					<div class="row">
						<label class="check">
							<input type="checkbox" name="replace" value="true" /> Replace
						</label>
						<button class="btn btn-sm push" type="submit">
							<Icon name="globe" size={14} /> Add web pages
						</button>
					</div>
				</form>
			{/if}
		</div>
	</section>
{:else}
	<div class="empty">There is no space you may add documents to.</div>
{/if}
