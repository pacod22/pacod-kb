/**
 * Explore (web/routers/explore.py): everything a person may read, seen as a whole. What its
 * pictures are drawn from, made of kb-api's answers and the spaces the person may read; the
 * pictures themselves are #lib/explore/.
 */
import type { Graph, Overview, SpaceKind } from '#lib/api/levels.ts';
import { at } from '#lib/paths.ts';
import { casefold, compare } from '#lib/python.ts';
import type { Place } from './places.ts';

/** What a picture calls a kind of space, and colours it by; in this order. */
export const LEVELS: Record<SpaceKind, string> = {
	private: 'Only you',
	workspace: 'A workspace',
	organisation: 'Everyone in an organisation',
	shared: 'The shared knowledge base'
};

/** The kinds of space among `kinds`, in the order of LEVELS (a legend's). */
export function usedOf(kinds: SpaceKind[]): SpaceKind[] {
	return (Object.keys(LEVELS) as SpaceKind[]).filter((k) => kinds.includes(k));
}

/** A space's name in a picture: an organisation's own is for everyone in it. */
export function spaceName(place: Pick<Place, 'kind' | 'title'>): string {
	return place.kind === 'organisation' ? 'For everyone' : place.title;
}

// ---- how much is where -----------------------------------------------------------------------

/** What a space holds of one type (`documents`: its documents), and where it is listed. */
export interface Part {
	name: string;
	icon: string;
	count: number;
	/** How many of them AI agents may read. */
	published: number;
	href: string;
}

export interface MapSpace {
	name: string;
	kind: SpaceKind;
	href: string;
	parts: Part[];
}

export interface MapOrganisation {
	id: string;
	name: string;
	spaces: MapSpace[];
}

/** The spaces the person may read with what they hold, by organisation, in the order of `places`
 * (the tree's). */
export function mapOf(places: Place[], overview: Overview): MapOrganisation[] {
	const held = new Map(overview.spaces.map((x) => [x.space, x]));
	const organisations = new Map<string, MapOrganisation>();
	for (const place of places.filter((p) => p.readable)) {
		const one = held.get(place.id);
		if (!one) continue;
		let inside = organisations.get(place.organisation.id);
		if (!inside) {
			inside = { id: place.organisation.id, name: place.organisation.name, spaces: [] };
			organisations.set(inside.id, inside);
		}
		const base = at(`/spaces/${place.id}`);
		const parts: Part[] = one.types.map((t) => ({
			name: t.name,
			icon: t.icon,
			count: t.entries,
			published: t.published,
			href: `${base}/entries?${new URLSearchParams({ type: t.id })}`
		}));
		if (one.documents)
			parts.push({
				name: 'Documents',
				icon: 'file-text',
				count: one.documents,
				published: one.documents_published,
				href: `${base}/documents`
			});
		inside.spaces.push({ name: spaceName(place), kind: place.kind, href: base, parts });
	}
	return [...organisations.values()];
}

// ---- what leads where ------------------------------------------------------------------------

/** An entry in the picture of links. */
export interface GraphNode {
	id: string;
	title: string;
	/** Its type's name. */
	type: string;
	icon: string;
	level: SpaceKind;
	/** Its space's name (spaceName). */
	space: string;
	/** Whether it is the one the picture is around. */
	about: boolean;
	href: string;
}

export interface Tie {
	source: string;
	target: string;
	/** The link field's label. */
	by: string;
}

/** The types of entry to choose from, wherever they are: by key, named by their plural (the first
 * found), in the order of their names whatever their case. */
export function kindsOf(overview: Overview): [string, string][] {
	const kinds = new Map<string, string>();
	for (const one of overview.spaces)
		for (const t of one.types) if (!kinds.has(t.key)) kinds.set(t.key, t.name);
	return [...kinds].sort((a, b) => compare(casefold(a[1]), casefold(b[1])));
}

/**
 * kb-api's graph as the picture shows it: the entries in spaces the person may read (`known`), and
 * the links between two of them. `entry`: the one it is around, if any.
 */
export function graphOf(
	found: Graph,
	known: Map<string, Place>,
	entry: string
): { nodes: GraphNode[]; links: Tie[] } {
	const nodes: GraphNode[] = found.nodes.flatMap((n) => {
		const place = known.get(n.space);
		if (!place) return [];
		return [
			{
				id: n.id,
				title: n.title,
				type: n.type.name,
				icon: n.type.icon,
				level: place.kind,
				space: spaceName(place),
				about: entry !== '' && n.id === entry,
				href: at(`/spaces/entries/${n.id}`)
			}
		];
	});
	const there = new Set(nodes.map((n) => n.id));
	const links = found.links
		.filter((x) => there.has(x.source) && there.has(x.target))
		.map(({ source, target, by }) => ({ source, target, by }));
	return { nodes, links };
}

/** The icons of the entries, each once, in Python's order of strings. */
export function iconsOf(nodes: GraphNode[]): string[] {
	return [...new Set(nodes.map((n) => n.icon))].sort(compare);
}
