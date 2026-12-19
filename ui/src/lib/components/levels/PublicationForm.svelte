<!-- The publication form (publishing/form.html): a new one, or one to change, as it is or as a
refused save sent it. What agents would read is asked for again as the form changes; without
scripts, it is what the page came with. The page makes it again ({#key}) for another publication. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { onDestroy, untrack } from 'svelte';
	import type { Contents as Seen, EntryType } from '#lib/api/levels.ts';
	import type { Place } from '#lib/levels/places.ts';
	import { Previewing } from '#lib/levels/previewing.ts';
	import type { Shown } from '#lib/levels/publishing.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import Messages from '../Messages.svelte';
	import Contents from './Contents.svelte';
	import PublishedCrumbs from './PublishedCrumbs.svelte';
	import TypeIcon from './TypeIcon.svelte';
	import { stays } from '#lib/stays.ts';

	let {
		place,
		publication,
		types,
		seen,
		error = null
	}: {
		place: Place;
		publication: Shown;
		types: EntryType[];
		seen: Seen | null;
		error?: string | null;
	} = $props();

	const preview = $state({ seen: untrack(() => seen) });
	const previewing = new Previewing(
		preview,
		at(`/spaces/${untrack(() => place.id)}/published/preview`)
	);
	onDestroy(() => previewing.stop());

	const rule = $derived(publication.rule);
	const titles = $derived(new Map(publication.named.map((x) => [x.id, x.title])));
	const named = $derived([
		{ name: 'items', legend: 'Besides, one by one', ids: rule.items },
		{ name: 'without', legend: 'Never these', ids: rule.without }
	]);
</script>

<header class="page-header">
	<div>
		<PublishedCrumbs {place} />
		<h1 class="page-title break">{publication.id ? publication.title : 'Publish something'}</h1>
		<p class="page-subtitle">
			AI agents connected to {place.kind === 'organisation'
				? `${place.organisation.name} and its workspaces`
				: place.title} can read what you choose here.
		</p>
	</div>
</header>

<Messages {error} />

<form
	method="post"
	action="?/save"
	class="stack"
	id="publication"
	use:enhance={stays()}
	onchange={previewing.changed}
>
	<input type="hidden" name="version" value={publication.version} />

	<section class="section-card">
		<div class="sc-body">
			<div class="grid-form">
				<div class="field">
					<label for="title">Title *</label>
					<input
						class="sm"
						type="text"
						id="title"
						name="title"
						value={publication.title}
						maxlength="120"
						required
					/>
				</div>
				<div class="field span-all">
					<label for="summary">What it holds, in a sentence</label>
					<input
						class="sm"
						type="text"
						id="summary"
						name="summary"
						value={publication.summary}
						maxlength="200"
					/>
					<p class="hint">
						{place.kind === 'workspace'
							? `Everyone in ${place.organisation.name} may come to see the title and this sentence.`
							: 'Agents choose by the title and this sentence.'}
					</p>
				</div>
			</div>
		</div>
	</section>

	<section class="section-card">
		<div class="sc-header"><h2 id="which">Which part</h2></div>
		<div class="sc-body stack-sm">
			<div class="stack-xs" role="radiogroup" aria-labelledby="which">
				<label class="check">
					<input type="radio" name="part" value="whole" checked={rule.whole} /> Everything in this space,
					also what is added later
				</label>
				<label class="check">
					<input type="radio" name="part" value="some" checked={!rule.whole} /> Only this:
				</label>
			</div>
			<div class="stack-sm part-of">
				{#if types.length}
					<fieldset>
						<legend>Every entry of these types, also those added later</legend>
						<div class="row loose">
							{#each types as t (t.id)}
								<label class="check">
									<input
										type="checkbox"
										name="types"
										value={t.id}
										checked={rule.types.includes(t.id)}
									/>
									<TypeIcon name={t.icon} size={14} />
									{t.plural} <span class="small muted">{t.entries ?? 0}</span>
								</label>
							{/each}
						</div>
					</fieldset>
				{/if}
				<div class="field">
					<label for="tags">Only those with one of these tags</label>
					<input
						class="sm w-lg"
						type="text"
						id="tags"
						name="tags"
						value={rule.tags.join(', ')}
						placeholder="public, reference"
						autocomplete="off"
					/>
					<p class="hint">
						Put commas between them. Blank: all of them. Tags without a type: entries of every type.
					</p>
				</div>
				<label class="check">
					<input type="checkbox" name="documents" value="1" checked={rule.documents} />
					<Icon name="file-text" size={14} /> All documents, also those added later
				</label>
			</div>
			{#each named as { name, legend, ids } (name)}
				{#if ids.length}
					<fieldset>
						<legend>{legend}</legend>
						<div class="row loose">
							<!-- By place: a form sent back may name one twice. -->
							{#each ids as x, i (i)}
								<label class="check">
									<input type="checkbox" {name} value={x} checked />
									<span class="break">{titles.get(x) ?? 'something that was chosen'}</span>
								</label>
							{/each}
						</div>
					</fieldset>
				{/if}
			{/each}
			<p class="config-hint">
				A single entry or document is put in, or held back, on its own page.
			</p>
		</div>
	</section>

	<section class="section-card">
		<div class="sc-header"><h2>What agents would read</h2></div>
		<div class="sc-body" aria-live="polite"><Contents seen={preview.seen} /></div>
	</section>

	<div class="row">
		<button class="btn btn-primary" type="submit">{publication.id ? 'Save' : 'Publish'}</button>
		<a
			class="btn btn-quiet"
			href={publication.id
				? at(`/spaces/publications/${publication.id}`)
				: at(`/spaces/${place.id}/published`)}
		>
			Cancel
		</a>
	</div>
</form>
