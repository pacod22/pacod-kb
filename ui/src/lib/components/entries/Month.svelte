<!-- A month of days with what is on them (web/templates/entries/_month.html). `link` gives the
     page with another month; `icons`: entries of several types, each with its icon. -->
<script lang="ts" generics="T extends { id: string; title: string; type: { icon: string } }">
	import {
		civil,
		iso,
		said,
		WEEKDAYS,
		weekday,
		type CalendarDay,
		type Dated
	} from '#lib/entries/days.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import TypeIcon from '../levels/TypeIcon.svelte';

	let {
		name,
		weeks,
		goingOn,
		before,
		after,
		link,
		icons = false
	}: {
		name: string;
		weeks: CalendarDay<T>[][];
		goingOn: Dated<T>[];
		before: string;
		after: string;
		link: (changes: Record<string, string | null>) => string;
		icons?: boolean;
	} = $props();
</script>

<div class="spread">
	<h2>{name}</h2>
	<nav class="row tight" aria-label="Months">
		<a class="icon-button" href={link({ month: before })} aria-label="The month before">
			<Icon name="chevron-left" />
		</a>
		<a class="btn btn-sm" href={link({ month: null })}>Today</a>
		<a class="icon-button" href={link({ month: after })} aria-label="The month after">
			<Icon name="chevron-right" />
		</a>
	</nav>
</div>
{#if goingOn.length}
	<p class="small muted row">
		Going on:
		{#each goingOn as [e, begins, ends] (e.id)}<a
				class="on-day"
				href={at(`/spaces/entries/${e.id}`)}
				title={said(begins, ends)}
			>
				{#if icons}<TypeIcon name={e.type.icon} size={12} />
				{/if}{e.title}
			</a>{/each}
	</p>
{/if}
<table class="month">
	<thead>
		<tr>
			{#each WEEKDAYS as day (day)}<th scope="col">{day}</th>{/each}
		</tr>
	</thead>
	<tbody>
		{#each weeks as week (week[0].day)}
			<tr>
				{#each week as d (d.day)}
					<td class:beside={!d.inside} class:today={d.today} class:free={!d.entries.length}>
						<time datetime={iso(d.day)}>
							<span class="only-narrow">{WEEKDAYS[weekday(d.day)]}</span>
							{civil(d.day).date}
						</time>
						{#each d.entries as e (e.id)}<a
								class="on-day"
								href={at(`/spaces/entries/${e.id}`)}
								title={e.title}
							>
								{#if icons}<TypeIcon name={e.type.icon} size={12} />
								{/if}{e.title}
							</a>{/each}
					</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>
