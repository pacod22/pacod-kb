<script lang="ts">
	import { onMount } from 'svelte';
	import ExploreHeading from '#lib/components/explore/ExploreHeading.svelte';
	import Legend from '#lib/components/explore/Legend.svelte';
	import Treemap from '#lib/components/explore/Treemap.svelte';
	import KindIcon from '#lib/components/levels/KindIcon.svelte';
	import TypeIcon from '#lib/components/levels/TypeIcon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// Once there are pictures, the lists that say the same need not be open.
	let shown = $state(false);
	onMount(() => (shown = true));
</script>

<svelte:head>
	<title>Explore · pacod-kb</title>
</svelte:head>

<ExploreHeading current="map" />
{#if !data.organisations.length}
	<div class="empty">There is nothing to see yet.</div>
{:else}
	<Legend used={data.used} published={data.published} />
	{#each data.organisations as o (o.id)}
		<section class="section-card">
			<div class="sc-header"><h2>{o.name}</h2></div>
			<div class="sc-body">
				<Treemap organisation={o} {shown} />
				<details open={!shown}>
					<summary class="small muted">As a list</summary>
					<div class="table-shell">
						<table class="compact stack-table">
							<thead>
								<tr>
									<th>Where</th>
									<th>What</th>
									<th class="num">How many</th>
									<th class="num">For agents</th>
								</tr>
							</thead>
							<tbody>
								{#each o.spaces as s (s.href)}
									{#snippet where()}
										<td data-label="Where">
											<a class="plain-link row tight" href={s.href}>
												<KindIcon kind={s.kind} />
												{s.name}
											</a>
										</td>
									{/snippet}
									{#each s.parts as p (p.href)}
										<tr>
											{@render where()}
											<td data-label="What">
												<a class="strong row tight" href={p.href}>
													<TypeIcon name={p.icon} size={14} />
													{p.name}
												</a>
											</td>
											<td data-label="How many" class="num">{p.count}</td>
											<td data-label="For agents" class="num">
												{#if p.published}{p.published}{:else}<span class="muted">none</span>{/if}
											</td>
										</tr>
									{:else}
										<tr>
											{@render where()}
											<td data-label="What" class="muted">nothing yet</td>
											<td data-label="How many" class="num">0</td>
											<td data-label="For agents" class="num muted">none</td>
										</tr>
									{/each}
								{/each}
							</tbody>
						</table>
					</div>
				</details>
			</div>
		</section>
	{/each}
{/if}
