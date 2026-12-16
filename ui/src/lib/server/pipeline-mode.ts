/**
 * Whether the pipeline runs Qdrant as a server (its /health's `mode`), for the sidebar's Qdrant
 * group: in embedded mode the pages have no snapshots and other tools cannot reach the data, as
 * the Python UI's QDRANT_MODE said. Asked at most once a minute; a pipeline that does not answer
 * counts as embedded until it does.
 */
import type { PipelineApi } from './api.ts';

const KEEP_MS = 60_000;
let known: { server: boolean; until: number } | null = null;

export async function qdrantServer(pipeline: PipelineApi, now = Date.now()): Promise<boolean> {
	if (known && now < known.until) return known.server;
	const { data, response } = await pipeline.GET('/health');
	const server = response.ok && (data as { mode?: unknown } | undefined)?.mode === 'server';
	// An answer is kept a minute; a failure is asked again on the next page.
	known = response.ok ? { server, until: now + KEEP_MS } : null;
	return server;
}
