<!-- Ingest (pipeline/ingest.html, _ingest_space.html): where a document goes, a space the person
     may add to, and the one form that adds files, a folder and web pages there through kb-api.
     Every space offers the same reading options, in Basic mode and, where its policy has it,
     Advanced mode, which converts by AI (pacod-main proposals/pacod-kb.md).
     The form posts to this page's own action as a plain form: done, the browser goes on to the
     space's Documents; refused, Ingest is drawn again with why (`error`). With scripts, each file
     is sent by itself, then the web pages together (`sendEach`). -->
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
		urlsOf,
		type IngestData,
		type SentFile
	} from '#lib/pipeline/ingest.ts';

	let { data, error = null }: { data: IngestData; error?: string | null } = $props();

	const DOC_TYPES: [string, string[]][] = [
		['Legal', ['legal_code', 'regulation', 'directive', 'decision', 'circular']],
		['Content', ['article', 'paper', 'report', 'document', 'guide']],
		['General', ['generic', 'web_page']]
	];

	/** Basic or Advanced: Advanced converts by AI, so its conversion offers nothing else. */
	let mode = $state<'basic' | 'advanced'>('basic');
	/** Advanced chosen, where the space chosen has it (another may have been chosen since). */
	const advanced = $derived(
		mode === 'advanced' && !!data.place && policyOf(data.place.space).advanced
	);

	/** What a setting of the pipeline's is, for the hints: unknown to those without a kb role. */
	const globally = (on: boolean | undefined) =>
		on === undefined ? 'follows the knowledge base’s setting' : on ? 'is ON' : 'is OFF';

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

	/** What the person sees of an upload in progress, and of what it could not add. */
	let sending = $state<string | null>(null);
	let lost = $state<string[]>([]);

	/** One request to the form's action, answered as Kit's enhanced forms are
	 * (`x-sveltekit-action`), read by `sentFile` (`name`: what its lines name). */
	async function post(
		action: string,
		body: FormData,
		name: string,
		documents: string
	): Promise<SentFile> {
		try {
			const response = await fetch(action, {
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
			return sentFile(name, response.status, result, documents);
		} catch {
			return { added: false, stop: false, line: `${name}: the browser could not send it.` };
		}
	}

	/**
	 * Each file goes in a request of its own, to the form's action; then the web pages, together.
	 * Each file is read first (`readFirst`: Firefox stalls sending one it cannot read). A file the
	 * browser cannot read or send, or that the server refuses, is the only one lost: it is said,
	 * and the others are added, unless the sign-in ended or the person may not add here (it stops
	 * there). While it sends, the form is not sent again: a second submit would post it whole.
	 * Without scripts, or with web pages alone, the form is sent whole.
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
		if (!picked.length || !data.place) return; // web pages alone, or nothing: the server says
		event.preventDefault();
		const documents = at(`/spaces/${data.place.id}/documents`);
		const fields = new FormData(form);
		fields.delete('files');
		fields.delete('paths');
		const pages = fields
			.getAll('url')
			.filter((u) => typeof u === 'string')
			.join('\n');
		fields.delete('url');
		const withFields = () => {
			const body = new FormData();
			for (const [name, value] of fields) body.append(name, value);
			return body;
		};
		lost = [];
		let done = 0;
		let left = 0;
		let stopped = false;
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
				const body = withFields();
				body.append('files', read, file.name);
				if (path) body.append('paths', path);
				const sent = await post(form.action, body, file.name, documents);
				if (sent.added) {
					done += 1;
					location = sent.location;
					continue;
				}
				lost.push(sent.line);
				if (sent.stop) {
					left = picked.length - index - 1;
					stopped = true;
					break;
				}
			}
			if (urlsOf(pages).length) {
				if (stopped) lost.push('The web pages were not sent.');
				else {
					sending = 'the web pages';
					const body = withFields();
					body.append('url', pages);
					const sent = await post(form.action, body, 'Web pages', documents);
					if (sent.added) location = sent.location;
					else lost.push(sent.line);
				}
			}
		} finally {
			sending = null;
		}
		if (!lost.length) return goto(location || documents);
		if (left) lost.push(`${left} ${left === 1 ? 'file was' : 'files were'} not sent after it.`);
		if (done) lost.push(`Added ${done} of ${picked.length} files: see the space's Documents.`);
	}
</script>

{#snippet choices(name: string, options: [string, string, string][])}
	<div class="row loose">
		{#each options as [suffix, value, label], i (suffix)}
			<label class="check">
				<input type="radio" {name} id="ingest-{suffix}" {value} checked={i === 0} />
				{label}
			</label>
		{/each}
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
	{@const query = new URLSearchParams({
		where: place.id,
		...(replacing ? { replaces: replacing.id } : {})
	})}
	<section class="section-card">
		<div class="sc-header">
			<h2 class="row tight"><KindIcon kind={place.kind} /> {place.title}</h2>
			<a class="btn btn-sm" href={at(`/spaces/${place.id}/documents`)}>Its documents</a>
		</div>
		<div class="sc-body">
			<form
				method="post"
				action={at(`/pipeline/ingest?${query}`)}
				enctype="multipart/form-data"
				class="stack"
				id="add-documents"
				onformdata={withPaths}
				onsubmit={sendEach}
			>
				{#if replacing}
					<p>
						A new version of <strong>{replacing.name}</strong>: it keeps its name, and what it said
						before is kept as its history where the space keeps one.
					</p>
					<input type="hidden" name="replaces" value={replacing.id} />
				{/if}

				{#if policy.advanced}
					<div class="stack-sm" role="radiogroup" aria-label="How to read them">
						<label class="check">
							<input
								type="radio"
								name="mode"
								value="basic"
								checked={mode === 'basic'}
								onchange={() => (mode = 'basic')}
							/>
							<span><strong>Basic</strong>: converted and indexed, for searches</span>
						</label>
						<label class="check">
							<input
								type="radio"
								name="mode"
								value="advanced"
								checked={mode === 'advanced'}
								onchange={() => (mode = 'advanced')}
							/>
							<span>
								<strong>Advanced</strong>: converted by AI and indexed, then an AI model also reads
								each document, its name and its folders, and fills in entries of this space’s types
							</span>
						</label>
					</div>
				{/if}

				<div class="grid-form">
					<div class="field">
						<label for="ingest-doc-type">Document type</label>
						<select id="ingest-doc-type" name="doc_type">
							{#each DOC_TYPES as [group, types] (group)}
								<optgroup label={group}>
									{#each types as type (type)}
										<option value={type} selected={type === 'generic'}>{type}</option>
									{/each}
								</optgroup>
							{/each}
						</select>
					</div>
				</div>
				<div class="opts-group">
					<div class="opts-header">Options</div>
					<div class="config-row">
						<div>
							<div class="config-label">Conversion</div>
							<div class="config-hint">
								{#if advanced}
									Advanced mode converts by AI.
								{:else}
									Auto follows the dashboard’s setting.
								{/if}
							</div>
						</div>
						{#if advanced}
							{@render choices('llm_convert', [['conv-ai', 'true', 'AI (LLM)']])}
						{:else}
							{@render choices('llm_convert', [
								['conv-auto', 'auto', 'Auto'],
								['conv-det', 'false', 'Deterministic'],
								['conv-ai', 'true', 'AI (LLM)']
							])}
						{/if}
					</div>
					<div class="config-row">
						<div>
							<div class="config-label">Security scan</div>
							<div class="config-hint">
								Auto: the scan {globally(data.settings?.security)}.{#if data.mayTrust}
									Bypass for known-safe content only.{/if}
							</div>
						</div>
						{#if data.mayTrust}
							{@render choices('trusted', [
								['sec-auto', 'auto', 'Auto'],
								['sec-bypass', 'true', 'Bypass (trusted)']
							])}
						{:else}
							<div class="row loose"><span class="small">Auto</span></div>
						{/if}
					</div>
					<div class="config-row">
						<div>
							<div class="config-label">Language validation</div>
							<div class="config-hint">
								Auto: validation {globally(data.settings?.language)}.
							</div>
						</div>
						{@render choices('validate_language', [
							['lang-auto', 'auto', 'Auto'],
							['lang-on', 'true', 'Enforce'],
							['lang-off', 'false', 'Skip']
						])}
					</div>
					<div class="config-row">
						<div>
							<div class="config-label">JSON handling</div>
						</div>
						{@render choices('json_convert', [
							['json-md', 'true', 'Convert to Markdown'],
							['json-raw', 'false', 'Store as raw JSON']
						])}
					</div>
					<div class="config-row">
						<div>
							<div class="config-label">Vector store</div>
							<div class="config-hint">
								Off: indexed for keyword search alone. A search by meaning, and the agents’ passage
								search, do not find them.
							</div>
						</div>
						<div class="row loose">
							<!-- Unticked, the box sends nothing: this says no, and a ticked box after it yes. -->
							<input type="hidden" name="vectors" value="false" />
							<label class="check">
								<input type="checkbox" name="vectors" value="true" checked />
								Index in the vector store (search by meaning)
							</label>
						</div>
					</div>
				</div>

				{#if replacing}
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
					<div class="field">
						<label for="ingest-pages">and web pages</label>
						<textarea
							id="ingest-pages"
							class="mono"
							name="url"
							rows="3"
							aria-describedby="ingest-pages-hint"
							placeholder={'https://example.com/page\nhttps://example.com/another'}></textarea>
						<p class="hint" id="ingest-pages-hint">One address a line.</p>
					</div>
				{/if}

				<p class="hint">
					AI conversion and Advanced mode send the documents to the AI provider. What an AI model is
					sent and answers is kept in this knowledge base’s log for a while (90 days unless its
					administrators chose otherwise), where its administrators can read it.
				</p>
				{#if sending !== null}
					<p class="hint" role="status">Adding {sending}</p>
				{/if}
				<Messages error={lost.length ? lost.join('\n') : null} />
				{#if !replacing}
					<p class="hint">
						A file or web page that failed here is read again in its place when it is added again,
						without “Replace”; the others of the same name are left as they are. In Advanced mode,
						an AI model then reads it for entries.
					</p>
				{/if}
				<div class="row">
					{#if !replacing}
						<label class="check">
							<input type="checkbox" name="replace" value="true" /> Replace files and web pages of the
							same name
						</label>
					{/if}
					<button class="btn btn-sm btn-primary push" type="submit" disabled={sending !== null}>
						<Icon name="upload" size={14} />
						{replacing ? 'Upload the new version' : 'Add'}
					</button>
				</div>
			</form>
		</div>
	</section>
{:else}
	<div class="empty">There is no space you may add documents to.</div>
{/if}
