<!-- Who sees a field, where that is not everyone and their agents. -->
<script lang="ts">
	import type { EntryField } from '#lib/api/levels.ts';
	import Icon from '../Icon.svelte';

	let { field }: { field: EntryField } = $props();
</script>

{#if field.shown_to === 'owner'}<span class="muted" title="Only you see this">
		<Icon name="lock" size={12} label="Only you see this" />
	</span>{:else if field.shown_to === 'colleagues'}<span
		class="muted"
		title="Agents do not see this"
	>
		<Icon name="eye-off" size={12} label="Agents do not see this" />
	</span>{/if}
