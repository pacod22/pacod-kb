// The Broker page against a stub pipeline (web/routers/broker.py; tests/test_web_broker.py): an
// admin's alone (the gate refuses anyone else, who then has no clients), what the pipeline is sent
// and asked, what each form answers, and the token nowhere but in the pipeline's PUT.
import { describe, expect, it } from 'vitest';
import * as layout from '../../routes/(app)/broker/(page)/+layout.server.ts';
import * as page from '../../routes/(app)/broker/(page)/+page.server.ts';
import * as catalogueAddress from '../../routes/(app)/broker/catalogue/+page.server.ts';
import * as overviewAddress from '../../routes/(app)/broker/overview/+page.server.ts';
import * as searchAddress from '../../routes/(app)/broker/search/+page.server.ts';
import { UNREADABLE } from '#lib/broker/broker.ts';
import { UNREAD } from './broker.ts';
import { event, formOf, garbled, ok, stubKbApi, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();

const CONNECTION = {
	configured: true,
	editable: true,
	url: { value: 'http://broker.test', source: 'deployment', default: 'http://broker.test' },
	timeout_seconds: { value: 5.0, source: 'deployment', default: 5.0 },
	token: { configured: true, source: 'deployment', last4: 'aaaa', unreadable: false },
	bounds: { timeout_seconds: { min: 1.0, max: 30.0 } }
};
const OVERVIEW = {
	configured: true,
	in_use: [],
	linked: [],
	broker_error: null,
	gateway_error: null
};
const CATALOGUE = { items: [{ id: 'model:a', kind: 'model' }], truncated: false };

const UNCHANGED: [string, string][] = [
	['url', 'http://broker.test'],
	['url_current', 'http://broker.test'],
	['timeout_seconds', '5.0'],
	['timeout_current', '5.0'],
	['token_action', 'keep']
];

/** The token a test types: it must reach the pipeline's PUT and nothing else. */
const TOKEN = 'pidt_new_token_bbbb';

type Role = 'admin' | 'editor' | 'viewer';
const person = (role: Role) => ({ sub: 'usr_me', role });
/** What the gate leaves someone it refused: no clients, and why. */
const refusedAs = (role: Role) => ({
	kb: null,
	pipeline: null,
	person: person(role),
	refused: { status: 403, message: "This is for kb's administrators." }
});

function thePipeline() {
	stub.answers['GET /broker'] = ok(OVERVIEW);
	stub.answers['GET /broker/config'] = ok(CONNECTION);
	stub.answers['GET /broker/catalogue'] = ok(CATALOGUE);
	stub.answers['GET /broker/search'] = ok({ hits: [{ id: 'mcp:x' }], broker_error: null });
	stub.answers['PUT /broker/config'] = ok(CONNECTION);
	stub.answers['DELETE /broker/config'] = ok(CONNECTION);
	stub.answers['POST /broker/config/test'] = ok({ reachable: true, ready: true, accepted: true });
}

type Route = { load: (e: never) => unknown };

/** A load of the address (under /kb, with its query), as an admin or as someone refused. */
function load<T>(route: Route, path: string, role: Role = 'admin'): Promise<T> {
	const asked = viewing(path) as { locals: object };
	const locals =
		role === 'admin' ? { ...(asked.locals as object), person: person(role) } : refusedAs(role);
	// A load that throws at once (a redirect) is a rejection, as Kit takes it.
	return (async () => route.load({ ...asked, params: {}, locals } as never))() as Promise<T>;
}

type Answer = { status: number; body: Record<string, unknown> };

/** An action of the page, its answer as Kit gives it: done (200) or a `fail()`. */
async function act(
	name: string,
	pairs: [string, string][] = [],
	role: Role = 'admin'
): Promise<Answer> {
	const given = event(formOf(pairs), {}, '', person(role)) as { locals: object };
	const e = role === 'admin' ? given : { ...given, locals: refusedAs(role) };
	const actions = page.actions as Record<string, (e: never) => unknown>;
	const result = (await actions[name](e as never)) as
		{ status?: number; data?: Record<string, unknown> } | Record<string, unknown>;
	const failed = 'data' in result && typeof result.status === 'number';
	return failed
		? { status: result.status as number, body: result.data as Record<string, unknown> }
		: { status: 200, body: result as Record<string, unknown> };
}

const sent = (method: string, path?: string) =>
	stub.sent.filter((s) => s.method === method && (path === undefined || s.path === path));

type Page = {
	overview: unknown;
	config: unknown;
	catalogue: Promise<Record<string, unknown>>;
};
type Searched = { search: Record<string, unknown> };

describe('an admin’s alone', () => {
	const LOADS: [string, Route, string][] = [
		['the page', layout, '/broker'],
		['the search', page, '/broker?q=x'],
		['the overview’s address', overviewAddress, '/broker/overview'],
		['the catalogue’s address', catalogueAddress, '/broker/catalogue'],
		['the search’s address', searchAddress, '/broker/search?q=x']
	];

	it('refuses an editor and a viewer every load and form, the pipeline never asked', async () => {
		thePipeline();
		for (const role of ['editor', 'viewer'] as const) {
			for (const [what, route, path] of LOADS)
				await expect(load(route, path, role), `${what} as ${role}`).rejects.toMatchObject({
					status: 403
				});
			for (const name of ['config', 'reset', 'test'])
				await expect(
					act(name, [...UNCHANGED, ['token_action', 'set'], ['token', TOKEN]], role),
					`${name} as ${role}`
				).rejects.toMatchObject({ status: 403 });
		}
		expect(stub.sent).toEqual([]);
	});
});

describe('the page', () => {
	it('reads the connection and the overview, and gives the catalogue as it comes', async () => {
		thePipeline();
		const data = await load<Page>(layout, '/broker');
		expect(data.overview).toEqual(OVERVIEW);
		expect(data.config).toEqual(CONNECTION);
		expect(data.catalogue).toBeInstanceOf(Promise);
		expect(await data.catalogue).toEqual(CATALOGUE);
		expect(stub.sent.map((s) => `${s.method} ${s.path}`).sort()).toEqual([
			'GET /broker',
			'GET /broker/catalogue',
			'GET /broker/config'
		]);
	});

	it('draws what it can when the pipeline does not give the connection or the overview', async () => {
		stub.answers['GET /broker'] = ok({ detail: 'no' }, 503);
		stub.answers['GET /broker/config'] = ok(['not', 'a', 'dict']);
		stub.answers['GET /broker/catalogue'] = ok(CATALOGUE);
		const data = await load<Page>(layout, '/broker');
		expect(data.overview).toEqual({
			configured: false,
			in_use: [],
			linked: [],
			broker_error: 'the pipeline did not answer',
			gateway_error: null
		});
		expect(data.config).toEqual({});
		await data.catalogue;
	});

	it('says why the catalogue cannot be read, and never fails the page for it', async () => {
		const cases: [unknown, string][] = [
			[ok({ detail: 'The broker is off.' }, 409), 'The broker is off.'],
			[ok({}, 500), 'The pipeline answered 500'],
			[garbled(), UNREAD],
			[ok([CATALOGUE]), UNREAD],
			[ok('items'), UNREAD],
			[undefined, 'The pipeline did not answer']
		];
		for (const [answer, why] of cases) {
			stub.answers = {
				'GET /broker': ok(OVERVIEW),
				'GET /broker/config': ok(CONNECTION)
			} as typeof stub.answers;
			if (answer !== undefined)
				stub.answers['GET /broker/catalogue'] = answer as (typeof stub.answers)[string];
			const data = await load<Page>(layout, '/broker');
			expect(await data.catalogue, why).toEqual({ items: [], truncated: false, broker_error: why });
		}
	});

	it('searches only for words, a kind it knows, or both: the kind sent only when known', async () => {
		thePipeline();
		const cases: [string, Record<string, string> | null][] = [
			['', null],
			['?q=%20%20', null],
			['?kind=nothing', null],
			['?q=legal+german', { q: 'legal german' }],
			['?kind=mcp_server', { q: '', kind: 'mcp_server' }],
			['?q=a&kind=x', { q: 'a' }],
			['?q=a&q=b&kind=model&kind=tool', { q: 'b', kind: 'tool' }]
		];
		for (const [query, asked] of cases) {
			stub.sent = [];
			const { search } = await load<Searched>(page, `/broker${query}`);
			const searches = sent('GET', '/broker/search');
			if (asked === null) {
				expect(searches, query).toEqual([]);
				expect(search.found, query).toBe(null);
			} else {
				expect(Object.fromEntries(searches[0].query), query).toEqual(asked);
				expect(search.found, query).toEqual({ hits: [{ id: 'mcp:x' }], broker_error: null });
			}
			// The search reads nothing else: the layout's load is not run again for it.
			expect(stub.sent.length, query).toBe(searches.length);
		}
	});

	it('refuses a search FastAPI refused (its bare 422), the broker not asked', async () => {
		thePipeline();
		for (const query of [
			`q=${'a'.repeat(201)}`,
			`kind=${'k'.repeat(33)}`,
			`q=${'😀'.repeat(201)}`
		]) {
			const { search } = await load<Searched>(page, `/broker?${query}`);
			expect(search.refused).toBe(UNREADABLE);
			expect(search.found).toBe(null);
		}
		const { search } = await load<Searched>(page, `/broker?q=${'😀'.repeat(200)}`);
		expect(search.refused).toBe(null);
		expect(sent('GET', '/broker/search')).toHaveLength(1);
	});

	it('says why a search failed, as the results', async () => {
		const cases: [unknown, string][] = [
			[ok({ detail: 'The broker is off.' }, 409), 'The broker is off.'],
			[garbled(), UNREAD],
			[ok([]), UNREAD],
			[undefined, 'The pipeline did not answer']
		];
		for (const [answer, why] of cases) {
			stub.answers = {};
			if (answer !== undefined)
				stub.answers['GET /broker/search'] = answer as (typeof stub.answers)[string];
			const { search } = await load<Searched>(page, '/broker?q=x');
			expect(search.found, why).toEqual({ hits: [], broker_error: why });
		}
	});

	it('sends the overview’s and the catalogue’s addresses to the page, and the search’s with its query', async () => {
		for (const [route, path, to] of [
			[overviewAddress, '/broker/overview', '/kb/broker'],
			[catalogueAddress, '/broker/catalogue?q=x', '/kb/broker'],
			[searchAddress, '/broker/search?q=legal+de&kind=tool', '/kb/broker?q=legal+de&kind=tool']
		] as const)
			await expect(load(route, path)).rejects.toMatchObject({ status: 303, location: to });
		expect(stub.sent).toEqual([]);
	});
});

describe('the connection’s forms', () => {
	it('sends only what changed, the token to the PUT alone', async () => {
		thePipeline();
		const cases: [[string, string][], unknown][] = [
			[[['url', 'http://other.test/ ']], { url: 'http://other.test/' }],
			[[['url', 'http://broker.test//']], null],
			[[['url_deployment', '1']], { url: null }],
			[[['timeout_seconds', ' 7.5 ']], { timeout_seconds: 7.5 }],
			[[['timeout_seconds', '5']], null],
			[[['timeout_deployment', '1']], { timeout_seconds: null }],
			[
				[
					['token_action', 'set'],
					['token', ` ${TOKEN} `]
				],
				{ token: TOKEN }
			],
			[[['token_action', 'open']], { token: '' }],
			[[['token_action', 'deployment']], { token: null }]
		];
		for (const [changed, body] of cases) {
			stub.sent = [];
			const answer = await act('config', [...UNCHANGED, ...changed]);
			const puts = sent('PUT', '/broker/config');
			if (body === null) {
				expect(answer, JSON.stringify(changed)).toEqual({
					status: 400,
					body: { which: 'config', message: 'Nothing changed.' }
				});
				expect(puts).toEqual([]);
			} else {
				expect(answer, JSON.stringify(changed)).toEqual({
					status: 200,
					body: { which: 'config', saved: true }
				});
				expect(puts.map((p) => p.json)).toEqual([body]);
			}
			expect(JSON.stringify(answer)).not.toContain(TOKEN);
		}
	});

	it('refuses a form it cannot send, nothing sent', async () => {
		thePipeline();
		const cases: [[string, string][], string][] = [
			[[['timeout_seconds', 'abc']], 'The timeout must be a number of seconds.'],
			[[['timeout_seconds', 'nan']], 'The timeout must be a number of seconds.'],
			[[['timeout_seconds', '1e400']], 'The timeout must be a number of seconds.'],
			[
				[
					['token_action', 'set'],
					['token', '   ']
				],
				'Enter the token, or choose another option.'
			]
		];
		for (const [changed, message] of cases)
			expect(await act('config', [...UNCHANGED, ...changed]), message).toEqual({
				status: 400,
				body: { which: 'config', message }
			});
		expect(stub.sent).toEqual([]);
	});

	it('says the pipeline’s refusal with its status, never the token', async () => {
		const cases: [unknown, number, string][] = [
			[
				ok({ detail: { message: 'The address is not allowed.' } }, 422),
				422,
				'The address is not allowed.'
			],
			[ok({ detail: 'plain' }, 409), 409, 'The pipeline refused the change (HTTP 409).'],
			[ok({ detail: 'plain' }, 400), 400, 'The pipeline refused the change (HTTP 400).'],
			[garbled(503), 503, 'The pipeline refused the change (HTTP 503).'],
			[ok(CONNECTION, 201), 502, 'The pipeline refused the change (HTTP 201).'],
			[undefined, 502, 'The pipeline did not answer']
		];
		for (const [answer, status, message] of cases) {
			stub.answers = {};
			if (answer !== undefined)
				stub.answers['PUT /broker/config'] = answer as (typeof stub.answers)[string];
			const said = await act('config', [...UNCHANGED, ['token_action', 'set'], ['token', TOKEN]]);
			expect(said, message).toEqual({ status, body: { which: 'config', message } });
			expect(JSON.stringify(said)).not.toContain(TOKEN);
		}
	});

	it('takes a 200 whose body is not JSON as saved (the page is read again)', async () => {
		stub.answers['PUT /broker/config'] = garbled();
		expect(await act('config', [...UNCHANGED, ['token_action', 'open']])).toEqual({
			status: 200,
			body: { which: 'config', saved: true }
		});
	});

	it('resets the connection to the deployment’s, or says why not', async () => {
		thePipeline();
		expect(await act('reset')).toEqual({ status: 200, body: { which: 'config', saved: true } });
		expect(sent('DELETE', '/broker/config')).toHaveLength(1);
		const cases: [unknown, number, string][] = [
			[ok({ detail: 'Not now.' }, 409), 409, 'Not now.'],
			[ok({}, 500), 500, 'The pipeline answered 500'],
			[undefined, 502, 'The pipeline did not answer']
		];
		for (const [answer, status, message] of cases) {
			stub.answers = {};
			if (answer !== undefined)
				stub.answers['DELETE /broker/config'] = answer as (typeof stub.answers)[string];
			expect(await act('reset'), message).toEqual({ status, body: { which: 'config', message } });
		}
	});

	it('tests the broker in force and says the outcome, a failure as the test’s', async () => {
		thePipeline();
		expect(await act('test')).toEqual({
			status: 200,
			body: { which: 'test', probe: { reachable: true, ready: true, accepted: true } }
		});
		expect(sent('POST', '/broker/config/test')).toHaveLength(1);
		const cases: [unknown, string][] = [
			[ok({ detail: 'The broker is off.' }, 409), 'The broker is off.'],
			[garbled(), UNREAD],
			[ok(['x']), UNREAD],
			[undefined, 'The pipeline did not answer']
		];
		for (const [answer, error] of cases) {
			stub.answers = {};
			if (answer !== undefined)
				stub.answers['POST /broker/config/test'] = answer as (typeof stub.answers)[string];
			expect(await act('test'), error).toEqual({
				status: 200,
				body: { which: 'test', probe: { reachable: false, error } }
			});
		}
	});
});
