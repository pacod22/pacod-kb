// One publication: what agents read of it (`publication`); unpublishing it (`end`); and an entry
// or a document put in it, or held back, from its own page (`put_item`).
import { error } from '@sveltejs/kit';
import { isId } from '#lib/levels/ids.ts';
import { lastText } from '#lib/levels/publishing.ts';
import { kbOf } from '#lib/server/clients.ts';
import { NOT_FOUND, attempt, back, findPlace, got } from '#lib/server/levels.ts';
import { namesOf, publicationOf, publishing, typesOf } from '#lib/server/publishing.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const kb = kbOf(locals);
	const publication = await publicationOf(kb, params.publication_id);
	const place = publishing(await findPlace(kb, publication.space));
	return { place, publication, names: namesOf(await typesOf(kb, place)) };
};

export const actions: Actions = {
	/** kb-api decides who may: the space's curators. */
	end: async ({ locals, params }) => {
		const kb = kbOf(locals);
		const { space } = await publicationOf(kb, params.publication_id);
		await got(
			kb.DELETE('/v1/publications/{publication_id}', {
				params: { path: { publication_id: params.publication_id } }
			})
		);
		back(`/${space}/published`, 'unpublished');
	},

	/** `item`: an entry or a document of its space; `how`: in or out. The last thing one holds
	 * is not taken out: the publication's page says to unpublish it. */
	items: async ({ locals, params, request }) => {
		const form = await request.formData();
		const [item, how] = [lastText(form, 'item'), lastText(form, 'how')];
		const kind = item.startsWith('ent_') ? 'entries' : item.startsWith('doc_') ? 'documents' : '';
		if (!kind || (how !== 'in' && how !== 'out') || !isId(item)) error(404, NOT_FOUND);
		const answer = await attempt(
			kbOf(locals).POST('/v1/publications/{publication_id}/items', {
				params: { path: { publication_id: params.publication_id } },
				body: { id: item, how }
			}),
			{ everything: true }
		);
		if (!answer.ok) {
			if (answer.refused.code === 'empty') back(`/publications/${params.publication_id}`, 'last');
			error(answer.status, answer.refused.error);
		}
		back(`/${kind}/${item}`, how);
	}
};
