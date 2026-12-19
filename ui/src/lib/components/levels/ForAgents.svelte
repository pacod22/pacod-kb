<!-- On an entry's or a document's page: which publications of its space have it (publishing/
_macros.html standing). Those who look after the space put it in or hold it back there; the
others see only where it is published. Not in a private space, which has no publications. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Standing } from '#lib/api/levels.ts';
	import type { Place } from '#lib/levels/places.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import { stays } from '#lib/stays.ts';

	let {
		item,
		place,
		held = false
	}: {
		item: { id: string; publications: Standing[]; may_publish: boolean };
		place: Place;
		/** An entry the security scan holds back. */
		held?: boolean;
	} = $props();
	const inside = $derived(item.publications.filter((p) => p.in));
	const listed = $derived(item.publications.filter((p) => p.in || item.may_publish));
</script>

{#if place.kind !== 'private' && (inside.length || (item.may_publish && item.publications.length))}
	<section class="section-card">
		<div class="sc-header"><h2><Icon name="bot" /> For AI agents</h2></div>
		<div class="sc-body">
			<dl class="facts">
				{#each listed as p (p.id)}
					<dt><a href={at(`/spaces/publications/${p.id}`)}>{p.title}</a></dt>
					<dd class="row tight">
						{#if p.in}<span class="badge good">published</span>{:else}<span class="badge neutral">
								not published
							</span>{/if}
						{#if item.may_publish}
							<form
								method="post"
								action={at(`/spaces/publications/${p.id}?/items`)}
								use:enhance={stays()}
							>
								<input type="hidden" name="item" value={item.id} />
								<input type="hidden" name="how" value={p.in ? 'out' : 'in'} />
								<button class="btn btn-xs btn-quiet" type="submit">
									{p.in ? 'Hold it back' : 'Publish it'}
								</button>
							</form>
						{/if}
					</dd>
				{/each}
			</dl>
			{#if held && inside.length}
				<p class="config-hint">Agents do not get it while the security scan holds it back.</p>
			{/if}
		</div>
	</section>
{/if}
