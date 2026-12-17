// The publication form's preview, asked for again as the form changes (#lib/levels/previewing.ts):
// once the changes stop, the answer to the last ask, and nothing a refusal or a lost answer says.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Contents } from '#lib/api/levels.ts';
import { Previewing, type Preview } from './previewing.ts';

const seen = (all: number): Contents => ({
	entries: all,
	documents: 0,
	waiting: 0,
	types: [],
	some: [],
	all
});

/** A send whose answers the test gives, one ask at a time. */
function sender() {
	const asks: { body: FormData; signal: AbortSignal; answer: (r: Response) => void }[] = [];
	const send = (url: string, init: RequestInit) =>
		new Promise<Response>((answer, fail) => {
			const signal = init.signal!;
			signal.addEventListener('abort', () => fail(new DOMException('aborted', 'AbortError')));
			asks.push({ body: init.body as FormData, signal, answer });
			expect([url, init.method]).toEqual(['/kb/spaces/spc_org/published/preview', 'POST']);
		});
	return { asks, send };
}

const form = (part: string) => {
	const f = new FormData();
	f.set('part', part);
	return f;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Previewing', () => {
	it('asks once the changes stop, with the form as it is then', async () => {
		const { asks, send } = sender();
		const shown: Preview = { seen: seen(1) };
		const previewing = new Previewing(shown, '/kb/spaces/spc_org/published/preview', send);
		let now = 'some';
		previewing.soon(() => form(now));
		await vi.advanceTimersByTimeAsync(150);
		now = 'whole';
		previewing.soon(() => form(now));
		await vi.advanceTimersByTimeAsync(199);
		expect(asks).toEqual([]);
		await vi.advanceTimersByTimeAsync(1);
		expect(asks.map((a) => a.body.get('part'))).toEqual(['whole']);
		asks[0].answer(Response.json({ seen: seen(5) }));
		await vi.runAllTimersAsync();
		expect(shown.seen).toEqual(seen(5));
	});

	it('shows only the answer to the last ask, and gives up the one before', async () => {
		const { asks, send } = sender();
		const shown: Preview = { seen: seen(1) };
		const previewing = new Previewing(shown, '/kb/spaces/spc_org/published/preview', send);
		void previewing.ask(form('a'));
		void previewing.ask(form('b'));
		expect(asks.map((a) => a.signal.aborted)).toEqual([true, false]);
		asks[0].answer(Response.json({ seen: seen(2) }));
		await vi.runAllTimersAsync();
		expect(shown.seen).toEqual(seen(1));
		asks[1].answer(Response.json({ seen: null }));
		await vi.runAllTimersAsync();
		expect(shown.seen).toBeNull();
	});

	it('shows no answer but the last, even from a send that is not given up', async () => {
		const answers: ((r: Response) => void)[] = [];
		const shown: Preview = { seen: seen(1) };
		const previewing = new Previewing(
			shown,
			'/kb/spaces/spc_org/published/preview',
			() => new Promise<Response>((answer) => answers.push(answer))
		);
		void previewing.ask(form('a'));
		void previewing.ask(form('b'));
		answers[1](Response.json({ seen: seen(3) }));
		await vi.runAllTimersAsync();
		answers[0](Response.json({ seen: seen(2) }));
		await vi.runAllTimersAsync();
		expect(shown.seen).toEqual(seen(3));
	});

	it('keeps what is shown when the answer is a refusal, or none comes', async () => {
		const shown: Preview = { seen: seen(1) };
		const refusing = new Previewing(shown, '/kb/spaces/spc_org/published/preview', async () =>
			Response.json({ message: 'No.' }, { status: 403 })
		);
		await refusing.ask(form('a'));
		const lost = new Previewing(shown, '/kb/spaces/spc_org/published/preview', async () => {
			throw new TypeError('fetch failed');
		});
		await lost.ask(form('a'));
		expect(shown.seen).toEqual(seen(1));
	});

	it('when the form goes, asks nothing more and gives up what is on its way', async () => {
		const { asks, send } = sender();
		const shown: Preview = { seen: seen(1) };
		const previewing = new Previewing(shown, '/kb/spaces/spc_org/published/preview', send);
		void previewing.ask(form('a'));
		previewing.soon(() => form('b'));
		previewing.stop();
		await vi.runAllTimersAsync();
		expect(asks.map((a) => [a.body.get('part'), a.signal.aborted])).toEqual([['a', true]]);
	});
});
