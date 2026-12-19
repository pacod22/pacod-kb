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

/** How long Node's `fetch` itself waits for an answer to begin (undici's `headersTimeout`, seen on
 * Node 24 and 26), whatever a caller's own wait: nothing waits longer without a dispatcher of its
 * own. */
export const NODE_WAITS_MS = 300_000;

/**
 * Spread into the options of a call that sends what a person uploaded (a file, or what a file was
 * read into). With any redirect mode but `error`, Node's `fetch` clones the request it sends (the
 * Fetch spec's step for following a redirect): a `tee()` whose second branch is never read, so a
 * copy of the whole body stays in memory until the answer comes. Measured on Node 24.21: a 199 MiB
 * file sent as a form held 597 MiB while its answer was pending, 199 MiB (the file) with `error`.
 * This does not lower an upload's peak (a 199 MiB Ingest file: about 640 MiB in kb-ui, before and
 * after), which comes before the call, most likely from Kit's parse of the browser's form. kb-api
 * and the pipeline answer these paths themselves, never with a redirect. The restore, which streams
 * its body, sets the same (`restoreSnapshot`).
 */
export const UPLOAD = { redirect: 'error' } as const satisfies RequestInit;

/** Node's `fetch` gave up waiting by itself (`NODE_WAITS_MS`). */
const nodeGaveUp = (e: unknown) =>
	(e as { cause?: { code?: unknown } } | null)?.cause?.code === 'UND_ERR_HEADERS_TIMEOUT';

/**
 * A `fetch` that answers 502 instead of throwing when `service` does not begin to answer within
 * `timeoutMs` (at most `NODE_WAITS_MS`). Once it has, its body comes as slowly as it comes: a large
 * download is not cut off. `lateSaid`, when given, is what the 502 says when the wait ran out, or
 * the service answered that its own did (504), in place of "did not answer" or its refusal: a long
 * change that may still be under way. `from`, when given, is when the wait begins, once it settles
 * (an upload's body read whole, `whenRead`), else the call: an upload takes as long as it takes to
 * come, and Node's own wait does not run meanwhile either.
 */
export function fetchOrExplain(
	service: string,
	timeoutMs = TIMEOUT_MS,
	lateSaid?: string,
	from?: Promise<unknown>
) {
	const unreachable = (message: string) =>
		Response.json({ error: { code: 'unreachable', message } }, { status: 502 });
	return async (request: Request): Promise<Response> => {
		const late = new AbortController();
		let timer: ReturnType<typeof setTimeout> | undefined;
		let over = false;
		const wait = () => {
			if (!over) timer = setTimeout(() => late.abort(), timeoutMs);
		};
		if (from) from.then(wait, wait);
		else wait();
		try {
			const response = await fetch(request, {
				signal: AbortSignal.any([request.signal, late.signal])
			});
			if (lateSaid === undefined || response.status !== 504) return response;
			await response.body?.cancel();
			return unreachable(lateSaid);
		} catch (e) {
			const ranOut = late.signal.aborted || nodeGaveUp(e);
			return unreachable(ranOut && lateSaid ? lateSaid : `${service} did not answer`);
		} finally {
			over = true;
			clearTimeout(timer);
		}
	};
}

/** `body` as it is passed on, and a promise kept once all of it has been read (none if it fails):
 * `fetchOrExplain`'s `from` for an upload. */
export function whenRead(body: ReadableStream<Uint8Array>) {
	let read!: () => void;
	const whole = new Promise<void>((resolve) => (read = resolve));
	return { body: body.pipeThrough(new TransformStream({ flush: () => read() })), whole };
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
