<!-- An inline lucide icon, as web/html.py's icon() drew it: class "icon", 16 px by default,
     decorative (aria-hidden) unless it has a label. -->
<script lang="ts" module>
	import type { Component } from 'svelte';
	import Activity from '@lucide/svelte/icons/activity';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Database from '@lucide/svelte/icons/database';
	import FileText from '@lucide/svelte/icons/file-text';
	import Folders from '@lucide/svelte/icons/folders';
	import Inbox from '@lucide/svelte/icons/inbox';
	import Layers from '@lucide/svelte/icons/layers';
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import ListChecks from '@lucide/svelte/icons/list-checks';
	import LogOut from '@lucide/svelte/icons/log-out';
	import MapIcon from '@lucide/svelte/icons/map';
	import Menu from '@lucide/svelte/icons/menu';
	import Moon from '@lucide/svelte/icons/moon';
	import Network from '@lucide/svelte/icons/network';
	import Search from '@lucide/svelte/icons/search';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Sun from '@lucide/svelte/icons/sun';
	import Upload from '@lucide/svelte/icons/upload';
	import UserRound from '@lucide/svelte/icons/user-round';
	import Users from '@lucide/svelte/icons/users';
	import Waypoints from '@lucide/svelte/icons/waypoints';
	import X from '@lucide/svelte/icons/x';
	import type { IconName as NavIcon } from '#lib/nav.ts';

	export type IconName =
		NavIcon | 'x' | 'menu' | 'moon' | 'sun' | 'chevron-down' | 'user-round' | 'log-out';

	// Every name has its icon: a nav item with an unknown icon fails `npm run check`.
	const ICONS: Record<IconName, Component<any>> = {
		activity: Activity,
		'chevron-down': ChevronDown,
		database: Database,
		'file-text': FileText,
		folders: Folders,
		inbox: Inbox,
		layers: Layers,
		'layout-dashboard': LayoutDashboard,
		'list-checks': ListChecks,
		'log-out': LogOut,
		map: MapIcon,
		menu: Menu,
		moon: Moon,
		network: Network,
		search: Search,
		sparkles: Sparkles,
		sun: Sun,
		upload: Upload,
		'user-round': UserRound,
		users: Users,
		waypoints: Waypoints,
		x: X
	};
</script>

<script lang="ts">
	let { name, size = 16, label = '' }: { name: IconName; size?: number; label?: string } = $props();
	const Drawn = $derived(ICONS[name]);
</script>

{#if label}
	<Drawn class="icon" {size} role="img" aria-label={label} />
{:else}
	<Drawn class="icon" {size} aria-hidden="true" />
{/if}
