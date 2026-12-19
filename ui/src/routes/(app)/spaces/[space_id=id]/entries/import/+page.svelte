<!-- Many entries of a type at once, from a table another program exported
     (web/templates/entries/import.html, _import.html). The form is sent whole whenever something
     in it changes, and comes back with what would happen; only Import adds anything. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import EntryCrumbs from '#lib/components/entries/EntryCrumbs.svelte';
	import LeftOut from '#lib/components/levels/LeftOut.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import { truncate } from '#lib/entries/fields.ts';
	import { Looking } from '#lib/levels/looking.ts';
	import { OUTCOMES, doneSentence } from '#lib/levels/taken.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const place = $derived(data.place);
	const of = $derived(data.of);
	const look = $derived(form?.look ?? {});
	const counts = $derived(look.counts ?? {});
	const titled = $derived(of.title_label.toLowerCase());
	const list = $derived(at(`/spaces/${place.id}/entries?type=${of.id}`));
	// Whether something, and whether an import, is on its way.
	const going = $state({ sending: false, importing: false });
	const looking = new Looking(going);

	const cell = (cells: Record<string, string>, key: string) =>
		truncate(Object.hasOwn(cells, key) ? cells[key] : '', 60);
</script>

<svelte:head>
	<title>Import {of.plural} · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<EntryCrumbs {place} {of} more />
		<h1 class="page-title row tight"><TypeIcon name={of.icon} size={22} /> Import {of.plural}</h1>
		<p class="page-subtitle">
			From a file that another program exported: a spreadsheet, or an address book.
		</p>
	</div>
</header>

<form
	method="post"
	enctype="multipart/form-data"
	class="stack"
	use:enhance={stays(looking.submit)}
	onchange={looking.changed}
>
	<section class="section-card">
		<div class="sc-header"><h2>The file</h2></div>
		<div class="sc-body stack-xs">
			<input
				class="sm"
				type="file"
				name="file"
				id="import-file"
				accept=".csv,.tsv,.txt,text/csv"
				required
				aria-label="The file"
				disabled={going.importing}
			/>
			<p class="hint">
				A CSV file, whose first line names the columns. {data.rowsMax} rows at most. Nothing is added
				before you say so.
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
						<a href={list}>All {of.plural}</a>
					</div>
				</div>
				{#if look.wrong?.length}
					<LeftOut
						said="What was left out"
						rows={look.wrong}
						more={look.more}
						titleLabel={of.title_label}
					/>
				{/if}
			</div>
		{:else if look.columns}
			<div class="stack">
				<input type="hidden" name="signature" value={look.signature} />
				<section class="section-card">
					<div class="sc-header"><h2>Its columns</h2></div>
					<div class="table-wrap">
						<table class="compact stack-table">
							<thead>
								<tr><th>In the file</th><th>For example</th><th>Goes to</th></tr>
							</thead>
							<tbody>
								<!-- Another file's columns are other columns: their choices start again. -->
								{#key look.signature}
									{#each look.columns as c, n (n)}
										<tr>
											<td data-label="In the file" class="strong break">{c.name}</td>
											<td data-label="For example" class="small muted break">{c.sample}</td>
											<td data-label="Goes to">
												<select
													class="sm"
													id="column-{n}"
													name="column.{n}"
													aria-label="Where {c.name} goes"
												>
													<option value="" selected={c.going === ''}>— left out —</option>
													<option value="title" selected={c.going === 'title'}>
														{of.title_label}
													</option>
													{#each look.fields ?? [] as f (f.key)}
														<option value="f.{f.key}" selected={c.going === `f.${f.key}`}>
															{f.label}
														</option>
													{/each}
												</select>
											</td>
										</tr>
									{/each}
								{/key}
							</tbody>
						</table>
					</div>
					<div class="sc-body stack-xs">
						<p class="hint">
							Several columns can go to the {titled}: a first and a last name, for example.
						</p>
						{#if look.own?.length}
							<p class="hint row tight">
								<Icon name="lock" size={14} /> Not here: {look.own.join(', ')}. Only in your private
								space is there something that only you see.
							</p>
						{/if}
					</div>
				</section>
				{#if !look.titled}
					<div class="notice warn" role="status">
						<Icon name="circle-alert" />
						<div class="notice-text">
							<span>Choose which column is the {titled}: nothing can be added without one.</span>
						</div>
					</div>
				{:else}
					<section class="section-card">
						<div class="sc-header"><h2>What will happen</h2></div>
						<div class="sc-body stack">
							<ul class="list-plain row">
								{#each OUTCOMES as [what, said, tone] (what)}
									{#if counts[what]}
										<li><span class="badge {tone}">{counts[what]}</span> {said}</li>
									{/if}
								{/each}
							</ul>
							<fieldset class="row">
								<legend class="small muted">
									What is there already, going by the {titled}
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
									disabled={going.sending || !(counts.add || counts.change)}
								>
									<Icon name="upload" size={14} /> Import
								</button>
								<a class="btn btn-quiet" href={list}>Cancel</a>
							</div>
						</div>
					</section>
					{#if look.wrong?.length}
						<LeftOut
							said="What is left out"
							rows={look.wrong}
							more={look.more}
							titleLabel={of.title_label}
						/>
					{/if}
					<section class="section-card">
						<div class="sc-header">
							<h2>The first {look.examples?.length ?? 0} of {look.rows}</h2>
						</div>
						<div class="table-wrap">
							<table class="compact stack-table">
								<thead>
									<tr>
										<th>{of.title_label}</th>
										{#each look.shown ?? [] as f (f.key)}<th>{f.label}</th>{/each}
									</tr>
								</thead>
								<tbody>
									{#each look.examples ?? [] as x, n (n)}
										<tr>
											<td data-label={of.title_label} class="strong break">{x.title || '—'}</td>
											{#each look.shown ?? [] as f (f.key)}
												<td
													data-label={f.label}
													class="break"
													class:text-danger={x.leftOut.includes(f.key)}
												>
													{cell(x.cells, f.key)}
												</td>
											{/each}
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					</section>
				{/if}
			</div>
		{/if}
	</div>
</form>
