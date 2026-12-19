// A snapshot's file (web/routers/qdrant.py download_snapshot): the pipeline's, passed on as a
// download as Qdrant sends it.
import { passOn } from '#lib/server/downloads.ts';
import { pipelineOf } from '#lib/server/clients.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) =>
	passOn(
		await pipelineOf(locals).GET('/qdrant/collections/{collection}/snapshots/{name}', {
			params: { path: { collection: params.collection, name: params.name } },
			parseAs: 'stream'
		}),
		'The pipeline'
	);
