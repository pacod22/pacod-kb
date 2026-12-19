<!-- The form for an entry, or a new one (web/templates/entries/form.html). `sent`: what the form
     came back with when kb-api refused it: what was typed, what is wrong, and when someone else
     saved it meanwhile, what they changed. -->
<script lang="ts" module>
	import type { EntryBrief, EntryVersion } from '#lib/api/levels.ts';

	export interface Sent {
		error?: string;
		fields?: Record<string, string>;
		title?: string;
		typed?: Record<string, unknown>;
		linked?: Record<string, EntryBrief[]>;
		theirs?: EntryVersion[];
		version?: number;
	}
</script>

<script lang="ts">
	import type { EntryDetail, EntryField, EntryType } from '#lib/api/levels.ts';
	import type { Place } from '#lib/levels/places.ts';
	import { truncate } from '#lib/entries/fields.ts';
	import { enhance } from '$app/forms';
	import Messages from '../Messages.svelte';
	import Icon from '../Icon.svelte';
	import EntryCrumbs from './EntryCrumbs.svelte';
	import LinkPicker from './LinkPicker.svelte';
	import WhoSees from './WhoSees.svelte';
	import { stays } from '#lib/stays.ts';

	let {
		place,
		of,
		entry = null,
		fields,
		names,
		sent,
		done = null,
		cancel
	}: {
		place: Place;
		of: EntryType;
		entry?: EntryDetail | null;
		/** Those it has here, but for files. */
		fields: EntryField[];
		names: Record<string, string>;
		sent?: Sent | null;
		done?: string | null;
		cancel: string;
	} = $props();

	const linkKeys = $derived(new Set(fields.filter((f) => f.kind === 'link').map((f) => f.key)));
	const values = $derived({
		...(entry?.values ?? {}),
		...Object.fromEntries(Object.entries(sent?.typed ?? {}).filter(([k]) => !linkKeys.has(k)))
	} as Record<string, unknown>);
	const linked = $derived({ ...(entry?.links ?? {}), ...(sent?.linked ?? {}) });
	const wrong = $derived(sent?.fields ?? {});
	const title = $derived(sent?.title ?? entry?.title ?? '');
	const text = (value: unknown) =>
		Array.isArray(value)
			? value.join(', ')
			: value === undefined || value === null
				? ''
				: String(value);
	const money = (value: unknown) =>
		(value && typeof value === 'object' ? value : {}) as { amount?: string; currency?: string };
</script>

<header class="page-header">
	<div>
		<EntryCrumbs {place} {of} more />
		<h1 class="page-title break">{entry ? `Change “${entry.title}”` : `Add ${of.name}`}</h1>
		<p class="page-subtitle">
			{#if place.kind === 'private'}Only you see it.{:else if place.kind === 'organisation'}Everyone
				in
				{place.organisation.name} sees it.{:else}Everyone in the workspace {place.space.name} sees it.{/if}
		</p>
	</div>
</header>

{#if sent?.theirs}
	<div class="notice warn" role="alert">
		<Icon name="triangle-alert" />
		<div class="notice-text">
			<span class="notice-title">Someone changed this while you did</span>
			{#each sent.theirs as v (v.version)}
				{#each v.changes as c, i (i)}
					<span>
						{v.by.name || 'Someone'}: {c.field}{#if c.before}{' '}<del>
								{truncate(c.before, 200)}
							</del>{/if}{#if c.after}{' '}<ins>{truncate(c.after, 200)}</ins>{/if}
					</span>
				{/each}
			{/each}
			<span>Below is what you filled in. If you save it, it replaces theirs.</span>
		</div>
	</div>
{:else}
	<Messages {done} error={sent?.error} />
{/if}

{#snippet control(f: EntryField)}
	{@const name = `f.${f.key}`}
	{@const kept = values[f.key]}
	{@const note = wrong[f.key] || f.hint ? `${name}-note` : undefined}
	{@const invalid = wrong[f.key] ? 'true' : undefined}
	{#if f.kind === 'choice'}
		<select id={name} {name} required={f.required} aria-invalid={invalid} aria-describedby={note}>
			<option value="">—</option>
			{#each f.choices as c (c)}<option value={c} selected={c === kept}>{c}</option>{/each}
			{#if kept && !f.choices.includes(String(kept))}<option value={String(kept)} selected>
					{kept}
				</option>{/if}
		</select>
	{:else if f.kind === 'yes_no'}
		<select id={name} {name} required={f.required} aria-invalid={invalid} aria-describedby={note}>
			<option value="">—</option>
			<option value="yes" selected={kept === true}>Yes</option>
			<option value="no" selected={kept === false}>No</option>
		</select>
	{:else if f.kind === 'money'}
		<div class="row tight nowrap">
			<input
				type="number"
				step="any"
				id={name}
				name="{name}.amount"
				value={money(kept).amount ?? ''}
				required={f.required}
				aria-invalid={invalid}
				aria-describedby={note}
			/>
			<input
				class="w-xs"
				type="text"
				name="{name}.currency"
				value={money(kept).currency || 'EUR'}
				maxlength="3"
				aria-label="Currency of {f.label}"
				autocapitalize="characters"
			/>
		</div>
	{:else if f.kind === 'link'}
		<LinkPicker
			field={f}
			chosen={linked[f.key] ?? []}
			{names}
			invalid={Boolean(invalid)}
			describedBy={note}
		/>
	{:else if f.long}
		<textarea
			id={name}
			{name}
			rows="6"
			required={f.required}
			aria-invalid={invalid}
			aria-describedby={note}>{text(kept)}</textarea
		>
	{:else}
		<input
			id={name}
			{name}
			value={text(kept)}
			required={f.required}
			aria-invalid={invalid}
			aria-describedby={note}
			type={f.kind === 'number'
				? 'number'
				: f.kind === 'date'
					? 'date'
					: f.kind === 'email'
						? 'email'
						: f.kind === 'web'
							? 'url'
							: f.kind === 'phone'
								? 'tel'
								: 'text'}
			step={f.kind === 'number' ? 'any' : undefined}
			placeholder={f.kind === 'web' ? 'https://' : f.kind === 'tags' ? 'one, another' : undefined}
		/>
	{/if}
	{#if wrong[f.key]}<span class="hint text-danger" id="{name}-note">{wrong[f.key]}</span>
	{:else if f.hint}<span class="hint" id="{name}-note">{f.hint}</span>{/if}
{/snippet}

<form method="post" class="stack" use:enhance={stays()}>
	{#if entry}<input type="hidden" name="version" value={sent?.version ?? entry.version} />{/if}
	<section class="section-card">
		<div class="sc-body">
			<div class="grid-form top">
				<div class="field span-all">
					<label for="title">{of.title_label} *</label>
					<!-- svelte-ignore a11y_autofocus -->
					<input
						type="text"
						id="title"
						name="title"
						value={title}
						maxlength="200"
						required
						aria-invalid={wrong.title ? 'true' : undefined}
						aria-describedby={wrong.title ? 'title-note' : undefined}
						autofocus={!entry && !sent}
					/>
					{#if wrong.title}<span class="hint text-danger" id="title-note">{wrong.title}</span>{/if}
				</div>
				{#each fields as f (f.key)}
					<div class="field" class:span-all={f.long || f.kind === 'link' || f.kind === 'tags'}>
						<label for="f.{f.key}">
							{f.label}{#if f.required}{' '}*{/if}
							<WhoSees field={f} />
						</label>
						{@render control(f)}
					</div>
				{/each}
			</div>
		</div>
	</section>
	<div class="row">
		<button class="btn btn-primary" type="submit">Save</button>
		<a class="btn btn-quiet" href={cancel}>Cancel</a>
	</div>
</form>
