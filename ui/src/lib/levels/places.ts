/**
 * The spaces a person sees, as the levels' pages show them (web/routers/spaces.py Place): what
 * each is called, and which of its pages are for this person. Plain data, so that a server load
 * can send it to the page.
 */
import type {
	CountedSpace,
	OrganisationNode,
	SharedSpace,
	SpaceKind,
	SpaceTree
} from '#lib/api/levels.ts';

/** What the shared spaces are in, as a breadcrumb says it: they are in no organisation. */
export const SHARED_NAME = 'Shared knowledge base';

export interface Place {
	id: string;
	kind: SpaceKind;
	/** As kb-api shows it, with how much is in it. */
	space: CountedSpace;
	/** The organisation it is, or is in (without what is inside it). */
	organisation: CountedSpace;
	title: string;
	readable: boolean;
	/** Whether its members page is for this person. */
	hasMembers: boolean;
	/** How many left something behind that this person may recover. */
	leavers: number;
	hasSettings: boolean;
	removable: boolean;
	/** Whether the person is one of pacod-id's administrators, who keep the installation's types. */
	idAdmin: boolean;
}

function bare(node: OrganisationNode): CountedSpace {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const { workspaces, private: own, leavers, ...organisation } = node;
	return organisation;
}

function placeOf(
	space: CountedSpace,
	node: OrganisationNode,
	idAdmin: boolean,
	leavers: number
): Place {
	const { kind } = space;
	const organisation = bare(node);
	return {
		id: space.id,
		kind,
		space,
		organisation,
		title: kind === 'private' ? 'Your private space' : space.name,
		readable: space.may.read,
		hasMembers: kind !== 'private' && (space.may.members || (kind === 'organisation' && idAdmin)),
		leavers,
		hasSettings: kind === 'organisation' ? idAdmin : space.may.curate,
		removable: kind === 'organisation' ? idAdmin : kind === 'workspace' && organisation.may.curate,
		idAdmin
	};
}

/** Every space of `tree`, an organisation's before those inside it: its own, its private one, its
 * workspaces. */
export function placesOf(tree: SpaceTree): Place[] {
	return tree.organisations.flatMap((node) => [
		placeOf(node, node, tree.id_admin, node.leavers ?? 0),
		...(node.private ? [placeOf(node.private, node, tree.id_admin, 0)] : []),
		...node.workspaces.map((w) => placeOf(w, node, tree.id_admin, 0))
	]);
}

/** The shared spaces of `tree`: kb's shared projects, which kb's editors add to. Kept apart from
 * {@link placesOf}, whose places are the levels' (Where, the Documents page's space rows,
 * search, explore): a shared project's documents are listed from the pipeline there. */
export function sharedPlacesOf(tree: SpaceTree): Place[] {
	return (tree.shared_spaces ?? []).map((space: SharedSpace) => ({
		id: space.id,
		kind: 'shared',
		space,
		organisation: { ...space, name: SHARED_NAME },
		title: space.name,
		readable: space.may.read,
		hasMembers: false,
		leavers: 0,
		hasSettings: false,
		removable: false,
		idAdmin: tree.id_admin
	}));
}

/** Where a space is, in words: `Acme / For everyone`, `Acme / Sales`, `Acme / Your private space`. */
export function placeName(place: Pick<Place, 'kind' | 'space' | 'organisation'>): string {
	if (place.kind === 'shared') return `${SHARED_NAME} / ${place.space.name}`;
	const inside =
		place.kind === 'workspace'
			? place.space.name
			: place.kind === 'private'
				? 'Your private space'
				: 'For everyone';
	return `${place.organisation.name} / ${inside}`;
}

export interface Tab {
	key: string;
	/** After /kb/spaces/<id>. */
	path: string;
	name: string;
}

/** A space's pages, for its heading (web/templates/spaces/_macros.html heading). */
export function tabsOf(place: Place): Tab[] {
	const may = place.space.may;
	const tabs: Tab[] = [];
	// Read only, and with no entries: its documents alone (kb_api/shared.py).
	if (place.kind === 'shared')
		return place.readable ? [{ key: 'documents', path: '/documents', name: 'Documents' }] : [];
	if (place.readable) {
		tabs.push({ key: 'overview', path: '', name: 'Overview' });
		tabs.push({ key: 'documents', path: '/documents', name: 'Documents' });
	}
	if (place.readable && place.kind !== 'private')
		tabs.push({ key: 'published', path: '/published', name: 'Published' });
	if (place.kind === 'private') tabs.push({ key: 'agents', path: '/agents', name: 'AI agents' });
	if (may.define) {
		tabs.push({ key: 'types', path: '/types', name: 'Types' });
		tabs.push({ key: 'export', path: '/export', name: 'Export and import' });
	}
	if (place.hasMembers) tabs.push({ key: 'members', path: '/members', name: 'Members' });
	if (place.leavers) tabs.push({ key: 'leavers', path: '/leavers', name: 'Who left' });
	if (place.hasSettings) tabs.push({ key: 'settings', path: '/settings', name: 'Settings' });
	return tabs;
}

/**
 * Whether `typed` is `name`, as one types a name again to confirm: spaces and case aside, so
 * that nothing is removed by a slip, and nothing is refused for one.
 */
export function sameName(typed: string, name: string): boolean {
	const fold = (s: string) => s.split(/\s+/).filter(Boolean).join(' ').toUpperCase().toLowerCase();
	return fold(typed) === fold(name);
}

/** A web page's address as a link, if it is one a browser goes to (http or https); else null. */
export function webAddress(name: string): string | null {
	try {
		const url = new URL(name);
		return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
	} catch {
		return null;
	}
}
