<!-- Which colour says what: the kinds of space `used` (and whether the picture says how many AI
     agents may read). -->
<script lang="ts">
	import type { SpaceKind } from '#lib/api/levels.ts';
	import { LEVELS, usedOf } from '#lib/levels/explore.ts';
	import Icon from '../Icon.svelte';

	let { used, published = false }: { used: SpaceKind[]; published?: boolean } = $props();
</script>

<ul class="list-plain row legend">
	{#each usedOf(used) as key (key)}
		<li class="row tight small">
			<span class="swatch level-{key}" aria-hidden="true"></span>
			{LEVELS[key]}
		</li>
	{/each}
	{#if published}
		<li class="row tight small"><Icon name="bot" size={14} /> How many AI agents may read</li>
	{/if}
</ul>
