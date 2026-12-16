import { redirect } from '@sveltejs/kit';
import { at } from '#lib/paths.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { person } = await parent();
	// Only organisations and workspaces are open to them: their home is their spaces.
	if (!person.role) redirect(303, at('/spaces'));
};
