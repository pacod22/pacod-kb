// The UI's handles with the real @pacod/id-sveltekit handle (base path /kb/auth, the sealed
// cookie) and kb-api and the pipeline answered by a stub `fetch`.
import { isRedirect, type RequestEvent } from '@sveltejs/kit';
import { sealedCookie } from '@pacod/id-sveltekit';
import type { Handle } from '@sveltejs/kit/hooks';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Fields, Level } from '#lib/logline.ts';
import { UPLOAD_MOST } from '#lib/limits.ts';
import { actionName, handles, RESTORE_ROUTE } from './handles.ts';
import { COOKIE, signIn } from './signin.ts';

const ORIGIN = 'http://kb.test';
const SECRET = 'a-session-secret-of-at-least-32-characters';
const SETTINGS = {
	issuer: 'http://id.test',
	internalUrl: 'http://id-internal.test',
	clientId: 'pacod-kb-ui',
	clientSecret: 'ui-secret',
	sessionSecret: SECRET,
	origin: ORIGIN
};

type Answer = { status: number; body?: unknown } | 'unreachable' | 'silent';

/** What kb-api and the pipeline answer, by path, and what they were asked. */
let answers: Record<string, Answer>;
let asked: Request[];
let lines: { level: Level; message: string; fields?: Fields }[];

beforeEach(() => {
	answers = {};
	asked = [];
	lines = [];
	vi.stubGlobal('fetch', async (request: Request, init?: RequestInit) => {
		asked.push(request);
		const answer = answers[new URL(request.url).pathname];
		if (answer === 'silent')
			// Says nothing until the caller gives up.
			return new Promise<Response>((_, reject) =>
				init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
			);
		if (answer === 'unreachable' || answer === undefined) throw new TypeError('fetch failed');
		return Response.json(answer.body ?? {}, { status: answer.status });
	});
});

afterEach(() => vi.unstubAllGlobals());

/** The handles in order, as SvelteKit's `sequence` runs them (it needs SvelteKit's server). */
function chain(list: Handle[]): Handle {
	return ({ event, resolve }) => {
		const step = async (i: number, e: RequestEvent): Promise<Response> =>
			i === list.length ? resolve(e) : list[i]({ event: e, resolve: (next) => step(i + 1, next) });
		return step(0, event);
	};
}

function build(withSignIn = true, sessionTimeoutMs?: number): Handle {
	return chain(
		handles({
			identity: withSignIn ? signIn(SETTINGS, () => {}) : null,
			kbApiUrl: 'http://kb-api.test',
			pipelineUrl: 'http://pipeline.test',
			pipelineKey: 'pipeline-key',
			log: (level, _logger, message, fields) => lines.push({ level, message, fields }),
			sessionTimeoutMs
		})
	);
}

/** A cookie jar, as SvelteKit's `cookies` behaves for the handles. */
function jar(initial: Record<string, string> = {}) {
	const values = new Map(Object.entries(initial));
	const deleted: string[] = [];
	return {
		deleted,
		get: (name: string) => values.get(name),
		getAll: () => [...values].map(([name, value]) => ({ name, value })),
		set: (name: string, value: string) => void values.set(name, value),
		delete: (name: string) => {
			values.delete(name);
			deleted.push(name);
		},
		serialize: () => ''
	};
}

/** The cookie a signed-in browser sends: a session sealed as the UI seals it. */
async function signedIn(): Promise<Record<string, string>> {
	const cookies = jar();
	const now = Math.floor(Date.now() / 1000);
	const session = {
		sub: 'u-1',
		sid: 's-1',
		accessToken: 'the-token',
		accessExpiresAt: now + 3600,
		createdAt: now
	};
	await sealedCookie({ name: COOKIE, secret: SECRET }).save(cookies, session, false, true);
	return { [COOKIE]: cookies.get(COOKIE)! };
}

/** The routes outside `(app)`. */
const OWN_ROUTES = new Set(['/login', '/no-access']);

/**
 * A request as the handles get it. `route`: the id SvelteKit found for it; by default the page at
 * the URL's path, `(app)`'s unless it is one of `OWN_ROUTES`.
 */
function request(url: string, cookies = jar(), method = 'GET', route?: string | null) {
	const path = new URL(url).pathname.slice(3);
	const own = OWN_ROUTES.has(path) ? path : `/(app)${path}`;
	const id = route !== undefined ? route : new URL(url).pathname.startsWith('/kb/') ? own : null;
	return {
		url: new URL(url),
		request: new Request(url, { method }),
		cookies,
		locals: {} as App.Locals,
		params: {},
		route: { id },
		getClientAddress: () => '10.0.0.7'
	} as unknown as RequestEvent;
}

/** What the handles did with `event`: the page they let through, or where they sent it. */
async function run(handle: Handle, event: RequestEvent) {
	let resolved: RequestEvent | null = null;
	const resolve = async (e: RequestEvent) => {
		resolved = e;
		return new Response('the page', { headers: { 'content-type': 'text/html' } });
	};
	try {
		const response = await handle({ event, resolve });
		return {
			response,
			resolved: resolved as RequestEvent | null,
			location: response.headers.get('location')
		};
	} catch (thrown) {
		if (isRedirect(thrown)) return { response: null, resolved, location: thrown.location };
		throw thrown;
	}
}

describe('/kb/healthz', () => {
	it('answers on any host, before sign-in sends the request to the canonical one', async () => {
		answers['/health'] = { status: 200, body: { status: 'ok', ready: true, identity: 'fresh' } };
		const { response, resolved } = await run(build(), request('http://kb-ui:3000/kb/healthz'));
		expect(response?.status).toBe(200);
		expect(await response?.json()).toEqual({ status: 'ok', identity: 'ready' });
		expect(resolved).toBeNull();
	});

	it('is stale while kb-api cannot decide or does not answer, off without sign-in', async () => {
		answers['/health'] = { status: 200, body: { status: 'ok', ready: true, identity: 'stale' } };
		let { response } = await run(build(), request('http://kb-ui:3000/kb/healthz'));
		expect((await response!.json()).identity).toBe('stale');

		answers['/health'] = 'unreachable';
		({ response } = await run(build(), request('http://kb-ui:3000/kb/healthz')));
		expect(response!.status).toBe(200);
		expect((await response!.json()).identity).toBe('stale');

		({ response } = await run(build(false), request('http://kb-ui:3000/kb/healthz')));
		expect((await response!.json()).identity).toBe('off');
	});

	it('is logged at debug, other requests at info', async () => {
		answers['/health'] = { status: 200, body: { identity: 'fresh' } };
		await run(build(), request(`${ORIGIN}/kb/healthz`));
		await run(build(), request(`${ORIGIN}/kb/spaces?token=secret`));
		expect(lines.map((l) => [l.level, l.message])).toEqual([
			['debug', 'GET /kb/healthz 200'],
			['info', 'GET /kb/spaces 303']
		]);
		expect(lines[1].fields).toMatchObject({
			path: '/kb/spaces',
			status: 303,
			client_ip: '10.0.0.7'
		});
	});

	it('is the log a page writes its own lines to (`locals.log`)', async () => {
		const asking = request(`${ORIGIN}/kb/login`);
		await run(build(), asking);
		asking.locals.log!('warn', 'kb_ui.upload', 'a page’s own line');
		expect(lines.map((l) => [l.level, l.message])).toEqual([
			['info', 'GET /kb/login 200'],
			['warn', 'a page’s own line']
		]);
	});
});

describe('bodies', () => {
	/** A POST with these headers (its body never read), at the page `route`. */
	const posted = (url: string, headers: Record<string, string>, route?: string | null) =>
		({
			...request(url, jar(), 'POST', route),
			request: new Request(url, { method: 'POST', headers })
		}) as unknown as RequestEvent;
	const FORM = { 'content-type': 'multipart/form-data; boundary=x' };
	const length = (n: number) => ({ ...FORM, 'content-length': String(n) });
	const MANAGE = '/(app)/qdrant/[collection]/(tabs)/manage';

	it('refuses one larger than UPLOAD_MOST before anything reads it or anyone signs in', async () => {
		const { response, resolved } = await run(
			build(),
			posted(`${ORIGIN}/kb/pipeline/ingest?/ingest`, length(UPLOAD_MOST + 1))
		);
		expect(response?.status).toBe(413);
		expect(response?.headers.get('content-type')).toBe('text/plain; charset=utf-8');
		expect(response?.headers.get('cache-control')).toBe('no-store');
		expect(await response?.text()).toBe('At most 200 MB can be sent at once.');
		expect(resolved).toBeNull();
		expect(asked).toEqual([]);
		expect(lines.map((l) => l.message)).toEqual(['POST /kb/pipeline/ingest 413']);
		const off = await run(
			build(false),
			posted(`${ORIGIN}/kb/pipeline/ingest?/ingest`, length(UPLOAD_MOST + 1))
		);
		expect(off.response?.status).toBe(413);
	});

	it('says so to an enhanced form as an action’s error, which the form’s page says', async () => {
		const { response } = await run(
			build(),
			posted(`${ORIGIN}/kb/spaces/spc_a/files`, {
				...length(UPLOAD_MOST * 3),
				'x-sveltekit-action': 'true'
			})
		);
		expect(response?.status).toBe(413);
		expect(await response?.json()).toEqual({
			type: 'error',
			error: { message: 'At most 200 MB can be sent at once.' }
		});
	});

	it('asks one sent in chunks to say its length', async () => {
		const { response, resolved } = await run(
			build(),
			posted(`${ORIGIN}/kb/spaces/spc_a/files`, { ...FORM, 'transfer-encoding': 'chunked' })
		);
		expect(response?.status).toBe(411);
		expect(await response?.text()).toBe('The request did not say how large it is.');
		expect(resolved).toBeNull();
	});

	it('lets UPLOAD_MOST itself through, and a request with no body', async () => {
		for (const headers of [length(UPLOAD_MOST), FORM, {}]) {
			const { location } = await run(build(), posted(`${ORIGIN}/kb/spaces/spc_a/files`, headers));
			expect(location).toMatch(/^\/kb\/auth\/login\?/);
		}
	});

	it('lets the Manage tab’s restore alone past it, as Kit names the action', async () => {
		expect(RESTORE_ROUTE).toBe(MANAGE);
		const base = `${ORIGIN}/kb/qdrant/kb_x`;
		const cases: [string, string | null, string, boolean][] = [
			[`${base}/manage?/restore`, MANAGE, 'POST', true],
			[`${base}/manage?tab=manage&/restore`, MANAGE, 'POST', true],
			[`${base}/manage?/restore&/rename`, MANAGE, 'POST', true],
			[`${base}/manage?/rename`, MANAGE, 'POST', false],
			[`${base}/manage?/rename&/restore`, MANAGE, 'POST', false],
			[`${base}/manage?restore`, MANAGE, 'POST', false],
			[`${base}/manage`, MANAGE, 'POST', false],
			[`${base}/manage?/restore`, MANAGE, 'PUT', false],
			[`${base}?/restore`, '/(app)/qdrant/[collection]/(tabs)', 'POST', false],
			[`${ORIGIN}/kb/nowhere?/restore`, null, 'POST', false]
		];
		for (const [url, route, method, passes] of cases) {
			const sizes: Record<string, string>[] = [
				length(UPLOAD_MOST * 10),
				{ ...FORM, 'transfer-encoding': 'chunked' }
			];
			for (const headers of sizes) {
				const event = posted(url, headers, route);
				const asked = { ...event, request: new Request(url, { method, headers }) } as RequestEvent;
				const { response } = await run(build(), asked);
				expect([url, method, response?.status ?? 'passed']).toEqual([
					url,
					method,
					passes ? 'passed' : headers['transfer-encoding'] ? 411 : 413
				]);
			}
		}
	});

	it('names the action as Kit does: the first query key that starts with /', () => {
		const name = (query: string) => actionName(new URL(`${ORIGIN}/kb/x${query}`));
		expect(name('')).toBe('default');
		expect(name('?a=1&b')).toBe('default');
		expect(name('?/restore')).toBe('restore');
		expect(name('?a=1&/restore=&/rename')).toBe('restore');
		expect(name('?%2Frestore')).toBe('restore');
		expect(name('?x=/restore')).toBe('default');
		expect(name('?a/b=1&/restore')).toBe('restore');
	});
});

describe('signing in', () => {
	it('sends a page on another host to KB_UI_ORIGIN first', async () => {
		const { location } = await run(build(), request('http://alias.test/kb/spaces?x=1'));
		expect(location).toBe(`${ORIGIN}/kb/spaces?x=1`);
	});

	it('serves pacod-id’s routes under /kb/auth', async () => {
		const { response, resolved } = await run(build(), request(`${ORIGIN}/kb/auth/logout`));
		expect(response?.status).toBe(405);
		expect(response?.headers.get('allow')).toBe('POST');
		expect(resolved).toBeNull();
	});

	it('sends someone without a session to sign in, and back to the page afterwards', async () => {
		const { location } = await run(build(), request(`${ORIGIN}/kb/spaces/abc?view=board`));
		expect(location).toBe(`/kb/auth/login?next=${encodeURIComponent('/kb/spaces/abc?view=board')}`);
		expect(asked).toEqual([]);
	});

	it('sends an error pacod-id answered to /kb/login, which says it, not into the sign-in again', async () => {
		const { response, resolved } = await run(
			build(),
			request(
				`${ORIGIN}/kb/auth/callback?error=access_denied&state=s`,
				jar({ pid_login: 'sealed' })
			)
		);
		expect(response?.status).toBe(303);
		expect(response?.headers.get('location')).toBe('/kb/login?error=access_denied');
		expect(response?.headers.get('set-cookie')).toMatch(/^pid_login=; Path=\/kb\/auth; Max-Age=0/);
		expect(resolved).toBeNull();
		expect(asked).toEqual([]);
	});

	it('shows /kb/login without asking kb-api', async () => {
		const { resolved } = await run(build(), request(`${ORIGIN}/kb/login?signed_out=1`));
		expect(resolved).not.toBeNull();
		expect(asked).toEqual([]);
	});

	it('without sign-in set up, sends every page to /kb/login (which says so)', async () => {
		const { location } = await run(build(false), request(`${ORIGIN}/kb`));
		expect(location).toBe('/kb/login');
	});
});

describe('who is signed in', () => {
	it('asks kb-api with the person’s token, and the pipeline with the key and the person', async () => {
		answers['/v1/session'] = {
			status: 200,
			body: {
				sub: 'u-1',
				name: 'Ana',
				email: 'ana@kb.test',
				role: 'viewer',
				permissions: ['kb.docs.read'],
				levels: false
			}
		};
		answers['/health'] = { status: 200, body: { mode: 'server' } };
		const { resolved, response } = await run(
			build(),
			request(`${ORIGIN}/kb/`, jar(await signedIn()))
		);
		expect(resolved?.locals.person?.role).toBe('viewer');
		expect(asked[0].headers.get('authorization')).toBe('Bearer the-token');

		await resolved!.locals.pipeline!.GET('/health');
		const pipeline = asked.at(-1)!;
		expect(pipeline.url).toBe('http://pipeline.test/health');
		expect(pipeline.headers.get('x-api-key')).toBe('pipeline-key');
		expect(pipeline.headers.get('x-kb-actor')).toBe('u-1');

		expect(response?.headers.get('x-frame-options')).toBe('DENY');
		expect(response?.headers.get('cache-control')).toBe('no-store');
	});

	it('lets in someone with the levels only, and sends someone with neither to /kb/no-access', async () => {
		const person = { sub: 'u-1', name: '', email: 'a@kb.test', permissions: [] };
		answers['/v1/session'] = { status: 200, body: { ...person, role: null, levels: true } };
		let outcome = await run(build(), request(`${ORIGIN}/kb/spaces`, jar(await signedIn())));
		expect(outcome.resolved).not.toBeNull();

		answers['/v1/session'] = { status: 200, body: { ...person, role: null, levels: false } };
		outcome = await run(build(), request(`${ORIGIN}/kb/spaces`, jar(await signedIn())));
		expect(outcome.location).toBe('/kb/no-access');
		outcome = await run(build(), request(`${ORIGIN}/kb/no-access`, jar(await signedIn())));
		expect(outcome.resolved).not.toBeNull();

		answers['/v1/session'] = { status: 200, body: { ...person, role: 'admin', levels: false } };
		outcome = await run(build(), request(`${ORIGIN}/kb/no-access`, jar(await signedIn())));
		expect(outcome.location).toBe('/kb/');
	});

	it('forgets a session kb-api refuses, and says it ended', async () => {
		answers['/v1/session'] = {
			status: 401,
			body: { error: { code: 'signed_out', message: 'Sign in again.' } }
		};
		const cookies = jar(await signedIn());
		const { location } = await run(build(), request(`${ORIGIN}/kb/spaces?x=1`, cookies));
		expect(location).toBe(`/kb/login?ended=1&next=${encodeURIComponent('/kb/spaces?x=1')}`);
		expect(cookies.deleted).toContain(COOKIE);
	});

	it('draws no page while kb-api cannot decide, with its reason', async () => {
		answers['/v1/session'] = {
			status: 503,
			body: { error: { code: 'unavailable', message: 'Who may do what is not known right now.' } }
		};
		let { resolved } = await run(build(), request(`${ORIGIN}/kb`, jar(await signedIn())));
		expect(resolved?.locals.refused).toEqual({
			status: 503,
			message: 'Who may do what is not known right now.'
		});
		expect(resolved?.locals.kb).toBeNull();
		expect(resolved?.locals.pipeline).toBeNull();

		answers['/v1/session'] = 'unreachable';
		({ resolved } = await run(
			build(),
			request(`${ORIGIN}/kb/pipeline/projects`, jar(await signedIn()), 'POST')
		));
		expect(resolved?.locals.refused).toEqual({ status: 502, message: 'kb-api did not answer' });
		expect(resolved?.locals.kb).toBeNull();
		expect(resolved?.locals.pipeline).toBeNull();
	});

	it('does not wait for kb-api longer than the session’s limit', async () => {
		answers['/v1/session'] = 'silent';
		const { resolved } = await run(
			build(true, 30),
			request(`${ORIGIN}/kb/spaces`, jar(await signedIn()))
		);
		expect(resolved?.locals.refused).toEqual({ status: 502, message: 'kb-api did not answer' });
		expect(resolved?.locals.kb).toBeNull();
	});
});

describe('who may use a path', () => {
	const person = { sub: 'u-1', name: '', email: 'a@kb.test', permissions: [] };

	/** The request as the handles leave it for the page, action or endpoint, as `role`. */
	async function as(role: string | null, path: string, method = 'GET', levels = true) {
		answers['/v1/session'] = { status: 200, body: { ...person, role, levels } };
		const { resolved } = await run(
			build(),
			request(`${ORIGIN}${path}`, jar(await signedIn()), method)
		);
		const locals = resolved!.locals;
		return {
			refused: locals.refused?.status ?? null,
			kb: locals.kb !== null,
			pipeline: locals.pipeline !== null
		};
	}

	it('gives a viewer both clients to look, and neither to change the pipeline', async () => {
		expect(await as('viewer', '/kb/pipeline/projects')).toEqual({
			refused: null,
			kb: true,
			pipeline: true
		});
		expect(await as('viewer', '/kb/pipeline/projects', 'POST')).toEqual({
			refused: 403,
			kb: false,
			pipeline: false
		});
		expect((await as('viewer', '/kb/pipeline/query', 'POST')).refused).toBeNull();
		expect((await as('editor', '/kb/pipeline/projects', 'POST')).refused).toBeNull();
	});

	it('gives someone with the levels only kb-api, and never the pipeline', async () => {
		expect(await as(null, '/kb/spaces/spc_a', 'POST')).toEqual({
			refused: null,
			kb: true,
			pipeline: false
		});
		expect(await as(null, '/kb/pipeline/ingest')).toEqual({
			refused: null,
			kb: true,
			pipeline: false
		});
		expect((await as(null, '/kb/pipeline')).refused).toBe(403);
		expect((await as(null, '/kb/qdrant')).refused).toBe(403);
	});

	it('goes by the route SvelteKit chose, not the URL as sent', async () => {
		answers['/v1/session'] = { status: 200, body: { ...person, role: 'viewer', levels: false } };
		// SvelteKit routes on the decoded path: this is the pipeline's projects page.
		let { resolved } = await run(
			build(),
			request(
				`${ORIGIN}/kb/%70ipeline/projects`,
				jar(await signedIn()),
				'POST',
				'/(app)/pipeline/projects'
			)
		);
		expect(resolved?.locals.refused?.status).toBe(403);
		expect(resolved?.locals.pipeline).toBeNull();

		// No route (a 404, a remote function's call): no clients.
		({ resolved } = await run(
			build(),
			request(`${ORIGIN}/kb/nothing`, jar(await signedIn()), 'POST', null)
		));
		expect(resolved?.locals.refused?.status).toBe(404);
		expect(resolved?.locals.kb).toBeNull();
		expect(resolved?.locals.pipeline).toBeNull();
	});

	it('keeps the administrators’ areas to them', async () => {
		expect((await as('editor', '/kb/users')).refused).toBe(403);
		expect((await as('editor', '/kb/agents/check', 'POST')).refused).toBe(403);
		expect(await as('admin', '/kb/broker/config', 'POST')).toEqual({
			refused: null,
			kb: true,
			pipeline: true
		});
	});
});

describe('what every page keeps', () => {
	const person = { sub: 'u-1', name: '', email: 'a@kb.test', permissions: [], role: 'editor' };

	it('is looked at again before and after anything but a read', async () => {
		answers['/v1/session'] = { status: 200, body: { ...person, levels: true } };
		const forgotten: number[] = [];
		let calls = 0;
		const handle = chain(
			handles({
				identity: signIn(SETTINGS, () => {}),
				kbApiUrl: 'http://kb-api.test',
				pipelineUrl: 'http://pipeline.test',
				pipelineKey: 'pipeline-key',
				log: () => {},
				onWrite: () => void (calls += 1)
			})
		);
		const cookie = await signedIn();
		for (const method of ['GET', 'HEAD', 'OPTIONS', 'POST', 'DELETE']) {
			calls = 0;
			let before = -1;
			await handle({
				event: request(`${ORIGIN}/kb/pipeline`, jar(cookie), method),
				resolve: async () => {
					before = calls;
					return new Response('the page');
				}
			});
			forgotten.push(before, calls);
		}
		// GET, HEAD, OPTIONS: never; POST, DELETE: once before the page, once after.
		expect(forgotten).toEqual([0, 0, 0, 0, 0, 0, 1, 2, 1, 2]);
	});
});
