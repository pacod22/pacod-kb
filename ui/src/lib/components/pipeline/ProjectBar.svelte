<!-- The active project, as a trail in the top bar (pipeline/_project_bar.html): "Projects /
     <project>". Editors pick another here: it is sent as soon as it is picked, and every page's
     data is loaded again for it (the Python UI reloaded the page). A refused switch says why and
     shows the project still active. Viewers see its name. -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { afterNavigate, invalidateAll } from '$app/navigation';
	import Icon from '#lib/components/Icon.svelte';
	import { at } from '#lib/paths.ts';
	import { barOptions, type Bar } from '#lib/pipeline/dashboard.ts';
	import { stays } from '#lib/stays.ts';

	let { bar, editor }: { bar: Bar; editor: boolean } = $props();
	const options = $derived(barOptions(bar));

	let error: string | null = $state(null);
	let form: HTMLFormElement | undefined = $state();
	let select: HTMLSelectElement | undefined = $state();

	afterNavigate(() => (error = null));

	const switching: SubmitFunction =
		() =>
		async ({ result }) => {
			if (result.type === 'failure' || result.type === 'error') {
				// Refused, said here; no answer of its own, said by `stays` (#lib/stays.ts), the
				// page kept as it is. The select is put back either way.
				error =
					result.type === 'failure'
						? String((result.data as { message?: unknown } | undefined)?.message ?? 'Refused.')
						: null;
				const active = options.findLast((o) => o.selected) ?? options[0];
				if (select && active) select.value = active.value;
			} else {
				error = null;
				await invalidateAll();
			}
		};
</script>

<nav id="project-bar" class="project-bar" aria-label="Active project">
	<a href={at('/pipeline/projects')} class="crumb-root">
		<Icon name="folders" size={15} /><span class="crumb-label">Projects</span>
	</a>
	<span class="sep" aria-hidden="true">/</span>
	{#if editor}
		<form
			method="post"
			action={at('/pipeline?/project')}
			use:enhance={stays(switching)}
			bind:this={form}
		>
			<label class="visually-hidden" for="project-bar-select">Active project</label>
			<select
				id="project-bar-select"
				name="project"
				title="Active project: {bar.active || 'none'}"
				bind:this={select}
				onchange={() => form?.requestSubmit()}
			>
				{#each options as o, i (i)}
					<option value={o.value} selected={o.selected}>{o.label}</option>
				{/each}
			</select>
			<noscript><button class="btn btn-sm" type="submit">Switch</button></noscript>
		</form>
	{:else}
		<span class="current" title="Active project">{bar.active || 'none'}</span>
	{/if}
	{#if error}<span class="error" role="alert">{error}</span>{/if}
</nav>
