// A space's documents. They are added on Ingest, with this space chosen; while any of them is
// being read or erased the page asks for them again (`kb:documents`). Those that failed, their
// files kept, are read again here.
import { fail } from '@sveltejs/kit';
import type { DocumentRow } from '#lib/api/levels.ts';
import type { ReadAgain } from '#lib/levels/again.ts';
import { underWay } from '#lib/levels/found.ts';
import { kbOf } from '#lib/server/clients.ts';
import { attempt, got, mustRead } from '#lib/server/levels.ts';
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
	}
};
