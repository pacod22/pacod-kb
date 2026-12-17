<!-- An organisation, a workspace, or a private space. -->
<script lang="ts">
	import type { SpaceKind } from '#lib/api/levels.ts';
	import Icon from '../Icon.svelte';

	let { kind }: { kind: SpaceKind } = $props();
	const ICONS = { organisation: 'building', workspace: 'users', private: 'lock' } as const;
</script>

<Icon name={ICONS[kind]} />
