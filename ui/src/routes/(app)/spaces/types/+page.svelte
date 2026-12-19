<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import Messages from '#lib/components/Messages.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import { fieldsOf } from '#lib/entries/types.ts';
	import { asking } from '#lib/forms.ts';
	import { doneText } from '#lib/levels/done.ts';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data }: PageProps = $props();
	const question = $derived(
		'Offer this type no more, in any space? Its entries stay, but nobody can add one' +
			(data.writesFiles ? ', and its file is taken away.' : ', and its file no longer counts.')
	);
</script>

<svelte:head>
	<title>Types of entries · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/spaces')}>Spaces</a>
			<span aria-hidden="true">/</span>
			<span>Types of entries</span>
		</nav>
		<h1 class="page-title">Types of entries</h1>
		<p class="page-subtitle">
			The installation's: there in every organisation, workspace and private space.
		</p>
	</div>
	<div class="page-actions">
		<a class="btn btn-sm btn-primary" href={at('/spaces/types/new')}>
			<Icon name="plus" size={14} /> Make a type
		</a>
	</div>
</header>

<Messages done={doneText(page.url)} />

<section class="section-card">
	<div class="sc-body">
		{#if data.types.length}
			<div class="list">
				{#each data.types as t (t.id)}
					<div class="spread">
						<div class="stack-xs">
							<a class="strong row tight" href={at(`/spaces/types/${t.id}`)}>
								<TypeIcon name={t.icon} />
								{t.plural}
							</a>
							<span class="small muted break">{t.title_label}{fieldsOf(t)}</span>
							<span class="small muted">
								{t.key} · {t.on_screen ? 'kept here' : 'follows its file'}
							</span>
						</div>
						<form method="post" action="?/remove" use:enhance={stays(asking(() => question))}>
							<input type="hidden" name="type" value={t.id} />
							<button class="btn btn-sm btn-quiet danger" type="submit">
								<Icon name="trash" size={14} /> Remove
							</button>
						</form>
					</div>
				{/each}
			</div>
		{:else}
			<p class="muted small">None yet.</p>
		{/if}
		<p class="config-hint">
			{data.writesFiles
				? "Each has a file in the installation's folder of types, read when kb-api starts: what is made, changed or removed here is written there too."
				: "Some come from the installation's folder of types, read when kb-api starts. Once one of those is changed or removed here, its file no longer counts."}
		</p>
	</div>
</section>
