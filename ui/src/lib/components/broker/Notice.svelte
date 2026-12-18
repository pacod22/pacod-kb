<!-- A notice box (web/html.py notice): its tone's icon, and what it says. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';

	const ICONS = {
		good: 'circle-check',
		bad: 'circle-alert',
		warn: 'triangle-alert',
		info: 'info'
	} as const;

	let { tone, children }: { tone: keyof typeof ICONS; children: Snippet } = $props();
</script>

<div class="notice {tone}" role={tone === 'bad' ? 'alert' : 'status'}>
	<Icon name={ICONS[tone]} />
	<div class="notice-text">{@render children()}</div>
</div>
