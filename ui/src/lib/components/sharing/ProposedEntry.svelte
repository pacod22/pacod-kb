<!-- An entry proposed, for who decides on it (sharing/proposed_entry.html): the type it is to have
there when the space lacks its own, entries there that may be the same thing, what to keep of
each where it goes into one, its files, and approving it. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Compared, EntryBrief, EntryField, ProposedEntry } from '#lib/api/levels.ts';
	import type { Place } from '#lib/levels/places.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import Held from '../entries/Held.svelte';
	import Named from '../entries/Named.svelte';
	import Value from '../entries/Value.svelte';
	import WhoSees from '../entries/WhoSees.svelte';
	import ProposedFiles from './ProposedFiles.svelte';
	import { stays } from '#lib/stays.ts';

	let {
		proposal: p,
		place,
		names,
		fields
	}: {
		proposal: ProposedEntry;
		place: Place;
		names: Record<string, string>;
		/** The type's fields here. */
		fields: EntryField[];
	} = $props();
	const here = $derived(at(`/spaces/proposals/${p.id}`));
	const of = $derived(p.type);
	const entry = $derived(p.entry);
	const byKey = $derived(new Map(fields.map((f) => [f.key, f])));
	const filled = $derived(
		fields.filter(
			(f) =>
				f.kind !== 'file' &&
				(Object.hasOwn(entry.values, f.key) ||
					(Object.hasOwn(entry.links, f.key) && entry.links[f.key].length > 0))
		)
	);
	const SIDES = [
		['now', 'as it is here', 'As it is here'],
		['proposed', 'as proposed', 'As proposed']
	] as const;

	function chosen(into = ''): string {
		const query = new URLSearchParams({ type: p.chosen });
		if (into) query.set('into', into);
		return `${here}?${query}`;
	}

	/** Nothing there: blank, none, or no entries it leads to. */
	function blank(value: unknown): boolean {
		return (
			value === null ||
			value === undefined ||
			value === '' ||
			(Array.isArray(value) && value.length === 0)
		);
	}
</script>

{#snippet side(c: Compared, what: 'now' | 'proposed')}
	{@const value = c[what]}
	{@const field = byKey.get(c.key)}
	{#if c.key === 'title'}<span class="strong break">{value}</span>
	{:else if blank(value)}<span class="muted">—</span>
	{:else if field?.kind === 'link'}
		{@const linked = value as EntryBrief[]}
		<span class="row tight">
			{#each linked as x (x.id)}<Named entry={x} {names} here={place.id} />{/each}
		</span>
	{:else if field}<Value {field} {value} />
	{/if}
{/snippet}

{#if p.copied && p.into}
	<div class="notice info" role="status">
		<Icon name="info" />
		<div class="notice-text">
			<p>
				It is there already, as <a href={at(`/spaces/entries/${p.into.id}`)}>{p.into.title}</a>.
				These are the changes since.
			</p>
		</div>
	</div>
{/if}

{#if !p.type_there}
	<section class="section-card">
		<div class="sc-header"><h2>Its type is new here</h2></div>
		<div class="sc-body">
			<form method="get" action={here} class="row">
				<label for="as-type">What it is to be</label>
				<select
					class="sm w-auto"
					id="as-type"
					name="type"
					onchange={(e) => e.currentTarget.form?.requestSubmit()}
				>
					<option value="">
						{p.chosen ? 'The type that comes with it' : `${of.plural}, a new type`}
					</option>
					{#each p.types as t (t.id)}
						<option value={t.id} selected={t.id === p.chosen}>{t.name}, as they are here</option>
					{/each}
				</select>
				<noscript><button class="btn btn-sm" type="submit">Show</button></noscript>
			</form>
			{#if !p.chosen}
				<p class="config-hint">
					Approving it adds the type, and anyone who writes here can use it.
				</p>
			{:else}
				<p class="config-hint">Only what this type has a field for comes along.</p>
			{/if}
		</div>
	</section>
{/if}

{#if p.alike.length}
	<section class="section-card">
		<div class="sc-header"><h2>Is it here already?</h2></div>
		<div class="sc-body">
			<ul class="list-plain stack-xs">
				{#each p.alike as x (x.id)}
					<li class="row tight">
						<Named entry={x} {names} here={place.id} />
						{#if p.into && p.into.id === x.id}<span class="badge info">chosen</span>
						{:else}<a class="btn btn-xs" href={chosen(x.id)}>Put them together</a>{/if}
					</li>
				{/each}
			</ul>
			{#if p.into}
				<div><a class="btn btn-sm btn-quiet" href={chosen()}>No, it is another one</a></div>
			{/if}
		</div>
	</section>
{/if}

<form method="post" action="?/approve" class="stack" use:enhance={stays()}>
	<input type="hidden" name="revision" value={p.revision} />
	<input type="hidden" name="type" value={p.chosen} />
	{#if p.into}
		<input type="hidden" name="into" value={p.into.id} />
		<input type="hidden" name="version" value={p.into.version} />
		<section class="section-card">
			<div class="sc-header"><h2>What to keep</h2></div>
			{#if p.compare.length}
				<div class="table-wrap">
					<table class="compact stack-table">
						<thead>
							<tr><th></th><th>As it is here</th><th>As proposed</th><th></th></tr>
						</thead>
						<tbody>
							{#each p.compare as c (c.key)}
								{@const label =
									c.key === 'title' ? of.title_label : (byKey.get(c.key)?.label ?? c.key)}
								<tr>
									<td data-label="" class="muted">{label}</td>
									{#each SIDES as [what, says, heading] (what)}
										<td data-label={heading}>
											<span class="row tight">
												<input
													type="radio"
													name="pick.{c.key}"
													value={what}
													aria-label="{label}: {says}"
													checked={c.pick === what}
												/>
												{@render side(c, what)}
											</span>
										</td>
									{/each}
									<td data-label="">
										{#if c.both}
											<label class="check">
												<input
													type="radio"
													name="pick.{c.key}"
													value="both"
													checked={c.pick === 'both'}
												/> both
											</label>
										{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<div class="sc-body">
					<p class="muted small">
						Both say the same{#if entry.files.length}, but for the files{/if}.
					</p>
				</div>
			{/if}
		</section>
	{:else}
		<section class="section-card">
			<div class="sc-body">
				<dl class="facts">
					<dt>{of.title_label}</dt>
					<dd class="strong break">{entry.title}</dd>
					{#each filled as f (f.key)}
						<dt>{f.label} <WhoSees field={f} /></dt>
						<dd><Held field={f} {entry} {names} here={place.id} /></dd>
					{/each}
				</dl>
			</div>
		</section>
	{/if}

	{#if entry.files.length}
		<section class="section-card">
			<div class="sc-header"><h2>Files</h2></div>
			<div class="sc-body">
				<ProposedFiles found={entry.files} href={(id) => `${here}/files/${id}`} download />
			</div>
		</section>
	{/if}

	{#if p.also.length}
		<p class="small">
			It leads to these, which are proposed as well:
			{#each p.also as x, i (x.id)}<a href={at(`/spaces/proposals/${x.id}`)} class="break">
					{x.title}
				</a>{i < p.also.length - 1 ? ', ' : '.'}{/each}
		</p>
	{/if}

	<div>
		<button class="btn btn-primary" type="submit"><Icon name="check" size={14} /> Approve</button>
	</div>
</form>
