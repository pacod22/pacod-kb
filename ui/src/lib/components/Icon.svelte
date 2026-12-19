<!-- An inline lucide icon, as web/html.py's icon() drew it: class "icon", 16 px by default,
     decorative (aria-hidden) unless it has a label. -->
<script lang="ts" module>
	import type { Component } from 'svelte';
	import ALargeSmall from '@lucide/svelte/icons/a-large-small';
	import Activity from '@lucide/svelte/icons/activity';
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import Bot from '@lucide/svelte/icons/bot';
	import Briefcase from '@lucide/svelte/icons/briefcase';
	import Building from '@lucide/svelte/icons/building';
	import Calendar from '@lucide/svelte/icons/calendar';
	import ChartColumn from '@lucide/svelte/icons/chart-column';
	import ChartGantt from '@lucide/svelte/icons/chart-gantt';
	import Check from '@lucide/svelte/icons/check';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import ClipboardList from '@lucide/svelte/icons/clipboard-list';
	import Contact from '@lucide/svelte/icons/contact';
	import Cpu from '@lucide/svelte/icons/cpu';
	import Database from '@lucide/svelte/icons/database';
	import Download from '@lucide/svelte/icons/download';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import FileDown from '@lucide/svelte/icons/file-down';
	import FileText from '@lucide/svelte/icons/file-text';
	import FlaskConical from '@lucide/svelte/icons/flask-conical';
	import FolderKanban from '@lucide/svelte/icons/folder-kanban';
	import Folders from '@lucide/svelte/icons/folders';
	import Gavel from '@lucide/svelte/icons/gavel';
	import Globe from '@lucide/svelte/icons/globe';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import Handshake from '@lucide/svelte/icons/handshake';
	import History from '@lucide/svelte/icons/rotate-ccw-clock';
	import Inbox from '@lucide/svelte/icons/inbox';
	import Info from '@lucide/svelte/icons/info';
	import Landmark from '@lucide/svelte/icons/landmark';
	import Layers from '@lucide/svelte/icons/layers';
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import Lightbulb from '@lucide/svelte/icons/lightbulb';
	import ListChecks from '@lucide/svelte/icons/list-checks';
	import Lock from '@lucide/svelte/icons/lock';
	import LogOut from '@lucide/svelte/icons/log-out';
	import MapIcon from '@lucide/svelte/icons/map';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import Menu from '@lucide/svelte/icons/menu';
	import Minus from '@lucide/svelte/icons/minus';
	import MessagesSquare from '@lucide/svelte/icons/messages-square';
	import Moon from '@lucide/svelte/icons/moon';
	import Network from '@lucide/svelte/icons/network';
	import Newspaper from '@lucide/svelte/icons/newspaper';
	import PackageIcon from '@lucide/svelte/icons/package';
	import Paperclip from '@lucide/svelte/icons/paperclip';
	import PenLine from '@lucide/svelte/icons/pen-line';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import Rocket from '@lucide/svelte/icons/rocket';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Save from '@lucide/svelte/icons/save';
	import Scan from '@lucide/svelte/icons/scan';
	import Search from '@lucide/svelte/icons/search';
	import Settings2 from '@lucide/svelte/icons/settings-2';
	import Shapes from '@lucide/svelte/icons/shapes';
	import Share2 from '@lucide/svelte/icons/share-2';
	import Shield from '@lucide/svelte/icons/shield';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import SquareKanban from '@lucide/svelte/icons/square-kanban';
	import Star from '@lucide/svelte/icons/star';
	import Sun from '@lucide/svelte/icons/sun';
	import Table from '@lucide/svelte/icons/table';
	import Tag from '@lucide/svelte/icons/tag';
	import Trash from '@lucide/svelte/icons/trash';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import Truck from '@lucide/svelte/icons/truck';
	import Upload from '@lucide/svelte/icons/upload';
	import UserRound from '@lucide/svelte/icons/user-round';
	import UserX from '@lucide/svelte/icons/user-x';
	import Users from '@lucide/svelte/icons/users';
	import Waypoints from '@lucide/svelte/icons/waypoints';
	import Wrench from '@lucide/svelte/icons/wrench';
	import X from '@lucide/svelte/icons/x';

	// Every name has its icon: an unknown one fails `npm run check`.
	const ICONS = {
		'a-large-small': ALargeSmall,
		activity: Activity,
		'arrow-down': ArrowDown,
		'arrow-left': ArrowLeft,
		'arrow-up': ArrowUp,
		'book-open': BookOpen,
		bookmark: Bookmark,
		bot: Bot,
		briefcase: Briefcase,
		building: Building,
		calendar: Calendar,
		'chart-column': ChartColumn,
		'chart-gantt': ChartGantt,
		check: Check,
		'chevron-down': ChevronDown,
		'chevron-left': ChevronLeft,
		'chevron-right': ChevronRight,
		'circle-alert': CircleAlert,
		'circle-check': CircleCheck,
		'clipboard-list': ClipboardList,
		contact: Contact,
		cpu: Cpu,
		database: Database,
		download: Download,
		ellipsis: Ellipsis,
		'external-link': ExternalLink,
		'eye-off': EyeOff,
		'file-down': FileDown,
		'file-text': FileText,
		'flask-conical': FlaskConical,
		'folder-kanban': FolderKanban,
		folders: Folders,
		gavel: Gavel,
		globe: Globe,
		'graduation-cap': GraduationCap,
		handshake: Handshake,
		history: History,
		inbox: Inbox,
		info: Info,
		landmark: Landmark,
		layers: Layers,
		'layout-dashboard': LayoutDashboard,
		'layout-grid': LayoutGrid,
		lightbulb: Lightbulb,
		'list-checks': ListChecks,
		lock: Lock,
		'log-out': LogOut,
		map: MapIcon,
		'map-pin': MapPin,
		menu: Menu,
		minus: Minus,
		'messages-square': MessagesSquare,
		moon: Moon,
		network: Network,
		newspaper: Newspaper,
		package: PackageIcon,
		paperclip: Paperclip,
		'pen-line': PenLine,
		pencil: Pencil,
		plus: Plus,
		'refresh-cw': RefreshCw,
		rocket: Rocket,
		'rotate-ccw': RotateCcw,
		save: Save,
		scan: Scan,
		search: Search,
		'settings-2': Settings2,
		shapes: Shapes,
		'share-2': Share2,
		shield: Shield,
		sparkles: Sparkles,
		'square-kanban': SquareKanban,
		star: Star,
		sun: Sun,
		table: Table,
		tag: Tag,
		trash: Trash,
		'trending-up': TrendingUp,
		'triangle-alert': TriangleAlert,
		truck: Truck,
		upload: Upload,
		'user-round': UserRound,
		'user-x': UserX,
		users: Users,
		waypoints: Waypoints,
		wrench: Wrench,
		x: X
	} satisfies Record<string, Component<any>>;

	export type IconName = keyof typeof ICONS;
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
