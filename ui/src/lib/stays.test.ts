import type { ActionResult, SubmitFunction } from '$app/forms';
import { get } from 'svelte/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LOOK_FIRST } from './forms.ts';
import { stays, unanswered } from './stays.ts';

type Input = Parameters<SubmitFunction>[0];
type Answer = Parameters<Exclude<Awaited<ReturnType<SubmitFunction>>, void>>[0];

const input = (): Input => ({
	action: new URL('http://kb.test/kb/spaces?/rename'),
	formData: new FormData(),
	formElement: {} as HTMLFormElement,
	controller: new AbortController(),
	submitter: null,
	cancel: vi.fn()
});

/** Sends the form through `stays(own)` and answers it with `result`, as Kit's enhance does. */
async function sent(result: ActionResult, own?: SubmitFunction) {
	const given = input();
	const update = vi.fn(async () => undefined);
	const answer = await stays(own)(given);
	if (answer) await answer({ ...given, result, update } as Answer);
	return { given, update };
}

const location = '/kb/spaces';
const DONE: ActionResult = { type: 'success', status: 200, location, data: { done: true } };
const REFUSED: ActionResult = { type: 'failure', status: 422, location, data: { message: 'No.' } };
const AWAY: ActionResult = { type: 'redirect', status: 303, location: '/kb/spaces' };
/** Kit's error is the page's `App.Error` only when the server's answer was read. */
const error = (status: number | undefined, error: unknown) =>
	({ type: 'error', status, error }) as ActionResult;
const DROPPED = error(undefined, new TypeError('Failed to fetch'));

beforeEach(() => {
	unanswered.set(null);
});

describe('stays, without a function of the form’s own', () => {
	it('leaves every answer but an error to Kit’s update', async () => {
		for (const result of [DONE, REFUSED, AWAY]) {
			const { update } = await sent(result);
			expect(update).toHaveBeenCalledOnce();
			expect(get(unanswered)).toBeNull();
		}
	});

	it('keeps the page when no answer came, and says so', async () => {
		const { update } = await sent(DROPPED);
		expect(update).not.toHaveBeenCalled();
		expect(get(unanswered)?.said).toBe(`No answer came. ${LOOK_FIRST}`);
	});

	it('says the server’s sentence, or its status for Kit’s own', async () => {
		await sent(error(503, { message: 'kb-api is not answering.' }));
		expect(get(unanswered)?.said).toBe(`kb-api is not answering. ${LOOK_FIRST}`);
		await sent(error(500, { message: 'Internal Error' }));
		expect(get(unanswered)?.said).toBe(`The server failed (500). ${LOOK_FIRST}`);
	});

	it('says it anew for each request that got no answer', async () => {
		await sent(DROPPED);
		const first = get(unanswered);
		await sent(DROPPED);
		expect(get(unanswered)).toEqual(first);
		expect(get(unanswered)).not.toBe(first);
	});

	it('forgets what it said at the next answer', async () => {
		await sent(DROPPED);
		await sent(REFUSED);
		expect(get(unanswered)).toBeNull();
	});
});

describe('stays, with a function of the form’s own', () => {
	it('runs it first, with what Kit gave', async () => {
		const own = vi.fn<SubmitFunction>(() => undefined);
		const { given } = await sent(DONE, own);
		expect(own).toHaveBeenCalledExactlyOnceWith(given);
	});

	it('lets it cancel the request', async () => {
		const own: SubmitFunction = ({ cancel }) => cancel();
		const { given } = await sent(DONE, own);
		expect(given.cancel).toHaveBeenCalledOnce();
	});

	it('gives its answer every result, with Kit’s update for all but an error', async () => {
		for (const result of [DONE, REFUSED, AWAY]) {
			const seen: Answer[] = [];
			const own: SubmitFunction = () => async (answer) => {
				seen.push(answer);
				await answer.update({ reset: false });
			};
			const { update } = await sent(result, own);
			expect(seen.map((a) => a.result)).toEqual([result]);
			expect(seen[0].update).toBe(update);
			expect(update).toHaveBeenCalledExactlyOnceWith({ reset: false });
		}
	});

	it('gives it an update that does nothing for an error, so that what it does after still runs', async () => {
		const after = vi.fn();
		const own: SubmitFunction = () => async (answer) => {
			expect(answer.result).toBe(DROPPED);
			await answer.update();
			after();
		};
		const { update } = await sent(DROPPED, own);
		expect(update).not.toHaveBeenCalled();
		expect(after).toHaveBeenCalledOnce();
		expect(get(unanswered)?.said).toBe(`No answer came. ${LOOK_FIRST}`);
	});

	it('leaves a form whose function gives no answer to Kit’s update, but for an error', async () => {
		const own: SubmitFunction = () => undefined;
		expect((await sent(DONE, own)).update).toHaveBeenCalledOnce();
		expect((await sent(DROPPED, own)).update).not.toHaveBeenCalled();
	});
});

describe('the enhanced forms', () => {
	const files: Record<string, string> = import.meta.glob('/src/**/*.svelte', {
		query: '?raw',
		import: 'default',
		eager: true
	});
	/** The Agent editor's forms and the Test tab's Run keep their page themselves. */
	const OWN = [
		'/src/lib/components/agents/Editor.svelte',
		'/src/lib/components/agents/TestPane.svelte',
		'/src/lib/components/agents/VersionsPane.svelte'
	];
	const enhanced = (text: string) => text.split('use:enhance').slice(1);

	it('are each sent through stays, but those that keep their page themselves', () => {
		const forms = Object.entries(files).filter(([file]) => !OWN.includes(file));
		const count = forms.reduce((n, [, text]) => n + enhanced(text).length, 0);
		expect(count).toBeGreaterThan(70);
		const bare = forms
			.filter(([, text]) => enhanced(text).some((after) => !/^=\{\s*stays\(/.test(after)))
			.map(([file]) => file);
		expect(bare).toEqual([]);
	});

	it('leave out only forms that are there', () => {
		for (const file of OWN) expect(enhanced(files[file] ?? '').length).toBeGreaterThan(0);
	});

	it('never apply an answer themselves, but the editor’s', () => {
		// Nor do the helpers they are sent with (`startsJob` once did).
		const helpers: Record<string, string> = import.meta.glob(
			['/src/**/*.ts', '!/src/**/*.test.ts'],
			{
				query: '?raw',
				import: 'default',
				eager: true
			}
		);
		expect(Object.keys(helpers)).toContain('/src/lib/pipeline/started.ts');
		const applying = Object.entries({ ...files, ...helpers })
			.filter(([, text]) => /\bapplyAction\b/.test(text))
			.map(([file]) => file);
		expect(applying).toEqual(['/src/lib/components/agents/Editor.svelte']);
	});
});
