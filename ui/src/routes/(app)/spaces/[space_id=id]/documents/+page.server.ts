// A space's documents. They are added on Ingest, with this space chosen; while any of them is
// being read or erased the page asks for them again (`kb:documents`).
import type { DocumentRow } from '#lib/api/levels.ts';
import { underWay } from '#lib/levels/found.ts';
import { kbOf } from '#lib/server/clients.ts';
import { got, mustRead } from '#lib/server/levels.ts';
import type { PageServerLoad } from './$types';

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
