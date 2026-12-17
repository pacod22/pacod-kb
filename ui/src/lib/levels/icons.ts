/**
 * The icons a type of entry may have (web/html.py TYPE_ICONS): lucide's names. kb-api keeps any
 * name a type was given; one the UI does not have is drawn as a tag.
 */
export const TYPE_ICONS = [
	'tag',
	'contact',
	'briefcase',
	'folder-kanban',
	'gavel',
	'calendar',
	'graduation-cap',
	'handshake',
	'wrench',
	'chart-column',
	'trending-up',
	'book-open',
	'lightbulb',
	'map-pin',
	'star',
	'package',
	'truck',
	'landmark',
	'messages-square',
	'newspaper',
	'flask-conical',
	'rocket',
	'shield',
	'bookmark',
	'clipboard-list',
	'cpu',
	'building',
	'user-round',
	'users',
	'file-text',
	'globe',
	'database',
	'network',
	'list-checks'
] as const;

export type TypeIconName = (typeof TYPE_ICONS)[number];

export function typeIcon(name: string): TypeIconName {
	return (TYPE_ICONS as readonly string[]).includes(name) ? (name as TypeIconName) : 'tag';
}
