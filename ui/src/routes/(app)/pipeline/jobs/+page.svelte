<!-- Recent jobs (pipeline/jobs.html, _jobs_table.html). While a job runs the list is looked at
     again every 2 s. Restart and Delete ask first and stay on the list, which is looked at again,
     as htmx swapped the table; without scripts they go where the Python UI's forms went. -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import { atLeast } from '#lib/nav.ts';
	import { at } from '#lib/paths.ts';
	import { automatic, cellOf, finished, settled, when } from '#lib/pipeline/jobs.ts';
	import { head } from '#lib/python.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const may = $derived(atLeast(data.person.role, 'editor'));

	/** What the last restart or delete was refused for, said above the table. */
	let refused: string | null = $state(null);

	$effect(() => {
		if (!data.running) return;
		const again = setTimeout(() => invalidate('kb:jobs'), 2000);
		return () => clearTimeout(again);
	});

	const onTable =
		(question: string): SubmitFunction =>
		({ cancel }) => {
			if (!confirm(question)) {
				cancel();
				return;
			}
			return async ({ result }) => {
				// An answer that never came is said by `stays`, the list kept as it is.
				if (result.type === 'error') return;
				refused =
					result.type === 'failure' ? String(result.data?.message ?? 'It was refused.') : null;
				await invalidate('kb:jobs');
			};
		};

	function refresh(event: MouseEvent) {
		event.preventDefault();
		refused = null;
		invalidate('kb:jobs');
	}
</script>

<svelte:head>
	<title>Jobs · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Recent jobs</h1>
		<p class="page-subtitle">Background task history and operation results.</p>
	</div>
	<div class="page-actions">
		<a class="btn btn-sm" href={at('/pipeline/jobs')} onclick={refresh}>
			<Icon name="refresh-cw" size={14} /> Refresh
		</a>
	</div>
</header>

<div id="jobs-table" class="stack-sm">
	<Messages error={refused ?? form?.message ?? null} />
	{#if data.jobs.length === 0}
		<div class="empty">No jobs yet.</div>
	{:else}
		<div class="table-shell">
			<table class="compact stack-table">
				<thead>
					<tr>
						<th class="table-col-job-id">ID</th>
						<th class="table-col-job-type">Type</th>
						<th class="table-col-job-status">Status</th>
						<th class="table-col-job-time">Created</th>
						<th class="table-col-job-time">Finished</th>
						<th>Result</th>
						<th class="num">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each data.jobs as j (j.job_id)}
						{@const cell = cellOf(j)}
						<tr>
							<td data-label="ID"><code>{head(j.job_id, 12)}...</code></td>
							<td data-label="Type">
								<span class="mono xs">{j.type}</span>
								{#if automatic(j)}
									<span class="badge neutral">auto</span>
								{/if}
							</td>
							<td data-label="Status"><span class="job-badge job-{j.status}">{j.status}</span></td>
							<td data-label="Created" class="muted xs nowrap">{when(j.created_at)}</td>
							<td data-label="Finished" class="muted xs nowrap">{finished(j)}</td>
							<td data-label="Result">
								{#if cell.kind === 'progress'}
									<div class="stack-xs">
										{#if cell.percent !== null}
											<div class="row nowrap">
												<span
													class="meter"
													role="progressbar"
													aria-label="Job progress"
													aria-valuemin="0"
													aria-valuemax="100"
													aria-valuenow={Number(cell.percent)}
												>
													<span style="width: {cell.percent}%"></span>
												</span>
												<span class="muted xs">{cell.percent}%</span>
											</div>
										{/if}
										{#if cell.message}
											<span class="muted xs">{cell.message}</span>
										{/if}
										{#if cell.percent === null && !cell.message}
											<span class="spinner" aria-hidden="true"></span>
										{/if}
									</div>
								{:else if cell.kind === 'error'}
									<span class="text-danger xs">{cell.text}</span>
								{:else if cell.kind === 'scan'}
									{#if cell.lines === null}
										<span class="muted xs">nothing processed</span>
									{:else}
										<ul class="list-plain stack-xs xs">
											{#each cell.lines as f, i (i)}
												<li>
													<code>{f.name}</code> -
													{#if f.how === 'ingested'}
														<span class="text-success">ingested</span>
														<code class="muted">{f.doc}</code>
														<span class="muted">({f.chunks} chunks)</span>
													{:else if f.how === 'skipped'}
														<span class="muted">already known</span>
														<code class="muted">{f.doc}</code>
													{:else if f.how === 'sent'}
														<span class="text-success">sent to kb-api</span>
														<code class="muted">{f.doc}</code>
													{:else if f.how === 'waiting'}
														<span class="muted">waits for kb-api</span>
													{:else}
														<span class="text-danger">error</span>
														<span class="muted">{f.error}</span>
													{/if}
												</li>
											{/each}
										</ul>
									{/if}
								{:else if cell.kind === 'urls'}
									<div class="stack-xs">
										<p class="xs">
											{#if cell.ingested}<span class="text-success strong">
													{cell.ingested} ingested
												</span>{/if}
											{#if cell.skipped}<span class="muted">{cell.skipped} skipped</span>{/if}
											{#if cell.failed}<span class="text-danger">{cell.failed} failed</span>{/if}
										</p>
										{#if cell.lines.length > 0}
											<ul class="list-plain stack-xs xs">
												{#each cell.lines as u, i (i)}
													<li>
														<span class="muted break-all">{u.name}</span> -
														{#if u.how === 'ingested'}
															<span class="text-success">ingested</span>
															<code class="muted">{u.doc}</code>
															<span class="muted">({u.chunks} chunks)</span>
														{:else if u.how === 'skipped'}
															<span class="muted">already known</span>
														{:else}
															<span class="text-danger">error</span>
															<span class="muted">{u.error}</span>
														{/if}
													</li>
												{/each}
											</ul>
										{/if}
									</div>
								{:else if cell.kind === 'doc'}
									<span class="mono muted xs">{cell.doc}</span>
									{#if cell.chunks !== null}
										<span class="muted xs"> - {cell.chunks} chunks</span>
									{/if}
								{:else if cell.kind === 'counts'}
									<span class="muted xs">{cell.ok} ok, {cell.errors} err</span>
								{:else if cell.kind === 'sources'}
									<span class="muted xs">{cell.count} source(s)</span>
								{/if}
							</td>
							<td data-label="Actions">
								<div class="row tight end nowrap">
									<a
										class="btn btn-sm"
										href={at(`/pipeline/jobs/${encodeURIComponent(j.job_id)}/view`)}
									>
										View
									</a>
									{#if may && settled(j)}
										<form
											method="post"
											action="?/restart"
											use:enhance={stays(onTable(`Restart job ${head(j.job_id, 8)}?`))}
										>
											<input type="hidden" name="job" value={j.job_id} />
											<button class="btn btn-sm" type="submit">Restart</button>
										</form>
										<form
											method="post"
											action="?/delete"
											use:enhance={stays(onTable(`Delete job ${head(j.job_id, 8)} from history?`))}
										>
											<input type="hidden" name="job" value={j.job_id} />
											<button class="btn btn-sm btn-quiet danger" type="submit">Delete</button>
										</form>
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
