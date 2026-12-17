/** The routes' parameter matchers: `[space_id=id]` matches kb-api's ids alone. */
import { defineParams } from '@sveltejs/kit/params';
import { DOWNLOADS, isId, type Download } from '#lib/levels/ids.ts';

export const params = defineParams({
	id: (param) => (isId(param) ? param : undefined),
	download: (param) =>
		(DOWNLOADS as readonly string[]).includes(param) ? (param as Download) : undefined
});
