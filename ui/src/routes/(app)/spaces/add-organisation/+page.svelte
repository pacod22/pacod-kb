<script lang="ts">
	import { enhance } from '$app/forms';
	import Messages from '#lib/components/Messages.svelte';
	import { at } from '#lib/paths.ts';
	import type { PageProps } from './$types';
	import { stays } from '#lib/stays.ts';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Add an organisation · pacod-kb</title>
</svelte:head>

<header class="page-header">
	<div>
		<nav class="crumbs" aria-label="Breadcrumb">
			<a href={at('/spaces')}>Spaces</a>
			<span aria-hidden="true">/</span>
			<span>Add an organisation</span>
		</nav>
		<h1 class="page-title">Add an organisation</h1>
		<p class="page-subtitle">Organisations are shared by all pacod products.</p>
	</div>
</header>

<Messages error={form?.error} />

<section class="section-card">
	<div class="sc-header"><h2>One that another product uses</h2></div>
	<div class="sc-body">
		{#if data.available.length}
			<form method="post" class="row" use:enhance={stays()}>
				<select class="sm w-lg" name="organisation" aria-label="Organisation">
					{#each data.available as o (o.id)}<option value={o.id}>{o.name}</option>{/each}
				</select>
				<button class="btn btn-sm btn-primary" type="submit">Add</button>
			</form>
		{:else}
			<p class="muted small">The knowledge base has them all.</p>
		{/if}
	</div>
</section>

<section class="section-card">
	<div class="sc-header"><h2>A new one</h2></div>
	<div class="sc-body">
		<form method="post" class="grid-form" use:enhance={stays()}>
			<div class="field">
				<label for="org-name">Name</label>
				<input
					class="sm"
					type="text"
					id="org-name"
					name="name"
					maxlength="80"
					required
					value={form?.name ?? ''}
				/>
			</div>
			<div class="field">
				<label for="org-slug">Short name</label>
				<input
					class="sm"
					type="text"
					id="org-slug"
					name="slug"
					maxlength="40"
					required
					pattern={'[a-z0-9]([a-z0-9\\-]*[a-z0-9])?'}
					aria-describedby="org-slug-hint"
					value={form?.slug ?? ''}
				/>
			</div>
			<div><button class="btn btn-sm btn-primary" type="submit">Add</button></div>
			<p class="hint span-all" id="org-slug-hint">
				The short name has small letters, digits and hyphens.
			</p>
		</form>
	</div>
</section>
