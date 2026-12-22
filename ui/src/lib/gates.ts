/**
 * Who may use a path at all, before any page, form action or endpoint of it runs: the Python
 * UI's rules, which its FastAPI dependencies applied (web/auth.py's require_person, require_write
 * and require_role). scripts/web_routes.py wrote them out, route by route, to web-routes.json
 * before the Python UI went (commit 69a6a33), and gates.test.ts holds this module to that file.
 *
 * The rules go by area, so a form action (`?/name`) or an endpoint is held to the same as its
 * page. They are asked of the route SvelteKit chose (`routePath`), never of the URL as sent:
 * SvelteKit routes on the decoded path, so `/kb/%70ipeline` is the pipeline's, though its
 * `url.pathname` says otherwise. A route that asks for more than its area does (an admin's in
 * the pipeline's or Qdrant's area, `write-admin` in web-routes.json) checks that itself:
 * `needRole` in server/clients.ts.
 *
 * What a person may do with kb's own data (spaces, entries, documents) is kb-api's to decide,
 * as them: the gate only asks that they be someone with access to kb.
 */
import { atLeast, type Role } from './nav.ts';
import { BASE, under } from './paths.ts';

/** Anyone with access to kb, or at least this role at the platform. */
export type Need = 'person' | Role;

export interface Refusal {
	status: number;
	message: string;
}

/** kb's administrators alone: people, the broker, agents' runs and the Agent editor. */
const ADMIN_AREAS = ['/users', '/broker', '/activity', '/agents'].map((p) => BASE + p);

/** The shared projects' pipeline and Qdrant: a role to look, an editor to change things. */
const ROLE_AREAS = ['/pipeline', '/qdrant'].map((p) => BASE + p);

/** Within the pipeline's area, Ingest and Documents: a space's people use them too. */
const OPEN_TO_PEOPLE = new Set(
	['/pipeline/ingest', '/pipeline/documents', '/pipeline/documents/spaces'].map((p) => BASE + p)
);

/** Ingest's one form, posted: a space's people add through it, and kb-api decides. The Python
 * UI's form here was the shared project's, an editor's (web-routes.json). */
const OPEN_POSTS = new Set([BASE + '/pipeline/ingest']);

/** Searches, posted: they change nothing, so a viewer may. */
const READ_ONLY_POSTS = [
	new RegExp(`^${BASE}/pipeline/query$`),
	new RegExp(`^${BASE}/qdrant/[^/]+/search$`)
];

const READS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * A route's id as the path it serves, its groups left out: `/(app)/spaces/[space_id]` is
 * `/kb/spaces/[space_id]`, `/(app)` the home page `/kb/`.
 */
export function routePath(id: string): string {
	const path = id.replace(/\/\([^)]*\)/g, '');
	return path === '' || path === '/' ? `${BASE}/` : BASE + path;
}

/** What `method` on `path` (with the base: a `routePath`) asks of the person. */
export function needOf(method: string, path: string): Need {
	if (ADMIN_AREAS.some((area) => under(path, area))) return 'admin';
	if (!ROLE_AREAS.some((area) => under(path, area))) return 'person';
	const reads = READS.has(method) || READ_ONLY_POSTS.some((p) => p.test(path));
	if (reads && OPEN_TO_PEOPLE.has(path)) return 'person';
	if (!reads && OPEN_POSTS.has(path)) return 'person';
	return reads ? 'viewer' : 'editor';
}

const REFUSED: Record<Role, string> = {
	viewer: 'This is for those with a role in kb itself, not only in an organisation or workspace.',
	editor: "Only kb's editors and administrators may change this.",
	admin: "This is for kb's administrators."
};

/** Why someone with `role` may not go on, or null when they may. */
export function refusalOf(need: Need, role: Role | null): Refusal | null {
	if (need === 'person' || atLeast(role, need)) return null;
	return { status: 403, message: REFUSED[need] };
}
