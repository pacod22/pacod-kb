<!-- An organisation, a workspace, a private space, or a space of the shared knowledge base. -->
<script lang="ts">
	import type { SpaceKind } from '#lib/api/levels.ts';
	import Icon from '../Icon.svelte';

	let { kind }: { kind: SpaceKind } = $props();
	const ICONS = {
		organisation: 'building',
		workspace: 'users',
		private: 'lock',
		shared: 'book-open'
	} as const;
</script>

<Icon name={ICONS[kind]} />
