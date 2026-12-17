<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import Withdraw from '#lib/components/sharing/Withdraw.svelte';
	import type { ProposalLine, TypeLine } from '#lib/api/levels.ts';
	import { doneText } from '#lib/levels/done.ts';
	import { toWhom } from '#lib/levels/sharing.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const BADGES = {
		open: ['info', 'waiting'],
		approved: ['good', 'approved'],
		declined: ['neutral', 'declined']
	} as const;
</script>

<svelte:head>
	<title>Review · pacod-kb</title>
</svelte:head>

{#snippet named(p: ProposalLine & { type: TypeLine | null })}
	{#if p.type}<TypeIcon name={p.type.icon} />{:else}<Icon name="file-text" />{/if}
	<span class="strong break">{p.title}</span>{#if p.type}{' '}<span class="small muted">
			{p.type.name}
		</span>{/if}
{/snippet}

<header class="page-header">
	<div>
		<h1 class="page-title">Review</h1>
		<p class="page-subtitle">
			What others would like to share, what became of what you proposed, and what is new on the web
			pages you keep.
		</p>
	</div>
</header>

<Messages done={doneText(page.url)} />

{#if !data.to_decide.length && !data.mine.length && !data.news.length}
	<div class="empty">Nothing is proposed. To share something, open it and choose “Share”.</div>
{/if}

{#if data.to_decide.length}
	<section class="section-card">
		<div class="sc-header"><h2>For you to decide</h2></div>
		<div class="sc-body">
			<div class="list">
				{#each data.to_decide as p (p.id)}
					<a href={at(`/spaces/proposals/${p.id}`)}>
						<span class="spread">
							<span class="row tight">{@render named(p)}</span>
							<span class="small muted">
								{#if data.names[p.space]}{data.names[p.space]},{' '}{/if}{p.made_by.name ||
									'someone'}, {p.made_at.slice(0, 10)}
							</span>
						</span>
					</a>
				{/each}
			</div>
		</div>
	</section>
{/if}

{#if data.news.length}
	<section class="section-card">
		<div class="sc-header"><h2>New on web pages</h2></div>
		<div class="sc-body">
			<div class="list">
				{#each data.news as e (e.id)}
					<a href={at(`/spaces/entries/${e.id}`)}>
						<span class="spread">
							<span class="row tight">
								<TypeIcon name={e.type.icon} /> <span class="strong break">{e.title}</span>
								<span class="small muted">{e.type.name}</span>
							</span>
							<span class="small muted">
								{#if data.names[e.space]}{data.names[e.space]},{' '}{/if}since {e.since.slice(
									0,
									10
								)}
							</span>
						</span>
					</a>
				{/each}
			</div>
		</div>
	</section>
{/if}

{#if data.mine.length}
	<section class="section-card">
		<div class="sc-header"><h2>What you proposed</h2></div>
		<div class="table-wrap">
			<table class="compact stack-table">
				<thead>
					<tr>
						<th>What</th>
						<th>To</th>
						<th class="table-col-date">When</th>
						<th class="table-col-status">Now</th>
						<th class="num"></th>
					</tr>
				</thead>
				<tbody>
					{#each data.mine as p (p.id)}
						{@const [tone, word] = BADGES[p.status]}
						<tr>
							<td data-label="What">
								<a
									class="plain-link row tight"
									href={at(`/spaces/${p.kind === 'entry' ? 'entries' : 'documents'}/${p.source}`)}
								>
									{@render named(p)}
								</a>
							</td>
							<td data-label="To">{toWhom(p.to)}</td>
							<td data-label="When" class="muted nowrap">{p.made_at.slice(0, 10)}</td>
							<td data-label="Now">
								<span class="badge {tone}">{word}</span>{#if p.reason}{' '}<span
										class="small break"
									>
										{p.reason}
									</span>{/if}
							</td>
							<td class="num">
								{#if p.status === 'open'}<Withdraw proposal={p.id} />{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
{/if}
