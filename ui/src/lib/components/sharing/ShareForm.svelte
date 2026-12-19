<!-- Sharing an entry or a document (sharing/share.html): with whom, what goes along, and a word to
those who decide. A refused proposal comes back to it as it was sent (`typed`). -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import type { DocumentRow, EntryBrief } from '#lib/api/levels.ts';
	import { doneText } from '#lib/levels/done.ts';
	import type { Place } from '#lib/levels/places.ts';
	import { toWhom, type Source, type Typed } from '#lib/levels/sharing.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import Messages from '../Messages.svelte';
	import TypeIcon from '../levels/TypeIcon.svelte';
	import ProposedFiles from './ProposedFiles.svelte';
	import { stays } from '#lib/stays.ts';

	let {
		kind,
		source,
		place,
		first,
		along,
		elsewhere,
		staying,
		files,
		form
	}: {
		kind: 'entries' | 'documents';
		source: Source;
		place: Place;
		first: string;
		along: EntryBrief[];
		elsewhere: boolean;
		staying: string[];
		files: DocumentRow[];
		form: { error?: string; typed?: Typed } | null | undefined;
	} = $props();
	const typed = $derived(form?.typed);
</script>

<svelte:head>
	<title>Share · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/spaces')}>Spaces</a>
			<span aria-hidden="true">/</span>
			<span>{place.organisation.name}</span>
			<span aria-hidden="true">/</span>
			<a href={at(`/spaces/${place.id}`)}>{place.title}</a>
			<span aria-hidden="true">/</span>
			<a class="break" href={at(`/spaces/${kind}/${source.id}`)}>{source.title}</a>
		</nav>
		<h1 class="page-title">Share</h1>
		<p class="page-subtitle break">
			A copy of “{source.title}” goes to others, once those who look after their space agree. The
			original stays where it is.
		</p>
	</div>
</header>

<Messages done={doneText(page.url)} error={form?.error} />

{#key form}
	<form
		method="post"
		action={at(`/spaces/${kind}/${source.id}/share`)}
		class="stack"
		use:enhance={stays()}
	>
		<section class="section-card">
			<div class="sc-header"><h2 id="to">With whom</h2></div>
			<div class="sc-body">
				<div class="stack-xs" role="radiogroup" aria-labelledby="to">
					{#each source.sharing as x (x.space)}
						{@const same = x.copied && !x.behind}
						<div class="row tight">
							<label class="check">
								<input
									type="radio"
									name="space"
									value={x.space}
									required
									disabled={same}
									checked={!same && x.space === (typed?.space || first)}
								/>
								<Icon name={x.kind === 'organisation' ? 'building' : 'users'} size={14} />
								<span class="strong">{toWhom(x)}</span>
							</label>
							<span class="small muted break">
								{#if same}has it already{:else if x.proposal}waiting since {x.proposal.made_at.slice(
										0,
										10
									)}; proposing it again replaces that{:else if x.copied}has it as it was before;
									what you changed goes along{:else if x.declined}declined it on {(
										x.declined.decided_at ?? ''
									).slice(0, 10)}{#if x.declined.reason}: <q>
											{x.declined.reason}
										</q>{/if}{:else if x.decides}you decide there{/if}
							</span>
						</div>
					{/each}
				</div>
			</div>
		</section>

		{#if files.length || along.length || staying.length || elsewhere}
			<section class="section-card">
				<div class="sc-header"><h2>What goes along</h2></div>
				<div class="sc-body">
					{#if files.length}
						<ProposedFiles
							found={files}
							href={(id) => at(`/spaces/documents/${id}`)}
							leaveOut={typed?.leave_out}
						/>
					{/if}
					{#if along.length}
						<fieldset class="stack-xs">
							<legend>It leads to these. Propose them too?</legend>
							{#each along as x (x.id)}
								<label class="check">
									<input
										type="checkbox"
										name="also"
										value={x.id}
										checked={typed?.also.includes(x.id) ?? false}
									/>
									<TypeIcon name={x.type.icon} size={14} /> <span class="break">{x.title}</span>
								</label>
							{/each}
						</fieldset>
					{/if}
					{#if along.length || elsewhere}
						<p class="config-hint">
							A link goes along when what it leads to is there too, or comes there later.
						</p>
					{/if}
					{#if staying.length}
						<p class="config-hint">
							<Icon name="lock" size={12} /> What only you see stays with you: {staying.join(', ')}.
						</p>
					{/if}
				</div>
			</section>
		{/if}

		<section class="section-card">
			<div class="sc-body">
				<div class="field">
					<label for="note">A word to those who decide</label>
					<textarea id="note" name="note" rows="3" maxlength="2000" value={typed?.note ?? ''}
					></textarea>
				</div>
			</div>
		</section>

		<div class="row">
			<button class="btn btn-primary" type="submit">Propose it</button>
			<a class="btn btn-quiet" href={at(`/spaces/${kind}/${source.id}`)}>Cancel</a>
		</div>
	</form>
{/key}
