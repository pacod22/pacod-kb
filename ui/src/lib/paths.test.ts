import { describe, expect, it } from 'vitest';
import { at, BASE, HOME, nextPath } from './paths.ts';

describe('the base path', () => {
	it('is /kb, in front of every path of the UI', () => {
		expect(BASE).toBe('/kb');
		expect(at('/')).toBe('/kb/');
		expect(HOME).toBe('/kb/');
		expect(at('/spaces')).toBe('/kb/spaces');
	});
});

describe('where to come back to after signing in', () => {
	it('keeps a path of the UI, with its query and fragment', () => {
		expect(nextPath('/kb')).toBe('/kb');
		expect(nextPath('/kb/')).toBe('/kb/');
		expect(nextPath('/kb/spaces/abc?view=board#top')).toBe('/kb/spaces/abc?view=board#top');
	});

	it('sends anything else home', () => {
		for (const raw of [
			null,
			'',
			'kb/spaces',
			'//evil.test/kb',
			'/\\evil.test',
			'https://evil.test/kb',
			'/kbx',
			'/',
			'/other',
			'/kb/\u0000x',
			'/kb/../other'
		]) {
			expect(nextPath(raw), String(raw)).toBe('/kb/');
		}
	});
});
