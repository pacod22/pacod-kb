// The sources the documents were ingested from, as JSON (web/routers/pipeline.py export_sources):
// those of `?doc_ids=` (Documents' ticks), or all. A download (#lib/server/downloads.ts).
import { exportSources } from '#lib/server/exporting-sources.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => exportSources(locals, url, 'json');
