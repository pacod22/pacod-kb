<!-- A step's settings in the side panel (_editor.html's step pane): what it is, whether it runs
     (its switch, or that it always does), where it runs, its issues, its settings. Drawn for every
     step, the others hidden, so that the one form carries them all (`<step>.present`). A step
     with texts to write has the AI assistant above its settings. -->
<script lang="ts">
	import {
		CATEGORIES,
		fieldIssue,
		issuesOf,
		type Step,
		type StepModel
	} from '#lib/agents/editor.ts';
	import type { AgentIssue } from '#lib/api/pipeline.ts';
	import Icon from '#lib/components/Icon.svelte';
	import AssistPanel from './AssistPanel.svelte';
	import SettingField from './SettingField.svelte';

	let {
		step,
		model = $bindable(),
		shown,
		issues,
		models,
		onchange
	}: {
		step: Step;
		model: StepModel;
		shown: boolean;
		/** All the issues shown: the stored draft's, or the form's as last checked. */
		issues: AgentIssue[];
		models: string[];
		onchange: () => void;
	} = $props();

	const mine = $derived(issuesOf(issues, step.id).issues);
	/** The texts the assistant writes. */
	const written = $derived(step.fields.filter((f) => f.text));
	let assistant: AssistPanel | undefined = $state();
</script>

<div
	class="agent-pane"
	data-agent-pane="step"
	data-agent-step={step.id}
	data-category={step.category}
	hidden={!shown}
>
	<input type="hidden" name="{step.id}.present" value="1" />
	<div class="agent-step-head">
		<p class="agent-caption">{CATEGORIES[step.category] ?? step.category}</p>
		<h2 class="agent-step-title">{step.nt.label}</h2>
		<p class="agent-step-about">{step.nt.description}</p>
		{#if step.nt.toggleable}
			<label class="check agent-enabled">
				<input
					type="checkbox"
					name="{step.id}.enabled"
					data-agent-enabled={step.id}
					bind:checked={model.enabled}
				/><span>Enabled</span>
			</label>
		{:else}
			<p class="agent-faint">Always on (required)</p>
		{/if}
		{#if step.nt.where === 'kb-api'}<p class="agent-faint">Runs in kb-api</p>{/if}
	</div>
	<div id="agent-step-issues-{step.id}" class="agent-step-issues">
		{#each mine as issue, i (i)}
			<p class="agent-issue {issue.severity === 'error' ? 'bad' : 'warn'}">
				<Icon
					name={issue.severity === 'error' ? 'circle-alert' : 'triangle-alert'}
					size={12}
				/><span>{issue.message}</span>
			</p>
		{/each}
	</div>
	{#if written.length}
		<AssistPanel
			bind:this={assistant}
			step={step.id}
			{written}
			bind:settings={model.settings}
			{onchange}
		/>
	{/if}
	{#each step.fields as field (field.name)}
		<SettingField
			step={step.id}
			{field}
			bind:setting={model.settings[field.name]}
			{models}
			issue={fieldIssue(issues, step.id, field.name)}
			{onchange}
			onaim={() => assistant?.aim(field.name)}
		/>
	{/each}
	{#if !step.fields.length}<p class="agent-faint">This has no settings.</p>{/if}
</div>
