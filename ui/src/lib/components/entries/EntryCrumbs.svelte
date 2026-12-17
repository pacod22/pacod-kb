<!-- The way down to a page of a type. `more`: whether the type links to its list. -->
<script lang="ts">
	import type { EntryType } from '#lib/api/levels.ts';
	import type { Place } from '#lib/levels/places.ts';
	import { at } from '#lib/paths.ts';

	let { place, of, more = false }: { place: Place; of?: EntryType; more?: boolean } = $props();
</script>

<nav class="crumbs" aria-label="Breadcrumb">
	<a href={at('/spaces')}>Spaces</a>
	<span aria-hidden="true">/</span>
	<span>{place.organisation.name}</span>
	<span aria-hidden="true">/</span>
	<a href={at(`/spaces/${place.id}`)}>
		{place.kind === 'organisation' ? 'For everyone' : place.title}
	</a>
	{#if of}
		<span aria-hidden="true">/</span>
		{#if more}<a href={at(`/spaces/${place.id}/entries?type=${of.id}`)}>{of.plural}</a>{:else}<span>
				{of.plural}
			</span>{/if}
	{/if}
</nav>
