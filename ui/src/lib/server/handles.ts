/**
 * What runs on every request, in order:
 *
 * 1. `access`: one request line each (pacod's logging convention, as kblog writes them).
 * 2. `bodies`: a body larger than `UPLOAD_MOST`, or one that does not say its length, refused
 *    before anything reads it, but a snapshot's restore (`#lib/limits.ts`: adapter-node's
 *    `BODY_SIZE_LIMIT` is the restore's, for the whole app).
 * 3. `health`: /kb/healthz answered here, before sign-in. Docker and pacod-stack's verify call it
 *    by the container's name, and @pacod/id-sveltekit sends a GET on any other host than
 *    KB_UI_ORIGIN to that origin first.
 * 4. `refusal`: pacod-id answering the sign-in with `?error=` (cancelled, or an automatic error)
 *    goes to /kb/login, which says so. @pacod/id-sveltekit's callback would send it back to the
 *    page, whose missing session starts the sign-in again: a loop, or a cancel with no way out.
 * 5. `identity.handle`: pacod-id's routes (/kb/auth/*), the canonical host, and the session.
 * 6. `app`: who the person is, as kb-api says, once per request; whether they may use the path
 *    at all (#lib/gates.ts), and kb-api's and the pipeline's clients only if so; the security
 *    headers.
 *
 * Settings and the log in, no SvelteKit modules: `hooks.server.ts` passes the environment, tests
 * their own.
 */
import { isHttpError, isRedirect, json, redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { allowFormTarget } from '#lib/csp.ts';
import { UPLOAD_MOST } from '#lib/limits.ts';
import { needOf, refusalOf, routePath } from '#lib/gates.ts';
import { requestEvent, type Fields, type Level } from '#lib/logline.ts';
import { hasAccess } from '#lib/nav.ts';
import { at, nextPath } from '#lib/paths.ts';
import { problemText } from '#lib/problem.ts';
import { kbApi, pipelineApi } from './api.ts';
import { healthz } from './health.ts';
import type { Identity } from './signin.ts';

export type Log = (level: Level, logger: string, message: string, fields?: Fields) => void;

export interface Wiring {
	identity: Identity | null;
	kbApiUrl: string;
	pipelineUrl: string;
	pipelineKey: string | undefined;
	log: Log;
	/** How long every page waits for kb-api to say who this is: a stuck kb-api must not hold them. */
	sessionTimeoutMs?: number;
	/** Called before and after any request that may change something (not a GET, HEAD or
	 * OPTIONS): what is kept for every page (the top bar's project) is looked at again, both by the
	 * request's own page and by the requests after it. */
	onWrite?: () => void;
}

const READS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Pages shown without asking kb-api who this is. */
const OPEN = new Set([at('/login')]);

/** The one request whose body may be larger than `UPLOAD_MOST`: a snapshot's restore, the Manage
 * tab's `?/restore` (`#lib/server/qdrant.ts` `restoreSnapshot`, which holds it to `RESTORE_MOST`). */
export const RESTORE_ROUTE = '/(app)/qdrant/[collection]/(tabs)/manage';

/** The form action a POST to `url` asks for, as Kit names it (`call_action`): the first query key
 * that starts with `/`, else `default`. */
export function actionName(url: URL): string {
	for (const key of url.searchParams.keys()) if (key.startsWith('/')) return key.slice(1);
	return 'default';
}

/** A body refused unread: an enhanced form gets an action's error (said by `#lib/stays.ts`), a
 * plain one a page of text. */
function unread(request: Request, status: 411 | 413, message: string): Response {
	const headers = { 'cache-control': 'no-store' };
	if (request.headers.has('x-sveltekit-action'))
		return Response.json({ type: 'error', error: { message } }, { status, headers });
	return new Response(message, {
		status,
		headers: { ...headers, 'content-type': 'text/plain; charset=utf-8' }
	});
}

/** The handles in their order, for `sequence` (which runs only inside SvelteKit's server). */
export function handles({
	identity,
	kbApiUrl,
	pipelineUrl,
	pipelineKey,
	log,
	sessionTimeoutMs = 15_000,
	onWrite
}: Wiring): Handle[] {
	const issuerOrigin = identity ? new URL(identity.issuer).origin : null;

	const access: Handle = async ({ event, resolve }) => {
		const started = performance.now();
		event.locals.log = log;
		let status = 500;
		try {
			const response = await resolve(event);
			status = response.status;
			return response;
		} catch (e) {
			if (isRedirect(e) || isHttpError(e)) status = e.status;
			throw e;
		} finally {
			let client: string | undefined;
			try {
				client = event.getClientAddress();
			} catch {
				// Not known (a request SvelteKit made itself, while building).
			}
			const line = requestEvent(
				event.request.method,
				event.url.pathname,
				status,
				performance.now() - started,
				client
			);
			log(line.level, line.logger, line.message, line.fields);
		}
	};

	const bodies: Handle = async ({ event, resolve }) => {
		const { request, route, url } = event;
		const restore =
			route.id === RESTORE_ROUTE && request.method === 'POST' && actionName(url) === 'restore';
		if (restore) return resolve(event);
		// Node refuses a request that has both a length and chunks.
		if (request.headers.has('transfer-encoding'))
			return unread(request, 411, 'The request did not say how large it is.');
		if (Number(request.headers.get('content-length')) > UPLOAD_MOST)
			return unread(request, 413, `At most ${UPLOAD_MOST / 1024 ** 2} MB can be sent at once.`);
		return resolve(event);
	};

	const health: Handle = async ({ event, resolve }) => {
		if (event.url.pathname !== at('/healthz')) return resolve(event);
		return json(await healthz(kbApi(kbApiUrl, null), identity !== null), {
			headers: { 'cache-control': 'no-store' }
		});
	};

	const refusal: Handle = async ({ event, resolve }) => {
		const { url } = event;
		const error = url.searchParams.get('error');
		if (url.pathname !== at('/auth/callback') || error === null) return resolve(event);
		// The sign-in's pending cookie (its state, verifier and `next`) is of no further use; the
		// page it was for is lost with it, so /kb/login offers the home page.
		const headers = new Headers({
			location: `${at('/login')}?${new URLSearchParams({ error })}`,
			'cache-control': 'no-store'
		});
		headers.append(
			'set-cookie',
			`pid_login=; Path=${at('/auth')}; Max-Age=0; HttpOnly; SameSite=Lax`
		);
		return new Response(null, { status: 303, headers });
	};

	const app: Handle = async ({ event, resolve }) => {
		const { locals, url, cookies, request, route } = event;
		const token = locals.session?.accessToken ?? null;
		locals.kb = null;
		locals.pipeline = null;
		locals.person = null;
		locals.refused = null;

		if (!OPEN.has(url.pathname)) {
			const here = nextPath(url.pathname + url.search);
			// Sign-in is not set up: the login page says so (503).
			if (!identity) redirect(303, at('/login'));
			if (!token) redirect(303, identity.loginPath(here));
			const kb = kbApi(kbApiUrl, token);
			const { data, error, response } = await kb.GET('/v1/session', {
				signal: AbortSignal.timeout(sessionTimeoutMs)
			});
			if (response.status === 401) {
				// The session ended at pacod-id, or the account was disabled: kb-api's feed says so.
				identity.forget(cookies);
				redirect(303, `${at('/login')}?${new URLSearchParams({ ended: '1', next: here })}`);
			}
			if (response.ok && data) {
				locals.person = data;
				const noAccessPage = route.id === '/no-access';
				if (!hasAccess(data) && !noAccessPage) redirect(303, at('/no-access'));
				if (hasAccess(data) && noAccessPage) redirect(303, at('/'));
				// The route SvelteKit chose, as the gate goes by: none (nothing to serve, or a remote
				// function's call, which says nothing of its area) gets no clients.
				locals.refused = route.id
					? refusalOf(needOf(request.method, routePath(route.id)), data.role)
					: { status: 404, message: 'There is no such page.' };
			} else {
				locals.refused = {
					status: response.status === 503 ? 503 : 502,
					message: problemText(error, response.status, 'kb-api')
				};
			}
			// A refused request reaches neither: a form action or an endpoint, which the layout's
			// check does not cover, cannot act. The pipeline knows no person's rights (it trusts the
			// UI's key), so only those with a role at the platform get it.
			if (!locals.refused && locals.person) {
				locals.kb = kb;
				if (locals.person.role) {
					locals.pipeline = pipelineApi(pipelineUrl, pipelineKey, locals.person.sub);
				}
			}
		}

		const writes = !READS.has(request.method);
		if (writes) onWrite?.();
		const response = await resolve(event);
		if (writes) onWrite?.();
		if (issuerOrigin) {
			const policy = allowFormTarget(response.headers.get('content-security-policy'), issuerOrigin);
			if (policy) response.headers.set('content-security-policy', policy);
		}
		if (!response.headers.has('cache-control')) response.headers.set('cache-control', 'no-store');
		response.headers.set('x-content-type-options', 'nosniff');
		response.headers.set('x-frame-options', 'DENY');
		response.headers.set('referrer-policy', 'same-origin');
		return response;
	};

	return identity
		? [access, bodies, health, refusal, identity.handle as unknown as Handle, app]
		: [access, bodies, health, app];
}
