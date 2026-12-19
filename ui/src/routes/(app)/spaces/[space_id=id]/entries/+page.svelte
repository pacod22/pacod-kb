<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import Board from '#lib/components/entries/Board.svelte';
	import EntryCrumbs from '#lib/components/entries/EntryCrumbs.svelte';
	import Glossary from '#lib/components/entries/Glossary.svelte';
	import Held from '#lib/components/entries/Held.svelte';
	import Month from '#lib/components/entries/Month.svelte';
	import Timeline from '#lib/components/entries/Timeline.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import {
		bars,
		beside,
		byMonth,
		goingOn,
		keyOf,
		monthOf,
		nameOf,
		weeks
	} from '#lib/entries/days.ts';
	import { columnsBy, holds, lasts, mainText, span, VIEWS } from '#lib/entries/fields.ts';
	import { letters, linkTo } from '#lib/entries/views.ts';
	import { asking } from '#lib/forms.ts';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const place = $derived(data.place);
	const of = $derived(data.of);
	const mayWrite = $derived(place.space.may.write);

	// The list's query, as its links keep it (web/routers/entries.py _link).
	const params = $derived({
		type: of.id,
		q: data.q,
		view: data.view,
		sort: data.sort,
		month: data.month,
		...Object.fromEntries(Object.entries(data.asked).map(([k, v]) => [`f.${k}`, v]))
	});
	const link = $derived(linkTo(at(`/spaces/${place.id}/entries`), params));
	const tagLink = (key: string, tag: string) => link({ [`f.${key}`]: tag, at: null });
	/** A form action of this page that comes back to the list as it is. */
	const action = (name: string) =>
		`?/${name}&${link({ at: data.at > 1 ? data.at : null }).split('?')[1]}`;

	// The views besides a table.
	const by = $derived(data.view === 'board' ? columnsBy(of, place.kind) : null);
	const month = $derived(monthOf(data.shown, data.today));
	const dated = $derived(
		data.view === 'calendar' || data.view === 'timeline'
			? data.entries.flatMap((e) => {
					const days = span(of, place.kind, e.values);
					return days ? [[e, ...days] as [typeof e, number, number]] : [];
				})
			: []
	);
	const lasting = $derived(lasts(of, place.kind));

	// Entries are chosen to be erased in the table and the cards, by whoever may change them.
	const choosing = $derived(
		mayWrite && (data.view === 'table' || data.view === 'cards') && data.entries.length > 0
	);
	let chosen = $state<string[]>([]);
	$effect(() => {
		void data.entries;
		chosen = [];
	});
	const all = $derived(data.entries.length > 0 && chosen.length === data.entries.length);

	/** The filter is sent as the person types, a moment after they stop. */
	let filter = $state<HTMLFormElement>();
	let box = $state<HTMLInputElement>();
	let typing: ReturnType<typeof setTimeout> | undefined;
	function typed() {
		clearTimeout(typing);
		typing = setTimeout(() => {
			typing = undefined;
			filter?.requestSubmit();
		}, 300);
	}
	// The box shows the list's words (after back, forward, a link), but never over what the person
	// is still typing: the list they asked for a moment ago can come while they type on. So the
	// template sets the box's defaultValue alone, which leaves what it holds as it is (value={...}
	// is written again whenever the input's other attributes change, as aria-label does with the
	// type), and this effect does the rest.
	$effect(() => {
		const q = data.q;
		if (box && typing === undefined && box.value !== q) box.value = q;
	});
</script>

{#snippet sortedBy(key: string, label: string)}
	<a class="plain-link nowrap" href={link({ sort: data.sort === key ? `-${key}` : key, at: null })}>
		{label}{#if data.sort === key}
			<Icon name="arrow-up" size={12} label="ascending" />{:else if data.sort === `-${key}`}
			<Icon name="arrow-down" size={12} label="descending" />{/if}
	</a>
{/snippet}

<svelte:head>
	<title>{of.plural} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<EntryCrumbs {place} {of} />
		<h1 class="page-title row tight"><TypeIcon name={of.icon} size={22} /> {of.plural}</h1>
		{#if of.about}<p class="page-subtitle">{of.about}</p>{/if}
	</div>
	{#if mayWrite && !of.retired}
		<div class="page-actions">
			<a class="btn btn-sm" href={at(`/spaces/${place.id}/entries/import?type=${of.id}`)}>
				<Icon name="upload" size={14} /> Import
			</a>
			<a class="btn btn-sm btn-primary" href={at(`/spaces/${place.id}/entries/new?type=${of.id}`)}>
				<Icon name="plus" size={14} /> Add {of.name}
			</a>
		</div>
	{/if}
</header>

<Messages done={doneText(page.url)} error={form?.error} />
{#if of.retired}
	<div class="notice neutral" role="status">
		<Icon name="info" />
		<div class="notice-text"><span>This type is no longer offered. Its entries stay.</span></div>
	</div>
{/if}

<form
	class="toolbar-row"
	method="get"
	action={at(`/spaces/${place.id}/entries`)}
	bind:this={filter}
	data-sveltekit-replacestate
	data-sveltekit-reset="false"
	onchange={(event) => {
		if (event.target instanceof HTMLSelectElement) filter?.requestSubmit();
	}}
>
	<input type="hidden" name="type" value={of.id} />
	<input type="hidden" name="view" value={data.view} />
	<input type="hidden" name="sort" value={data.sort} />
	{#if data.month}<input type="hidden" name="month" value={data.month} />{/if}
	{#each data.tagged as { field, tag } (field.key)}<input
			type="hidden"
			name="f.{field.key}"
			value={tag}
		/>{/each}
	<input
		class="sm toolbar-grow"
		type="search"
		name="q"
		defaultValue={data.q}
		bind:this={box}
		placeholder="Find"
		aria-label="Find among {of.plural}"
		maxlength="200"
		oninput={typed}
	/>
	{#each data.filters as f (f.key)}
		<select class="sm" name="f.{f.key}" aria-label={f.label}>
			<option value="">{f.label}</option>
			{#each f.kind === 'choice' ? f.choices : ['yes', 'no'] as choice (choice)}
				<option value={choice} selected={data.asked[f.key] === choice}>
					{#if f.kind === 'yes_no'}{f.label}:
					{/if}{choice}
				</option>
			{/each}
		</select>
	{/each}
	{#if data.views.length > 1}
		<div class="tabs pills" aria-label="View">
			{#each data.views as v (v)}
				<a
					class="tab"
					href={v === 'graph'
						? at(`/spaces/explore/links?space=${place.id}&type=${of.key}`)
						: link({ view: v, at: null })}
					aria-current={v === data.view ? 'page' : undefined}
				>
					<Icon name={VIEWS[v][1]} size={14} />
					{VIEWS[v][0]}
				</a>
			{/each}
		</div>
	{/if}
	<noscript><button class="btn btn-sm" type="submit">Find</button></noscript>
</form>

<div id="entries" class="stack-sm">
	{#if choosing}
		<form
			id="erase-entries"
			method="post"
			action={action('erase')}
			class="row tight"
			use:enhance={stays(
				asking(() =>
					chosen.length
						? `Erase ${chosen.length === 1 ? 'this entry' : `these ${chosen.length} entries`} for good, with their files? It cannot be undone.`
						: null
				)
			)}
		>
			<button class="btn btn-sm btn-quiet danger" type="submit" disabled={!chosen.length}>
				<Icon name="trash" size={14} /> Erase the chosen
			</button>
			<span class="small muted">
				{chosen.length
					? chosen.length === 1
						? '1 chosen'
						: `${chosen.length} chosen`
					: 'Choose the entries to erase'}
			</span>
		</form>
	{/if}
	{#each data.tagged as { field, tag } (field.key)}
		<div class="row tight">
			<span class="chip">
				{field.label}: {tag}
				<a href={link({ [`f.${field.key}`]: null, at: null })} aria-label="Show all again">
					<Icon name="x" size={12} />
				</a>
			</span>
		</div>
	{/each}

	{#if data.view === 'calendar'}
		<Month
			name={nameOf(month)}
			weeks={weeks(month, dated, data.today)}
			goingOn={goingOn(month, dated)}
			before={keyOf(beside(month, -1))}
			after={keyOf(beside(month, 1))}
			{link}
		/>
		{#if !data.entries.length}
			<p class="small muted">
				{data.q || Object.keys(data.asked).length ? 'Nothing matches in' : 'Nothing is in'}
				{nameOf(month)}.
			</p>
		{/if}
	{:else if !data.entries.length}
		<div class="empty">
			{data.q || Object.keys(data.asked).length ? 'Nothing matches.' : 'Nothing is here yet.'}
		</div>
	{:else if data.view === 'cards'}
		<div class="grid-auto">
			{#each data.entries as e (e.id)}
				<article class="card entry-card">
					{#if choosing}<label class="check small">
							<input
								type="checkbox"
								name="entry"
								value={e.id}
								form="erase-entries"
								bind:group={chosen}
								aria-label="Choose {e.title}"
							/>
							choose
						</label>{/if}
					<a class="strong break" href={at(`/spaces/entries/${e.id}`)}>{e.title}</a>
					{#each data.columns as f (f.key)}
						{#if holds(f, e)}
							<div class="small row tight">
								<span class="muted">{f.label}:</span>
								<Held field={f} entry={e} short {tagLink} />
							</div>
						{/if}
					{/each}
				</article>
			{/each}
		</div>
	{:else if data.view === 'board' && by}
		<Board
			entries={data.entries}
			{by}
			columns={data.columns}
			{mayWrite}
			moveTo={action('move')}
			{tagLink}
		/>
	{:else if data.view === 'timeline'}
		<Timeline
			bars={lasting ? bars(dated, data.today) : null}
			months={lasting ? [] : byMonth(dated)}
			undated={data.entries.filter((e) => span(of, place.kind, e.values) === null)}
			columns={data.columns}
			{tagLink}
		/>
	{:else if data.view === 'glossary'}
		<Glossary
			letters={letters(data.entries)}
			text={mainText(of, place.kind)}
			columns={data.columns}
			{tagLink}
		/>
	{:else}
		<div class="table-shell">
			<table class="compact stack-table">
				<thead>
					<tr>
						{#if choosing}
							<th class="table-col-check">
								<input
									type="checkbox"
									title="All on this page"
									aria-label="Choose all on this page"
									checked={all}
									indeterminate={chosen.length > 0 && !all}
									onchange={(event) => {
										chosen = event.currentTarget.checked ? data.entries.map((e) => e.id) : [];
									}}
								/>
							</th>
						{/if}
						<th>{@render sortedBy('title', of.title_label)}</th>
						{#each data.columns as f (f.key)}
							<th>
								{#if f.kind === 'link' || f.kind === 'file'}{f.label}{:else}{@render sortedBy(
										f.key,
										f.label
									)}{/if}
							</th>
						{/each}
						<th class="table-col-date">{@render sortedBy('changed', 'Changed')}</th>
					</tr>
				</thead>
				<tbody>
					{#each data.entries as e (e.id)}
						<tr>
							{#if choosing}
								<td class="table-col-check" data-label="Choose">
									<input
										type="checkbox"
										name="entry"
										value={e.id}
										form="erase-entries"
										bind:group={chosen}
										aria-label="Choose {e.title}"
									/>
								</td>
							{/if}
							<td data-label={of.title_label}>
								<a class="strong break" href={at(`/spaces/entries/${e.id}`)}>{e.title}</a>
							</td>
							{#each data.columns as f (f.key)}
								<td data-label={f.label}>
									{#if holds(f, e)}<Held field={f} entry={e} short {tagLink} />{:else}—{/if}
								</td>
							{/each}
							<td data-label="Changed" class="muted nowrap">{e.changed_at.slice(0, 10)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}

	{#if data.pages > 1}
		<nav class="row" aria-label="Pages">
			{#if data.at > 1}<a class="btn btn-sm" href={link({ at: data.at - 1 })}>
					<Icon name="arrow-left" size={14} /> Back
				</a>{/if}
			<span class="small muted">Page {data.at} of {data.pages}</span>
			{#if data.at < data.pages}<a class="btn btn-sm" href={link({ at: data.at + 1 })}>More</a>{/if}
		</nav>
	{/if}
	{#if data.entries.length && data.view !== 'calendar'}
		<p class="small muted">
			{#if data.pages === 1 && data.total > data.entries.length}The first {data.entries.length} of {data.total}:
				narrow them down to see the others{:else}{data.total} in all{/if}
		</p>
	{/if}
</div>
