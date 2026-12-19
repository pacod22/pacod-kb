<!-- A space as one file, and such a file taken in (web/templates/spaces/export.html,
     _import.html). The import's form is sent whole whenever something in it changes, and comes
     back with what would happen; only Import takes anything in. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import LeftOut from '#lib/components/levels/LeftOut.svelte';
	import SpaceHeading from '#lib/components/levels/SpaceHeading.svelte';
	import { Looking } from '#lib/levels/looking.ts';
	import { OUTCOMES, doneSentence } from '#lib/levels/taken.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const place = $derived(data.place);
	const look = $derived(form?.look ?? {});
	const counts = $derived(look.counts ?? {});
	const types = $derived(look.types ?? []);
	// Whether something, and whether an import, is on its way.
	const going = $state({ sending: false, importing: false });
	const looking = new Looking(going);
</script>

<svelte:head>
	<title>{place.title} · pacod-kb</title>
</svelte:head>

<SpaceHeading {place} current="export" />

<section class="section-card">
	<div class="sc-header"><h2>Export</h2></div>
	<div class="sc-body stack-xs">
		<p class="config-hint">
			One file with every entry here: what it says, and which entries it leads to. With it, the
			types of entries they are of. Not the files and documents, nor who wrote what, nor what came
			before.
		</p>
		<p class="config-hint">
			It can be imported into another space, here or in another knowledge base. Whoever has the file
			can read all of it: keep it as safe as what is here.
		</p>
		<div>
			<a class="btn btn-sm" href={at(`/spaces/${place.id}/export/file`)} data-sveltekit-reload>
				<Icon name="download" size={14} /> Export
			</a>
		</div>
	</div>
</section>

<form
	method="post"
	enctype="multipart/form-data"
	class="stack"
	use:enhance={stays(looking.submit)}
	onchange={looking.changed}
>
	<section class="section-card">
		<div class="sc-header"><h2>Import</h2></div>
		<div class="sc-body stack-xs">
			<input
				class="sm"
				type="file"
				name="file"
				id="import-file"
				accept=".json,application/json"
				required
				aria-label="The file"
				disabled={going.importing}
			/>
			<p class="hint">
				A file that a space was exported as, of {Math.floor(data.bytesMax / 1_000_000)} MB at most. Nothing
				is added before you say so.
			</p>
			<noscript><button class="btn btn-sm" type="submit">Look at it</button></noscript>
		</div>
	</section>
	<div id="import">
		<Messages error={look.problem ?? null} />
		{#if look.real}
			<div class="stack">
				<div class="notice good" role="status">
					<Icon name="circle-check" />
					<div class="notice-text">
						<span>{doneSentence(counts)}</span>
						<a href={at(`/spaces/${place.id}`)}>{place.title}</a>
					</div>
				</div>
				{#if look.wrong?.length}
					<LeftOut said="What was left out" rows={look.wrong} more={look.more} />
				{/if}
			</div>
		{:else if look.counts}
			<div class="stack">
				<section class="section-card">
					<div class="sc-header"><h2>What will happen</h2></div>
					<div class="sc-body stack">
						<p class="small muted">
							{look.from?.name
								? `Exported from ${look.from.name}`
								: 'Exported from a private space'}{look.from?.day ? ` on ${look.from.day}` : ''}.
						</p>
						<ul class="list-plain row">
							{#each OUTCOMES as [what, said, tone] (what)}
								{#if counts[what]}
									<li><span class="badge {tone}">{counts[what]}</span> {said}</li>
								{/if}
							{/each}
							{#if !Object.keys(counts).length}<li class="muted">The file has no entries.</li>{/if}
						</ul>
						{#if types.length}
							<div class="table-wrap">
								<table class="compact stack-table">
									<thead><tr><th>Type</th><th>Here</th></tr></thead>
									<tbody>
										{#each types as t, n (n)}
											<tr>
												<td data-label="Type" class="strong">{t.name}</td>
												<td data-label="Here">
													{#if t.made}<span class="badge info">made here</span> as
														<code>{t.key}</code>{:else}there already: <code>{t.key}</code>{/if}
												</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/if}
						<fieldset class="row">
							<legend class="small muted">
								What is there already: the same entry, or one of the type with the same title
							</legend>
							<label class="check">
								<input
									type="radio"
									name="existing"
									value="skip"
									checked={look.existing === 'skip'}
								/> stays as it is
							</label>
							<label class="check">
								<input
									type="radio"
									name="existing"
									value="update"
									checked={look.existing === 'update'}
								/> is changed to what the file says
							</label>
						</fieldset>
						<div class="row">
							<button
								class="btn btn-primary"
								type="submit"
								name="do"
								value="import"
								id="import-go"
								disabled={going.sending ||
									!(counts.add || counts.change || types.some((t) => t.made))}
							>
								<Icon name="upload" size={14} /> Import
							</button>
							<a class="btn btn-quiet" href={at(`/spaces/${place.id}`)}>Cancel</a>
						</div>
					</div>
				</section>
				{#if look.wrong?.length}
					<LeftOut said="What is left out" rows={look.wrong} more={look.more} />
				{/if}
			</div>
		{/if}
	</div>
</form>
