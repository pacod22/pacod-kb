<!-- The entries by one of their choices (web/templates/entries/_board.html, static/board.js). A
     card is dragged into another column, or sent there by the list on it; it shows there at once,
     and goes back if kb-api refuses. -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { EntryField, EntryRow } from '#lib/api/levels.ts';
	import { board } from '#lib/entries/views.ts';
	import { holds } from '#lib/entries/fields.ts';
	import { at } from '#lib/paths.ts';
	import Held from './Held.svelte';
	import { stays } from '#lib/stays.ts';

	let {
		entries,
		by,
		columns,
		mayWrite,
		moveTo,
		tagLink
	}: {
		entries: EntryRow[];
		by: EntryField;
		columns: EntryField[];
		mayWrite: boolean;
		/** The form action that moves a card, with the list's query. */
		moveTo: string;
		tagLink: (key: string, tag: string) => string;
	} = $props();

	/** Where cards were put, until the list comes back. */
	let moving = $state<Record<string, string>>({});
	let dragged = $state<string | null>(null);
	let over = $state<string | null>(null);

	function placed(entry: EntryRow): EntryRow {
		if (!Object.hasOwn(moving, entry.id)) return entry;
		const values = { ...entry.values };
		if (moving[entry.id]) values[by.key] = moving[entry.id];
		else delete values[by.key];
		return { ...entry, values };
	}

	const columnsOf = $derived(board(entries.map(placed), by));
	const others = $derived(columns.filter((f) => f.key !== by.key));
	/** A column a card may go to: one of the choices, or none when none is needed. */
	const open = (choice: string) => by.choices.includes(choice) || (!choice && !by.required);
	const held = (entry: EntryRow) => {
		const value = entry.values[by.key];
		return value === undefined || value === null ? '' : String(value);
	};

	const moved: SubmitFunction = ({ formData, formElement }) => {
		const id = String(formData.get('entry'));
		const before = held(entries.find((e) => e.id === id)!);
		moving[id] = String(formData.get('to') ?? '');
		return async ({ result, update }) => {
			if (result.type === 'redirect') {
				await invalidateAll();
			} else {
				// Refused: the card stays where it was, and the page says why.
				await update({ reset: false });
				(formElement.elements.namedItem('to') as HTMLSelectElement).value = before;
			}
			delete moving[id];
		};
	};

	function drop(event: DragEvent, choice: string) {
		over = null;
		if (!dragged || !open(choice)) return;
		event.preventDefault();
		const form = document.querySelector<HTMLFormElement>(
			`form.board-move[data-entry="${dragged}"]`
		);
		const select = form?.elements.namedItem('to') as HTMLSelectElement | null;
		if (!form || !select || select.value === choice) return;
		select.value = choice;
		form.requestSubmit();
	}
</script>

<div class="board" role="list" aria-label={by.label}>
	{#each columnsOf as [choice, inside] (choice)}
		<section
			class="board-column"
			class:over={over === choice}
			role="listitem"
			ondragover={(event) => {
				if (!dragged || !open(choice)) return;
				event.preventDefault();
				over = choice;
			}}
			ondragleave={() => {
				if (over === choice) over = null;
			}}
			ondrop={(event) => drop(event, choice)}
		>
			<h2 class="spread">
				<span class="break">{choice || 'None'}</span>
				<span class="small muted">{inside.length}</span>
			</h2>
			{#each inside as e (e.id)}
				<article
					class="card entry-card board-card"
					class:dragged={dragged === e.id}
					draggable={mayWrite ? 'true' : undefined}
					ondragstart={(event) => {
						dragged = e.id;
						if (event.dataTransfer) {
							event.dataTransfer.effectAllowed = 'move';
							event.dataTransfer.setData('text/plain', '');
						}
					}}
					ondragend={() => {
						dragged = null;
						over = null;
					}}
				>
					<a class="strong break" href={at(`/spaces/entries/${e.id}`)} draggable="false">
						{e.title}
					</a>
					{#each others as f (f.key)}
						{#if holds(f, e)}
							<div class="small row tight">
								<span class="muted">{f.label}:</span>
								<Held field={f} entry={e} short {tagLink} />
							</div>
						{/if}
					{/each}
					{#if mayWrite}
						<form
							class="board-move"
							method="post"
							action={moveTo}
							data-entry={e.id}
							use:enhance={stays(moved)}
						>
							<input type="hidden" name="entry" value={e.id} />
							<select
								class="sm"
								name="to"
								aria-label="{by.label} of {e.title}"
								onchange={(event) => event.currentTarget.form?.requestSubmit()}
							>
								{#if !by.required || !choice}<option value="" selected={!choice}>—</option>{/if}
								{#each by.choices as c (c)}<option value={c} selected={c === choice}>
										{c}
									</option>{/each}
								{#if choice && !by.choices.includes(choice)}<option value={choice} selected>
										{choice}
									</option>{/if}
							</select>
							<noscript><button class="btn btn-xs" type="submit">Move</button></noscript>
						</form>
					{/if}
				</article>
			{/each}
		</section>
	{/each}
</div>
