import { describe, expect, it, vi } from 'vitest';
import { canReadAgain, identityState } from './health.ts';

describe('/kb/healthz’s identity', () => {
	it('is the Python UI’s: off, ready or stale', () => {
		expect(identityState(false, 'fresh')).toBe('off');
		expect(identityState(true, 'fresh')).toBe('ready');
		expect(identityState(true, 'stale')).toBe('stale');
		expect(identityState(true, 'off')).toBe('off');
		expect(identityState(true, null)).toBe('stale');
	});
});

describe('canReadAgain', () => {
	const answering =
		(status: number, body: string): typeof fetch =>
		async () =>
			new Response(body, { status, headers: { 'content-type': 'application/json' } });

	it('is so when /kb/healthz answers and who may do what can be decided', async () => {
		expect(await canReadAgain(answering(200, '{"status":"ok","identity":"ready"}'), '/h')).toBe(
			true
		);
		expect(await canReadAgain(answering(200, '{"status":"ok","identity":"off"}'), '/h')).toBe(true);
	});

	it('is not when it cannot be decided, or the answer says nothing', async () => {
		for (const body of [
			'{"status":"ok","identity":"stale"}',
			'{"status":"ok"}',
			'{"identity":null}',
			'{"identity":"Ready"}',
			'null',
			'"ready"',
			'["ready"]',
			'7',
			'not json',
			''
		])
			expect(await canReadAgain(answering(200, body), '/h')).toBe(false);
	});

	it('is not when /kb/healthz answers no success, or nothing', async () => {
		for (const status of [204, 301, 404, 500, 502, 503])
			expect(
				await canReadAgain(answering(status, status === 204 ? '' : '{"identity":"ready"}'), '/h')
			).toBe(false);
		const dropped: typeof fetch = () => Promise.reject(new TypeError('Failed to fetch'));
		expect(await canReadAgain(dropped, '/h')).toBe(false);
	});

	it('asks without following a redirect, and stops waiting after its time', async () => {
		const fetcher = vi.fn<typeof fetch>(
			(_url, init) =>
				new Promise((_resolve, reject) =>
					init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
				)
		);
		expect(await canReadAgain(fetcher, '/kb/healthz', 20)).toBe(false);
		const [url, init] = fetcher.mock.calls[0];
		expect(url).toBe('/kb/healthz');
		expect(init).toMatchObject({
			headers: { accept: 'application/json' },
			cache: 'no-store',
			redirect: 'manual'
		});
	});
});
