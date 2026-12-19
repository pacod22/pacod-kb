<!-- A collection's Manage tab (the Manage tab of qdrant/collection.html): renaming it and deleting
     it (an admin's; a collection a project owns goes, or changes, with its project, so it offers
     neither), its aliases, and its snapshots: made (an editor's), downloaded, deleted (an admin's).
     A rename, a snapshot made or deleted wait on Qdrant and may take minutes: their buttons say so
     while one is on its way, and nothing else is sent meanwhile. Each question is read when its
     form is sent: Kit keeps the submit function it was first given, and this page is the same one
     for the next collection, or the next row. -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { page } from '$app/state';
	import Notice from '#lib/components/broker/Notice.svelte';
	import * as jinja from '#lib/jinja.ts';
	import { at } from '#lib/paths.ts';
	import type { Said } from '#lib/server/qdrant.ts';
	import { stays } from '#lib/stays.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const name = $derived(page.params.collection ?? '');
	const base = $derived(at(`/qdrant/${encodeURIComponent(name)}`));
	const said = $derived(form as Said | null | undefined);
	const saidBy = (which: string) => (said?.which === which ? said : null);
	const aliases = $derived(Array.isArray(data.info.aliases) ? data.info.aliases : []);
	const owned = $derived(data.info.project != null);

	let busy = $state<string | null>(null);
	/** One change at a time, asked first when `question` gives one; `which` names it (a row's, by
	 * its snapshot) for its button's spinner. */
	const sending =
		(which: () => string, question?: () => string): SubmitFunction =>
		({ cancel }) => {
			if (busy !== null || (question && !confirm(question()))) return cancel();
			busy = which();
			return async ({ update }) => {
				await update();
				busy = null;
			};
		};
</script>

{#if data.renamed}
	<Notice tone="good"><span>Renamed {data.renamed} → {name}.</span></Notice>
{/if}

{#if data.admin && owned}
	<p class="muted small">
		The project {data.info.project} keeps its documents here: change or delete the project.
	</p>
{:else if data.admin}
	<section class="section-card mw-prose">
		<div class="sc-header"><h2>Rename collection</h2></div>
		<div class="sc-body">
			<form
				method="post"
				action="?/rename"
				use:enhance={stays(
					sending(
						() => 'rename',
						() => `Rename '${name}'? All points will be copied to a new collection.`
					)
				)}
			>
				<div class="row nowrap">
					<input
						type="text"
						class="sm grow"
						name="new_name"
						aria-label="New name"
						placeholder="new name"
						required
					/>
					<button type="submit" class="btn btn-sm" disabled={busy !== null}>
						{#if busy === 'rename'}<span class="spinner" aria-hidden="true"></span>{/if}
						Rename
					</button>
				</div>
			</form>
			{#if saidBy('rename')}
				<Notice tone="bad"><span>{saidBy('rename')!.message}</span></Notice>
			{/if}
		</div>
	</section>
{/if}

<div class="stack-sm">
	<h2 class="caption">Aliases</h2>
	{#if aliases.length}
		<div class="row tight">
			{#each aliases as a, i (i)}
				<span class="badge neutral">{jinja.shown(a)}</span>
			{/each}
		</div>
	{:else}
		<p class="muted small">No aliases.</p>
	{/if}
</div>

<section class="section-card">
	<div class="sc-header">
		<h2>Snapshots</h2>
		{#if data.editor && data.snapshots}
			<form method="post" action="?/snapshot" use:enhance={stays(sending(() => 'snapshot'))}>
				<button type="submit" class="btn btn-sm" disabled={busy !== null}>
					{#if busy === 'snapshot'}<span class="spinner" aria-hidden="true"></span>{/if}
					Create snapshot
				</button>
			</form>
		{/if}
	</div>
	<div class="sc-body">
		{#if saidBy('snapshot')}
			<Notice tone={saidBy('snapshot')!.tone === 'good' ? 'good' : 'bad'}>
				<span>{saidBy('snapshot')!.message}</span>
			</Notice>
		{/if}
		{#if saidBy('deleteSnapshot')}
			<Notice tone={saidBy('deleteSnapshot')!.tone === 'good' ? 'warn' : 'bad'}>
				<span>{saidBy('deleteSnapshot')!.message}</span>
			</Notice>
		{/if}
		{#if data.unlisted}
			<Notice tone="bad"><span>{data.unlisted}</span></Notice>
		{:else if !data.snapshots?.length}
			<p class="muted small">No snapshots.</p>
		{:else}
			<div class="table-wrap">
				<table class="compact">
					<thead>
						<tr><th>Name</th><th class="num">Size</th><th>Actions</th></tr>
					</thead>
					<tbody>
						{#each data.snapshots as s, i (i)}
							<tr>
								<td><code class="xs">{s.shown}</code></td>
								<td class="num">{s.size}</td>
								<td>
									<div class="row tight">
										{#if s.name !== null}
											<a
												class="btn btn-xs"
												href={`${base}/snapshots/${encodeURIComponent(s.name)}/download`}
											>
												Download
											</a>
											{#if data.admin}
												<form
													method="post"
													action="?/deleteSnapshot"
													use:enhance={stays(
														sending(
															() => `deleteSnapshot ${s.name}`,
															() => `Delete snapshot '${s.name}'?`
														)
													)}
												>
													<input type="hidden" name="name" value={s.name} />
													<button
														type="submit"
														class="btn btn-xs btn-quiet danger"
														disabled={busy !== null}
													>
														{#if busy === `deleteSnapshot ${s.name}`}<span
																class="spinner"
																aria-hidden="true"
															></span>{/if}
														Delete
													</button>
												</form>
											{/if}
										{/if}
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</section>

{#if data.admin && !owned}
	<section class="section-card danger mw-prose">
		<div class="sc-header"><h2>Danger zone</h2></div>
		<div class="sc-body">
			<p class="small muted">Permanently deletes this collection and all its vectors.</p>
			{#if saidBy('delete')}
				<Notice tone="bad"><span>{saidBy('delete')!.message}</span></Notice>
			{/if}
			<form
				method="post"
				action="?/delete"
				use:enhance={stays(
					sending(
						() => 'delete',
						() => `DELETE collection '${name}' permanently? This cannot be undone.`
					)
				)}
			>
				<button type="submit" class="btn btn-sm btn-danger" disabled={busy !== null}>
					Delete collection
				</button>
			</form>
		</div>
	</section>
{/if}
