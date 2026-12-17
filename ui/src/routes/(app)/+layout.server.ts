import { error } from '@sveltejs/kit';
import { atLeast } from '#lib/nav.ts';
import { identity } from '#lib/server/identity.ts';
import { qdrantServer } from '#lib/server/pipeline-mode.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	// kb-api could not say who this is (it is unreachable, or its copy of pacod-id's decisions
	// is too old): no page can be drawn, as the Python UI's identity_unavailable page said.
	if (locals.unavailable) error(locals.unavailable.status, locals.unavailable.message);
	const person = locals.person!;
	return {
		person,
		// The Qdrant pages are a viewer's at least, and only when Qdrant runs as a server.
		qdrant: atLeast(person.role, 'viewer') && (await qdrantServer(locals.pipeline)),
		account: identity?.account ?? null
	};
};
