// The top bar's cache (web/app.py's sidebar cache): kept for everyone a while, forgotten on a
// change, a pipeline that does not answer in time counted as nothing.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pipelineApi } from './api.ts';
import { barCache } from './project-bar.ts';

const pipeline = pipelineApi('http://pipeline.test', 'the-key', 'usr_me');

/** What the pipeline answers, by path: a body, or nothing until the caller gives up. */
let answers: Record<string, unknown>;
let asked: string[];
/** Answers held back until released, by path. */
let held: Map<string, () => void>;
/** The requests not answered yet, held as a real fetch holds them while it waits: nothing else
 * does, and once collected their signal could no longer end the wait. */
let waiting: Request[];
/** The status of every answer given. */
let status: number;

beforeEach(() => {
	answers = {};
	asked = [];
	held = new Map();
	waiting = [];
	status = 200;
	vi.stubGlobal('fetch', async (input: Request, init?: RequestInit) => {
		const request = new Request(input, init);
		const path = new URL(request.url).pathname;
		asked.push(path);
		const answer = answers[path];
		if (answer === 'silent') {
			waiting.push(request);
			return new Promise<Response>((_, reject) =>
				request.signal.addEventListener('abort', () => reject(request.signal.reason))
			);
		}
		if (answer === 'held') {
			await new Promise<void>((resolve) => held.set(path, resolve));
			return Response.json({ active_project: 'old' });
		}
		return Response.json(answer ?? {}, { status: answer === undefined ? 404 : status });
	});
});
afterEach(() => vi.unstubAllGlobals());

describe('the top bar’s project', () => {
	it('asks the settings and the projects together, once a while for everyone', async () => {
		answers['/settings'] = { active_project: 'beta' };
		answers['/projects'] = { projects: [{ slug: 'beta', name: 'Beta' }] };
		const bar = barCache(5_000);
		expect(await bar(pipeline, 1_000)).toEqual({
			active: 'beta',
			projects: [{ slug: 'beta', name: 'Beta' }]
		});
		expect(asked.sort()).toEqual(['/projects', '/settings']);
		await bar(pipeline, 5_999);
		expect(asked.length).toBe(2);
		await bar(pipeline, 6_000);
		expect(asked.length).toBe(4);
	});

	it('takes only a 200 as an answer, as the Python UI did', async () => {
		answers['/settings'] = { active_project: 'beta' };
		answers['/projects'] = { projects: [{ slug: 'beta', name: 'Beta' }] };
		status = 201;
		expect(await barCache()(pipeline, 0)).toEqual({ active: '', projects: [] });
	});

	it('is asked again once forgotten', async () => {
		const bar = barCache(5_000);
		await bar(pipeline, 0);
		bar.forget();
		await bar(pipeline, 1);
		expect(asked.length).toBe(4);
	});

	it('counts a pipeline that does not answer in time as nothing, and keeps that a while', async () => {
		answers['/settings'] = 'silent';
		answers['/projects'] = { projects: [{ slug: 'beta', name: 'Beta' }] };
		const bar = barCache(5_000, 30);
		const started = Date.now();
		expect(await bar(pipeline, 0)).toEqual({
			active: '',
			projects: [{ slug: 'beta', name: 'Beta' }]
		});
		expect(Date.now() - started).toBeLessThan(1_000);
		await bar(pipeline, 10);
		expect(asked.length).toBe(2);
	});

	it('does not keep what was read before a change, though its own page shows it', async () => {
		answers['/settings'] = 'held';
		answers['/projects'] = { projects: [] };
		const bar = barCache(5_000);
		const before = bar(pipeline, 0);
		await vi.waitFor(() => expect(held.has('/settings')).toBe(true));
		bar.forget(); // A switch was sent meanwhile.
		held.get('/settings')!();
		expect((await before).active).toBe('old');
		answers['/settings'] = { active_project: 'new' };
		expect((await bar(pipeline, 1)).active).toBe('new');
	});
});
