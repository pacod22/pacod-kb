// A form that starts a maintenance job, as SvelteKit's enhance runs it: asked first or not, its
// button spinning while it is on its way, and the outcome kept in the page's state.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ActionResult } from '$app/forms';
import { startsJob, type Running } from './started.ts';

afterEach(() => vi.unstubAllGlobals());

/** What enhance gives the submit function, and the function it gets back given the answer. */
async function submitted(running: Running, answer: ActionResult, question?: string) {
	const applied: ActionResult[] = [];
	const cancel = vi.fn();
	const after = startsJob(
		running,
		'regenerate',
		async (result) => {
			applied.push(result);
		},
		question
	)({ cancel } as never);
	const busy = running.busy;
	if (typeof after === 'function') await after({ result: answer } as never);
	return { applied, cancelled: cancel.mock.calls.length > 0, busy };
}

const idle = (): Running => ({ busy: null, started: null });

// Where Kit 3 says a success or a failure came from (the action's address, `?/` left out).
const location = '/kb/pipeline/projects/alpha/view';

describe('a form that starts a job', () => {
	it('spins while it is on its way, then keeps the job it started', async () => {
		const running = idle();
		const done = await submitted(running, {
			type: 'success',
			status: 200,
			location,
			data: { which: 'regenerate', job: 'j1' }
		});
		expect(done.busy).toBe('regenerate');
		expect(running).toEqual({ busy: null, started: { which: 'regenerate', job: 'j1' } });
		expect(done.applied).toEqual([]);
	});

	it('keeps why the job was not started, or says it was refused when nothing says why', async () => {
		const running = idle();
		await submitted(running, {
			type: 'failure',
			status: 409,
			location,
			data: { which: 'regenerate', message: 'busy' }
		});
		expect(running.started).toEqual({ which: 'regenerate', message: 'busy' });
		await submitted(running, { type: 'failure', status: 500, location });
		expect(running.started).toEqual({ which: 'regenerate', message: 'It was refused.' });
	});

	it('leaves an error or a redirect to SvelteKit, and what it showed as it was', async () => {
		const running: Running = { busy: null, started: { which: 'scan', job: 'j0' } };
		const redirect: ActionResult = { type: 'redirect', status: 303, location: '/kb/login' };
		const done = await submitted(running, redirect);
		expect(done.applied).toEqual([redirect]);
		expect(running).toEqual({ busy: null, started: { which: 'scan', job: 'j0' } });
	});

	it('sends nothing when the person does not agree to what it asks', async () => {
		vi.stubGlobal('confirm', () => false);
		const running = idle();
		const done = await submitted(running, { type: 'success', status: 200, location }, 'Sure?');
		expect(done.cancelled).toBe(true);
		expect(running).toEqual({ busy: null, started: null });
	});

	it('is sent when the person agrees', async () => {
		const asked: string[] = [];
		vi.stubGlobal('confirm', (question: string) => asked.push(question) > 0);
		const done = await submitted(idle(), { type: 'success', status: 200, location }, 'Sure?');
		expect(asked).toEqual(['Sure?']);
		expect(done).toMatchObject({ cancelled: false, busy: 'regenerate' });
	});
});
