// AI Management against a stub pipeline (web/routers/pipeline.py; tests/test_web_gateway.py,
// test_web_security.py's admin routes): an admin's pages and forms alone, what the pipeline is sent
// and asked, what each form answers, and the gateway's key nowhere but in the pipeline's PUT.
import { describe, expect, it } from 'vitest';
import * as page from '../../routes/(app)/pipeline/(ai)/ai-management/+page.server.ts';
import * as detail from '../../routes/(app)/pipeline/(ai)/ai-interactions/detail/[interaction_id]/+page.server.ts';
import * as calls from '../../routes/(app)/pipeline/(ai)/ai-interactions/+page.server.ts';
import * as models from '../../routes/(app)/pipeline/(ai)/settings/llm-config/+page.server.ts';
import * as prompts from '../../routes/(app)/pipeline/(ai)/settings/llm-prompts/+page.server.ts';
import * as usage from '../../routes/(app)/pipeline/(ai)/usage/summary/+page.server.ts';
import { event, formOf, garbled, ok, stubKbApi, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();

const CONNECTION = {
	configured: true,
	url: { value: 'http://gw-a.test', source: 'deployment', default: 'http://gw-a.test' },
	api_key: {
		configured: true,
		source: 'deployment',
		last4: 'aaaa',
		deployment_configured: true,
		unreadable: false
	},
	agent_id: { value: 'agent-a', source: 'deployment', default: 'agent-a' },
	idle_timeout_seconds: { value: 120.0, source: 'deployment', default: 120.0 },
	editable: true,
	bounds: { idle_timeout_seconds: { min: 10.0, max: 900.0 } }
};

const STATUS = {
	configured: true,
	url: 'http://gw-a.test',
	models_missing: ['@careful'],
	converter_model: '@careful',
	security_model: 'anthropic/claude-haiku-4-5',
	extract_model: 'anthropic/claude-sonnet-5-5'
};

const LLM = { effective: {}, env_default: {}, available_models: ['b/model-b'] };

const UNCHANGED: [string, string][] = [
	['url', 'http://gw-a.test'],
	['url_current', 'http://gw-a.test'],
	['agent_id', 'agent-a'],
	['agent_id_current', 'agent-a'],
	['idle_timeout_seconds', '120.0'],
	['idle_timeout_current', '120.0']
];

/** The key a test types: it must reach the pipeline's PUT and nothing else. */
const KEY = 'pgw_new_key_bbbb';

type Role = 'admin' | 'editor' | 'viewer';
const person = (role: Role) => ({ sub: 'usr_me', role });

function thePipeline() {
	stub.answers['GET /ai/gateway'] = ok(STATUS);
	stub.answers['GET /ai/gateway/config'] = ok(CONNECTION);
	stub.answers['GET /llm-config'] = ok(LLM);
	stub.answers['PUT /ai/gateway/config'] = ok(CONNECTION);
	stub.answers['DELETE /ai/gateway/config'] = ok(CONNECTION);
}

/** A page's load as `role` (the address under /kb, its params). */
function load<T>(
	route: { load: (e: never) => unknown },
	path: string,
	role: Role = 'admin',
	params: Record<string, string> = {}
): Promise<T> {
	const asked = viewing(path) as { locals: object };
	// A load that throws at once (a redirect) is a rejection, as Kit takes it.
	return (async () =>
		route.load({
			...asked,
			params,
			locals: { ...(asked.locals as object), person: person(role) }
		} as never))() as Promise<T>;
}

type Answer = { status: number; body: Record<string, unknown> };

/** An action of a page as `role`, its answer as Kit gives it: done (200) or a `fail()`. */
async function act(
	actions: Record<string, (e: never) => unknown>,
	name: string,
	pairs: [string, string][],
	role: Role = 'admin'
): Promise<Answer> {
	const result = (await actions[name](event(formOf(pairs), {}, '', person(role)) as never)) as
		{ status?: number; data?: Record<string, unknown> } | Record<string, unknown>;
	const failed = 'data' in result && typeof result.status === 'number';
	return failed
		? { status: result.status as number, body: result.data as Record<string, unknown> }
		: { status: 200, body: result as Record<string, unknown> };
}

const sent = (method: string, path?: string) =>
	stub.sent.filter((s) => s.method === method && (path === undefined || s.path === path));
const changes = () => stub.sent.filter((s) => s.method !== 'GET');

describe('an admin’s alone', () => {
	const LOADS: [string, { load: (e: never) => unknown }, string, Record<string, string>][] = [
		['the gateway and the models', page, '/pipeline/ai-management', {}],
		['the Models panel’s address', models, '/pipeline/settings/llm-config', {}],
		['usage', usage, '/pipeline/usage/summary', {}],
		['the AI calls', calls, '/pipeline/ai-interactions', {}],
		['a call', detail, '/pipeline/ai-interactions/detail/1', { interaction_id: '1' }],
		['the prompts', prompts, '/pipeline/settings/llm-prompts', {}]
	];

	it('refuses an editor and a viewer every page before the pipeline is asked', async () => {
		thePipeline();
		for (const [what, route, path, params] of LOADS)
			for (const role of ['editor', 'viewer'] as const)
				await expect(load(route, path, role, params), `${what} as ${role}`).rejects.toMatchObject({
					status: 403
				});
		expect(stub.sent).toEqual([]);
	});

	it('refuses an editor and a viewer every form before the pipeline is sent anything', async () => {
		thePipeline();
		stub.answers['POST /ai/gateway/ping'] = ok({ ok: true, mode: 'completion' });
		stub.answers['PATCH /llm-config'] = ok(LLM);
		stub.answers['PATCH /llm-prompts/converter'] = ok({});
		const FORMS: [Record<string, (e: never) => unknown>, string, [string, string][]][] = [
			[page.actions, 'ping', [['mode', 'completion']]],
			[page.actions, 'gateway', [...UNCHANGED, ['url', 'http://gw-b.test']]],
			[page.actions, 'reset', []],
			[page.actions, 'models', [['converter_model', 'b/model-b']]],
			[
				prompts.actions,
				'prompt',
				[
					['prompt', 'converter'],
					['value', 'x']
				]
			]
		];
		for (const [actions, name, pairs] of FORMS)
			for (const role of ['editor', 'viewer'] as const)
				await expect(act(actions, name, pairs, role), `${name} as ${role}`).rejects.toMatchObject({
					status: 403
				});
		expect(stub.sent).toEqual([]);
	});
});

describe('the gateway', () => {
	it('shows the gateway in force, its connection, and the models: never a key', async () => {
		thePipeline();
		const shown = await load<Record<string, unknown>>(page, '/pipeline/ai-management');
		expect(shown).toEqual({ gateway: STATUS, conn: CONNECTION, llm: LLM });
		expect(JSON.stringify(shown)).not.toContain('api_key":"');
	});

	it('leaves the form and its Reset when the gateway does not answer (the status alone is lost)', async () => {
		thePipeline();
		delete stub.answers['GET /ai/gateway'];
		const shown = await load<Record<string, unknown>>(page, '/pipeline/ai-management');
		expect(shown.gateway).toMatchObject({ configured: false, url: '' });
		expect(shown.conn).toEqual(CONNECTION);
		// Not a dict, or no JSON: the same.
		stub.answers['GET /ai/gateway'] = ok(['x']);
		expect(
			(await load<Record<string, unknown>>(page, '/pipeline/ai-management')).gateway
		).toMatchObject({
			configured: false
		});
		stub.answers['GET /ai/gateway'] = garbled();
		expect(
			(await load<Record<string, unknown>>(page, '/pipeline/ai-management')).gateway
		).toMatchObject({
			configured: false
		});
	});

	const CHANGES: [[string, string][], Record<string, unknown>][] = [
		[
			[
				['url', 'http://gw-b.test'],
				['key_action', 'set'],
				['api_key', KEY]
			],
			{ url: 'http://gw-b.test', api_key: KEY }
		],
		// An agent id left as it was is not carried to another address.
		[
			[
				['url', 'http://gw-b.test'],
				['key_action', 'set'],
				['api_key', 'pgw_b'],
				['agent_id', 'b']
			],
			{ url: 'http://gw-b.test', api_key: 'pgw_b', agent_id: 'b' }
		],
		[[['url', '']], { url: '' }],
		[[['url_deployment', '1']], { url: null }],
		[[['agent_id', '']], { agent_id: '' }],
		[[['agent_id_deployment', '1']], { agent_id: null }],
		[[['idle_timeout_seconds', '300']], { idle_timeout_seconds: 300 }],
		[[['idle_timeout_deployment', '1']], { idle_timeout_seconds: null }],
		[[['key_action', 'deployment']], { api_key: null }]
	];

	it('sends only what changed, and says it was saved (the key in the PUT alone)', async () => {
		for (const [form, body] of CHANGES) {
			thePipeline();
			stub.sent = [];
			const answer = await act(page.actions, 'gateway', [
				...UNCHANGED,
				['key_action', 'keep'],
				...form
			]);
			expect(answer, JSON.stringify(form)).toEqual({
				status: 200,
				body: { which: 'gateway', saved: true }
			});
			expect(sent('PUT').map((s) => s.json)).toEqual([body]);
		}
	});

	it('sends nothing for a form that changes nothing or is incomplete, and says why', async () => {
		thePipeline();
		const INCOMPLETE: [[string, string][], string][] = [
			[[['key_action', 'keep']], 'Nothing changed.'],
			// The same values, written differently, are no change either.
			[
				[
					['idle_timeout_seconds', '120'],
					['url', 'http://gw-a.test/']
				],
				'Nothing changed.'
			],
			[
				[
					['key_action', 'set'],
					['api_key', '  ']
				],
				'Enter the key, or choose Keep.'
			],
			[[['idle_timeout_seconds', 'soon']], 'The idle timeout must be a number of seconds.'],
			// What JSON cannot carry (Python's httpx raised): refused here before the call.
			[[['idle_timeout_seconds', 'nan']], 'The idle timeout must be a number of seconds.'],
			[[['idle_timeout_seconds', '1e400']], 'The idle timeout must be a number of seconds.']
		];
		for (const [form, message] of INCOMPLETE)
			expect(
				await act(page.actions, 'gateway', [...UNCHANGED, ...form]),
				JSON.stringify(form)
			).toEqual({
				status: 400,
				body: { which: 'gateway', message }
			});
		expect(changes()).toEqual([]);
	});

	it('says the pipeline’s refusal by its message, or its status; and when it does not answer', async () => {
		thePipeline();
		const changed: [string, string][] = [...UNCHANGED, ['url', 'http://gw-c.test']];
		const refusal = { code: 'key_required', message: 'This gateway needs its own key.' };
		stub.answers['PUT /ai/gateway/config'] = [{ status: 422, body: { detail: refusal } }];
		expect(await act(page.actions, 'gateway', changed)).toEqual({
			status: 422,
			body: { which: 'gateway', message: 'This gateway needs its own key.' }
		});
		stub.answers['PUT /ai/gateway/config'] = [{ status: 409, body: { detail: 'taken' } }];
		expect((await act(page.actions, 'gateway', changed)).body.message).toBe(
			'The pipeline refused the change (HTTP 409).'
		);
		// Another 2xx is no save (Python took a 200 alone); its status is no failure's.
		stub.answers['PUT /ai/gateway/config'] = ok(CONNECTION, 201);
		expect(await act(page.actions, 'gateway', changed)).toEqual({
			status: 502,
			body: { which: 'gateway', message: 'The pipeline refused the change (HTTP 201).' }
		});
		delete stub.answers['PUT /ai/gateway/config'];
		expect(await act(page.actions, 'gateway', changed)).toEqual({
			status: 502,
			body: { which: 'gateway', message: 'The pipeline did not answer' }
		});
	});

	it('never answers with the key typed, saved or refused', async () => {
		const typed: [string, string][] = [
			...UNCHANGED,
			['url', 'http://gw-b.test'],
			['key_action', 'set'],
			['api_key', KEY]
		];
		thePipeline();
		const answers = [await act(page.actions, 'gateway', typed)];
		stub.answers['PUT /ai/gateway/config'] = [{ status: 422, body: { detail: { code: 'x' } } }];
		answers.push(await act(page.actions, 'gateway', typed));
		answers.push(await act(page.actions, 'gateway', [...typed, ['idle_timeout_seconds', 'x']]));
		delete stub.answers['PUT /ai/gateway/config'];
		answers.push(await act(page.actions, 'gateway', typed));
		for (const answer of answers) expect(JSON.stringify(answer)).not.toContain(KEY);
		expect(sent('PUT').map((s) => (s.json as Record<string, unknown>).api_key)).toEqual([
			KEY,
			KEY,
			KEY
		]);
	});

	it('goes back to the deployment’s with Reset, and says a refusal', async () => {
		thePipeline();
		expect(await act(page.actions, 'reset', [])).toEqual({
			status: 200,
			body: { which: 'gateway', saved: true }
		});
		expect(sent('DELETE', '/ai/gateway/config')).toHaveLength(1);
		// raise_for_status: any 2xx is done.
		stub.answers['DELETE /ai/gateway/config'] = [{ status: 202, body: null, text: '' }];
		expect((await act(page.actions, 'reset', [])).status).toBe(200);
		stub.answers['DELETE /ai/gateway/config'] = [
			{ status: 503, body: { detail: 'The ledger is busy.' } }
		];
		expect(await act(page.actions, 'reset', [])).toEqual({
			status: 503,
			body: { which: 'gateway', message: 'The ledger is busy.' }
		});
		delete stub.answers['DELETE /ai/gateway/config'];
		expect(await act(page.actions, 'reset', [])).toEqual({
			status: 502,
			body: { which: 'gateway', message: 'The pipeline did not answer' }
		});
	});

	it('sends the Models panel’s own address to the page that shows it', async () => {
		thePipeline();
		await expect(load(models, '/pipeline/settings/llm-config')).rejects.toMatchObject({
			status: 303,
			location: '/kb/pipeline/ai-management'
		});
		expect(stub.sent).toEqual([]);
	});
});

describe('a test of the gateway', () => {
	it('asks for a completion only when asked, the models otherwise', async () => {
		thePipeline();
		const answer = { ok: true, mode: 'models', models: ['a/b'], templates: [], latency_ms: 5 };
		stub.answers['POST /ai/gateway/ping'] = ok(answer);
		for (const mode of ['completion', 'models', '', 'x', 'Completion'])
			expect(await act(page.actions, 'ping', [['mode', mode]])).toEqual({
				status: 200,
				body: { which: 'ping', ping: answer }
			});
		expect(await act(page.actions, 'ping', [])).toMatchObject({ status: 200 });
		expect(sent('POST').map((s) => s.json)).toEqual([
			{ mode: 'completion' },
			{ mode: 'models' },
			{ mode: 'models' },
			{ mode: 'models' },
			{ mode: 'models' },
			{ mode: 'models' }
		]);
	});

	it('says a failed test as its outcome, never a refusal of the form', async () => {
		thePipeline();
		const failed = (mode: string, error: string) => ({
			status: 200,
			body: { which: 'ping', ping: { ok: false, mode, error } }
		});
		stub.answers['POST /ai/gateway/ping'] = [
			{ status: 503, body: { detail: 'No gateway is set up.' } }
		];
		expect(await act(page.actions, 'ping', [['mode', 'completion']])).toEqual(
			failed('completion', 'No gateway is set up.')
		);
		stub.answers['POST /ai/gateway/ping'] = garbled();
		expect(await act(page.actions, 'ping', [['mode', 'x']])).toEqual(
			failed('x', 'The pipeline’s answer could not be read.')
		);
		stub.answers['POST /ai/gateway/ping'] = ok(['not', 'a', 'dict']);
		expect(await act(page.actions, 'ping', [])).toEqual(
			failed('models', 'The pipeline’s answer could not be read.')
		);
		delete stub.answers['POST /ai/gateway/ping'];
		expect(await act(page.actions, 'ping', [])).toEqual(
			failed('models', 'The pipeline did not answer')
		);
	});
});

describe('the models', () => {
	it('sends the names, the numbers Python read and the switch; says it was saved', async () => {
		thePipeline();
		stub.answers['PATCH /llm-config'] = ok(LLM);
		const form: [string, string][] = [
			['converter_model', ' b/model-b '],
			['security_model', ''],
			['assist_model', ''],
			['converter_max_tokens', '6_4000'],
			['converter_temperature', '0.5'],
			['extract_max_tokens', 'lots'],
			['converter_temperature_enabled', 'on']
		];
		expect(await act(page.actions, 'models', form)).toEqual({
			status: 200,
			body: { which: 'models', saved: true }
		});
		expect(sent('PATCH').map((s) => s.json)).toEqual([
			{
				converter_model: 'b/model-b',
				assist_model: '',
				converter_max_tokens: 64000,
				converter_temperature: 0.5,
				converter_temperature_enabled: true
			}
		]);
	});

	it('says a refusal and keeps what was sent on the form', async () => {
		thePipeline();
		const form: [string, string][] = [
			['converter_model', 'nope/x'],
			['converter_max_tokens', '0100'],
			['converter_temperature', '1']
		];
		const typed = {
			converter_model: 'nope/x',
			converter_max_tokens: '100',
			converter_temperature: '1.0',
			converter_temperature_enabled: false
		};
		stub.answers['PATCH /llm-config'] = [
			{ status: 409, body: { detail: { code: 'unknown_model', message: 'No such model.' } } }
		];
		expect(await act(page.actions, 'models', form)).toEqual({
			status: 409,
			body: { which: 'models', message: 'No such model.', typed }
		});
		stub.answers['PATCH /llm-config'] = [
			{ status: 422, body: { detail: [{ loc: ['body'], msg: 'bad' }] } }
		];
		expect((await act(page.actions, 'models', form)).body.message).toBe(
			'Invalid value: model names are provider/model or a template @name.'
		);
		stub.answers['PATCH /llm-config'] = [{ status: 500, body: { detail: 'The store is down.' } }];
		expect(await act(page.actions, 'models', form)).toEqual({
			status: 500,
			body: { which: 'models', message: 'The store is down.', typed }
		});
		stub.answers['PATCH /llm-config'] = ok(['no', 'dict']);
		expect((await act(page.actions, 'models', form)).body.message).toBe(
			'The pipeline’s answer could not be read.'
		);
		stub.answers['PATCH /llm-config'] = garbled();
		expect((await act(page.actions, 'models', form)).status).toBe(502);
		delete stub.answers['PATCH /llm-config'];
		expect((await act(page.actions, 'models', form)).body.message).toBe(
			'The pipeline did not answer'
		);
	});

	it('refuses what JSON cannot carry before anything is sent', async () => {
		thePipeline();
		stub.answers['PATCH /llm-config'] = ok(LLM);
		expect(await act(page.actions, 'models', [['converter_temperature', 'nan']])).toMatchObject({
			status: 400,
			body: { which: 'models', message: 'The temperature must be a number.' }
		});
		expect(
			await act(page.actions, 'models', [['extract_max_tokens', '9007199254740992']])
		).toMatchObject({
			status: 422,
			body: { message: 'Invalid value: model names are provider/model or a template @name.' }
		});
		expect(changes()).toEqual([]);
	});
});

describe('the prompts', () => {
	it('are shown as the pipeline lists them, none when it does not answer', async () => {
		const listed = { prompts: [{ id: 'converter', label: 'Conversion', value: 'v' }] };
		stub.answers['GET /llm-prompts'] = ok(listed);
		expect(await load(prompts, '/pipeline/settings/llm-prompts')).toEqual({ prompts: listed });
		delete stub.answers['GET /llm-prompts'];
		expect(await load(prompts, '/pipeline/settings/llm-prompts')).toEqual({
			prompts: { prompts: [] }
		});
	});

	it('saves the text of the prompt named, its id one segment of the address', async () => {
		// A form's line breaks come as CRLF (a textarea's, and FormData's multipart).
		stub.answers['PATCH /llm-prompts/converter'] = ok({});
		stub.answers['PATCH /llm-prompts/a%2Fb%3F'] = ok({});
		const save = (id: string) =>
			act(prompts.actions, 'prompt', [
				['prompt', id],
				['value', 'Line one\n  two']
			]);
		expect(await save('converter')).toEqual({
			status: 200,
			body: { which: 'prompt', saved: true }
		});
		expect((await save('a/b?')).status).toBe(200);
		expect(sent('PATCH').map((s) => [s.path, s.json])).toEqual([
			['/llm-prompts/converter', { value: 'Line one\r\n  two' }],
			['/llm-prompts/a%2Fb%3F', { value: 'Line one\r\n  two' }]
		]);
	});

	it('says the reading agent’s refusal, another by its reason; refuses a form naming none', async () => {
		stub.answers['PATCH /llm-prompts/extract'] = [
			{
				status: 409,
				body: { detail: { code: 'managed_by_agent_editor', message: 'Set by the reading agent.' } }
			}
		];
		const save = () =>
			act(prompts.actions, 'prompt', [
				['prompt', 'extract'],
				['value', 'x']
			]);
		expect(await save()).toEqual({
			status: 409,
			body: { which: 'prompt', message: 'Set by the reading agent.' }
		});
		stub.answers['PATCH /llm-prompts/extract'] = [{ status: 409, body: { detail: 'busy' } }];
		expect(await save()).toEqual({ status: 409, body: { which: 'prompt', message: 'busy' } });
		stub.answers['PATCH /llm-prompts/extract'] = [
			{ status: 404, body: { detail: 'unknown prompt' } }
		];
		expect((await save()).body.message).toBe('unknown prompt');
		expect(await act(prompts.actions, 'prompt', [['value', 'x']])).toEqual({
			status: 400,
			body: { which: 'prompt', message: 'No prompt was named.' }
		});
		expect(sent('PATCH')).toHaveLength(3);
	});
});

describe('usage and the AI calls', () => {
	const askedOf = (path: string) =>
		stub.sent.filter((s) => s.path === path).map((s) => Object.fromEntries(s.query));

	it('asks for usage with the filters in the address, each its default when not given', async () => {
		stub.answers['GET /usage-events/overview'] = ok({ day: { cost_usd: 0.5 } });
		stub.answers['GET /usage-events/summary'] = ok({ bucket: 'week', timeseries: [] });
		const shown = await load<Record<string, unknown>>(
			usage,
			'/pipeline/usage/summary?provider=azure&provider=glm&metric=tokens'
		);
		expect(shown).toEqual({
			overview: { day: { cost_usd: 0.5 } },
			summary: { bucket: 'week', timeseries: [] },
			filters: {
				bucket: 'day',
				provider: 'glm',
				model: '',
				range_start: '',
				range_end: '',
				metric: 'tokens'
			}
		});
		expect(askedOf('/usage-events/summary')).toEqual([
			{ bucket: 'day', provider: 'glm', model: '', range_start: '', range_end: '' }
		]);
		// What the pipeline does not give: nothing, as Python showed.
		stub.answers['GET /usage-events/overview'] = [{ status: 500, body: {} }];
		delete stub.answers['GET /usage-events/summary'];
		const empty = await load<Record<string, unknown>>(usage, '/pipeline/usage/summary');
		expect(empty.overview).toEqual({});
		expect(empty.summary).toMatchObject({ timeseries: [], by_model: [], model_options: [] });
	});

	it('asks for the calls a page at a time, with the filters given; refuses an address FastAPI refused', async () => {
		stub.answers['GET /ai-interactions'] = ok({ interactions: [{ id: 7 }], total: 1 });
		const shown = await load<Record<string, unknown>>(
			calls,
			'/pipeline/ai-interactions?status=ok&offset=+50&limit=20'
		);
		expect(shown.state).toEqual({ interactions: [{ id: 7 }], total: 1 });
		expect(askedOf('/ai-interactions')).toEqual([
			{
				provider: '',
				purpose: '',
				status: 'ok',
				turn_id: '',
				doc_id: '',
				limit: '20',
				offset: '50'
			}
		]);
		stub.sent = [];
		for (const query of ['?limit=abc', '?offset=1.5', '?offset=9007199254740992'])
			await expect(load(calls, `/pipeline/ai-interactions${query}`), query).rejects.toMatchObject({
				status: 400,
				body: { message: 'The filters in this address cannot be read.' }
			});
		expect(stub.sent).toEqual([]);
		delete stub.answers['GET /ai-interactions'];
		expect((await load<Record<string, unknown>>(calls, '/pipeline/ai-interactions')).state).toEqual(
			{
				interactions: [],
				total: 0
			}
		);
	});

	const opening = (id: string) =>
		load<Record<string, unknown>>(detail, `/pipeline/ai-interactions/detail/${id}`, 'admin', {
			interaction_id: id
		});

	it('shows a call, its id as FastAPI read it', async () => {
		const call = { id: 7, model: 'a/b', status: 'ok' };
		stub.answers['GET /ai-interactions/7'] = ok(call);
		for (const id of ['7', '+7', '7.0', ' 7 ']) expect(await opening(id), id).toEqual({ call });
		expect(stub.sent.map((s) => s.path)).toEqual(Array(4).fill('/ai-interactions/7'));
	});

	it('is the shell’s 404 for no such call, and the pipeline’s reason for a refusal', async () => {
		stub.sent = [];
		for (const id of ['x', '7.5', '', '9007199254740992'])
			await expect(opening(id), id).rejects.toMatchObject({
				status: 404,
				body: { message: 'No such AI call.' }
			});
		expect(stub.sent).toEqual([]);
		stub.answers['GET /ai-interactions/8'] = [
			{ status: 404, body: { detail: 'interaction not found' } }
		];
		await expect(opening('8')).rejects.toMatchObject({
			status: 404,
			body: { message: 'No such AI call.' }
		});
		stub.answers['GET /ai-interactions/8'] = ok({});
		await expect(opening('8')).rejects.toMatchObject({ status: 404 });
		stub.answers['GET /ai-interactions/8'] = [
			{ status: 500, body: { detail: 'failed to load ai interaction: x' } }
		];
		await expect(opening('8')).rejects.toMatchObject({
			status: 500,
			body: { message: 'failed to load ai interaction: x' }
		});
		stub.answers['GET /ai-interactions/8'] = ok({ id: 8 }, 201);
		await expect(opening('8')).rejects.toMatchObject({ status: 502 });
		for (const answer of [garbled(), ok(['x'])]) {
			stub.answers['GET /ai-interactions/8'] = answer;
			await expect(opening('8')).rejects.toMatchObject({
				status: 502,
				body: { message: 'The pipeline’s answer could not be read.' }
			});
		}
		delete stub.answers['GET /ai-interactions/8'];
		await expect(opening('8')).rejects.toMatchObject({
			status: 502,
			body: { message: 'The pipeline did not answer' }
		});
	});
});
