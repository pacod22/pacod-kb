<!-- A new project's form (pipeline/project_form.html, its create mode). -->
<script lang="ts">
	import ProjectForm from '#lib/components/pipeline/ProjectForm.svelte';
	import { atLeast } from '#lib/nav.ts';
	import type { Refusal } from '#lib/pipeline/projects.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const refused = $derived(form as Refusal | null | undefined);
</script>

<ProjectForm
	editor={atLeast(data.person.role, 'editor')}
	error={refused?.message ?? null}
	values={refused?.values ?? {}}
/>
