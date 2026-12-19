<!-- A step's AI assistant (_editor.html's .agent-assist): it writes the step's texts (its prompts
     and type maps) as the admin says, from the draft as the form has it, unsaved; a suggestion is
     put in the form only by Apply, and kept by Save. Its two fields are in the draft's form under
     their Python names, but changing them changes nothing of the draft (`data-agent-transient`).
     Generate calls a model, which is billed: once at a time, and only with scripts (as in Python). -->
<script lang="ts">
	import * as assist from '#lib/agents/assist.ts';
	import type { Field, Setting } from '#lib/agents/editor.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { at } from '#lib/paths.ts';
	import type { Assisted } from '#lib/server/agents.ts';
	import AssistResult from './AssistResult.svelte';

	let {
		step,
		written,
		settings = $bindable(),
		onchange
	}: {
		step: string;
		/** The step's texts the assistant writes. */
		written: Field[];
		/** The step's settings as the form holds them, which Apply sets. */
		settings: Record<string, Setting>;
		onchange: () => void;
	} = $props();

	const NO_ANSWER = 'No answer came from the assistant: try again.';
	let answer: Assisted | null = $state.raw(null);
	let writing = $state(false);
	let applied: Record<string, boolean> = $state({});
	let allApplied = $state(false);
	let field = $state('');
	let box: HTMLDivElement | undefined = $state();
	let ask: HTMLTextAreaElement | undefined = $state();

	const isAssisted = (x: unknown): x is Assisted =>
		x !== null && typeof x === 'object' && 'error' in x && 'suggestion' in x;

	/** A setting's sparkle: the assistant is to write that text. */
	export function aim(name: string) {
		field = name;
		box?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
		ask?.focus({ preventScroll: true });
	}

	async function generate(event: MouseEvent) {
		const form = (event.currentTarget as HTMLButtonElement).form;
		if (!form || writing) return;
		writing = true;
		let got: Assisted;
		try {
			const answered = await fetch(at(`/agents/reader/assist/${encodeURIComponent(step)}`), {
				method: 'POST',
				body: new FormData(form),
				headers: { accept: 'application/json' },
				redirect: 'manual'
			});
			const body: unknown = answered.ok ? await answered.json() : null;
			got = isAssisted(body)
				? body
				: { error: NO_ANSWER, suggestion: null, titles: {}, widgets: {} };
		} catch {
			got = { error: NO_ANSWER, suggestion: null, titles: {}, widgets: {} };
		}
		answer = got;
		applied = {};
		allApplied = false;
		writing = false;
	}

	/** Apply: the text in its setting, set here; a setting the step does not have is left. */
	function applyOne(name: string, widget: string, value: unknown) {
		const setting = settings[name];
		if (applied[name] || !setting) return;
		assist.apply(setting, widget, value);
		applied[name] = true;
		onchange();
	}

	function applyAll() {
		if (!answer) return;
		const view = (() => {
			try {
				return assist.viewOf(answer.suggestion, answer.titles, answer.widgets);
			} catch {
				return null;
			}
		})();
		for (const s of view?.suggestions ?? []) applyOne(s.name, s.widget, s.value);
		allApplied = true;
	}
</script>

<div class="agent-assist" data-agent-assist={step} bind:this={box}>
	<div class="agent-assist-head">
		<Icon name="sparkles" size={14} />
		<span>AI assistant</span>
		<a
			class="agent-icon-btn"
			href={at('/pipeline/ai-management')}
			title="Its model is AI Management's"
		>
			<Icon name="settings-2" size={13} />
		</a>
	</div>
	<label class="visually-hidden" for="agent-aim-{step}">What the assistant writes</label>
	<select
		id="agent-aim-{step}"
		class="sm"
		name="{step}.assist_field"
		data-agent-transient
		bind:value={field}
	>
		<option value="">All its text fields</option>
		{#each written as f (f.name)}<option value={f.name}>{f.title}</option>{/each}
	</select>
	<label class="visually-hidden" for="agent-ask-{step}">What the assistant should write</label>
	<textarea
		id="agent-ask-{step}"
		name="{step}.assist_instruction"
		rows="3"
		maxlength={assist.INSTRUCTION_LONGEST}
		data-agent-transient
		placeholder="Say what it should do, e.g. “Read a tender's deadline as the day offers close.”"
		bind:this={ask}></textarea>
	<div class="agent-assist-foot">
		<span class="agent-faint">
			Suggestions are only applied when you click Apply, then kept when you save. It calls an AI
			model, which is billed.
		</span>
		<button class="btn btn-xs btn-primary" type="button" disabled={writing} onclick={generate}>
			<Icon name="sparkles" size={12} />Generate
		</button>
	</div>
	<p class="agent-faint" hidden={!writing}>Writing…</p>
	<div id="agent-assist-{step}" class="agent-assist-result">
		{#if answer}
			<AssistResult {answer} {applied} {allApplied} onapply={applyOne} onapplyall={applyAll} />
		{/if}
	</div>
</div>
