/**
 * Whether the pipeline runs Qdrant as a server (its /health's `mode`), for the sidebar's Qdrant
 * group: in embedded mode the pages have no snapshots and other tools cannot reach the data, as
 * the Python UI's QDRANT_MODE said. An answer is kept a minute. A pipeline that does not answer
 * within 2 s counts as embedded, and is not asked again for 15 s: every page waits on this.
 */
import type { PipelineApi } from './api.ts';

export function modeCache(keepMs = 60_000, failedMs = 15_000, timeoutMs = 2_000) {
	let known: { server: boolean; until: number } | null = null;
	return async function qdrantServer(pipeline: PipelineApi, now = Date.now()): Promise<boolean> {
		if (known && now < known.until) return known.server;
		const { data, response } = await pipeline.GET('/health', {
			signal: AbortSignal.timeout(timeoutMs)
		});
		const server = response.ok && (data as { mode?: unknown } | undefined)?.mode === 'server';
		known = { server, until: now + (response.ok ? keepMs : failedMs) };
		return server;
	};
}

export const qdrantServer = modeCache();
