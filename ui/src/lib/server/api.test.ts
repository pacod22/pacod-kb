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

	it('lets a body take longer than that, once the answer has begun', async () => {
		slow(5, 80);
		const response = await fetchOrExplain('kb-api', 30)(new Request('http://kb-api.test/x'));
		expect(response.status).toBe(200);
		expect(await response.text()).toBe('the whole file');
	});
});
