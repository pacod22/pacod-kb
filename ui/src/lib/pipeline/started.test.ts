// A form that starts a maintenance job, as SvelteKit's enhance runs it: asked first or not, its
// button spinning while it is on its way, and the outcome kept in the page's state; and a form of
// the same page that starts none, whose answer takes the place of the last job's.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ActionResult } from '$app/forms';
import { answers, startsJob, type Running } from './started.ts';

afterEach(() => vi.unstubAllGlobals());

/** What enhance gives the submit function, and the function it gets back given the answer. */
async function submitted(running: Running, answer: ActionResult, question?: string) {
	const applied: ActionResult[] = [];
	const cancel = vi.fn();
	const after = startsJob(running, 'regenerate', question)({ cancel } as never);
	const busy = running.busy;
	if (typeof after === 'function')
		await after({
			result: answer,
			update: async () => {
				applied.push(answer);
			}
		} as never);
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

	it('leaves an error or a redirect to SvelteKit’s update, and what it showed as it was', async () => {
		for (const answer of [
			{ type: 'redirect', status: 303, location: '/kb/login' },
			{ type: 'error', error: { message: 'Internal Error' } }
		] as ActionResult[]) {
			const running: Running = { busy: null, started: { which: 'scan', job: 'j0' } };
			const done = await submitted(running, answer);
			expect(done.applied).toEqual([answer]);
			expect(running).toEqual({ busy: null, started: { which: 'scan', job: 'j0' } });
		}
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

describe('a form of the same page that starts no job', () => {
	async function answered(running: Running, question?: string) {
		const cancel = vi.fn();
		const update = vi.fn(async () => {});
		const after = answers(running, question)({ cancel } as never);
		if (typeof after === 'function')
			await after({ result: { type: 'failure', status: 409, location }, update } as never);
		return { cancelled: cancel.mock.calls.length > 0, updated: update.mock.calls.length };
	}

	it('takes the place of what the last job said, and is applied as SvelteKit applies it', async () => {
		const confirm = vi.fn();
		vi.stubGlobal('confirm', confirm);
		const running: Running = { busy: null, started: { which: 'convert', message: 'busy' } };
		expect(await answered(running)).toEqual({ cancelled: false, updated: 1 });
		expect(running.started).toBeNull();
		expect(confirm).not.toHaveBeenCalled();
	});

	it('asks first, and sends nothing (nor forgets the job) unless the person agrees', async () => {
		const asked: string[] = [];
		vi.stubGlobal('confirm', (question: string) => asked.push(question) < 0);
		const running: Running = { busy: null, started: { which: 'convert', job: 'j1' } };
		expect(await answered(running, 'Delete it?')).toEqual({ cancelled: true, updated: 0 });
		expect(asked).toEqual(['Delete it?']);
		expect(running.started).toEqual({ which: 'convert', job: 'j1' });
		vi.stubGlobal('confirm', () => true);
		expect(await answered(running, 'Delete it?')).toEqual({ cancelled: false, updated: 1 });
		expect(running.started).toBeNull();
	});
});
