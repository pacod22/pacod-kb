import { error } from '@sveltejs/kit';
import { atLeast } from '#lib/nav.ts';
import { identity } from '#lib/server/identity.ts';
import { qdrantServer } from '#lib/server/pipeline-mode.ts';
import { projectBar } from '#lib/server/project-bar.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	// kb-api could not say who this is (it is unreachable, or its copy of pacod-id's decisions
	// is too old), as the Python UI's identity_unavailable page said; or the page asks for a
	// role the person lacks.
	if (locals.refused) error(locals.refused.status, locals.refused.message);
	const person = locals.person!;
	// Each page looks at the top bar's project again (kept 5 s for everyone), as the Python UI's
	// middleware did: a switch made elsewhere shows on the next page.
	void url.pathname;
	// The pipeline's pages and the project bar are a viewer's at least.
	const shared = atLeast(person.role, 'viewer') ? locals.pipeline : null;
	const [qdrant, bar] = await Promise.all([
		// The Qdrant pages only when Qdrant runs as a server.
		shared ? qdrantServer(shared) : false,
		shared ? projectBar(shared) : null
	]);
	return { person, qdrant, bar, account: identity?.account ?? null };
};
