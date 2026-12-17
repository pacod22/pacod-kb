// Every document of the store, manifests and text, as one JSON file (web/routers/pipeline.py
// export_documents): a download (#lib/server/downloads.ts).
import { pipelineOf } from '#lib/server/clients.ts';
import { passOn } from '#lib/server/downloads.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) =>
	passOn(await pipelineOf(locals).GET('/export', { parseAs: 'stream' }), 'The pipeline');
