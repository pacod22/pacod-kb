<!-- A project's edit form (pipeline/project_form.html, its edit mode): its collection, unless it
     is the active project or has documents, as the router counted them. -->
<script lang="ts">
	import ProjectForm from '#lib/components/pipeline/ProjectForm.svelte';
	import { atLeast } from '#lib/nav.ts';
	import { collectionValue, editBlocks, type Refusal } from '#lib/pipeline/projects.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const refused = $derived(form as Refusal | null | undefined);
</script>

<ProjectForm
	editor={atLeast(data.person.role, 'editor')}
	error={refused?.message ?? null}
	project={data.project}
	values={{
		collection_name: collectionValue(data.project, data.slug, refused?.values?.collection_name)
	}}
	blocks={editBlocks(data.project, data.slug, data.active)}
/>
