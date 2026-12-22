<!-- Activity (activity/index.html, _runs.html, _retention.html): how long the log is kept, and its
     runs, newest first, with filters. The filters are a GET form and the paging links, so both work
     without scripts (Python's paging was htmx's alone). How long it is kept is the page's
     `?/retention`, said in its own section. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Messages from '#lib/components/Messages.svelte';
	import { actionHere, keeping } from '#lib/forms.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();

	const retention = $derived(form && 'retention' in form ? form.retention : data.retention);
	const interaction = $derived(
		data.filters.interaction_id !== null && data.filters.interaction_id !== '0'
			? data.filters.interaction_id
			: null
	);
	const STATUSES = ['ok', 'error', 'running'];
</script>

<svelte:head>
	<title>Activity · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<h1 class="page-title">Activity</h1>
		<p class="page-subtitle">
			What AI, searches and AI agents were asked, and what they answered: readings, ingests,
			searches and agents' tool calls, each with its steps.
		</p>
	</div>
</header>

<div class="stack-lg">
	<section id="activity-retention" class="section-card">
		<div class="sc-header">
			<h2>Kept for</h2>
			{#if retention}<span class="badge neutral">{retention.days} days</span>{/if}
		</div>
		<div class="sc-body">
			<Messages
				done={form && 'saved' in form && form.saved
					? 'Saved: older runs go at the next sweep, within six hours.'
					: null}
				error={form && 'error' in form ? (form.error ?? null) : null}
			/>
			{#if retention}
				<p class="small muted">
					Runs are kept {retention.days} days{#if retention.deployment}, the deployment's number
						(KB_TRACE_RETENTION_DAYS){:else}, set here (the deployment's is {retention.deploymentDays}){/if}.
					They hold the texts AI and agents read and answered, of private spaces too, and only kb's
					administrators see them. Erasing a document, an entry or a space blanks what any run kept
					of it.
				</p>
				<!-- Posted with the address's filters (`actionHere`), so the runs shown stay as they
				     are after a save. `keeping`: Kit's reset would empty the box, and the reload set it again only if the
				     days changed. Made again for each load: "Use the deployment's" saves without the box,
				     which would keep days typed there. Keyed on the load's own `retention`: a refusal
				     brings its own, and keeps what was typed. -->
				{#key data.retention}
					<form
						class="row"
						method="post"
						action={actionHere(page.url, 'retention')}
						use:enhance={stays(keeping)}
					>
						<label for="activity-days">Days</label>
						<input
							id="activity-days"
							class="w-xs"
							type="number"
							name="days"
							min="1"
							max="3650"
							value={retention.days}
							required
						/>
						<button class="btn btn-sm" type="submit">Save</button>
						{#if retention.console}
							<button
								class="btn btn-sm btn-quiet"
								type="submit"
								name="deployment"
								value="1"
								formnovalidate
							>
								Use the deployment's {retention.deploymentDays}
							</button>
						{/if}
					</form>
				{/key}
			{:else}
				<p class="small muted">How long runs are kept cannot be read now.</p>
			{/if}
		</div>
	</section>

	<section id="activity-runs" class="section-card">
		<div class="sc-header">
			<h2>Runs</h2>
			<span class="badge neutral">{data.total} total</span>
		</div>
		<div class="sc-body">
			<form class="grid-form" action={at('/activity')} method="get" data-sveltekit-reset="false">
				<div class="field">
					<label for="activity-kind">Kind</label>
					<select id="activity-kind" class="sm" name="kind">
						<option value="">Every kind</option>
						{#each data.kinds as [kind, label] (kind)}
							<option value={kind} selected={data.filters.kind === kind}>{label}</option>
						{/each}
					</select>
				</div>
				<div class="field">
					<label for="activity-status">Status</label>
					<select id="activity-status" class="sm" name="status">
						<option value="">Any</option>
						{#each STATUSES as status (status)}
							<option value={status} selected={data.filters.status === status}>{status}</option>
						{/each}
					</select>
				</div>
				<div class="field">
					<label for="activity-words">Title holds</label>
					<input
						id="activity-words"
						class="sm"
						name="words"
						value={data.filters.words}
						placeholder="file, tool or query"
					/>
				</div>
				<div class="field">
					<label for="activity-actor">Person</label>
					<input
						id="activity-actor"
						class="sm"
						name="actor"
						value={data.filters.actor}
						placeholder="usr_…"
					/>
				</div>
				<div class="field">
					<label for="activity-agent">AI agent</label>
					<input
						id="activity-agent"
						class="sm"
						name="agent"
						value={data.filters.agent}
						placeholder="agent id"
					/>
				</div>
				{#if interaction !== null}
					<input type="hidden" name="interaction_id" value={interaction} />
				{/if}
				{#if data.filters.doc_id}
					<input type="hidden" name="doc_id" value={data.filters.doc_id} />
				{/if}
				<div class="row">
					<button class="btn btn-sm" type="submit">Apply</button>
					{#if interaction !== null || data.filters.doc_id}
						<a class="btn btn-sm btn-quiet" href={at('/activity')}>Show all</a>
					{/if}
				</div>
			</form>

			{#if interaction !== null}
				<p class="small muted">The runs that made AI call #{interaction}.</p>
			{/if}

			{#if !data.rows.length}
				<div class="empty">
					No runs{#if data.filtered}{' like these'}{/if}.
				</div>
			{:else}
				<div class="table-shell">
					<table class="compact stack-table">
						<thead>
							<tr>
								<th class="table-col-job-time">Started</th>
								<th class="table-col-job-type">Kind</th>
								<th class="table-col-fill">What</th>
								<th>Who</th>
								<th class="num">Steps</th>
								<th class="num">Tokens</th>
								<th class="num">Cost</th>
								<th class="num">Time</th>
								<th class="table-col-job-status">Status</th>
							</tr>
						</thead>
						<tbody>
							{#each data.rows as row, i (i)}
								<tr>
									<td data-label="Started" class="muted xs nowrap">{row.started}</td>
									<td data-label="Kind">
										<span class="fmt-badge">{row.kind}</span>{#if row.level}{' '}<span
												class="badge info"
											>
												space
											</span>{/if}
									</td>
									<td data-label="What" class="table-col-fill">
										<a href={at(row.href)} title={row.title}>{row.title}</a>
									</td>
									<td data-label="Who" class="xs nowrap">
										<code class="small" title={row.whoWhole}>{row.who}</code>
									</td>
									<td data-label="Steps" class="num">{row.steps}</td>
									<td data-label="Tokens" class="num">{row.tokens}</td>
									<td data-label="Cost" class="num">
										{#if row.cost !== null}{row.cost}{:else}<span class="muted">-</span>{/if}
									</td>
									<td data-label="Time" class="num nowrap">{row.time}</td>
									<td data-label="Status">
										<span class="badge {row.tone}">{row.status}</span>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}

			<div class="spread">
				<span class="small muted">{data.paging.shown}</span>
				<div class="row tight">
					{#if data.paging.newer}
						<a class="btn btn-sm" href={at(data.paging.newer)}>← Newer</a>
					{:else}
						<button class="btn btn-sm" type="button" disabled>← Newer</button>
					{/if}
					{#if data.paging.older}
						<a class="btn btn-sm" href={at(data.paging.older)}>Older →</a>
					{:else}
						<button class="btn btn-sm" type="button" disabled>Older →</button>
					{/if}
				</div>
			</div>
		</div>
	</section>
</div>
