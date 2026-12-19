// The Agent editor against a stub pipeline (web/routers/agents.py; tests/test_agent_editor_ui.py):
// an admin's alone (the gate refuses anyone else, who then has no clients), what the page asks,
// what Save, "Inherit everything", the check, Deploy to dev, Publish, Roll back and Load into
// draft send, and what each answers; the Test tab (kb-api, as the admin) and the AI assistant.
import { describe, expect, it } from 'vitest';
import * as home from '../../routes/(app)/agents/+page.server.ts';
import * as page from '../../routes/(app)/agents/reader/+page.server.ts';
import * as check from '../../routes/(app)/agents/reader/check/+server.ts';
import * as versionsPage from '../../routes/(app)/agents/reader/versions/+page.server.ts';
import * as testPage from '../../routes/(app)/agents/reader/test/+page.server.ts';
import * as testJson from '../../routes/(app)/agents/reader/test/+server.ts';
import * as resultPage from '../../routes/(app)/agents/reader/test/result/+page.server.ts';
import * as resultJson from '../../routes/(app)/agents/reader/test/result/+server.ts';
import * as assistJson from '../../routes/(app)/agents/reader/assist/[node_id]/+server.ts';
import { NO_INSTRUCTION, NO_STEP } from '#lib/agents/assist.ts';
import { KB_GONE, NO_DOCUMENT, STARTED } from '#lib/agents/testing.ts';
import { NOTHING_HERE } from './agent-test.ts';
import { STALE, UNAVAILABLE } from '#lib/agents/editor.ts';
import type { Versions } from '#lib/agents/versions.ts';
import { NO_REVISION, NO_VERSION, UNREAD, UNREADABLE } from './agents.ts';
import { event, formOf, garbled, ok, refused, stubKbApi, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();

const optional = (part: Record<string, unknown>) => ({ anyOf: [part, { type: 'null' }] });
const nodeType = (
	type: string,
	label: string,
	toggleable: boolean,
	properties: Record<string, unknown> = {}
) => ({
	type,
	label,
	category: type.split('.')[0],
	toggleable,
	where: 'kb-api',
	config_schema: { type: 'object', properties }
});
const REGISTRY = {
	template: 'reader',
	node_types: [
		nodeType('input.document', 'Document', false, {
			head_chars: {
				...optional({ type: 'integer', minimum: 1000, maximum: 200000 }),
				title: 'Characters of the document given at the start',
				'x-target': 'reading.head_chars'
			}
		}),
		nodeType('generate.agent', 'The agent', false, {
			model: {
				...optional({ type: 'string' }),
				title: 'Model',
				'x-widget': 'model',
				'x-target': 'runtime.extract_model'
			},
			max_tokens: {
				...optional({ type: 'integer', minimum: 1000, maximum: 200000 }),
				title: 'Max output tokens of a turn',
				'x-target': 'runtime.extract_max_tokens'
			},
			prompt: {
				...optional({ type: 'string' }),
				title: 'Instructions',
				'x-widget': 'prompt',
				'x-target': 'prompt.reader_agent_system'
			},
			type_instructions: {
				...optional({ type: 'object' }),
				title: 'Instructions by type',
				'x-widget': 'type_map',
				'x-target': 'reading.type_instructions'
			}
		}),
		nodeType('tool.read_document', 'Reading on', true),
		nodeType('tool.find_entries', 'Searching the knowledge base', true, {
			by_meaning: {
				...optional({ type: 'boolean' }),
				title: 'Search by meaning too, not only by words',
				'x-target': 'kb_api.find_by_meaning'
			}
		}),
		nodeType('tool.second_opinion', 'Second opinion', true, {
			model: {
				...optional({ type: 'string' }),
				title: 'Model',
				'x-widget': 'model',
				'x-target': 'reading.review_model'
			}
		}),
		nodeType('policy.budget', 'Budget', false, {
			max_turns: {
				...optional({ type: 'integer', minimum: 3, maximum: 200 }),
				title: 'Turns of the model, at most',
				'x-target': 'kb_api.max_turns'
			},
			max_cost: {
				...optional({ type: 'number', minimum: 0.01, maximum: 100.0 }),
				title: 'Cost of a reading in USD, at most',
				'x-target': 'kb_api.max_cost'
			}
		}),
		nodeType('output.entries', 'Saving', false)
	],
	prompts: { reader_agent_system: { label: 'The reader', default: 'Read.', value: '' } },
	models: [{ id: 'azure/gpt-5.4', kind: 'chat' }]
};
const node = (id: string, type: string, config: Record<string, unknown> = {}) => ({
	id,
	type,
	enabled: true,
	config
});
const DRAFT = {
	schema_version: 1,
	template: 'reader',
	meta: { name: 'Reader', description: '' },
	nodes: [
		node('input', 'input.document'),
		node('agent', 'generate.agent'),
		node('read', 'tool.read_document'),
		node('find', 'tool.find_entries'),
		node('review', 'tool.second_opinion', { model: 'a/b' }),
		node('budget', 'policy.budget', { max_cost: 1.0 }),
		node('output', 'output.entries')
	]
};
const READER = {
	id: 'reader',
	template: 'reader',
	draft: DRAFT,
	revision: 1,
	published: null,
	dev: null,
	updated_at: '2026-12-18T09:15:42+00:00',
	updated_by: 'usr_me',
	issues: []
};
const BASE = {
	source: 'base',
	version: null,
	values: { 'runtime.extract_model': 'azure/gpt-5.4', 'runtime.extract_max_tokens': 128000 }
};
const EFFECTIVE = { source: 'draft', version: null, values: {}, diff_vs_prod: [] };
const version = (id: number, number: number, kind: string, more: Record<string, unknown> = {}) => ({
	id,
	number,
	kind,
	revision: number,
	note: null,
	created_at: '2026-12-18T09:15:42.123456+00:00',
	created_by: 'usr_me',
	retired: false,
	...more
});
const V1 = version(11, 1, 'release', { note: 'First.' });
const V2 = version(12, 2, 'dev_snapshot', { created_by: null });
const V3 = version(13, 3, 'release');
const DEPLOYMENTS = [
	{
		id: 3,
		action: 'rollback',
		variant: 'prod',
		version_id: 11,
		number: 1,
		at: '2026-12-18T10:00:00+00:00',
		by: 'usr_me',
		note: null
	},
	{
		id: 2,
		action: 'deploy_dev',
		variant: 'dev',
		version_id: 12,
		number: 2,
		at: '2026-12-18T09:30:00+00:00',
		by: null,
		note: null
	},
	{
		id: 1,
		action: 'retire',
		variant: 'prod',
		version_id: null,
		number: null,
		at: '2026-12-17T08:00:00+00:00',
		by: 'usr_me',
		note: 'Was <b>fixed</b>.'
	}
];
const ISSUE = {
	code: 'too_many',
	message: 'Budget: Turns of the model, at most: Input should be less than or equal to 200',
	node_id: 'budget',
	field: 'max_turns',
	severity: 'error'
};

/** The pipeline as an admin's page finds it, and kb-api's types; nothing sent yet. */
function thePipeline() {
	stub.sent.length = 0;
	stub.answers['GET /agents/registry'] = ok(REGISTRY);
	stub.answers['GET /agents/reader'] = ok(READER);
	stub.answers['GET /agents/reader/effective'] = ok(BASE);
	stub.answers['PUT /agents/reader/draft'] = ok({ revision: 2, issues: [] });
	stub.answers['POST /agents/reader/adopt'] = ok({ revision: 2 });
	stub.answers['POST /agents/reader/validate'] = ok({ issues: [ISSUE] });
	stub.answers['GET /v1/types'] = ok({ types: [{ key: 'tenders', plural: 'Tenders' }] });
	stub.answers['GET /agents/reader/versions'] = ok({ versions: [V3, V2, V1] });
	stub.answers['GET /agents/reader/deployments'] = ok({ deployments: DEPLOYMENTS });
	stub.answers['POST /agents/reader/publish'] = ok({ ...READER, published: V3 });
	stub.answers['POST /agents/reader/deploy-dev'] = ok({ ...READER, dev: V2 });
	stub.answers['POST /agents/reader/rollback'] = ok({ ...READER, published: V1 });
	stub.answers['POST /agents/reader/draft/reset'] = ok({ ...READER, revision: 2 });
}

type Role = 'admin' | 'editor' | 'viewer';
const person = (role: Role) => ({ sub: 'usr_me', role });
const refusedAs = (role: Role) => ({
	kb: null,
	pipeline: null,
	person: person(role),
	refused: { status: 403, message: "This is for kb's administrators." }
});

type Loaded = {
	unavailable: boolean;
	editor: {
		tab: string;
		selected: string | null;
		changes: string[] | null;
		steps: { id: string; fields: { name: string; inherited: string }[] }[];
	};
	versions: Versions;
	typeKeys: { key: string; name: string }[];
};

/** The editor's page at an address (under /kb, with its query), as an admin or someone refused. */
function load(path = '/agents/reader', role: Role = 'admin'): Promise<Loaded> {
	const asked = viewing(path) as { locals: object };
	const locals =
		role === 'admin' ? { ...(asked.locals as object), person: person(role) } : refusedAs(role);
	return (async () => page.load({ ...asked, params: {}, locals } as never))() as Promise<Loaded>;
}

type Answer = { status: number; body: Record<string, unknown> };

/** An action of the page, its answer as Kit gives it: done (200) or a `fail()`. */
async function act(name: string, pairs: [string, string][], role: Role = 'admin'): Promise<Answer> {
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

/** The live check's answer, as the page's script gets it. */
async function checked(pairs: [string, string][], role: Role = 'admin') {
	const given = event(formOf(pairs), {}, '', person(role)) as { locals: object };
	const e = role === 'admin' ? given : { ...given, locals: refusedAs(role) };
	const response = (await check.POST(e as never)) as Response;
	return (await response.json()) as { issues: unknown[] };
}

const sent = (method: string, path?: string) =>
	stub.sent.filter((s) => s.method === method && (path === undefined || s.path === path));
const nodeOf = (graph: unknown, id: string) =>
	(graph as typeof DRAFT).nodes.find((n) => n.id === id);

describe('an admin’s alone', () => {
	it('refuses an editor and a viewer the page, its forms and the check, the pipeline never asked', async () => {
		thePipeline();
		for (const role of ['editor', 'viewer'] as const) {
			const at = viewing('/agents') as { locals: object };
			await expect(
				(async () => home.load({ ...at, locals: refusedAs(role) } as never))(),
				`/agents as ${role}`
			).rejects.toMatchObject({ status: 403 });
			await expect(load('/agents/reader', role), `the page as ${role}`).rejects.toMatchObject({
				status: 403
			});
			await expect(
				(async () =>
					versionsPage.load({
						...(viewing('/agents/reader/versions') as object),
						locals: refusedAs(role)
					} as never))(),
				`/agents/reader/versions as ${role}`
			).rejects.toMatchObject({ status: 403 });
			for (const name of ['save', 'adopt', 'deploy', 'publish', 'rollback', 'load'])
				await expect(
					act(
						name,
						[
							['revision', '1'],
							['version_id', '11']
						],
						role
					),
					`${name} as ${role}`
				).rejects.toMatchObject({ status: 403 });
			await expect(
				checked([['revision', '1']], role),
				`the check as ${role}`
			).rejects.toMatchObject({ status: 403 });
		}
		expect(stub.sent).toEqual([]);
	});

	it('sends an admin from /agents to the reading agent’s page', async () => {
		const at = viewing('/agents') as { locals: object };
		await expect(
			(async () =>
				home.load({ ...at, locals: { ...at.locals, person: person('admin') } } as never))()
		).rejects.toMatchObject({ status: 303, location: '/kb/agents/reader' });
	});

	it('sends an admin from the Versions tab’s own address to the editor with the tab open', async () => {
		const at = viewing('/agents/reader/versions') as { locals: object };
		await expect(
			(async () =>
				versionsPage.load({ ...at, locals: { ...at.locals, person: person('admin') } } as never))()
		).rejects.toMatchObject({ status: 303, location: '/kb/agents/reader?tab=versions' });
	});
});

describe('the page', () => {
	it('asks the pipeline for the registry, the draft and what it inherits, and kb-api for the types', async () => {
		thePipeline();
		stub.answers['GET /v1/types'] = ok({
			types: [
				{ key: 'tenders', plural: 'Tenders', name: 'Tender', about: 'Offers.' },
				{ key: '', name: 'Nameless' },
				{ key: 'k'.repeat(70), name: 'Long' }
			]
		});
		const loaded = await load('/agents/reader?step=agent');
		expect(loaded.unavailable).toBe(false);
		expect([loaded.editor.tab, loaded.editor.selected]).toEqual(['step', 'agent']);
		expect(loaded.typeKeys).toEqual([
			{ key: 'tenders', name: 'Tenders' },
			{ key: 'k'.repeat(64), name: 'Long' }
		]);
		expect(sent('GET').map((s) => `${s.path}?${s.query}`)).toEqual([
			'/agents/registry?',
			'/agents/reader?',
			'/agents/reader/effective?source=base',
			'/agents/reader/effective?source=draft',
			'/v1/types?',
			'/agents/reader/versions?',
			'/agents/reader/deployments?'
		]);
		const agent = loaded.editor.steps.find((s) => s.id === 'agent');
		expect(agent?.fields.find((f) => f.name === 'max_tokens')?.inherited).toBe(
			'128000 · AI Management'
		);
	});

	it('takes kb-api’s first 200 types, then leaves out those without a key, as _types did', async () => {
		thePipeline();
		const types = Array.from({ length: 201 }, (_, i) => ({ key: `t${i}`, name: `T${i}` }));
		stub.answers['GET /v1/types'] = ok({ types: [{ key: '', name: 'Nameless' }, ...types] });
		const loaded = await load();
		expect(loaded.typeKeys.map((t) => t.key)).toEqual(types.slice(0, 199).map((t) => t.key));
	});

	it('opens the last step and tab the address names, and the agent’s pane with none', async () => {
		thePipeline();
		const last = await load('/agents/reader?step=agent&step=find&tab=agent&tab=step');
		expect([last.editor.tab, last.editor.selected]).toEqual(['step', 'find']);
		const none = await load('/agents/reader');
		expect([none.editor.tab, none.editor.selected]).toEqual(['agent', null]);
	});

	it('refuses an address FastAPI could not read before anything is asked', async () => {
		thePipeline();
		for (const query of [
			`step=${'s'.repeat(41)}`,
			`tab=${'t'.repeat(21)}`,
			`space=${'x'.repeat(65)}`,
			`document=${'d'.repeat(65)}`
		])
			await expect(load(`/agents/reader?${query}`), query).rejects.toMatchObject({
				status: 400,
				body: { message: UNREADABLE }
			});
		expect(stub.sent).toEqual([]);
		// Characters, not UTF-16 units: forty emoji are forty.
		const emoji = await load(`/agents/reader?step=${encodeURIComponent('😀'.repeat(40))}`);
		expect(emoji.unavailable).toBe(false);
	});

	it('says the pipeline cannot show it when the registry or the draft cannot be read', async () => {
		for (const [what, answer] of [
			['GET /agents/registry', ok({ detail: 'no' }, 500)],
			['GET /agents/reader', garbled()],
			['GET /agents/reader', ok(['not', 'a', 'dict'])]
		] as const) {
			thePipeline();
			stub.answers[what] = answer as never;
			expect(await load(), what).toEqual({ unavailable: true });
		}
		thePipeline();
		delete stub.answers['GET /agents/registry'];
		expect(await load()).toEqual({ unavailable: true });
	});

	it('draws the editor without what the pipeline cannot say of the published version, or kb-api’s types', async () => {
		thePipeline();
		stub.answers['GET /agents/reader/effective'] = [
			{ status: 500, body: { detail: 'no' } },
			{ status: 500, body: { detail: 'no' } }
		];
		stub.answers['GET /v1/types'] = ok({ error: { code: 'x', message: 'no' } }, 503);
		const loaded = await load();
		expect([loaded.unavailable, loaded.editor.changes, loaded.typeKeys]).toEqual([false, null, []]);
		const agent = loaded.editor.steps.find((s) => s.id === 'agent');
		expect(agent?.fields.find((f) => f.name === 'max_tokens')?.inherited).toBe(
			'none · AI Management'
		);
	});

	it('says what publishing would change from the draft’s differences', async () => {
		thePipeline();
		stub.answers['GET /agents/reader/effective'] = [
			{ status: 200, body: BASE },
			{
				status: 200,
				body: {
					...EFFECTIVE,
					diff_vs_prod: [
						{ step: 'tool.read_document', on: false },
						{ target: 'kb_api.max_cost', value: 2.5, prod: 1.0 },
						{ target: 'prompt.reader_agent_system', text: true },
						{ meta: 'name', value: 'x', prod: null }
					]
				}
			}
		];
		expect((await load()).editor.changes).toEqual([
			'Reading on: turned off',
			'Budget: Cost of a reading in USD, at most: 1.0 → 2.5',
			'The agent: Instructions: changed',
			"The agent's name: changed"
		]);
	});
});

/** tests/test_agent_editor_ui.py's form: settings set, one left inheriting, a switch off. */
const EDITED: [string, string][] = [
	['revision', '1'],
	['view.step', 'agent'],
	['view.tab', 'step'],
	['agent.present', '1'],
	['agent.o_max_tokens', 'on'],
	['agent.v_max_tokens', ' 9000 '],
	['agent.v_model', 'a/other'],
	['agent.o_prompt', 'on'],
	['agent.v_prompt', 'Read it.\r\nThen check it.'],
	['agent.o_type_instructions', 'on'],
	['agent.k_type_instructions', 'tenders'],
	['agent.k_type_instructions', ''],
	['agent.k_type_instructions', ''],
	['agent.t_type_instructions', 'The deadline is the closing date.'],
	['agent.t_type_instructions', ''],
	['agent.t_type_instructions', 'left out'],
	['agent.assist_instruction', 'not a setting'],
	['find.present', '1'],
	['find.enabled', 'on'],
	['find.o_by_meaning', 'on'],
	['budget.present', '1'],
	['budget.o_max_cost', 'on'],
	['budget.v_max_cost', '2.5'],
	['read.present', '1']
];

describe('Save', () => {
	it('sends the draft as the form has it, over the revision the page showed', async () => {
		thePipeline();
		const answer = await act('save', EDITED);
		expect(answer).toEqual({
			status: 200,
			body: {
				tone: 'good',
				message: 'Draft saved.',
				refused: [],
				view: { step: 'agent', tab: 'step' }
			}
		});
		const [put] = sent('PUT', '/agents/reader/draft');
		const { graph, revision } = put.json as { graph: typeof DRAFT; revision: number };
		expect(revision).toBe(1);
		expect(nodeOf(graph, 'agent')?.config).toEqual({
			max_tokens: 9000,
			prompt: 'Read it.\nThen check it.',
			type_instructions: { tenders: 'The deadline is the closing date.' }
		});
		expect(nodeOf(graph, 'find')).toMatchObject({ config: { by_meaning: false }, enabled: true });
		expect(nodeOf(graph, 'budget')).toMatchObject({ config: { max_cost: 2.5 }, enabled: true });
		expect(nodeOf(graph, 'read')).toMatchObject({ config: {}, enabled: false });
		for (const id of ['input', 'review', 'output'])
			expect(nodeOf(graph, id), id).toEqual(nodeOf(DRAFT, id));
		expect(graph.meta).toEqual(DRAFT.meta);
	});

	it('says a saved draft has errors to fix', async () => {
		thePipeline();
		stub.answers['PUT /agents/reader/draft'] = ok({ revision: 2, issues: [ISSUE] });
		expect((await act('save', EDITED)).body.message).toBe(
			'Saved, with errors to fix before it can go out.'
		);
		stub.answers['PUT /agents/reader/draft'] = ok({
			revision: 2,
			issues: [{ ...ISSUE, severity: 'warning' }]
		});
		expect((await act('save', EDITED)).body.message).toBe('Draft saved.');
	});

	it('saves nothing from a form that changes nothing: the revision stays', async () => {
		thePipeline();
		for (const pairs of [
			[['revision', '2']],
			[
				['revision', '9'],
				['review.present', '1'],
				['review.enabled', 'on'],
				['review.o_model', 'on'],
				['review.v_model', 'a/b'],
				['budget.present', '1'],
				['budget.o_max_cost', 'on'],
				['budget.v_max_cost', '1'],
				['meta.present', '1'],
				['meta.name', ' Reader '],
				['view.tab', 'agent']
			]
		] as [string, string][][]) {
			const answer = await act('save', pairs);
			expect(answer.body).toMatchObject({
				tone: 'good',
				message: 'Nothing to save: the draft is as it was.'
			});
		}
		expect(sent('PUT')).toEqual([]);
	});

	it('names the agent: a name alone is a change', async () => {
		thePipeline();
		await act('save', [
			['revision', '1'],
			['view.tab', 'agent'],
			['meta.present', '1'],
			['meta.name', ' Reader of tenders '],
			['meta.description', 'Tenders.\r\nOnly.']
		]);
		const [put] = sent('PUT', '/agents/reader/draft');
		expect((put.json as { graph: typeof DRAFT }).graph.meta).toEqual({
			name: 'Reader of tenders',
			description: 'Tenders.\nOnly.'
		});
	});

	it('sends revision 0 when the form’s cannot be read, as int() or 0 did', async () => {
		for (const given of [[['revision', 'x']], [], [['revision', ' 4 ']]] as [string, string][][]) {
			thePipeline();
			await act('save', [...given, ...EDITED.slice(1)]);
			const [put] = sent('PUT', '/agents/reader/draft');
			expect((put.json as { revision: number }).revision, JSON.stringify(given)).toBe(
				given.length && given[0][1] === ' 4 ' ? 4 : 0
			);
		}
	});

	it('refuses a draft changed meanwhile, and the page reads it again', async () => {
		thePipeline();
		stub.answers['PUT /agents/reader/draft'] = ok(
			{ detail: { code: 'stale_revision', message: 'The draft is at revision 2.' } },
			409
		);
		expect(await act('save', EDITED)).toEqual({
			status: 409,
			body: {
				tone: 'bad',
				message: STALE,
				refused: [],
				view: { step: 'agent', tab: 'step' },
				stale: true
			}
		});
	});

	it('says what the pipeline refused, with the issues it names', async () => {
		thePipeline();
		stub.answers['PUT /agents/reader/draft'] = ok(
			{ detail: { code: 'invalid', message: 'The draft cannot be read.', issues: [ISSUE] } },
			422
		);
		expect(await act('save', EDITED)).toEqual({
			status: 422,
			body: {
				tone: 'bad',
				message: 'The draft cannot be read.',
				refused: [ISSUE],
				view: { step: 'agent', tab: 'step' }
			}
		});
		for (const [answer, status, message] of [
			[garbled(500), 500, 'The pipeline refused it (500).'],
			[ok({ detail: 'Not found' }, 404), 404, 'The pipeline refused it (404).'],
			[ok({ detail: { code: 'locked' } }, 423), 423, 'locked'],
			[ok({ revision: 2 }, 201), 502, 'The pipeline refused it (201).']
		] as const) {
			stub.answers['PUT /agents/reader/draft'] = answer as never;
			const refused = await act('save', EDITED);
			expect([refused.status, refused.body.message, refused.body.stale]).toEqual([
				status,
				message,
				undefined
			]);
		}
	});

	it('says the pipeline cannot be reached, and sends nothing when it cannot read the draft', async () => {
		thePipeline();
		delete stub.answers['PUT /agents/reader/draft'];
		expect(await act('save', EDITED)).toMatchObject({
			status: 503,
			body: { message: UNAVAILABLE }
		});
		thePipeline();
		stub.answers['GET /agents/reader'] = ok({ detail: 'no' }, 500);
		expect(await act('save', EDITED)).toMatchObject({
			status: 503,
			body: { message: UNAVAILABLE, view: { step: 'agent', tab: 'step' } }
		});
		expect(sent('PUT')).toEqual([]);
	});
});

describe('Inherit everything', () => {
	it('empties the draft over the revision the page showed, then shows the agent’s pane', async () => {
		thePipeline();
		const answer = await act('adopt', [
			['revision', '1'],
			['revision', '3'],
			['view.step', 'find']
		]);
		expect(answer).toEqual({
			status: 200,
			body: {
				tone: 'good',
				message: 'The draft sets nothing of its own any more.',
				refused: [],
				view: { step: '', tab: 'agent' }
			}
		});
		expect(sent('POST', '/agents/reader/adopt').map((s) => s.json)).toEqual([{ revision: 3 }]);
	});

	it('reads the revision as FastAPI did: pydantic’s int, not Python’s', async () => {
		for (const [given, revision] of [
			['4.0', 4],
			[' 04 ', 4],
			['1_0', 10]
		] as const) {
			thePipeline();
			await act('adopt', [['revision', given]]);
			expect(
				sent('POST', '/agents/reader/adopt').map((s) => s.json),
				given
			).toEqual([{ revision }]);
		}
		thePipeline();
		expect(await act('adopt', [['revision', '٤']])).toMatchObject({
			status: 400,
			body: { message: NO_REVISION }
		});
		expect(stub.sent).toEqual([]);
	});

	it('refuses a form that does not say its revision, before anything is sent', async () => {
		thePipeline();
		for (const pairs of [[], [['revision', 'x']], [['revision', '']]] as [string, string][][])
			expect(await act('adopt', pairs), JSON.stringify(pairs)).toMatchObject({
				status: 400,
				body: { message: NO_REVISION, view: { step: '', tab: 'agent' } }
			});
		expect(stub.sent).toEqual([]);
	});

	it('refuses a draft changed meanwhile, and says the pipeline’s refusals', async () => {
		thePipeline();
		stub.answers['POST /agents/reader/adopt'] = ok(
			{ detail: { code: 'stale_revision', message: 'old' } },
			409
		);
		expect(await act('adopt', [['revision', '1']])).toMatchObject({
			status: 409,
			body: { message: STALE, stale: true }
		});
		delete stub.answers['POST /agents/reader/adopt'];
		expect(await act('adopt', [['revision', '1']])).toMatchObject({
			status: 503,
			body: { message: UNAVAILABLE }
		});
	});
});

describe('the Versions tab', () => {
	it('shows every version, the published and the dev one marked, and the deployment log', async () => {
		thePipeline();
		stub.answers['GET /agents/reader'] = ok({ ...READER, published: V3, dev: V2 });
		const { versions } = await load('/agents/reader?tab=versions');
		expect(versions.versions).toEqual([
			{
				id: '13',
				number: '3',
				kind: 'release',
				prod: true,
				dev: false,
				when: '2026-12-18 09:15',
				by: 'usr_me',
				note: null,
				mayRollBack: false
			},
			{
				id: '12',
				number: '2',
				kind: 'dev snapshot',
				prod: false,
				dev: true,
				when: '2026-12-18 09:15',
				by: null,
				note: null,
				mayRollBack: false
			},
			{
				id: '11',
				number: '1',
				kind: 'release',
				prod: false,
				dev: false,
				when: '2026-12-18 09:15',
				by: 'usr_me',
				note: 'First.',
				mayRollBack: true
			}
		]);
		expect(versions.log).toEqual([
			{ action: 'Rolled back', number: '1', when: '2026-12-18 10:00', by: 'usr_me', note: null },
			{ action: 'Deployed to dev', number: '2', when: '2026-12-18 09:30', by: null, note: null },
			{
				action: 'retire',
				number: null,
				when: '2026-12-17 08:00',
				by: 'usr_me',
				note: 'Was <b>fixed</b>.'
			}
		]);
	});

	it('shows none when the pipeline cannot list them, and the editor still', async () => {
		for (const [listed, log] of [
			[ok({ detail: 'no' }, 500), garbled()],
			[ok({ other: [] }), ok({ deployments: null })],
			[ok(['not', 'a', 'dict']), ok({ deployments: { id: 1 } })]
		] as const) {
			thePipeline();
			stub.answers['GET /agents/reader/versions'] = listed as never;
			stub.answers['GET /agents/reader/deployments'] = log as never;
			const loaded = await load();
			expect([loaded.unavailable, loaded.versions]).toEqual([false, { versions: [], log: [] }]);
		}
	});
});

/** The form as the page drew it: nothing changed from the stored draft. */
const UNCHANGED: [string, string][] = [
	['revision', '4'],
	['view.step', 'find'],
	['view.tab', 'step']
];

describe('Deploy to dev and Publish', () => {
	it('send a form that changes nothing with the revision the page showed, saving nothing', async () => {
		thePipeline();
		expect(await act('deploy', UNCHANGED)).toEqual({
			status: 200,
			body: {
				tone: 'good',
				message: 'Deployed to dev as v2.',
				refused: [],
				view: { step: 'find', tab: 'step' }
			}
		});
		expect(await act('publish', [...UNCHANGED, ['note', ' Tenders. ']])).toEqual({
			status: 200,
			body: {
				tone: 'good',
				message: 'Published as v3: readings from now on run it.',
				refused: [],
				view: { step: 'find', tab: 'step' }
			}
		});
		expect(sent('PUT')).toEqual([]);
		expect(sent('POST').map((s) => [s.path, s.json])).toEqual([
			['/agents/reader/deploy-dev', { revision: 4 }],
			['/agents/reader/publish', { revision: 4, note: ' Tenders. ' }]
		]);
	});

	it('save a changed form first, then act on the revision the save made', async () => {
		thePipeline();
		stub.answers['PUT /agents/reader/draft'] = ok({ revision: 7, issues: [] });
		expect((await act('deploy', EDITED)).body.message).toBe('Saved and deployed to dev as v2.');
		expect((await act('publish', EDITED)).body.message).toBe(
			'Saved and published as v3: readings from now on run it.'
		);
		expect(stub.sent.filter((s) => s.method !== 'GET').map((s) => [s.method, s.path])).toEqual([
			['PUT', '/agents/reader/draft'],
			['POST', '/agents/reader/deploy-dev'],
			['PUT', '/agents/reader/draft'],
			['POST', '/agents/reader/publish']
		]);
		const [put] = sent('PUT');
		const saved = put.json as { graph: typeof DRAFT; revision: number };
		expect(saved.revision).toBe(1);
		expect(nodeOf(saved.graph, 'agent')?.config).toMatchObject({ max_tokens: 9000 });
		expect(nodeOf(saved.graph, 'read')?.enabled).toBe(false);
		expect(sent('POST').map((s) => s.json)).toEqual([{ revision: 7 }, { revision: 7, note: '' }]);
	});

	it('send the last release note, its first 500 characters', async () => {
		thePipeline();
		const long = '😀'.repeat(499) + 'ab';
		await act('publish', [...UNCHANGED, ['note', 'first'], ['note', long]]);
		await act('publish', [...UNCHANGED, ['note', '']]);
		expect(sent('POST', '/agents/reader/publish').map((s) => s.json)).toEqual([
			{ revision: 4, note: '😀'.repeat(499) + 'a' },
			{ revision: 4, note: '' }
		]);
	});

	it('say "vNone" when the pipeline’s answer names no version, as Python wrote it', async () => {
		for (const answer of [{ ...READER }, { dev: { id: 1 } }, ['a list'], { dev: [1] }]) {
			thePipeline();
			stub.answers['POST /agents/reader/deploy-dev'] = ok(answer);
			expect((await act('deploy', UNCHANGED)).body.message, JSON.stringify(answer)).toBe(
				'Deployed to dev as vNone.'
			);
		}
		thePipeline();
		stub.answers['POST /agents/reader/publish'] = ok({ published: { number: null } });
		expect((await act('publish', UNCHANGED)).body.message).toBe(
			'Published as vNone: readings from now on run it.'
		);
	});

	it('send nothing more when the save is refused, and say why', async () => {
		thePipeline();
		stub.answers['PUT /agents/reader/draft'] = ok(
			{ detail: { code: 'invalid', message: 'The draft cannot be read.', issues: [ISSUE] } },
			422
		);
		expect(await act('publish', EDITED)).toEqual({
			status: 422,
			body: {
				tone: 'bad',
				message: 'The draft cannot be read.',
				refused: [ISSUE],
				view: { step: 'agent', tab: 'step' }
			}
		});
		stub.answers['PUT /agents/reader/draft'] = ok(
			{ detail: { code: 'stale_revision', message: 'old' } },
			409
		);
		expect(await act('deploy', EDITED)).toMatchObject({
			status: 409,
			body: { message: STALE, stale: true }
		});
		stub.answers['PUT /agents/reader/draft'] = ok({ revision: 7, issues: [] }, 201);
		expect(await act('publish', EDITED)).toMatchObject({
			status: 502,
			body: { message: 'The pipeline refused it (201).' }
		});
		delete stub.answers['PUT /agents/reader/draft'];
		expect(await act('deploy', EDITED)).toMatchObject({
			status: 503,
			body: { message: UNAVAILABLE }
		});
		expect(sent('POST')).toEqual([]);
		for (const name of ['publish', 'deploy'])
			expect((await act(name, EDITED)).body.saved, name).toBeUndefined();
	});

	it('say the form was saved when what was asked is refused after the save', async () => {
		thePipeline();
		stub.answers['POST /agents/reader/publish'] = ok(
			{ detail: { code: 'invalid', message: 'Fix the errors first.', issues: [ISSUE] } },
			422
		);
		expect(await act('publish', EDITED)).toEqual({
			status: 422,
			body: {
				tone: 'bad',
				message: 'Fix the errors first.',
				refused: [ISSUE],
				view: { step: 'agent', tab: 'step' },
				saved: true
			}
		});
		delete stub.answers['POST /agents/reader/deploy-dev'];
		expect(await act('deploy', EDITED)).toMatchObject({
			status: 503,
			body: { message: UNAVAILABLE, saved: true }
		});
		stub.answers['POST /agents/reader/publish'] = garbled() as never;
		expect(await act('publish', EDITED)).toMatchObject({
			status: 502,
			body: { message: UNREAD, saved: true }
		});
		// Not saved first: nothing to say of a save.
		expect((await act('deploy', UNCHANGED)).body.saved).toBeUndefined();
		expect(await act('publish', UNCHANGED)).toEqual({
			status: 502,
			body: { tone: 'bad', message: UNREAD, refused: [], view: { step: 'find', tab: 'step' } }
		});
	});

	it('send nothing more when the save’s answer does not say the revision it made', async () => {
		for (const answer of [
			ok({ issues: [] }),
			ok({ revision: '7' }),
			garbled(),
			ok({ revision: 1.5 })
		]) {
			thePipeline();
			stub.answers['PUT /agents/reader/draft'] = answer as never;
			expect(await act('publish', EDITED)).toMatchObject({
				status: 502,
				body: { message: UNREAD, saved: true }
			});
			expect(sent('POST')).toEqual([]);
		}
	});

	it('send nothing when the pipeline cannot read the draft', async () => {
		thePipeline();
		stub.answers['GET /agents/registry'] = ok({ detail: 'no' }, 500);
		for (const name of ['deploy', 'publish'])
			expect(await act(name, EDITED)).toMatchObject({
				status: 503,
				body: { message: UNAVAILABLE, view: { step: 'agent', tab: 'step' } }
			});
		expect(stub.sent.filter((s) => s.method !== 'GET')).toEqual([]);
	});
});

describe('Roll back and Load into draft', () => {
	const VERSIONS = { step: '', tab: 'versions' };

	it('roll back to the version the form names, then show the versions', async () => {
		thePipeline();
		expect(
			await act('rollback', [
				['version_id', '12'],
				['version_id', ' 011 '],
				['view.step', 'find']
			])
		).toEqual({
			status: 200,
			body: {
				tone: 'good',
				message: 'Rolled back: readings from now on run v1.',
				refused: [],
				view: VERSIONS
			}
		});
		expect(sent('POST', '/agents/reader/rollback').map((s) => s.json)).toEqual([
			{ version_id: 11 }
		]);
		expect(sent('PUT')).toEqual([]);
	});

	it('load a version into the draft over the revision the page showed', async () => {
		thePipeline();
		expect(
			await act('load', [
				['version_id', '11'],
				['revision', '4.0']
			])
		).toEqual({
			status: 200,
			body: {
				tone: 'good',
				message: 'The draft is now a copy of that version.',
				refused: [],
				view: VERSIONS
			}
		});
		expect(sent('POST', '/agents/reader/draft/reset').map((s) => s.json)).toEqual([
			{ version_id: 11, revision: 4 }
		]);
	});

	it('refuse a form that does not say its version, or the load its revision, before anything is sent', async () => {
		thePipeline();
		for (const pairs of [
			[],
			[['version_id', '']],
			[['version_id', 'v1']],
			[['version_id', '1e3']]
		] as [string, string][][]) {
			for (const name of ['rollback', 'load'])
				expect(
					await act(name, [...pairs, ['revision', '1']]),
					`${name} ${JSON.stringify(pairs)}`
				).toMatchObject({
					status: 400,
					body: { message: NO_VERSION, view: VERSIONS }
				});
		}
		for (const revision of [[], [['revision', 'x']]] as [string, string][][])
			expect(await act('load', [['version_id', '11'], ...revision])).toMatchObject({
				status: 400,
				body: { message: NO_REVISION, view: VERSIONS }
			});
		expect(stub.sent).toEqual([]);
	});

	it('say the pipeline’s refusals, and a draft changed meanwhile', async () => {
		thePipeline();
		stub.answers['POST /agents/reader/rollback'] = ok(
			{
				detail: {
					code: 'not_a_release',
					message: 'Only a published version can be rolled back to.'
				}
			},
			422
		);
		expect(await act('rollback', [['version_id', '12']])).toEqual({
			status: 422,
			body: {
				tone: 'bad',
				message: 'Only a published version can be rolled back to.',
				refused: [],
				view: VERSIONS
			}
		});
		stub.answers['POST /agents/reader/draft/reset'] = ok(
			{ detail: { code: 'stale_revision', message: 'old' } },
			409
		);
		expect(
			await act('load', [
				['version_id', '11'],
				['revision', '1']
			])
		).toMatchObject({ status: 409, body: { message: STALE, stale: true } });
		delete stub.answers['POST /agents/reader/rollback'];
		expect(await act('rollback', [['version_id', '11']])).toMatchObject({
			status: 503,
			body: { message: UNAVAILABLE }
		});
		stub.answers['POST /agents/reader/rollback'] = garbled() as never;
		expect(await act('rollback', [['version_id', '11']])).toMatchObject({
			status: 502,
			body: { message: UNREAD }
		});
		stub.answers['POST /agents/reader/draft/reset'] = garbled() as never;
		expect(
			await act('load', [
				['version_id', '11'],
				['revision', '1']
			])
		).toMatchObject({ status: 502, body: { message: UNREAD } });
		stub.answers['POST /agents/reader/rollback'] = ok({ published: { number: 5 } }, 201);
		expect(await act('rollback', [['version_id', '11']])).toMatchObject({
			status: 502,
			body: { message: 'The pipeline refused it (201).' }
		});
	});
});

describe('the live check', () => {
	const WRONG: [string, string][] = [
		['revision', '1'],
		['budget.present', '1'],
		['budget.o_max_turns', 'on'],
		['budget.v_max_turns', '999']
	];

	it('checks the draft as the form has it, unsaved, and answers its issues', async () => {
		thePipeline();
		expect(await checked(WRONG)).toEqual({ issues: [ISSUE] });
		const [validate] = sent('POST', '/agents/reader/validate');
		expect(nodeOf((validate.json as { graph: unknown }).graph, 'budget')?.config).toEqual({
			max_turns: 999
		});
		expect(sent('PUT')).toEqual([]);
	});

	it('answers no issues when the pipeline cannot say: saving will', async () => {
		for (const [what, answer] of [
			['POST /agents/reader/validate', ok({ detail: 'no' }, 500)],
			['POST /agents/reader/validate', garbled()],
			['POST /agents/reader/validate', ok({ issues: 'none' })],
			['POST /agents/reader/validate', ok({ issues: [ISSUE] }, 201)],
			['POST /agents/reader/validate', undefined],
			['GET /agents/registry', ok({ detail: 'no' }, 500)]
		] as const) {
			thePipeline();
			if (answer === undefined) delete stub.answers[what];
			else stub.answers[what] = answer as never;
			expect(await checked(WRONG), what).toEqual({ issues: [] });
			expect(sent('POST', '/agents/reader/validate').length, what).toBe(
				what.startsWith('POST') ? 1 : 0
			);
		}
	});
});

// ---- the Test tab ----------------------------------------------------------------------------

const TREE = {
	organisations: [
		{
			id: 'spc_acme',
			kind: 'organisation',
			name: 'Acme',
			may: { write: true },
			workspaces: [
				{ id: 'spc_sales', kind: 'workspace', name: 'Sales', may: { write: true } },
				{ id: 'spc_hr', kind: 'workspace', name: 'HR', may: { write: false } }
			],
			private: { id: 'spc_mine', kind: 'private', name: 'Paco', may: { write: true } }
		}
	],
	id_admin: true,
	shared: true
};
const doc = (id: string, name: string, more: Record<string, unknown> = {}) => ({
	id,
	name,
	path: '',
	status: 'ok',
	entry: null,
	mode: 'advanced',
	...more
});
const DOCS = {
	documents: [
		doc('doc_b', 'b.pdf', { path: 'tenders' }),
		doc('doc_a', 'a.pdf'),
		doc('doc_file', 'scan.pdf', { entry: 'ent_x' }),
		doc('doc_busy', 'c.pdf', { status: 'reading' })
	]
};
const READING = {
	id: 'ext_1',
	status: 'waiting',
	turns: 0,
	round: 0,
	report: null,
	model: null,
	input_tokens: null
};

/** kb-api as the Test tab finds it, and the pipeline. */
function theTab() {
	thePipeline();
	stub.answers['GET /v1/spaces'] = ok(TREE);
	stub.answers['GET /v1/spaces/spc_sales/documents'] = ok(DOCS);
	stub.answers['GET /v1/documents/doc_a'] = ok({ ...doc('doc_a', 'a.pdf'), test_reading: READING });
	stub.answers['POST /v1/documents/doc_a/extract'] = ok({ ...doc('doc_a', 'a.pdf') }, 202);
}

/** One of the tab's addresses as an admin, or someone refused. */
function asking(path: string, role: Role = 'admin') {
	const asked = viewing(path) as { locals: object };
	return {
		...asked,
		params: {},
		locals: role === 'admin' ? { ...asked.locals, person: person(role) } : refusedAs(role)
	} as never;
}

const json = async (response: unknown) =>
	(await (response as Response).json()) as Record<string, unknown>;

/** The assistant's answer to the form, as the page's script gets it. */
async function assisted(step: string, pairs: [string, string][], role: Role = 'admin') {
	const given = event(formOf(pairs), { node_id: step }, '', person(role)) as { locals: object };
	const e = role === 'admin' ? given : { ...given, locals: refusedAs(role) };
	return json(await assistJson.POST(e as never));
}

describe('the Test tab and the assistant: an admin’s alone', () => {
	it('refuse an editor and a viewer every address, Run and the assistant, nothing asked', async () => {
		theTab();
		stub.answers['POST /agents/reader/assist'] = ok({ fields: {} });
		for (const role of ['editor', 'viewer'] as const) {
			const tries: [string, () => unknown][] = [
				['the tab’s page', () => testPage.load(asking('/agents/reader/test', role))],
				['the result’s page', () => resultPage.load(asking('/agents/reader/test/result', role))],
				['the tab', () => testJson.GET(asking('/agents/reader/test?space=spc_sales', role))],
				[
					'the result',
					() =>
						resultJson.GET(
							asking('/agents/reader/test/result?space=spc_sales&document=doc_a', role)
						)
				],
				[
					'Run',
					() =>
						act(
							'test',
							[
								['space', 'spc_sales'],
								['document', 'doc_a']
							],
							role
						)
				],
				['the assistant', () => assisted('agent', [['agent.assist_instruction', 'Go.']], role)]
			];
			for (const [what, run] of tries)
				await expect((async () => run())(), `${what} as ${role}`).rejects.toMatchObject({
					status: 403
				});
		}
		expect(stub.sent).toEqual([]);
	});

	it('send an admin from the tab’s own addresses to the editor with the tab open', async () => {
		for (const [routed, path] of [
			[testPage, '/agents/reader/test?space=spc_x&document=doc_b&space=spc_sales'],
			[resultPage, '/agents/reader/test/result?space=spc_sales&document=doc_b']
		] as const)
			await expect((async () => routed.load(asking(path)))(), path).rejects.toMatchObject({
				status: 303,
				location: '/kb/agents/reader?tab=test&space=spc_sales&document=doc_b'
			});
		await expect(
			(async () => testPage.load(asking('/agents/reader/test')))()
		).rejects.toMatchObject({ status: 303, location: '/kb/agents/reader?tab=test' });
	});
});

describe('the Test tab', () => {
	it('is read with the page only when the address opens it', async () => {
		theTab();
		const plain = (await load('/agents/reader')) as Loaded & { test: unknown };
		expect(plain.test).toBeNull();
		expect(sent('GET', '/v1/spaces')).toEqual([]);
		const opened = (await load(
			'/agents/reader?tab=test&space=spc_sales&document=doc_a'
		)) as Loaded & {
			test: unknown;
		};
		expect(opened.test).toEqual({
			spaces: [
				{ id: 'spc_acme', kind: 'organisation', name: 'Acme' },
				{ id: 'spc_sales', kind: 'workspace', name: 'Acme / Sales' },
				{ id: 'spc_mine', kind: 'private', name: 'Acme / your private space' }
			],
			documents: [DOCS.documents[1], DOCS.documents[0]],
			error: null,
			space: 'spc_sales',
			document: 'doc_a',
			reading: READING
		});
	});

	it('Run has kb-api read the document with the dev version, saving nothing, then shows the tab', async () => {
		theTab();
		const answer = await act('test', [
			['space', 'spc_sales'],
			['document', 'doc_x'],
			['document', 'doc_a']
		]);
		expect(answer.status).toBe(200);
		expect(answer.body).toMatchObject({ which: 'test', tone: 'good', message: STARTED });
		expect((answer.body.test as { reading: unknown }).reading).toEqual(READING);
		expect(sent('POST').map((s) => [s.path, s.json])).toEqual([
			['/v1/documents/doc_a/extract', { test: true }]
		]);
		expect(sent('PUT')).toEqual([]);
	});

	it('Run says kb-api’s refusal with its status, or that it cannot be reached, with the tab', async () => {
		for (const [answer, status, message] of [
			[refused(409, 'busy', 'It is being read already.'), 409, 'It is being read already.'],
			[ok({ detail: 'no' }, 500), 500, 'That did not work.'],
			[undefined, 503, KB_GONE]
		] as const) {
			theTab();
			if (answer === undefined) delete stub.answers['POST /v1/documents/doc_a/extract'];
			else stub.answers['POST /v1/documents/doc_a/extract'] = answer as never;
			const got = await act('test', [
				['space', 'spc_sales'],
				['document', 'doc_a']
			]);
			expect(got.status, message).toBe(status);
			expect(got.body, message).toMatchObject({ which: 'test', tone: 'bad', message });
			expect((got.body.test as { document: string }).document, message).toBe('doc_a');
		}
	});

	it('Run refuses a form without its space or document, before anything is sent', async () => {
		theTab();
		for (const pairs of [
			[['document', 'doc_a']],
			[
				['space', ''],
				['document', 'doc_a']
			],
			[['space', 'spc_sales']],
			[
				['space', 'spc_sales'],
				['document', 'doc_a'],
				['document', '']
			],
			[
				['space', 'spc_sales'],
				['document', `doc_${'a'.repeat(61)}`]
			]
		] as [string, string][][]) {
			const got = await act('test', pairs);
			expect(got, JSON.stringify(pairs)).toEqual({
				status: 400,
				body: { which: 'test', tone: 'bad', message: NO_DOCUMENT, test: null }
			});
		}
		expect(stub.sent).toEqual([]);
	});

	it('Run counts a space’s length in code points, as FastAPI did', async () => {
		theTab();
		const fits = await act('test', [
			['space', '\u{1F600}'.repeat(64)],
			['document', 'doc_a']
		]);
		expect(fits.status).toBe(200);
		expect(sent('POST').map((s) => s.path)).toEqual(['/v1/documents/doc_a/extract']);
		const long = await act('test', [
			['space', '\u{1F600}'.repeat(65)],
			['document', 'doc_a']
		]);
		expect(long.status).toBe(400);
		expect(sent('POST')).toHaveLength(1);
	});

	it('Run sends nothing for a document id kb-api has none of', async () => {
		theTab();
		const got = await act('test', [
			['space', 'spc_sales'],
			['document', '../extract']
		]);
		expect(got.status).toBe(404);
		expect(got.body).toMatchObject({ tone: 'bad', message: NOTHING_HERE });
		expect(sent('POST')).toEqual([]);
	});

	it('answers the script the tab for a choice, and refuses an address FastAPI could not read', async () => {
		theTab();
		const view = await json(
			await testJson.GET(asking('/agents/reader/test?space=spc_sales&document=doc_file'))
		);
		expect(view).toMatchObject({ space: 'spc_sales', document: '', error: null, reading: null });
		await expect(
			(async () => testJson.GET(asking(`/agents/reader/test?space=${'s'.repeat(65)}`)))()
		).rejects.toMatchObject({ status: 400 });
	});

	it('answers a document never tested with no reading, as `.get("test_reading")` gave None', async () => {
		theTab();
		stub.answers['GET /v1/documents/doc_a'] = ok({ ...doc('doc_a', 'a.pdf') });
		const view = await json(
			await testJson.GET(asking('/agents/reader/test?space=spc_sales&document=doc_a'))
		);
		expect(view).toMatchObject({ document: 'doc_a', error: null });
		expect(view.reading).toBe(null);
	});

	it('answers the script the reading again, or why not; a document it has no id of is not asked', async () => {
		theTab();
		const at = (query: string) => asking(`/agents/reader/test/result?${query}`);
		expect(await json(await resultJson.GET(at('space=spc_sales&document=doc_a')))).toEqual({
			space: 'spc_sales',
			document: 'doc_a',
			reading: READING,
			error: null
		});
		expect(await json(await resultJson.GET(at('space=&document=x%2Fy')))).toEqual({
			space: '',
			document: 'x/y',
			reading: null,
			error: NOTHING_HERE
		});
		stub.answers['GET /v1/documents/doc_a'] = refused(404, 'not_found', NOTHING_HERE);
		expect(await json(await resultJson.GET(at('space=spc_sales&document=doc_a')))).toMatchObject({
			reading: null,
			error: NOTHING_HERE
		});
		for (const query of ['space=spc_sales', 'document=doc_a', `space=a&document=${'d'.repeat(65)}`])
			await expect((async () => resultJson.GET(at(query)))(), query).rejects.toMatchObject({
				status: 400
			});
		expect(sent('GET').filter((s) => s.path !== '/v1/documents/doc_a')).toEqual([]);
	});
});

// ---- the AI assistant ------------------------------------------------------------------------

describe('the AI assistant', () => {
	const SUGGESTION = {
		fields: { prompt: 'Read the deadline.', type_instructions: { tenders: 'Closing day.' } },
		notes: 'Shorter.',
		issues: [],
		model: 'azure/gpt-5.4',
		run_id: 'asst_1'
	};
	const TITLES = {
		model: 'Model',
		max_tokens: 'Max output tokens of a turn',
		prompt: 'Instructions',
		type_instructions: 'Instructions by type'
	};
	const WIDGETS = {
		model: 'model',
		max_tokens: '',
		prompt: 'prompt',
		type_instructions: 'type_map'
	};
	const FORM: [string, string][] = [
		['revision', '1'],
		['agent.present', '1'],
		['agent.o_prompt', 'on'],
		['agent.v_prompt', 'Mine, unsaved.'],
		['agent.assist_field', ' prompt '],
		['agent.assist_instruction', '  Read the deadline.  ']
	];

	it('asks for texts for the step as the form has it, unsaved, and answers them with its labels', async () => {
		thePipeline();
		stub.answers['POST /agents/reader/assist'] = ok(SUGGESTION);
		expect(await assisted('agent', FORM)).toEqual({
			error: null,
			suggestion: SUGGESTION,
			titles: TITLES,
			widgets: WIDGETS
		});
		const [asked] = sent('POST', '/agents/reader/assist');
		const body = asked.json as Record<string, unknown>;
		expect(nodeOf(body.graph, 'agent')?.config).toEqual({ prompt: 'Mine, unsaved.' });
		expect({ ...body, graph: undefined }).toEqual({
			graph: undefined,
			node_id: 'agent',
			instruction: 'Read the deadline.',
			field: 'prompt',
			types: [{ key: 'tenders', name: 'Tenders', about: '' }]
		});
		expect(sent('PUT')).toEqual([]);
	});

	it('asks for all the step’s texts when none is chosen, with the instruction’s first 2000 characters', async () => {
		thePipeline();
		stub.answers['POST /agents/reader/assist'] = ok(SUGGESTION);
		const long = '\u{1F600}'.repeat(2001);
		await assisted('agent', [
			['agent.assist_field', '  '],
			['assist_instruction', long]
		]);
		const body = sent('POST', '/agents/reader/assist')[0].json as Record<string, unknown>;
		expect('field' in body).toBe(false);
		expect(body.instruction).toBe('\u{1F600}'.repeat(2000));
	});

	it('says what is missing before the model is asked', async () => {
		thePipeline();
		stub.answers['POST /agents/reader/assist'] = ok(SUGGESTION);
		expect(await assisted('nope', FORM)).toEqual({
			error: NO_STEP,
			suggestion: null,
			titles: {},
			widgets: {}
		});
		expect(await assisted('agent', [['agent.assist_instruction', '   ']])).toEqual({
			error: NO_INSTRUCTION,
			suggestion: null,
			titles: TITLES,
			widgets: WIDGETS
		});
		expect(sent('POST', '/agents/reader/assist')).toEqual([]);
	});

	it('says the pipeline’s refusal, or that it cannot be reached or its answer read', async () => {
		for (const [what, answer, error] of [
			[
				'POST /agents/reader/assist',
				ok({ detail: { code: 'assistant_failed', message: 'The model could not be asked.' } }, 502),
				'The model could not be asked.'
			],
			['POST /agents/reader/assist', ok({ detail: 'no' }, 422), 'The pipeline refused it (422).'],
			['POST /agents/reader/assist', ok(SUGGESTION, 201), 'The pipeline refused it (201).'],
			['POST /agents/reader/assist', garbled(), UNREAD],
			['POST /agents/reader/assist', undefined, UNAVAILABLE],
			['GET /agents/registry', ok({ detail: 'no' }, 500), UNAVAILABLE]
		] as const) {
			thePipeline();
			stub.answers['POST /agents/reader/assist'] = ok(SUGGESTION);
			if (answer === undefined) delete stub.answers[what];
			else stub.answers[what] = answer as never;
			const got = await assisted('agent', FORM);
			expect(got.error, what).toBe(error);
			expect(got.suggestion, what).toBe(null);
			// A refused call keeps the step's labels, as Python's context did.
			expect(got.titles, what).toEqual(what.startsWith('POST') ? TITLES : {});
		}
	});
});
