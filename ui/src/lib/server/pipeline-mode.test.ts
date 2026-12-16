import { describe, expect, it } from 'vitest';
import { pipelineApi } from './api.ts';
import { modeCache } from './pipeline-mode.ts';

/** The pipeline, answering `answer` to each /health; how often it was asked. */
function pipeline(answer: () => Response) {
	let asked = 0;
	const api = pipelineApi('http://pipeline.test', 'key', null);
	const real = globalThis.fetch;
	globalThis.fetch = (async () => {
		asked += 1;
		return answer();
	}) as typeof fetch;
	return { api, asked: () => asked, restore: () => (globalThis.fetch = real) };
}

describe('the Qdrant mode, for the sidebar', () => {
	it('is the pipeline’s /health mode, kept a minute', async () => {
		const p = pipeline(() => Response.json({ status: 'ok', mode: 'server' }));
		try {
			const mode = modeCache();
			expect(await mode(p.api, 0)).toBe(true);
			expect(await mode(p.api, 59_000)).toBe(true);
			expect(p.asked()).toBe(1);
			expect(await mode(p.api, 61_000)).toBe(true);
			expect(p.asked()).toBe(2);
		} finally {
			p.restore();
		}
	});

	it('is embedded while the pipeline does not answer, asked again after 15 s', async () => {
		const p = pipeline(() => {
			throw new TypeError('fetch failed');
		});
		try {
			const mode = modeCache();
			expect(await mode(p.api, 0)).toBe(false);
			expect(await mode(p.api, 14_000)).toBe(false);
			expect(p.asked()).toBe(1);
			await mode(p.api, 16_000);
			expect(p.asked()).toBe(2);
		} finally {
			p.restore();
		}
	});

	it('is embedded when the pipeline says so', async () => {
		const p = pipeline(() => Response.json({ status: 'ok', mode: 'embedded' }));
		try {
			expect(await modeCache()(p.api, 0)).toBe(false);
		} finally {
			p.restore();
		}
	});
});
