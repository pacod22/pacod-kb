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

const TIMEOUT_MS = 15_000;

/** A `fetch` that answers 502 instead of throwing when `service` cannot be reached in time. */
function fetchOrExplain(service: string) {
	return async (request: Request): Promise<Response> => {
		try {
			return await fetch(request, {
				signal: AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT_MS)])
			});
		} catch {
			return Response.json(
				{ error: { code: 'unreachable', message: `${service} did not answer` } },
				{ status: 502 }
			);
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
