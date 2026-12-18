import { search } from '#lib/server/search.ts';
import type { Actions } from './$types';

// One action, and no other: the gate takes any POST to this page for a viewer's read
// (gates.ts READ_ONLY_POSTS).
export const actions = {
	default: async ({ locals, request }) => search(locals, await request.formData())
} satisfies Actions;
