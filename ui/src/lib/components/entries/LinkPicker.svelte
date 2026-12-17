<!-- A link field's control (web/templates/entries/form.html, _choices.html, _chosen.html): the
     entries it leads to, each a chip with a hidden control, and a box that finds more as the person
     types. A blank control comes first, so that the form always says the field was in it. -->
<script lang="ts">
	import type { EntryBrief, EntryField } from '#lib/api/levels.ts';
	import { at } from '#lib/paths.ts';
	import Icon from '../Icon.svelte';
	import TypeIcon from '../levels/TypeIcon.svelte';

	let {
		field,
		chosen,
		names,
		invalid = false,
		describedBy
	}: {
		field: EntryField;
		chosen: EntryBrief[];
		names: Record<string, string>;
		invalid?: boolean;
		describedBy?: string;
	} = $props();

	// What the form came with, until the person changes it.
	let picked = $derived([...chosen]);
	let words = $state('');
	let found = $state<EntryBrief[] | null>(null);
	let typing: ReturnType<typeof setTimeout> | undefined;

	function typed() {
		clearTimeout(typing);
		typing = setTimeout(find, 250);
	}

	async function find() {
		const asked = words;
		if (!asked.trim()) {
			found = null;
			return;
		}
		const query = new URLSearchParams({ to: field.to.join(','), q: asked });
		const answer = await fetch(`${at('/spaces/entries/choices')}?${query}`);
		if (asked !== words) return; // the person typed on; that answer is on its way
		found = answer.ok ? await answer.json() : [];
	}

	function choose(entry: EntryBrief) {
		if (!picked.some((x) => x.id === entry.id)) picked = [...picked, entry];
		words = '';
		found = null;
	}
</script>

<div class="chips">
	<input type="hidden" name="f.{field.key}" value="" />
	{#each picked as e (e.id)}
		<span class="chip">
			<input type="hidden" name="f.{field.key}" value={e.id} />
			<TypeIcon name={e.type.icon} size={14} /> <span class="break">{e.title}</span>
			{#if names[e.space]}<span class="muted small">{names[e.space]}</span>{/if}
			<button
				type="button"
				class="chip-x"
				aria-label="Take it away"
				onclick={() => (picked = picked.filter((x) => x.id !== e.id))}
			>
				<Icon name="x" size={12} />
			</button>
		</span>
	{/each}
	<div class="picker">
		<input
			class="sm"
			type="search"
			id="f.{field.key}"
			bind:value={words}
			placeholder="Find an entry"
			autocomplete="off"
			aria-invalid={invalid ? 'true' : undefined}
			aria-describedby={describedBy}
			oninput={typed}
			onkeydown={(event) => {
				if (event.key === 'Enter') event.preventDefault();
			}}
		/>
		<div class="picker-found">
			{#if found?.length}
				<div class="list picker-list">
					{#each found as e (e.id)}
						<button type="button" onclick={() => choose(e)}>
							<span class="row tight">
								<TypeIcon name={e.type.icon} size={14} />
								<span class="strong break">{e.title}</span>
								{#if names[e.space]}<span class="small muted">{names[e.space]}</span>{/if}
							</span>
						</button>
					{/each}
				</div>
			{:else if found && words.trim()}
				<div class="small muted">Nothing matches.</div>
			{/if}
		</div>
	</div>
</div>
