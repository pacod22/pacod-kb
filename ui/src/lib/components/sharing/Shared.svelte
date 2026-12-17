<!-- On an entry's or a document's page: where it is shared, proposed or declined, and its copies
and originals (sharing/_macros.html standing). Only who may change it is told where it can go;
anyone who reads it sees its copies and originals they may read. -->
<script lang="ts">
	import type { EntryBrief, SharingTarget } from '#lib/api/levels.ts';
	import { standingOf, toWhom } from '#lib/levels/sharing.ts';
	import { at } from '#lib/paths.ts';
	import Named from '../entries/Named.svelte';
	import Withdraw from './Withdraw.svelte';

	let {
		kind,
		source,
		names = {},
		here = ''
	}: {
		kind: 'entries' | 'documents';
		source: {
			id: string;
			sharing: SharingTarget[];
			/** An entry's; a document has none. */
			copies?: EntryBrief[];
			originals?: EntryBrief[];
		};
		names?: Record<string, string>;
		here?: string;
	} = $props();
	const shown = $derived(standingOf(source));
</script>

{#if shown.rows.length || shown.copies.length || shown.originals.length}
	<section class="section-card">
		<div class="sc-header"><h2>Shared</h2></div>
		<div class="sc-body">
			<dl class="facts">
				{#each shown.rows as x (x.space)}
					<dt>{toWhom(x)}</dt>
					<dd class="row tight">
						{#if x.copied}
							<span>
								{#if x.copy}<a href={at(`/spaces/${kind}/${x.copy}`)}>A copy is there</a>{:else}A
									copy is there{/if}{#if x.behind && !x.proposal}. This one <a
										href={at(`/spaces/${kind}/${source.id}/share`)}
									>
										has changed since
									</a>{/if}.
							</span>
						{/if}
						{#if x.proposal}
							<span>
								{x.copied ? 'The change is proposed' : 'Proposed'} since {x.proposal.made_at.slice(
									0,
									10
								)}, and not yet decided.
							</span>
							<Withdraw proposal={x.proposal.id} to={source.id} />
						{:else if x.declined}
							<span class="break">
								Declined on {(x.declined.decided_at ?? '').slice(0, 10)}{#if x.declined.reason}:
									<q>{x.declined.reason}</q>{/if}
							</span>
						{/if}
					</dd>
				{/each}
				{#if shown.copies.length}
					<dt>Copies</dt>
					<dd>
						<span class="row tight">
							{#each shown.copies as x (x.id)}<Named entry={x} {names} {here} />{/each}
						</span>
					</dd>
				{/if}
				{#if shown.originals.length}
					<dt>Copied from</dt>
					<dd>
						<span class="row tight">
							{#each shown.originals as x (x.id)}<Named entry={x} {names} {here} />{/each}
						</span>
					</dd>
				{/if}
			</dl>
		</div>
	</section>
{/if}
