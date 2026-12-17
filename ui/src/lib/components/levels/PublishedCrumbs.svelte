<!-- The way down to a space's publications, above one of them or its form. -->
<script lang="ts">
	import type { Place } from '#lib/levels/places.ts';
	import { at } from '#lib/paths.ts';

	let { place }: { place: Place } = $props();
</script>

<nav class="crumbs" aria-label="Breadcrumb">
	<a href={at('/spaces')}>Spaces</a>
	<span aria-hidden="true">/</span>
	<span>{place.organisation.name}</span>
	<span aria-hidden="true">/</span>
	<a href={at(`/spaces/${place.id}`)}>
		{place.kind === 'organisation' ? 'For everyone' : place.title}
	</a>
	<span aria-hidden="true">/</span>
	<a href={at(`/spaces/${place.id}/published`)}>Published</a>
</nav>
