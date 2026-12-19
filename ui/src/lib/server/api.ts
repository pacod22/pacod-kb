/**
 * The typed clients of kb-api and the pipeline, generated from their OpenAPI documents
 * (`make openapi`, then `npm run api:types`). They exist on the server only, one per request:
 * the browser never talks to either service.
 *
 * - kb-api takes the person's own access token (audience pacod-kb), and decides for itself.
 * - The pipeline takes the UI's shared key and the person's sub as X-KB-Actor, which it records
 *   on jobs, settings changes and usage (as web/actor.py did). It knows no roles: the UI decides.
 */
import createClient, { type Client } from 'openapi-fetch';
import type { paths as KbApiPaths } from '#lib/api/kb-api.d.ts';
import type { paths as PipelinePaths } from '#lib/api/pipeline.d.ts';

export type KbApi = Client<KbApiPaths>;
export type PipelineApi = Client<PipelinePaths>;

/** How long to wait for an answer to begin, as the Python UI's clients did (web/kb_api.py). */
const TIMEOUT_MS = 120_000;

/**
 * A `fetch` that answers 502 instead of throwing when `service` does not begin to answer within
 * `timeoutMs`. Once it has, its body comes as slowly as it comes: a large download is not cut off.
 * `lateSaid`, when given, is what the 502 says when the wait ran out (a long change that may still
 * be under way), in place of "did not answer".
 */
export function fetchOrExplain(service: string, timeoutMs = TIMEOUT_MS, lateSaid?: string) {
	return async (request: Request): Promise<Response> => {
		const late = new AbortController();
		const timer = setTimeout(() => late.abort(), timeoutMs);
		try {
			return await fetch(request, { signal: AbortSignal.any([request.signal, late.signal]) });
		} catch {
			const message = late.signal.aborted && lateSaid ? lateSaid : `${service} did not answer`;
			return Response.json({ error: { code: 'unreachable', message } }, { status: 502 });
		} finally {
			clearTimeout(timer);
		}
	};
}

export function kbApi(origin: string, token: string | null): KbApi {
	return createClient<KbApiPaths>({
		baseUrl: origin,
		headers: token ? { authorization: `Bearer ${token}` } : {},
		fetch: fetchOrExplain('kb-api')
	});
}

export function pipelineApi(
	origin: string,
	key: string | undefined,
	actor: string | null
): PipelineApi {
	const headers: Record<string, string> = {};
	if (key) headers['x-api-key'] = key;
	if (actor) headers['x-kb-actor'] = actor;
	return createClient<PipelinePaths>({
		baseUrl: origin,
		headers,
		fetch: fetchOrExplain('The pipeline')
	});
}
