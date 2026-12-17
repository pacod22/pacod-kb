<!-- How much is where in an organisation, the larger the more there is (web/static/explore.js
     treemap). Drawn once the page runs scripts (`shown`), as wide as it is; the list beside it
     says the same. -->
<script lang="ts">
	import { treemapOf } from '#lib/explore/treemap.ts';
	import type { MapOrganisation } from '#lib/levels/explore.ts';
	import Icon from '../Icon.svelte';

	let { organisation, shown }: { organisation: MapOrganisation; shown: boolean } = $props();
	let width = $state(0);
	const laid = $derived(shown && width ? treemapOf(organisation, width) : null);
</script>

<div
	class="treemap"
	hidden={!shown}
	bind:clientWidth={width}
	style:height={laid ? `${laid.height}px` : undefined}
>
	{#if laid}
		{#each laid.groups as g (g.space.href)}
			<div
				class="treemap-space level-{g.space.kind}"
				style:left="{g.left}px"
				style:top="{g.top}px"
				style:width="{g.width}px"
				style:height="{g.height}px"
			>
				<a class="treemap-name truncate" href={g.space.href} title={g.space.name}>{g.space.name}</a>
				{#each g.tiles as t (t.part.href)}
					<a
						class="treemap-part"
						href={t.part.href}
						title={t.title}
						aria-label={t.named ? undefined : t.title}
						style:left="{t.left}px"
						style:top="{t.top}px"
						style:width="{t.width}px"
						style:height="{t.height}px"
					>
						{#if t.named}
							<span class="break">{t.part.name}</span>
							<b>{t.part.count}</b>
							{#if t.marked}
								<span class="treemap-agents"><Icon name="bot" size={12} />{t.part.published}</span>
							{/if}
						{/if}
					</a>
				{/each}
			</div>
		{/each}
	{:else}
		<!-- app.css hides an empty box in a card, which then has no width to be drawn in. -->
		<div></div>
	{/if}
</div>
