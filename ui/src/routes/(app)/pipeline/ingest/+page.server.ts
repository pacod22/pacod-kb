// Ingest: where documents are added, always to a space, through kb-api. Its one form posts here
// (`?where=<space>`), which a person with spaces alone may use (lib/gates.ts); refused, the page is
// drawn again, the space chosen. The shared project's own forms of old (`?/ingest`, `?/urls`) are
// gone (pacod-main proposals/pacod-kb.md, phase 4), and so are the space's own addresses
// (`spaces/<id>/files`, `/pages`), which send the browser here.
import { addAll, ingestPage, queryOf, readForm, unreadable, whereOf } from '#lib/server/ingest.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) =>
	ingestPage(locals, url, queryOf(url, 'where'), queryOf(url, 'replaces'));

export const actions = {
	default: async ({ locals, request, url }) => {
		const where = whereOf(url);
		const form = await readForm(request, locals.log);
		return form ? addAll(locals, where, form) : unreadable();
	}
} satisfies Actions;
