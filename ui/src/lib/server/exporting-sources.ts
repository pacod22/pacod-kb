/**
 * The ingested sources' export (web/routers/pipeline.py export_sources, export_sources_csv): the
 * documents of each `doc_ids` given (FastAPI read every one), or all of them, as JSON or CSV. A
 * download (#lib/server/downloads.ts).
 */
import { pipelineOf } from './clients.ts';
import { passOn } from './downloads.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;

export async function exportSources(locals: Locals, url: URL, format: 'json' | 'csv') {
	const ids = url.searchParams.getAll('doc_ids');
	return passOn(
		await pipelineOf(locals).GET('/export/sources', {
			params: {
				query: { ...(format === 'csv' && { format }), ...(ids.length > 0 && { doc_ids: ids }) }
			},
			parseAs: 'stream'
		}),
		'The pipeline'
	);
}
