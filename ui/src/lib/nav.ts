/**
 * The sidebar, as the Python UI's base.html draws it: which groups and pages a person sees, and
 * which one is current. Pure, so that it is tested without SvelteKit; the layout draws it.
 *
 * Two kinds of people use kb, often both at once:
 * - a role at the platform (viewer, editor, admin: kb's shared projects, the pipeline), and
 * - the levels (some organisation or workspace is open to them: spaces, entries, documents).
 * The pages themselves come in phases 2 to 6 of the port; the links are the Python UI's paths.
 */
import { at, under } from './paths.ts';

/** AI Management's tabs: each a page of its own (5b), all of them the sidebar's AI Management. */
const AI_TABS = [
	'/pipeline/ai-management',
	'/pipeline/usage/summary',
	'/pipeline/ai-interactions',
	'/pipeline/settings/llm-prompts'
];
export type Role = 'admin' | 'editor' | 'viewer';

/** What the sidebar needs to know about the person: kb-api's /v1/session. */
export interface Person {
	role: Role | null;
	levels: boolean;
}

/** lucide icon names (`@lucide/svelte/icons/<name>`), the ones base.html used. */
export type IconName =
	| 'layers'
	| 'file-text'
	| 'upload'
	| 'map'
	| 'inbox'
	| 'search'
	| 'layout-dashboard'
	| 'folders'
	| 'list-checks'
	| 'sparkles'
	| 'waypoints'
	| 'activity'
	| 'network'
	| 'database'
	| 'users';

export interface NavItem {
	label: string;
	href: string;
	icon: IconName;
	current: boolean;
}

export interface NavGroup {
	/** Empty: the group has no heading. */
	label: string;
	items: NavItem[];
}

const RANK: Record<Role, number> = { viewer: 1, editor: 2, admin: 3 };

/** Whether `role` is at least `wanted`: an editor may what a viewer may, an admin everything. */
export function atLeast(role: Role | null, wanted: Role): boolean {
	return role !== null && RANK[role] >= RANK[wanted];
}

/**
 * The groups for `person` on the page at `path` (with the base, as the browser has it).
 * `qdrant`: the pipeline runs Qdrant as a server, so the Qdrant pages have something to show.
 */
export function navFor(person: Person, qdrant: boolean, path: string): NavGroup[] {
	const item = (label: string, href: string, icon: IconName, current: boolean): NavItem => ({
		label,
		href,
		icon,
		current
	});
	const spaces = at('/spaces');
	const levelsOwn = [at('/spaces/search'), at('/spaces/review'), at('/spaces/proposals')];
	const explore = at('/spaces/explore');
	const documents = item(
		'Documents',
		at('/pipeline/documents'),
		'file-text',
		under(path, at('/pipeline/documents'))
	);
	const ingest = item(
		'Ingest',
		at('/pipeline/ingest'),
		'upload',
		under(path, at('/pipeline/ingest'))
	);
	const viewer = atLeast(person.role, 'viewer');
	const groups: NavGroup[] = [];

	if (person.levels) {
		groups.push({
			label: '',
			items: [
				item(
					'Spaces',
					spaces,
					'layers',
					under(path, spaces) && ![...levelsOwn, explore].some((p) => under(path, p))
				),
				// Without a role, their own documents are reached from here (the shared pages are not theirs).
				...(viewer ? [] : [documents, ingest]),
				item('Explore', explore, 'map', under(path, explore)),
				item(
					'Review',
					at('/spaces/review'),
					'inbox',
					under(path, at('/spaces/review')) || under(path, at('/spaces/proposals'))
				),
				item('Search', at('/spaces/search'), 'search', under(path, at('/spaces/search')))
			]
		});
	}

	if (viewer) {
		groups.push(
			{
				label: person.levels ? 'Shared' : '',
				items: [item('Dashboard', at('/pipeline'), 'layout-dashboard', path === at('/pipeline'))]
			},
			{
				label: 'Knowledge',
				items: [
					item(
						'Projects',
						at('/pipeline/projects'),
						'folders',
						under(path, at('/pipeline/projects'))
					),
					documents,
					ingest,
					item('Search', at('/pipeline/query'), 'search', under(path, at('/pipeline/query')))
				]
			},
			{
				label: 'Operations',
				items: [
					item('Jobs', at('/pipeline/jobs'), 'list-checks', under(path, at('/pipeline/jobs'))),
					...(atLeast(person.role, 'admin')
						? [
								item(
									'AI Management',
									at('/pipeline/ai-management'),
									'sparkles',
									AI_TABS.some((tab) => under(path, at(tab)))
								),
								item('Agent editor', at('/agents/reader'), 'waypoints', under(path, at('/agents'))),
								item('Activity', at('/activity'), 'activity', under(path, at('/activity'))),
								item('Broker', at('/broker'), 'network', under(path, at('/broker')))
							]
						: [])
				]
			}
		);
	}

	if (qdrant && viewer) {
		groups.push({
			label: 'Qdrant',
			items: [item('Collections', at('/qdrant'), 'database', under(path, at('/qdrant')))]
		});
	}

	if (atLeast(person.role, 'admin')) {
		groups.push({
			label: 'Administration',
			items: [item('Members', at('/users'), 'users', under(path, at('/users')))]
		});
	}

	return groups;
}

/** Whether kb has anything for the person: a role, or the levels. Neither: /kb/no-access. */
export function hasAccess(person: Person): boolean {
	return person.role !== null || person.levels;
}
