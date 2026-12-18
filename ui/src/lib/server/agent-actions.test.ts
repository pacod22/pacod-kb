// The Agent editor against a stub pipeline (web/routers/agents.py; tests/test_agent_editor_ui.py):
// an admin's alone (the gate refuses anyone else, who then has no clients), what the page asks,
// what Save, "Inherit everything" and the check send, and what each answers.
import { describe, expect, it } from 'vitest';
import * as home from '../../routes/(app)/agents/+page.server.ts';
import * as page from '../../routes/(app)/agents/reader/+page.server.ts';
import * as check from '../../routes/(app)/agents/reader/check/+server.ts';
import { STALE, UNAVAILABLE } from '#lib/agents/editor.ts';
import { NO_REVISION, UNREADABLE } from './agents.ts';
import { event, formOf, garbled, ok, stubKbApi, viewing } from './stub-kb-api.ts';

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
			for (const name of ['save', 'adopt'])
				await expect(
					act(name, [['revision', '1']], role),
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
			'/v1/types?'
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
