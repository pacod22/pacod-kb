// A space's documents. They are added on Ingest, with this space chosen; while any of them is
// being read or erased the page asks for them again (`kb:documents`). Those that failed, their
// files kept, are read again here, and those chosen are erased.
import { error, fail } from '@sveltejs/kit';
import type { DocumentRow, ErasedDocuments } from '#lib/api/levels.ts';
import type { ReadAgain } from '#lib/levels/again.ts';
import { erasedSaid } from '#lib/levels/erased.ts';
import { underWay } from '#lib/levels/found.ts';
import { isId } from '#lib/levels/ids.ts';
import { kbOf } from '#lib/server/clients.ts';
import { NOT_FOUND, attempt, got, mustRead } from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent, depends }) => {
	depends('kb:documents');
	mustRead((await parent()).place);
	const { documents } = await got<{ documents: DocumentRow[] }>(
		kbOf(locals).GET('/v1/spaces/{space_id}/documents', {
			params: { path: { space_id: params.space_id } }
		})
	);
	return { docs: documents, busy: underWay(documents) };
};

export const actions: Actions = {
	/** The failed ones read again, from the copies of their files the pipeline kept. */
	again: async ({ locals, params }) => {
		const answer = await attempt<ReadAgain>(
			kbOf(locals).POST('/v1/spaces/{space_id}/documents/again', {
				params: { path: { space_id: params.space_id } }
			})
		);
		if (!answer.ok) return fail(answer.status, answer.refused);
		return { again: answer.data };
	},

	/** The documents chosen in the list, erased, each by itself: which are being erased is said
	 * (`erased`, their names), and why any was not. */
	erase: async ({ locals, params, request }) => {
		const form = await request.formData();
		const chosen = [...new Set(form.getAll('document').map(String))];
		if (!chosen.every(isId)) error(404, NOT_FOUND);
		if (!chosen.length) return fail(422, { error: 'Choose the documents to erase.' });
		const answer = await attempt<ErasedDocuments>(
			kbOf(locals).POST('/v1/spaces/{space_id}/documents/erase', {
				params: { path: { space_id: params.space_id } },
				body: { documents: chosen }
			})
		);
		if (!answer.ok) return fail(answer.status, answer.refused);
		const { erased, refused } = answer.data;
		const names = erased.map((one) => one.name);
		if (refused.length) {
			const some = (n: number) => (n === 1 ? 'One document' : `${n} documents`);
			const why = new Map<string, number>();
			for (const one of refused) why.set(one.message, (why.get(one.message) ?? 0) + 1);
			const lines = names.length ? [erasedSaid(names)] : [];
			for (const [message, n] of why) lines.push(`${some(n)} not erased: ${message}`);
			return fail(409, { error: lines.join('\n') });
		}
		return { erased: names };
	}
};
