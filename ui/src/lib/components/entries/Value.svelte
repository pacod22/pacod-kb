<!-- A value of a field, as web/templates/entries/_macros.html's value() drew it; `short` in lists.
     `tagLink`: where a tag leads, to the entries with it. -->
<script lang="ts">
	import type { EntryField } from '#lib/api/levels.ts';
	import { grouped, site, truncate } from '#lib/entries/fields.ts';
	import { webAddress } from '#lib/levels/places.ts';

	let {
		field,
		value,
		short = false,
		tagLink
	}: {
		field: EntryField;
		value: unknown;
		short?: boolean;
		tagLink?: (key: string, tag: string) => string;
	} = $props();

	const text = $derived(typeof value === 'string' ? value : String(value ?? ''));
	const money = $derived(
		(value && typeof value === 'object' ? value : {}) as { amount?: string; currency?: string }
	);
	const tags = $derived(Array.isArray(value) ? value.map(String) : []);
</script>

{#if field.kind === 'choice'}<span class="badge neutral">{text}</span>
{:else if field.kind === 'yes_no'}{value ? 'Yes' : 'No'}
{:else if field.kind === 'number'}{grouped(text)}
{:else if field.kind === 'money'}<span class="nowrap">
		{grouped(money.amount ?? '')}
		{money.currency ?? ''}
	</span>
{:else if field.kind === 'date'}<span class="nowrap">{text}</span>
{:else if field.kind === 'web'}{#if webAddress(text)}<a
			class="break"
			href={text}
			target="_blank"
			rel="noopener noreferrer"
		>
			{short ? site(text) : text}
		</a>{:else}<span class="break">{text}</span>{/if}
{:else if field.kind === 'email'}<a class="break" href="mailto:{encodeURIComponent(text)}">
		{text}
	</a>
{:else if field.kind === 'phone'}<span class="nowrap">{text}</span>
{:else if field.kind === 'tags'}<span class="row tight">
		{#each tags as tag, i (i)}{#if tagLink}<a class="fmt-badge" href={tagLink(field.key, tag)}>
					{tag}
				</a>{:else}<span class="fmt-badge">{tag}</span>{/if}{/each}
	</span>
{:else if short}<span class="break">{truncate(text, 90)}</span>
{:else if field.long}<div class="pre-wrap break">{text}</div>
{:else}<span class="break">{text}</span>
{/if}
