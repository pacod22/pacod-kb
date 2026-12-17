/**
 * Where the UI is served: SvelteKit's `paths.base` (vite.config.ts imports it), and the prefix
 * the Python UI had, so pacod-id's redirect URIs and Caddy's routes stay as they are. Pure, for
 * modules tested without SvelteKit; components may use `resolve` from `$app/paths` instead.
 */
export const BASE = '/kb';

/**
 * The home page. With a base path SvelteKit serves the root route at `/kb/`, and answers `/kb`
 * with a redirect there (before any hook runs).
 */
export const HOME = `${BASE}/`;

/** A path of the UI with the base in front: `at('/spaces')` is `/kb/spaces`, `at('/')` is `/kb/`. */
export function at(path: string): string {
	return `${BASE}${path}`;
}

/** `path` is `prefix` or below it. */
export function under(path: string, prefix: string): boolean {
	return path === prefix || path.startsWith(`${prefix}/`);
}

/**
 * Where to come back to after signing in: a path of the UI, never another site's. Anything else
 * (another origin, `//host`, a path outside `/kb`, control characters) becomes the home page.
 */
export function nextPath(raw: string | null | undefined): string {
	if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return HOME;
	if (/[\u0000-\u001f\u007f]/.test(raw)) return HOME;
	let url: URL;
	try {
		url = new URL(raw, 'http://kb.invalid');
	} catch {
		return HOME;
	}
	if (url.origin !== 'http://kb.invalid') return HOME;
	const path = url.pathname;
	if (path !== BASE && !path.startsWith(`${BASE}/`)) return HOME;
	return path + url.search + url.hash;
}
