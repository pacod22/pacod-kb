<!-- The Agent editor (_editor.html, agent-editor.js), laid out as pacod-ap's: a header with Save
     and its menu; the capabilities as a palette and as cards on a canvas around the agent; a side
     panel with the chosen capability's settings ("step" in the code and the address) or the
     agent's own. Every setting is in one form (#agent-draft), kept in the page until Save; each
     change marks it unsaved and has it checked as it is, after a pause. The page draws the editor
     anew for each revision of the draft (`{#key}`), so the form starts from what is stored; the
     step and tab shown are the page's, kept in the address. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { beforeNavigate, goto, refreshAll } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import {
		CATEGORIES,
		TABS,
		countsOf,
		issuesOf,
		modelOf,
		titleOf,
		type Editor,
		type Tab
	} from '#lib/agents/editor.ts';
	import type { AgentIssue } from '#lib/api/pipeline.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { urlencode } from '#lib/jinja.ts';
	import { at } from '#lib/paths.ts';
	import type { Answer } from '#lib/server/agents.ts';
	import AgentPane from './AgentPane.svelte';
	import Canvas, { type CanvasStep } from './Canvas.svelte';
	import IssueCount from './IssueCount.svelte';
	import StepPane from './StepPane.svelte';

	let {
		editor,
		typeKeys,
		answer,
		view = $bindable()
	}: {
		editor: Editor;
		typeKeys: { key: string; name: string }[];
		/** What the last change said. */
		answer: Answer | null;
		view: { step: string; tab: Tab };
	} = $props();

	/** The tabs this console draws so far; another asked for shows the agent's. */
	const DRAWN: Tab[] = ['step', 'agent'];
	const CHECK_AFTER_MS = 600;
	const ADOPT =
		'Make the draft set nothing of its own? Every setting is then inherited, and changes not ' +
		'saved are lost; the published version stays as it is until you publish.';

	// The form as the page holds it, from the draft as this editor was drawn with it.
	let model = $state(untrack(() => modelOf(editor)));
	let dirty = $state(false);
	/** The form's issues as last checked; null: the stored draft's. */
	let checked: AgentIssue[] | null = $state(null);
	let hydrated = $state(false);
	/** The answer whose banner was dismissed (raw: compared as the very object). */
	let dismissed: Answer | null = $state.raw(null);
	let form: HTMLFormElement | undefined = $state();
	let menu: HTMLDetailsElement | undefined = $state();
	let timer: ReturnType<typeof setTimeout> | undefined;
	let asking: AbortController | null = null;
	/** A change on its way: the address waits for it (`owed`), since moving it then would drop the
	 * page's reading again, and a change after that would be refused as made on an old draft. */
	let busy = false;
	let owed = false;

	const issues = $derived(checked ?? editor.reader.issues ?? []);
	const counts = $derived(countsOf(issues));
	const tab = $derived(DRAWN.includes(view.tab) ? view.tab : 'agent');
	const here = $derived(at('/agents/reader'));
	const labels = $derived(new Map(editor.steps.map((s) => [s.id, s.nt.label])));
	const cards: CanvasStep[] = $derived(
		editor.steps.map((s) => {
			const { errors, warnings } = issuesOf(issues, s.id);
			return {
				id: s.id,
				label: s.nt.label,
				chip: s.chip,
				category: s.category,
				kind: CATEGORIES[s.category] ?? s.category,
				enabled: model.steps[s.id].enabled,
				toggleable: s.nt.toggleable,
				errors,
				warnings
			};
		})
	);

	onMount(() => {
		hydrated = true;
		return () => {
			clearTimeout(timer);
			asking?.abort();
		};
	});

	// Leaving with changes not saved asks first (the browser asks when the page itself goes).
	beforeNavigate((navigation) => {
		if (!dirty || navigation.shallow) return;
		if (navigation.type === 'leave') navigation.cancel();
		else if (!confirm('Leave the editor? Changes not saved are lost.')) navigation.cancel();
	});

	/** The step and tab in the address, so that a reload shows them. */
	async function remember() {
		if (busy) {
			owed = true;
			return;
		}
		const url = new URL(location.href);
		url.searchParams.set('tab', view.tab);
		if (view.step) url.searchParams.set('step', view.step);
		else url.searchParams.delete('step');
		await goto(url, { shallow: true, replace: true, state: {} });
	}

	function select(step: string) {
		view = { step, tab: 'step' };
		void remember();
	}

	function showTab(event: MouseEvent, open: Tab) {
		event.preventDefault();
		view = { step: view.step, tab: open };
		void remember();
	}

	/** The form changed: unsaved, and checked as it is now once typing pauses. */
	function changed() {
		dirty = true;
		clearTimeout(timer);
		timer = setTimeout(check, CHECK_AFTER_MS);
	}

	/** What would be wrong with the draft as the form has it: the last asked wins; a look that
	 * fails, or that would go elsewhere (signed out), leaves what is shown. */
	async function check() {
		if (!form) return;
		asking?.abort();
		const mine = (asking = new AbortController());
		try {
			const answered = await fetch(`${here}/check`, {
				method: 'POST',
				body: new FormData(form),
				headers: { accept: 'application/json' },
				redirect: 'manual',
				signal: mine.signal
			});
			if (!answered.ok) return;
			const found = (await answered.json()) as { issues?: unknown };
			if (mine === asking && Array.isArray(found.issues)) checked = found.issues as AgentIssue[];
		} catch {
			// aborted, or no answer: what is shown stays
		}
	}

	function toggle(step: string) {
		model.steps[step].enabled = !model.steps[step].enabled;
		changed();
	}

	/** A box or a list changed (its `input` event may not come). */
	function changedChoice(event: Event) {
		const t = event.target;
		if ((t instanceof HTMLInputElement && t.type === 'checkbox') || t instanceof HTMLSelectElement)
			changed();
	}

	/** Enter in a field of the form is not a Save (as in pacod-ap's editor): Save is the button. */
	function noEnter(event: KeyboardEvent) {
		if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
	}

	/** What a change answered: the step and tab it names; a draft changed meanwhile is read again
	 * (drawn anew as it is now); a form that saved nothing is as stored. The answer is applied on
	 * this page as it is: its address (the step and tab) is not the form's, whose `?/save` has no
	 * query, and Kit would otherwise go there, to the editor without them. */
	const answering: SubmitFunction = () => {
		busy = true;
		return async ({ result, update }) => {
			const said =
				result.type === 'success' || result.type === 'failure' ? (result.data as Answer) : null;
			if (said?.view) view = { step: said.view.step, tab: said.view.tab as Tab };
			try {
				await update({ reset: false, navigate: false });
				if (result.type === 'success') {
					dirty = false;
					checked = null;
				}
				if (said?.stale) await refreshAll();
			} finally {
				busy = false;
			}
			if (said?.view || owed) {
				owed = false;
				await remember();
			}
		};
	};

	const adopting: SubmitFunction = (submitted) => {
		if (!confirm(ADOPT)) {
			submitted.cancel();
			return;
		}
		if (menu) menu.open = false;
		return answering(submitted);
	};

	function discard(event: MouseEvent) {
		event.preventDefault();
		if (dirty && !confirm('Discard the changes not saved?')) return;
		clearTimeout(timer);
		asking?.abort();
		model = modelOf(editor);
		dirty = false;
		checked = null;
		if (menu) menu.open = false;
	}

	function closeMenu(event: Event) {
		if (menu?.open && !(event.target instanceof Node && menu.contains(event.target)))
			menu.open = false;
	}
</script>

<svelte:document
	onclick={closeMenu}
	onkeydown={(event) => {
		if (event.key === 'Escape' && menu) menu.open = false;
	}}
/>

<div id="agent-editor" class="agent-editor" data-revision={editor.revision}>
	<header class="agent-head">
		<div class="agent-title">
			<h1>{titleOf(editor)}</h1>
			<p class="agent-sub">
				<span class="mono">reader</span>
				<span aria-hidden="true">·</span>
				{#if editor.reader.published}<span class="agent-state good">Production</span>{:else}<span
						class="agent-state"
					>
						Not published
					</span>{/if}
				<span>prod {editor.reader.published ? `v${editor.reader.published.number}` : '—'}</span>
				<span>dev {editor.reader.dev ? `v${editor.reader.dev.number}` : '—'}</span>
				<span class="agent-dirty" hidden={!dirty}>● unsaved changes</span>
			</p>
		</div>
		<span class="spacer"></span>
		<IssueCount {...counts} />
		<button
			class="btn btn-sm"
			type="submit"
			form="agent-draft"
			title="Save the draft"
			disabled={hydrated && !dirty}
		>
			<Icon name="save" size={13} />Save
		</button>
		<details class="agent-menu" bind:this={menu}>
			<summary class="icon-button sm" aria-label="More"><Icon name="ellipsis" size={16} /></summary>
			<div class="agent-menu-panel">
				<form method="POST" action="?/adopt" use:enhance={adopting}>
					<input type="hidden" name="revision" value={editor.revision} />
					<button class="panel-item" type="submit">
						<Icon name="rotate-ccw" size={14} /> Inherit everything
					</button>
				</form>
				<a class="panel-item" href={here} onclick={discard}>
					<Icon name="x" size={14} /> Discard unsaved changes
				</a>
				<a class="panel-item" href={at('/pipeline/ai-management')}>
					<Icon name="sparkles" size={14} /> AI Management
				</a>
			</div>
		</details>
	</header>

	{#if answer && answer !== dismissed && (answer.message || answer.refused.length)}
		<div class="agent-banner {answer.message ? answer.tone : 'bad'}" data-agent-banner>
			<div class="agent-banner-text">
				{#if answer.message}<p>{answer.message}</p>{/if}
				{#each answer.refused as issue, i (i)}<p>{issue.message}</p>{/each}
			</div>
			<button class="btn-link" type="button" onclick={() => (dismissed = answer)}>Dismiss</button>
		</div>
	{/if}

	<div class="agent-body">
		<aside class="agent-palette" aria-label="Capabilities">
			<h2 class="agent-palette-head">Capabilities</h2>
			<div class="agent-palette-body">
				{#each editor.groups as group, g (g)}
					<section data-category={group.category}>
						<h3 class="agent-caption">{CATEGORIES[group.category] ?? group.category}</h3>
						<ul class="agent-palette-list">
							{#each group.steps as id (id)}
								<li>
									<button
										class="agent-palette-item"
										type="button"
										data-agent-node={id}
										data-enabled={model.steps[id].enabled ? 'true' : 'false'}
										aria-current={view.step === id ? 'true' : undefined}
										onclick={() => select(id)}
									>
										<span class="truncate">{labels.get(id)}</span>
										<span class="agent-on"><Icon name="check" size={12} /></span>
										<span class="agent-off">off</span>
									</button>
								</li>
							{/each}
						</ul>
					</section>
				{/each}
			</div>
			<p class="agent-palette-foot">
				The reader has these capabilities, not steps in an order: the agent decides what to use
				when. Switch a tool on or off on its card.
			</p>
		</aside>

		<Canvas steps={cards} current={view.step || null} onselect={select} ontoggle={toggle} />

		<section class="agent-panel" aria-label="Settings">
			<div class="tabs line agent-tabs" role="tablist" aria-label="The side panel">
				{#each DRAWN as key (key)}
					<a
						class="tab"
						role="tab"
						href="{here}?tab={key}{view.step ? `&step=${urlencode(view.step)}` : ''}"
						data-agent-tab={key}
						aria-selected={key === tab ? 'true' : 'false'}
						onclick={(event) => showTab(event, key)}
					>
						{TABS[key]}
					</a>
				{/each}
			</div>
			<div class="agent-panel-body">
				<!-- The form listens for its fields' changes (they bubble up to it). -->
				<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
				<form
					id="agent-draft"
					class="agent-draft"
					method="POST"
					action="?/save"
					autocomplete="off"
					bind:this={form}
					use:enhance={answering}
					oninput={changed}
					onchange={changedChoice}
					onkeydown={noEnter}
				>
					<input type="hidden" id="agent-revision" name="revision" value={editor.revision} />
					<input type="hidden" name="view.step" value={view.step} />
					<input type="hidden" name="view.tab" value={view.tab} />
					<div
						class="agent-pane"
						data-agent-pane="step"
						data-agent-step=""
						hidden={!(tab === 'step' && !view.step)}
					>
						<p class="agent-faint">
							Choose a capability on the canvas or in the list to see its settings.
						</p>
					</div>
					{#each editor.steps as step (step.id)}
						<StepPane
							{step}
							bind:model={model.steps[step.id]}
							shown={tab === 'step' && view.step === step.id}
							{issues}
							models={editor.models}
							onchange={changed}
						/>
					{/each}
					<AgentPane {editor} bind:model shown={tab === 'agent'} />
				</form>
			</div>
		</section>
	</div>

	<datalist id="agent-type-keys">
		{#each typeKeys as type, i (i)}<option value={type.key}>{type.name}</option>{/each}
	</datalist>
</div>
