<!-- A switch of the dashboard's configuration (_security_toggle.html, _converter_toggle.html,
     _language_toggle.html): it posts the other state. `locked`: why the person may not switch it
     (the fieldset is disabled, with that as its title). A refusal is said beside it. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { enhance } from '$app/forms';
	import { stays } from '#lib/stays.ts';

	let {
		id,
		action,
		label,
		hint,
		on,
		states,
		titles,
		locked,
		error
	}: {
		id: string;
		action: string;
		label: string;
		hint: Snippet;
		on: boolean;
		/** What the button says, on and off. */
		states: [string, string];
		titles: [string, string];
		locked: string | null;
		error: string | null;
	} = $props();
</script>

<div {id} class="config-row">
	<div>
		<div class="config-label">{label}</div>
		<div class="config-hint">{@render hint()}</div>
	</div>
	<fieldset disabled={locked !== null} title={locked ?? undefined}>
		<form method="post" {action} use:enhance={stays()}>
			<input type="hidden" name="enabled" value={on ? 'false' : 'true'} />
			<button
				type="submit"
				class="btn btn-sm"
				aria-pressed={on ? 'true' : 'false'}
				title={on ? titles[0] : titles[1]}
			>
				{on ? states[0] : states[1]}
			</button>
			{#if error}<span class="text-danger small">{error}</span>{/if}
		</form>
	</fieldset>
</div>
