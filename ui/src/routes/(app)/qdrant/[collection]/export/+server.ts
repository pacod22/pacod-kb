// A collection's points as one JSON file (web/routers/qdrant.py export_points): the chosen ones
// (`point_ids`), a document's (`doc_id` or `doc_title`), or all; the pipeline writes it as it
// reads, and it is passed on as a download.
import { passOn } from '#lib/server/downloads.ts';
import { pipelineOf } from '#lib/server/clients.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params, url }) => {
	const last = (name: string) => url.searchParams.getAll(name).at(-1) ?? '';
	const answer = await pipelineOf(locals).GET('/qdrant/collections/{collection}/export', {
		params: {
			path: { collection: params.collection },
			query: {
				point_ids: url.searchParams.getAll('point_ids'),
				doc_id: last('doc_id'),
				doc_title: last('doc_title')
			}
		},
		parseAs: 'stream'
	});
	return passOn(answer, 'The pipeline');
};
