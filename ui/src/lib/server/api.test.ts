import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchOrExplain } from './api.ts';

afterEach(() => vi.unstubAllGlobals());

/** A `fetch` that answers after `headersMs`, and whose body comes `bodyMs` later. */
function slow(headersMs: number, bodyMs: number) {
	vi.stubGlobal('fetch', (_request: Request, init: RequestInit) => {
		const signal = init.signal!;
		return new Promise<Response>((resolve, reject) => {
			const fail = () => reject(signal.reason ?? new DOMException('aborted', 'AbortError'));
			signal.addEventListener('abort', fail);
			setTimeout(() => {
				const body = new ReadableStream<Uint8Array>({
					start(controller) {
						signal.addEventListener('abort', () => controller.error(signal.reason));
						setTimeout(() => {
							controller.enqueue(new TextEncoder().encode('the whole file'));
							controller.close();
						}, bodyMs);
					}
				});
				resolve(new Response(body));
			}, headersMs);
		});
	});
}

describe('fetchOrExplain', () => {
	it('answers 502 when the service does not begin to answer in time', async () => {
		slow(200, 0);
		const response = await fetchOrExplain('kb-api', 20)(new Request('http://kb-api.test/x'));
		expect(response.status).toBe(502);
		expect(await response.json()).toEqual({
			error: { code: 'unreachable', message: 'kb-api did not answer' }
		});
	});

	it('says a long change may still be under way when its wait runs out, and only then', async () => {
		const LATE = 'It may still be under way.';
		slow(200, 0);
		const late = await fetchOrExplain('The pipeline', 20, LATE)(new Request('http://p.test/x'));
		expect(await late.json()).toEqual({ error: { code: 'unreachable', message: LATE } });
		vi.stubGlobal('fetch', async () => {
			throw new TypeError('fetch failed');
		});
		const down = await fetchOrExplain('The pipeline', 20, LATE)(new Request('http://p.test/x'));
		expect(down.status).toBe(502);
		expect(await down.json()).toEqual({
			error: { code: 'unreachable', message: 'The pipeline did not answer' }
		});
	});

	it('says so too when Node’s fetch gives up waiting first, or the service says its wait ran out', async () => {
		const LATE = 'It may still be under way.';
		const nodeGaveUp = () =>
			vi.stubGlobal('fetch', async () => {
				throw new TypeError('fetch failed', { cause: { code: 'UND_ERR_HEADERS_TIMEOUT' } });
			});
		nodeGaveUp();
		const late = await fetchOrExplain('The pipeline', 60_000, LATE)(new Request('http://p.test/x'));
		expect(late.status).toBe(502);
		expect(await late.json()).toEqual({ error: { code: 'unreachable', message: LATE } });
		const plain = await fetchOrExplain('kb-api', 60_000)(new Request('http://k.test/x'));
		expect(await plain.json()).toEqual({
			error: { code: 'unreachable', message: 'kb-api did not answer' }
		});
		vi.stubGlobal('fetch', async () => {
			throw new TypeError('fetch failed', { cause: { code: 'UND_ERR_SOCKET' } });
		});
		const cut = await fetchOrExplain('The pipeline', 60_000, LATE)(new Request('http://p.test/x'));
		expect(await cut.json()).toEqual({
			error: { code: 'unreachable', message: 'The pipeline did not answer' }
		});
		const answering = (status: number) =>
			vi.stubGlobal('fetch', async () => Response.json({ detail: 'Qdrant was slow.' }, { status }));
		answering(504);
		const slow = await fetchOrExplain('The pipeline', 60_000, LATE)(new Request('http://p.test/x'));
		expect(slow.status).toBe(502);
		expect(await slow.json()).toEqual({ error: { code: 'unreachable', message: LATE } });
		const asIs = await fetchOrExplain('The pipeline', 60_000)(new Request('http://p.test/x'));
		expect(asIs.status).toBe(504);
		expect(await asIs.json()).toEqual({ detail: 'Qdrant was slow.' });
		for (const status of [503, 507]) {
			answering(status);
			const refused = await fetchOrExplain(
				'The pipeline',
				60_000,
				LATE
			)(new Request('http://p.test/x'));
			expect(refused.status).toBe(status);
		}
	});

	it('lets a body take longer than that, once the answer has begun', async () => {
		slow(5, 80);
		const response = await fetchOrExplain('kb-api', 30)(new Request('http://kb-api.test/x'));
		expect(response.status).toBe(200);
		expect(await response.text()).toBe('the whole file');
	});
});
