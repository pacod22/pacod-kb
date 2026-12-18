// Activity against a stub kb-api and pipeline (web/routers/activity.py; tests/test_web_activity.py):
// what kb-api is asked for the runs, a run and a step, where a model's call leads, and the form that
// says how long the log is kept.
import { describe, expect, it } from 'vitest';
import * as list from '../../routes/(app)/activity/+page.server.ts';
import * as ofCall from '../../routes/(app)/activity/of-call/[interaction_id]/+page.server.ts';
import * as run from '../../routes/(app)/activity/runs/[run_id]/+page.server.ts';
import * as step from '../../routes/(app)/activity/runs/[run_id]/steps/[step_id]/+server.ts';
import type { PageData } from '../../routes/(app)/activity/$types';
import type { PageData as RunData } from '../../routes/(app)/activity/runs/[run_id]/$types';
import { event, formOf, garbled, ok, refused, stubKbApi, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();

const RUN = {
	id: 'job_1',
	kind: 'ingest',
	status: 'ok',
	level: false,
	started_at: '2026-12-14T10:00:00+00:00',
	finished_at: '2026-12-14T10:00:02+00:00',
	title: 'notes.pdf',
	project: 'default',
	doc_id: null,
	actor: 'usr_ann',
	agent: null,
	steps: 2,
	input_tokens: 120,
	output_tokens: 30,
	cost_usd: 0.002,
	currency: 'USD',
	duration_ms: 2000,
	error: null
};

const STEPS = [
	{
		id: 1,
		seq: 1,
		kind: 'llm',
		name: 'conversion',
		status: 'ok',
		started_at: '2026-12-14T10:00:00+00:00',
		duration_ms: 1500,
		model: 'a/model',
		input_tokens: 120,
		output_tokens: 30,
		cost_usd: 0.002,
		interaction_id: 7,
		erased: false,
		request_preview: null,
		response_preview: null,
		error: null
	},
	{
		id: 2,
		seq: 2,
		kind: 'check',
		name: 'security screen',
		status: 'ok',
		started_at: '2026-12-14T10:00:01.500000+00:00',
		duration_ms: 400,
		model: null,
		input_tokens: 0,
		output_tokens: 0,
		cost_usd: 0.0,
		interaction_id: null,
		erased: true,
		request_preview: null,
		response_preview: null,
		error: null
	}
];

const RETENTION = { retention_days: 90, deployment_days: 90, source: 'deployment' };

function theLog() {
	stub.answers['GET /v1/activity'] = ok({
		runs: [RUN],
		total: 1,
		limit: 50,
		offset: 0,
		kinds: ['ingest']
	});
	stub.answers['GET /traces/settings'] = ok(RETENTION);
}

const admin = {
	sub: 'usr_me',
	name: 'Me',
	email: 'me@x',
	role: 'admin',
	permissions: [],
	levels: true
};

async function page(query: string): Promise<PageData> {
	const asked = viewing(`/activity${query}`) as { locals: object; url: URL };
	return (await list.load({
		...asked,
		locals: { ...(asked.locals as object), person: admin }
	} as never)) as PageData;
}

const askedOf = (path: string) =>
	stub.sent.filter((s) => s.path === path).map((s) => Object.fromEntries(s.query));

describe('the runs', () => {
	it('are asked of kb-api with the filters given, none empty, a page at a time', async () => {
		theLog();
		const shown = await page('');
		expect(shown.rows).toEqual([
			expect.objectContaining({
				href: '/activity/runs/job_1',
				title: 'notes.pdf',
				kind: 'Ingest',
				tokens: '150',
				cost: '0.0020 USD',
				time: '2000 ms',
				tone: 'good'
			})
		]);
		expect(shown.retention).toEqual({
			days: '90',
			deployment: true,
			console: false,
			deploymentDays: '90'
		});
		expect(askedOf('/v1/activity')).toEqual([{ limit: '50', offset: '0' }]);
		stub.sent.length = 0;
		const next = await page('?kind=ingest&words=notes&offset=50&status=');
		expect(askedOf('/v1/activity')).toEqual([
			{ kind: 'ingest', words: 'notes', limit: '50', offset: '50' }
		]);
		// Newer keeps the filters.
		expect(next.paging.newer).toBe('/activity?kind=ingest&words=notes&offset=0');
		expect(next.filtered).toBe(true);
	});

	it('offers the log’s kinds with the known ones, and pages only where there are more', async () => {
		stub.answers['GET /v1/activity'] = ok({ runs: [RUN], total: 120, kinds: ['zz_new'] });
		stub.answers['GET /traces/settings'] = ok(RETENTION);
		const shown = await page('?offset=50');
		expect(shown.kinds.map(([kind]) => kind)).toContain('zz_new');
		expect(shown.kinds.find(([kind]) => kind === 'zz_new')).toEqual(['zz_new', 'zz_new']);
		expect(shown.paging).toEqual({
			shown: 'Showing 51–51 of 120',
			newer: '/activity?offset=0',
			older: '/activity?offset=100'
		});
		expect((await page('?offset=100')).paging.older).toBeNull();
	});

	it('are none when kb-api has none (404), and its other refusals are the page’s error', async () => {
		stub.answers['GET /v1/activity'] = refused(404, 'not_found', 'No such thing.');
		stub.answers['GET /traces/settings'] = ok(RETENTION);
		const none = await page('?interaction_id=7');
		expect([none.rows, none.total, none.filtered]).toEqual([[], '0', true]);
		// _query kept an interaction_id of 0, so the page said "No runs like these."
		expect((await page('?interaction_id=0')).filtered).toBe(true);
		expect(askedOf('/v1/activity').at(-1)).toEqual({
			interaction_id: '0',
			limit: '50',
			offset: '0'
		});
		stub.answers['GET /v1/activity'] = refused(403, 'not_allowed', 'You may not do this.');
		await expect(page('')).rejects.toMatchObject({
			status: 403,
			body: { message: 'You may not do this.' }
		});
	});

	it('refuse an address FastAPI refused (its bare 422) before kb-api is asked', async () => {
		for (const query of ['?offset=-1', '?interaction_id=abc', `?kind=${'x'.repeat(33)}`])
			await expect(page(query)).rejects.toMatchObject({
				status: 400,
				body: { message: 'The filters in this address cannot be read.' }
			});
		expect(stub.sent).toEqual([]);
	});

	it('say the log’s retention cannot be read when the pipeline does not say', async () => {
		stub.answers['GET /v1/activity'] = ok({ runs: [], total: 0 });
		stub.answers['GET /traces/settings'] = ok({ detail: 'down' }, 500);
		expect((await page('')).retention).toBeNull();
		stub.answers['GET /traces/settings'] = garbled();
		expect((await page('')).retention).toBeNull();
		// _retention took a 200 alone.
		stub.answers['GET /traces/settings'] = ok(RETENTION, 201);
		expect((await page('')).retention).toBeNull();
		delete stub.answers['GET /traces/settings'];
		expect((await page('')).retention).toBeNull();
	});
});

describe('a run', () => {
	const opening = (id: string) =>
		run.load({ ...(viewing(`/activity/runs/${id}`) as object), params: { run_id: id } } as never);

	it('shows its facts and its steps in order, each bar where its step started', async () => {
		stub.answers['GET /v1/activity/job_1'] = ok({ ...RUN, steps_list: STEPS });
		const shown = (await opening('job_1')) as RunData;
		expect(shown.run).toMatchObject({
			title: 'notes.pdf',
			kind: 'Ingest',
			started: '2026-12-14 10:00:00, done 10:00:02',
			actor: 'usr_ann',
			agent: null,
			tokens: 'in 120 · out 30',
			cost: '0.002000 USD',
			error: null
		});
		expect(shown.path).toBe('/activity/runs/job_1');
		expect(shown.steps.map((s) => [s.name, s.bar, s.erased])).toEqual([
			['conversion', { left: '0.0', width: '75.0' }, false],
			['security screen', { left: '75.0', width: '20.0' }, true]
		]);
	});

	it('is no such run when kb-api has none', async () => {
		stub.answers['GET /v1/activity/nope'] = refused(404, 'not_found', 'Not found.');
		await expect(opening('nope')).rejects.toMatchObject({
			status: 404,
			body: { message: 'There is no such run: it may have been deleted.' }
		});
	});

	it('asks kb-api for a run named anyhow, its id one part of the address', async () => {
		stub.answers['GET /v1/activity/a%20b%3Ac'] = ok({ ...RUN, id: 'a b:c' });
		const shown = (await opening('a b:c')) as RunData;
		expect(shown.path).toBe('/activity/runs/a%20b%3Ac');
		expect(stub.sent.map((s) => s.path)).toEqual(['/v1/activity/a%20b%3Ac']);
		// The steps' address is the run's own id, as kb-api gave it (run.id | urlencode).
		stub.answers['GET /v1/activity/other'] = ok({ ...RUN, id: 'job 2' });
		expect(((await opening('other')) as RunData).path).toBe('/activity/runs/job%202');
		// None alone was no run: anything else is drawn.
		stub.answers['GET /v1/activity/zero'] = ok(0);
		expect(((await opening('zero')) as RunData).run.title).toBe('');
	});
});

describe('a step’s texts', () => {
	const reading = (runId: string, stepId: string) =>
		step.GET({
			...(viewing(`/activity/runs/${runId}/steps/${stepId}`) as object),
			params: { run_id: runId, step_id: stepId }
		} as never);

	it('are kb-api’s, as the page shows them, its AI call among them', async () => {
		const interaction = {
			id: 7,
			purpose: 'conversion',
			model: 'a/model',
			request_system: 'SYSTEM-TEXT',
			request_user: 'USER-TEXT',
			response_text: 'ANSWER-TEXT'
		};
		stub.answers['GET /v1/activity/job_1/steps/1'] = ok({ ...STEPS[0], interaction });
		const answer = await reading('job_1', ' 1 ');
		expect(await answer.json()).toEqual({
			erased: false,
			error: null,
			ai: {
				id: '7',
				purpose: 'conversion',
				model: 'a/model',
				finish: null,
				system: 'SYSTEM-TEXT',
				request: 'USER-TEXT',
				response: 'ANSWER-TEXT',
				error: null
			},
			given: null,
			answered: null,
			none: false
		});
		// The step's number as pydantic read it.
		stub.answers['GET /v1/activity/job_1/steps/10'] = ok(STEPS[1]);
		expect((await reading('job_1', '1_0')).status).toBe(200);
		stub.answers['GET /v1/activity/job_1/steps/2'] = ok(STEPS[1]);
		expect(await (await reading('job_1', '2')).json()).toMatchObject({ erased: true, none: false });
	});

	it('are no such step when kb-api has none, or the step is no number', async () => {
		stub.answers['GET /v1/activity/job_1/steps/9'] = refused(404, 'not_found', 'Not found.');
		await expect(reading('job_1', '9')).rejects.toMatchObject({
			status: 404,
			body: { message: 'There is no such step: it may have been deleted.' }
		});
		await expect(reading('job_1', 'one')).rejects.toMatchObject({ status: 404 });
		expect(stub.sent.map((s) => s.path)).toEqual(['/v1/activity/job_1/steps/9']);
	});
});

describe('a model’s call', () => {
	const following = (id: string) =>
		ofCall.load({
			...(viewing(`/activity/of-call/${id}`) as object),
			params: { interaction_id: id }
		} as never);

	it('leads to the one run that made it, or to the runs when there are more or none', async () => {
		stub.answers['GET /v1/activity'] = ok({ runs: [{ ...RUN, id: 'job/1 x' }], total: 1 });
		await expect(following('+7')).rejects.toMatchObject({
			status: 303,
			location: '/kb/activity/runs/job%2F1%20x'
		});
		expect(askedOf('/v1/activity')).toEqual([{ interaction_id: '7', limit: '2' }]);
		// quote() encodes what encodeURIComponent leaves.
		stub.answers['GET /v1/activity'] = ok({ runs: [{ ...RUN, id: "x'y(z)*!~" }], total: 1 });
		await expect(following('7')).rejects.toMatchObject({
			location: '/kb/activity/runs/x%27y%28z%29%2A%21~'
		});
		stub.answers['GET /v1/activity'] = ok({ runs: [RUN, RUN], total: 2 });
		await expect(following('07')).rejects.toMatchObject({
			status: 303,
			location: '/kb/activity?interaction_id=7'
		});
		stub.answers['GET /v1/activity'] = refused(404, 'not_found', 'Not found.');
		await expect(following('7')).rejects.toMatchObject({
			location: '/kb/activity?interaction_id=7'
		});
	});

	it('is no such page when it is no number, or one past 2^53 (no call has one)', async () => {
		await expect(following('seven')).rejects.toMatchObject({ status: 404 });
		await expect(following('9007199254740992')).rejects.toMatchObject({ status: 404 });
		await expect(following('-9007199254740992')).rejects.toMatchObject({ status: 404 });
		expect(stub.sent).toEqual([]);
	});
});

describe('how long the log is kept', () => {
	type Kept = { status: number; body: unknown };
	async function keeping(pairs: [string, string][]): Promise<Kept> {
		const result = (await list.actions.retention(
			event(formOf(pairs), {}, '', { sub: 'usr_me', role: 'admin' }) as never
		)) as { status?: number; data?: unknown } | undefined;
		return { status: result?.status ?? 200, body: result?.data ?? result };
	}
	const puts = () => stub.sent.filter((s) => s.method === 'PUT').map((s) => s.json);

	it('saves the days chosen, or the deployment’s number again, and says it', async () => {
		stub.answers['GET /traces/settings'] = ok(RETENTION);
		stub.answers['PUT /traces/settings'] = ok({
			retention_days: 30,
			deployment_days: 90,
			source: 'console'
		});
		expect(await keeping([['days', ' 3_0 ']])).toEqual({
			status: 200,
			body: {
				retention: { days: '30', deployment: false, console: true, deploymentDays: '90' },
				saved: true
			}
		});
		await keeping([
			['days', ''],
			['deployment', '1']
		]);
		expect(puts()).toEqual([{ retention_days: 30 }, { retention_days: null }]);
	});

	it('refuses days out of 1 to 3650 without asking the pipeline to change anything', async () => {
		stub.answers['GET /traces/settings'] = ok(RETENTION);
		for (const days of ['0', '3651', '30.0', ''])
			expect(await keeping([['days', days]])).toEqual({
				status: 400,
				body: {
					retention: { days: '90', deployment: true, console: false, deploymentDays: '90' },
					error: 'Give a number of days from 1 to 3650.'
				}
			});
		expect(puts()).toEqual([]);
	});

	it('says the pipeline’s refusal, an answer it cannot read, or that it does not answer', async () => {
		stub.answers['GET /traces/settings'] = ok(RETENTION);
		stub.answers['PUT /traces/settings'] = [{ status: 422, body: { detail: 'Too long.' } }];
		expect(await keeping([['days', '30']])).toMatchObject({
			status: 422,
			body: { error: 'Too long.' }
		});
		stub.answers['PUT /traces/settings'] = garbled();
		expect(await keeping([['days', '30']])).toMatchObject({
			status: 502,
			body: { error: 'The pipeline’s answer could not be read.' }
		});
		// Another 2xx was not saved either: a 502, with Python's sentence.
		stub.answers['PUT /traces/settings'] = ok({ retention_days: 30 }, 201);
		expect(await keeping([['days', '30']])).toMatchObject({
			status: 502,
			body: { error: 'The setting was not saved.' }
		});
		// No reason given: the sentence Python said.
		stub.answers['PUT /traces/settings'] = [{ status: 500, body: { other: 1 } }];
		expect(await keeping([['days', '30']])).toMatchObject({
			status: 500,
			body: { error: 'The setting was not saved.' }
		});
		delete stub.answers['PUT /traces/settings'];
		expect(await keeping([['days', '30']])).toMatchObject({
			status: 502,
			body: { error: 'The pipeline did not answer' }
		});
	});
});
