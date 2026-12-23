// A collection's points as one JSON file (web/routers/qdrant.py export_points): the chosen ones
// (`point_ids`), a document's (`doc_id` or `doc_title`), or all; the pipeline writes it as it
// reads, and it is passed on as a download. A space's collection comes through kb-api, which
// alone reaches it (an administrator's look, kb_api/vector_collections.py).
import { passOn } from '#lib/server/downloads.ts';
import { kbOf, pipelineOf } from '#lib/server/clients.ts';
import { isSpaces } from '#lib/server/qdrant.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params, url }) => {
	const last = (name: string) => url.searchParams.getAll(name).at(-1) ?? '';
	const query = {
		point_ids: url.searchParams.getAll('point_ids'),
		doc_id: last('doc_id'),
		doc_title: last('doc_title')
	};
	const path = { collection: params.collection };
	if (isSpaces(params.collection)) {
		const answer = await kbOf(locals).GET('/v1/collections/{collection}/export', {
			params: { path, query },
			parseAs: 'stream'
		});
		return passOn(answer, 'kb-api');
	}
	const answer = await pipelineOf(locals).GET('/qdrant/collections/{collection}/export', {
		params: { path, query },
		parseAs: 'stream'
	});
	return passOn(answer, 'The pipeline');
};
