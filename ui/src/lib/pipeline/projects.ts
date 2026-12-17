/**
 * What the projects' pages show (pipeline/projects.html, project_detail.html, project_form.html)
 * and what web/routers/pipeline.py worked out for them: the project an address names, the active
 * one, why a project's collection cannot be changed. The list read the pipeline's answer with
 * Jinja's `.get` and `==`; the router read it with Python's `str()` and `int()`, the detail page's
 * template with Jinja's `| int`, so a count like "3.0" blocks a change on one page and not on the
 * other, as it did. Pure: its tests are Python's answers.
 */
import * as jinja from '#lib/jinja.ts';
import { at } from '#lib/paths.ts';
import * as py from '#lib/python.ts';

export type Dict = Record<string, unknown>;

export const isDict = (value: unknown): value is Dict =>
	value !== null && typeof value === 'object' && !Array.isArray(value);

/** `p.key` in a template: a dict's own key, else Jinja's Undefined (any other item has none). */
export function field(item: unknown, key: string): unknown {
	return isDict(item) && Object.hasOwn(item, key) ? item[key] : undefined;
}

/** The list (projects.html): `projects_data.get('projects', [])`, each item a row whatever it is,
 * and `.get('active', '')`, compared with each slug by Jinja's `==`. */
export function listOf(listed: Dict): { projects: unknown[]; active: unknown } {
	const projects = field(listed, 'projects');
	return {
		projects: Array.isArray(projects) ? projects : [],
		active: Object.hasOwn(listed, 'active') ? listed.active : ''
	};
}

/** `_find_project`: the first dict listed whose slug is the address's. */
export function findProject(listed: unknown, slug: string): Dict | null {
	const projects = field(listed, 'projects');
	if (!Array.isArray(projects)) return null;
	return projects.find((p): p is Dict => isDict(p) && p.slug === slug) ?? null;
}

/** `str(projects_data.get("active") or "")`: the active project as the router read it. */
export function activeSlugOf(listed: unknown): string {
	const active = field(listed, 'active');
	return jinja.truthy(active) ? jinja.shown(active) : '';
}

/** `p.collection_name or p.slug`. */
export function collectionOf(project: unknown): string {
	const named = field(project, 'collection_name');
	return jinja.shown(jinja.truthy(named) ? named : field(project, 'slug'));
}

/** `(p.created_at or '')[:10]`: its date. Anything but a string failed the Python UI's page (a
 * list showed its first ten items); it shows nothing here. */
export function createdOf(project: unknown): string {
	const when = field(project, 'created_at');
	return typeof when === 'string' ? py.head(when, 10) : '';
}

/** "1 project", "2 projects": `{{ n }} project{{ 's' if n != 1 }}`. */
export function counted(n: number, what: string): string {
	return `${n} ${what}${n !== 1 ? 's' : ''}`;
}

/** The address of a project's page: its slug as Python's str() showed it, as one segment. */
export function projectPath(slug: unknown, page: 'view' | 'edit'): string {
	return at(`/pipeline/projects/${encodeURIComponent(jinja.shown(slug))}/${page}`);
}

/** The edit form's documents: `int(project.get("doc_count", 0) or 0)`, 0 where int() fails (as
 * it does for every false value but 0 and False, which are 0 anyway). */
export function documentsOf(project: Dict): bigint {
	return py.int(field(project, 'doc_count')) ?? 0n;
}

/** Why the edit form cannot change the collection (project_edit_view, edit_project): none, it can. */
export function editBlocks(project: Dict, slug: string, active: string): string[] {
	const reasons: string[] = [];
	if (slug === active) reasons.push('This is the active project');
	const count = documentsOf(project);
	if (count > 0n) reasons.push(`It has ${count} document${count !== 1n ? 's' : ''}`);
	return reasons;
}

/** Why the detail page's Edit Collection is off (project_detail.html): its own count, by `| int`,
 * and the document count as the pipeline gave it. */
export function viewBlocks(project: Dict, active: string): string[] {
	const reasons: string[] = [];
	if (project.slug === active) reasons.push('This is the active project');
	const count = field(project, 'doc_count');
	if (jinja.int(count) > 0n) reasons.push(`Project has ${jinja.shown(count)} document(s)`);
	return reasons;
}

/** The edit form's collection: what was sent, else the project's, else the address's slug. */
export function collectionValue(project: Dict, slug: string, sent = ''): string {
	if (sent) return sent;
	const named = field(project, 'collection_name');
	return jinja.truthy(named) ? jinja.shown(named) : slug;
}

/** What the create and edit forms send, and what a refused one keeps. */
export interface ProjectFields {
	name: string;
	description: string;
	collection_name: string;
}

/** What a project's action answers when it is refused: why, and what the form had. */
export interface Refusal {
	message: string;
	values?: Partial<ProjectFields>;
}
