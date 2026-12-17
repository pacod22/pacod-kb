<!-- What a publication holds, or would hold (publishing/_contents.html): `seen` as kb-api says
it; null, no choice that can be published. -->
<script lang="ts">
	import type { Contents } from '#lib/api/levels.ts';
	import { amountOf } from '#lib/levels/publishing.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import TypeIcon from './TypeIcon.svelte';

	let { seen }: { seen: Contents | null } = $props();
	const hiding = $derived(seen ? seen.types.filter((t) => t.kept_back.length) : []);
</script>

{#if seen === null}
	<p class="muted">This is not a choice that can be published.</p>
{:else if !seen.all}
	<p class="muted">Nothing is in it yet.</p>
{:else}
	<p>
		Agents get {amountOf(seen)}.{#if seen.waiting}{' '}{seen.waiting} more {seen.waiting === 1
				? 'is'
				: 'are'} not given to them: new and not yet looked through, or held back by the security scan.{/if}
	</p>
	{#if hiding.length}
		<dl class="facts">
			{#each hiding as t (t.id)}
				<dt>{t.name}</dt>
				<dd><Icon name="eye-off" size={12} /> Not given to agents: {t.kept_back.join(', ')}</dd>
			{/each}
		</dl>
	{/if}
	<ul class="list-plain row tight">
		{#each seen.some as x (x.id)}
			<li>
				<a
					class="chip"
					href={at(`/spaces/${x.type ? 'entries' : 'documents'}/${x.id}`)}
					target="_blank"
					rel="noopener"
				>
					{#if x.type}<TypeIcon name={x.type.icon} size={14} />{:else}<Icon
							name="file-text"
							size={14}
						/>{/if}
					<span class="break">{x.title}</span>
					{#if !x.ready}<span class="muted small">{x.held ? 'held back' : 'not yet'}</span>{/if}
				</a>
			</li>
		{/each}
		{#if seen.all > seen.some.length}
			<li class="muted small">and {seen.all - seen.some.length} more</li>
		{/if}
	</ul>
{/if}
