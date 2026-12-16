import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({
	who: locals.person ? locals.person.email || locals.person.sub : null
});
