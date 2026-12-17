import { describe, expect, it } from 'vitest';
import { doneText, withDone } from './done.ts';
import { isId } from './ids.ts';

describe('done', () => {
	it('says what the change did, and nothing for an unknown key', () => {
		expect(doneText(new URL('http://kb/kb/spaces?done=renamed'))).toBe('Renamed.');
		expect(doneText(new URL('http://kb/kb/spaces?done=toString'))).toBeNull();
		expect(doneText(new URL('http://kb/kb/spaces?done=<b>'))).toBeNull();
		expect(doneText(new URL('http://kb/kb/spaces'))).toBeNull();
	});

	it('puts the key after the path', () => {
		expect(withDone('/kb/spaces', 'renamed')).toBe('/kb/spaces?done=renamed');
		expect(withDone('/kb/spaces?x=1', 'renamed')).toBe('/kb/spaces?x=1&done=renamed');
		expect(withDone('/kb/spaces', '')).toBe('/kb/spaces');
	});
});

describe('isId', () => {
	it('is kb-api’s ids alone', () => {
		expect(isId('spc_abc123')).toBe(true);
		expect(isId('std_supplier_2')).toBe(true);
		for (const word of [
			'review',
			'explore',
			'types',
			'add-organisation',
			'SPC_a',
			'spc_',
			'spc_a/b'
		])
			expect(isId(word)).toBe(false);
	});
});
