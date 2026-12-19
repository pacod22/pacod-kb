<!-- One setting of a step (_editor.html's .agent-field): inherited (where from, or a prompt's
     text to reveal) or set here (Override starts from the inherited value; Inherit gives it up),
     its control by widget, and what is wrong with it. Its value is sent whether set here or not;
     the ticked `o_` box says which (web/routers/agents.py `_config`). A text the AI assistant
     writes has a sparkle, which aims the step's assistant at it. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { choosing, modelChoices, type Field, type Setting } from '#lib/agents/editor.ts';
	import Icon from '#lib/components/Icon.svelte';

	let {
		step,
		field,
		setting = $bindable(),
		models,
		issue,
		onchange,
		onaim
	}: {
		step: string;
		field: Field;
		setting: Setting;
		models: string[];
		issue: string | null;
		/** A change made by a button, not typed: unsaved, and checked. */
		onchange: () => void;
		/** The step's assistant is to write this text (one it writes). */
		onaim?: () => void;
	} = $props();

	const fid = $derived(`agent-${step}-${field.name}`);
	const name = $derived(`${step}.v_${field.name}`);
	const listed = $derived(modelChoices(field, models));
	let revealed = $state(false);
	let own: HTMLDivElement | undefined = $state();

	async function override() {
		setting.own = true;
		onchange();
		await tick();
		own?.querySelector<HTMLElement>('input, select, textarea')?.focus();
	}

	function inherit() {
		setting.own = false;
		onchange();
	}

	async function addRow() {
		setting.rows.push({ key: '', text: '' });
		await tick();
		const keys = own?.querySelectorAll<HTMLInputElement>('.agent-map-row input');
		keys?.[keys.length - 1]?.focus();
	}
</script>

<div
	class="agent-field"
	data-agent-field={field.name}
	data-widget={field.widget}
	data-own={setting.own ? 'true' : 'false'}
>
	<div class="agent-field-head">
		<span class="agent-field-title" id="{fid}-title">{field.title}</span>
		{#if field.text}
			<button
				class="agent-icon-btn"
				type="button"
				data-agent-aim={step}
				data-field={field.name}
				title="Have the AI assistant write this"
				onclick={() => onaim?.()}
			>
				<Icon name="sparkles" size={12} />
			</button>
		{/if}
		<span class="agent-pill inherited">inherited</span>
		<span class="agent-pill own">set here</span>
		<button
			class="agent-link"
			type="button"
			data-agent-override
			title="Set it here, starting from the inherited value"
			onclick={override}
		>
			<Icon name="pen-line" size={11} />Override
		</button>
		<button
			class="agent-link quiet"
			type="button"
			data-agent-inherit
			title="Inherit it again"
			onclick={inherit}
		>
			<Icon name="rotate-ccw" size={11} />Inherit
		</button>
		<input
			type="checkbox"
			name="{step}.o_{field.name}"
			data-agent-own
			hidden
			bind:checked={setting.own}
		/>
	</div>
	<div class="agent-inherited">
		{#if field.widget === 'prompt'}
			<button
				class="agent-reveal"
				type="button"
				data-agent-reveal
				aria-expanded={revealed ? 'true' : 'false'}
				onclick={() => (revealed = !revealed)}
			>
				<span class="when-closed">Show inherited instructions</span><span class="when-open">
					Hide inherited instructions
				</span>
			</button>
			<pre class="agent-inherited-text" hidden={!revealed}>{field.inherited_text}</pre>
		{:else}
			<div class="agent-inherited-value">{field.inherited}</div>
		{/if}
	</div>
	<div class="agent-own" bind:this={own}>
		{#if field.widget === 'bool'}
			<label class="check">
				<input type="checkbox" {name} bind:checked={setting.checked} /><span>On</span>
			</label>
		{:else if field.widget === 'prompt'}
			<textarea
				id={fid}
				class="mono"
				rows="14"
				{name}
				aria-labelledby="{fid}-title"
				bind:value={setting.value}></textarea>
		{:else if field.widget === 'type_map'}
			<div class="agent-map" data-agent-map>
				{#each setting.rows as row, i (i)}
					<div class="agent-map-row">
						<input
							class="sm mono"
							name="{step}.k_{field.name}"
							list="agent-type-keys"
							placeholder="a type's key, e.g. tenders"
							aria-label="Type key"
							bind:value={row.key}
						/>
						<textarea
							rows="2"
							name="{step}.t_{field.name}"
							aria-label="How to read things of that type"
							bind:value={row.text}></textarea>
					</div>
				{/each}
			</div>
			<button class="agent-link" type="button" data-agent-add-row onclick={addRow}>
				<Icon name="plus" size={11} />Add a type
			</button>
		{:else if field.widget === 'choice'}
			<select id={fid} class="sm" {name} aria-labelledby="{fid}-title" bind:value={setting.value}>
				{#if choosing(field)}<option value="">Choose</option>{/if}
				{#each field.choices as choice, i (i)}<option value={choice}>{choice}</option>{/each}
			</select>
		{:else if field.widget === 'model'}
			<select
				id={fid}
				class="sm mono"
				{name}
				aria-labelledby="{fid}-title"
				bind:value={setting.value}
			>
				{#if listed.choose}<option value="">Choose a model</option>{/if}
				{#if listed.other !== null}<option value={listed.other}>{listed.other}</option>{/if}
				{#each models as model, i (i)}<option value={model}>{model}</option>{/each}
			</select>
		{:else}
			<input
				id={fid}
				class="sm"
				{name}
				inputmode={field.decimal ? 'decimal' : 'numeric'}
				aria-labelledby="{fid}-title"
				bind:value={setting.value}
			/>
			{#if field.range !== null}<p class="agent-faint">{field.range}</p>{/if}
		{/if}
	</div>
	<p id="agent-issue-{step}-{field.name}" class="agent-field-issue">{issue ?? ''}</p>
</div>
