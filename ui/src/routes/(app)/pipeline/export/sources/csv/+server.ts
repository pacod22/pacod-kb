// The sources the documents were ingested from, as CSV (web/routers/pipeline.py
// export_sources_csv): as export/sources/, another format.
import { exportSources } from '#lib/server/exporting-sources.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => exportSources(locals, url, 'csv');
