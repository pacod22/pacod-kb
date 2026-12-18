import { activityPage, changeRetention } from '#lib/server/activity.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => activityPage(locals, url);

export const actions: Actions = {
	retention: async ({ locals, request }) => changeRetention(locals, await request.formData())
};
