import { describe, expect, it, vi } from 'vitest';
import { actionHere, keeping } from './forms.ts';

describe('actionHere', () => {
	const at = (address: string) => new URL(address, 'http://kb.test');

	it('is the page’s action alone when the address holds no query', () => {
		expect(actionHere(at('/kb/activity'), 'retention')).toBe('?/retention');
		expect(actionHere(at('/kb/activity?'), 'retention')).toBe('?/retention');
	});

	it('keeps the address’s query before the action, every value in its order', () => {
		expect(actionHere(at('/kb/activity?status=ok&offset=50'), 'retention')).toBe(
			'?status=ok&offset=50&/retention'
		);
		expect(actionHere(at('/kb/broker?q=a+b&kind=&q=%26%3D%23'), 'test')).toBe(
			'?q=a+b&kind=&q=%26%3D%23&/test'
		);
	});

	it('posts to an address Kit reads as the action named, and lands on the page’s query', () => {
		for (const address of ['/kb/broker?q=a%20b&kind=x', '/kb/activity?/save&status=ok&/x=1']) {
			const page = at(address);
			const posted = new URL(actionHere(page, 'config'), page);
			const keys = [...posted.searchParams.keys()];
			// Kit's action is the first key that starts with `/`, and its location the rest.
			expect(keys.find((k) => k.startsWith('/'))).toBe('/config');
			posted.searchParams.delete('/config');
			const shown = [...page.searchParams].filter(([k]) => !k.startsWith('/'));
			expect([...posted.searchParams]).toEqual(shown);
			expect(posted.pathname).toBe(page.pathname);
		}
	});
});

describe('keeping', () => {
	it('keeps what the form holds, and leaves reading the page again to Kit', async () => {
		const update = vi.fn(async () => {});
		const after = await keeping({} as never);
		await (after as (input: unknown) => Promise<void>)({ update });
		expect(update).toHaveBeenCalledTimes(1);
		expect(update).toHaveBeenCalledWith({ reset: false });
	});
});
