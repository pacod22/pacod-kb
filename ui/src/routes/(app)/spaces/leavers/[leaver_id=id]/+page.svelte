<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import { doneText } from '#lib/levels/done.ts';
	import { STATUS } from '#lib/levels/found.ts';
	import { placeName } from '#lib/levels/places.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
	const left = $derived(data.left);
	const who = $derived(left.person.name);
	const chosen = $derived(form?.chosen ?? []);
</script>

<svelte:head>
	<title>What {who || 'someone'} left · pacod-kb</title>
</svelte:head>

{#snippet taken(ids: string[])}
	{#each ids.filter((id) => Object.hasOwn(data.titles, id)) as id (id)}<span class="fmt-badge">
			copied to {data.titles[id]}
		</span>{' '}{/each}
{/snippet}

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/spaces')}>Spaces</a>
			<span aria-hidden="true">/</span>
			<a href={at(`/spaces/${data.place.id}/leavers`)}>{data.place.organisation.name}</a>
			<span aria-hidden="true">/</span>
			<span>{who || 'Someone'}</span>
		</nav>
		<h1 class="page-title">What {who || 'someone'} left</h1>
		<p class="page-subtitle">
			It is erased for good on {(left.erase_after ?? '').slice(0, 10)}. What you copy stays. It
			shows here as others would see it, without what is in fields that only its owner saw.
		</p>
	</div>
</header>

<Messages done={doneText(page.url)} error={form?.error} />

{#if left.entries.length || left.documents.length}
	{#key form}
		<form
			method="post"
			action={at(`/spaces/leavers/${left.id}`)}
			class="stack"
			use:enhance={stays()}
		>
			{#if left.entries.length}
				<section class="section-card">
					<div class="sc-header"><h2>Entries</h2></div>
					<div class="sc-body">
						{#each left.entries as e (e.id)}
							<div class="stack-xs">
								<label class="check">
									<input type="checkbox" name="id" value={e.id} checked={chosen.includes(e.id)} />
									<TypeIcon name={e.type.icon} size={14} />
									<span class="strong break">{e.title}</span>
									<span class="small muted">{e.type.name}, {e.changed_at.slice(0, 10)}</span>
									{@render taken(e.taken)}
								</label>
								{#if e.values.length}
									<div class="small muted break clamp">
										{e.values.map((v) => `${v.label}: ${v.text}`).join('; ')}
									</div>
								{/if}
							</div>
						{/each}
					</div>
				</section>
			{/if}
			{#if left.documents.length}
				<section class="section-card">
					<div class="sc-header"><h2>Documents</h2></div>
					<div class="sc-body">
						{#each left.documents as d (d.id)}
							<div class="row tight">
								<label class="check">
									<input
										type="checkbox"
										name="id"
										value={d.id}
										disabled={d.status !== 'ok'}
										checked={d.status === 'ok' && chosen.includes(d.id)}
									/>
									<Icon name="file-text" size={14} />
									<span class="strong break">{d.title}</span>
									<span class="small muted">{d.added_at.slice(0, 10)}</span>
									{@render taken(d.taken)}
								</label>
								{#if d.status !== 'ok'}
									{@const [tone, word] = STATUS[d.status]}
									<span class="badge {tone}">{word}</span>
								{/if}
							</div>
						{/each}
					</div>
				</section>
			{/if}
			<div class="row">
				<label for="to">Copy what is ticked to</label>
				<select class="sm w-auto" id="to" name="to">
					{#each data.targets as p (p.id)}
						<option value={p.id} selected={p.id === form?.to}>{placeName(p)}</option>
					{/each}
				</select>
				<button class="btn btn-sm btn-primary" type="submit">Copy</button>
			</div>
		</form>
	{/key}
{:else}
	<div class="empty">There is nothing in it.</div>
{/if}
