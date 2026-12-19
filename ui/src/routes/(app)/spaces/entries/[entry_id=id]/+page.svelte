<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import EntryCrumbs from '#lib/components/entries/EntryCrumbs.svelte';
	import Held from '#lib/components/entries/Held.svelte';
	import History from '#lib/components/entries/History.svelte';
	import Named from '#lib/components/entries/Named.svelte';
	import ForAgents from '#lib/components/levels/ForAgents.svelte';
	import Shared from '#lib/components/sharing/Shared.svelte';
	import WhoSees from '#lib/components/entries/WhoSees.svelte';
	import DocBadges from '#lib/components/levels/DocBadges.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import { holds, truncate } from '#lib/entries/fields.ts';
	import { asking } from '#lib/forms.ts';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const entry = $derived(data.entry);
	const of = $derived(entry.type);
	const place = $derived(data.place);
	const tagLink = (key: string, tag: string) =>
		at(`/spaces/${place.id}/entries?${new URLSearchParams({ type: of.id, [`f.${key}`]: tag })}`);

	const short = $derived(data.fields.filter((f) => f.kind !== 'file' && !f.long));
	const filled = $derived(short.filter((f) => holds(f, entry)));
	const long = $derived(data.fields.filter((f) => f.long && Object.hasOwn(entry.values, f.key)));
	const filed = $derived(data.fields.filter((f) => f.kind === 'file'));
	/** The entries that lead here, by the field they do it with (kb-api sorts them so). */
	const linkedBy = $derived(
		entry.linked_from.reduce<[string, typeof entry.linked_from][]>((groups, x) => {
			const last = groups.at(-1);
			if (last && last[0] === x.by) last[1].push(x);
			else groups.push([x.by, [x]]);
			return groups;
		}, [])
	);
	const sourceWhat = (what: string) =>
		what === 'added' ? 'made from it' : what === 'filled' ? 'completed from it' : 'named in it';

	// While one of its files is on its way, look again in a moment.
	$effect(() => {
		if (!data.busy) return;
		const again = setTimeout(() => invalidate('kb:entry'), 3000);
		return () => clearTimeout(again);
	});
</script>

<svelte:head>
	<title>{truncate(entry.title, 40)} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<EntryCrumbs {place} {of} more />
		<h1 class="page-title break">{entry.title}</h1>
		<div class="row tight small muted"><TypeIcon name={of.icon} size={14} /> {of.name}</div>
	</div>
	{#if entry.may_write || Object.keys(entry.links).length || entry.linked_from.length}
		<div class="page-actions">
			{#if Object.keys(entry.links).length || entry.linked_from.length}
				<a class="btn btn-sm" href={at(`/spaces/explore/links?entry=${entry.id}`)}>
					<Icon name="waypoints" size={14} /> Links
				</a>
			{/if}
			{#if entry.may_write}
				<a class="btn btn-sm" href={at(`/spaces/entries/${entry.id}/edit`)}>
					<Icon name="pencil" size={14} /> Change
				</a>
				{#if entry.sharing.length}
					<a class="btn btn-sm" href={at(`/spaces/entries/${entry.id}/share`)}>
						<Icon name="share-2" size={14} /> Share
					</a>
				{/if}
				<form
					method="post"
					action="?/erase"
					use:enhance={stays(
						asking('Erase this entry for good, with its files? It cannot be undone.')
					)}
				>
					<button class="btn btn-sm btn-quiet danger" type="submit">
						<Icon name="trash" size={14} /> Erase
					</button>
				</form>
			{/if}
		</div>
	{/if}
</header>

<Messages done={doneText(page.url)} error={form?.error} />
{#if entry.search === 'held'}
	<div class="notice warn" role="status">
		<Icon name="triangle-alert" />
		<div class="notice-text">
			<p>
				The security scan held this back: it looks like spam, or like text meant to mislead an AI.
				It is found by its words, but not by its meaning, and agents do not get it.
			</p>
		</div>
	</div>
{/if}

{#if filled.length}
	<section class="section-card">
		<div class="sc-body">
			<dl class="facts">
				{#each filled as f (f.key)}
					<dt>{f.label} <WhoSees field={f} /></dt>
					<dd><Held field={f} {entry} names={data.names} here={place.id} {tagLink} /></dd>
				{/each}
			</dl>
		</div>
	</section>
{/if}

{#if entry.waiting.length}
	<div class="notice" role="status">
		<Icon name="list-checks" />
		<div class="notice-text">
			<p>
				A reading found something about this entry that waits for a decision:
				{#each entry.waiting as w, i (w.document)}<a
						href={at(`/spaces/documents/${w.document}#waiting`)}
					>
						{w.name}
					</a>{#if w.count > 1}{' '}({w.count}){/if}{i < entry.waiting.length - 1
						? ', '
						: ''}{/each}.
			</p>
		</div>
	</div>
{/if}

{#each entry.watched.filter((w) => w.news.length || w.error) as w (w.field)}
	{#if w.news.length}
		<section class="section-card">
			<div class="sc-header">
				<h2><Icon name="newspaper" /> New on “{w.label}”</h2>
				<span class="small muted nowrap">since {w.news_at.slice(0, 10)}</span>
			</div>
			<div class="sc-body">
				<ul class="stack-xs">
					{#each w.news as p, i (i)}<li class="break">{p}</li>{/each}
				</ul>
				<div class="row">
					{#if entry.may_write}
						<form method="post" action="?/seen" use:enhance={stays()}>
							<input type="hidden" name="field" value={w.field} />
							<input type="hidden" name="looked_at" value={w.looked_at} />
							<button class="btn btn-sm" type="submit"><Icon name="check" size={14} /> Seen</button>
						</form>
					{/if}
					<a class="btn btn-sm btn-quiet" href={w.url} target="_blank" rel="noopener noreferrer">
						<Icon name="external-link" size={14} /> Open the page
					</a>
				</div>
			</div>
		</section>
	{:else}
		<div class="notice neutral" role="status">
			<Icon name="info" />
			<div class="notice-text">
				<span>“{w.label}” is looked at for news every day, but: {w.error}</span>
			</div>
		</div>
	{/if}
{/each}

{#each long as f (f.key)}
	<section class="section-card">
		<div class="sc-header"><h2>{f.label} <WhoSees field={f} /></h2></div>
		<div class="sc-body"><Held field={f} {entry} names={data.names} here={place.id} /></div>
	</section>
{/each}

{#if filed.length && (entry.files.length || entry.may_write)}
	<div class="stack">
		{#each filed as f (f.key)}
			{@const files = entry.files.filter((d) => d.field === f.key)}
			{#if files.length || entry.may_write}
				<section class="section-card">
					<div class="sc-header"><h2>{f.label} <WhoSees field={f} /></h2></div>
					<div class="sc-body">
						{#if files.length}
							<ul class="list-plain stack-xs">
								{#each files as d (d.id)}
									<li class="row tight">
										<Icon name="paperclip" size={14} />
										<a class="break" href={at(`/spaces/documents/${d.id}`)}>{d.name}</a>
										{#if d.status !== 'ok'}<DocBadges status={d.status} read={null} />{/if}
										{#if d.error}<span class="small text-danger break">{d.error}</span>{/if}
									</li>
								{/each}
							</ul>
						{/if}
						{#if entry.may_write}
							<form
								method="post"
								action="?/files"
								enctype="multipart/form-data"
								class="row"
								use:enhance={stays()}
							>
								<input type="hidden" name="field" value={f.key} />
								<input
									class="sm"
									type="file"
									name="files"
									multiple
									required
									aria-label="Files for {f.label}"
								/>
								<label class="check">
									<input type="checkbox" name="replace" value="true" /> Replace files of the same name
								</label>
								<button class="btn btn-sm push" type="submit">
									<Icon name="upload" size={14} /> Upload
								</button>
							</form>
						{/if}
					</div>
				</section>
			{/if}
		{/each}
	</div>
{/if}

{#if entry.sources.length}
	<section class="section-card">
		<div class="sc-header"><h2>Found in</h2></div>
		<div class="sc-body">
			<ul class="list-plain stack-xs">
				{#each entry.sources as src, i (i)}
					<li>
						<a class="break" href={at(`/spaces/documents/${src.document}`)}>
							{#if src.path}{src.path}/{/if}{src.name}
						</a>
						<span class="small muted">{sourceWhat(src.what)}, {src.at.slice(0, 10)}</span>
					</li>
				{/each}
			</ul>
		</div>
	</section>
{/if}

{#if linkedBy.length}
	<section class="section-card">
		<div class="sc-header"><h2>Linked from</h2></div>
		<div class="sc-body">
			<dl class="facts">
				{#each linkedBy as [by, group] (by)}
					<dt>{by}</dt>
					<dd>
						<span class="row tight">
							{#each group as x (x.id)}<Named entry={x} names={data.names} here={place.id} />{/each}
						</span>
					</dd>
				{/each}
			</dl>
		</div>
	</section>
{/if}

<Shared kind="entries" source={entry} names={data.names} here={place.id} />
<ForAgents item={entry} {place} held={entry.search === 'held'} />

<History url={at(`/spaces/entries/${entry.id}/history`)}>
	{#snippet summary()}
		Added {entry.created_at.slice(0, 10)}{#if entry.created_by.name}{' '}by {entry.created_by
				.name}{/if}{#if entry.version > 1}, changed {entry.changed_at.slice(
				0,
				10
			)}{#if entry.changed_by.name}{' '}by {entry.changed_by
					.name}{/if}{/if}{#each entry.watched.filter((w) => w.looked_at && !w.error) as w (w.field)}.
			“{w.label}” looked at for news on {w.looked_at.slice(0, 10)}{/each}
	{/snippet}
</History>
{#if place.organisation.may.curate}
	<details class="history">
		<summary class="small muted">Somebody wants this erased everywhere</summary>
		<form
			method="post"
			action="?/erase-everywhere"
			class="stack-sm"
			use:enhance={stays(
				asking(
					'Erase this entry and every copy of it, in every space, for good? It cannot be undone.'
				)
			)}
		>
			<p class="config-hint">
				For when a person asks that what is kept about them be erased. This erases the entry, its
				files and every copy of it, also those people keep for themselves. They are told; you are
				not told where there were any.
			</p>
			<div>
				<button class="btn btn-sm btn-danger" type="submit">
					<Icon name="trash" size={14} /> Erase it everywhere
				</button>
			</div>
		</form>
	</details>
{/if}
