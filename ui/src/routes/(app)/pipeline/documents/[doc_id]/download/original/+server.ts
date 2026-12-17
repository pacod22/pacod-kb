// A shared document's source file, as it was ingested (web/routers/pipeline.py
// download_document_original): always a download (#lib/server/downloads.ts).
import { pipelineOf } from '#lib/server/clients.ts';
import { passOn } from '#lib/server/downloads.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) =>
	passOn(
		await pipelineOf(locals).GET('/documents/{doc_id}/download/original', {
			params: { path: { doc_id: params.doc_id } },
			parseAs: 'stream'
		}),
		'The pipeline'
	);
