import { describe, expect, it } from 'vitest';
import { identityState } from './health.ts';

describe('/kb/healthz’s identity', () => {
	it('is the Python UI’s: off, ready or stale', () => {
		expect(identityState(false, 'fresh')).toBe('off');
		expect(identityState(true, 'fresh')).toBe('ready');
		expect(identityState(true, 'stale')).toBe('stale');
		expect(identityState(true, 'off')).toBe('off');
		expect(identityState(true, null)).toBe('stale');
	});
});
