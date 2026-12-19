import { describe, expect, it, vi } from 'vitest';
import {
	actionHere,
	keeping,
	LOOK_FIRST,
	mayHaveActed,
	unansweredSaid,
	whatCame
} from './forms.ts';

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

describe('whatCame', () => {
	it('is no answer when none of the server’s came (no status), whatever the error says', () => {
		expect(whatCame(undefined, { message: 'Internal Error' })).toBe('No answer came.');
		expect(whatCame(undefined, { message: 'Bad Gateway' })).toBe('No answer came.');
		expect(whatCame(undefined, undefined)).toBe('No answer came.');
	});

	it('is the server’s sentence when it failed with one (the gate’s refusal), trimmed', () => {
		expect(whatCame(403, { message: 'You may not do this.' })).toBe('You may not do this.');
		expect(whatCame(503, { message: '  kb-api cannot be reached.\n' })).toBe(
			'kb-api cannot be reached.'
		);
	});

	it('says the server failed, with its status, where its sentence says nothing', () => {
		for (const error of [
			{ message: 'Internal Error' },
			{ message: ' Internal Error ' },
			{ message: '' },
			{ message: '  ' },
			{ message: 7 },
			{ message: null },
			{},
			null,
			undefined,
			'Internal Error',
			['x']
		])
			expect(whatCame(500, error)).toBe('The server failed (500).');
		expect(whatCame(502, { message: 'internal error' })).toBe('internal error');
	});
});

describe('mayHaveActed', () => {
	it('is so when no answer came, or after Kit’s own unexpected failure (500)', () => {
		expect(mayHaveActed(undefined)).toBe(true);
		expect(mayHaveActed(500)).toBe(true);
	});

	it('is not after a refusal before any call: the gate’s, Kit’s checks, a form not read', () => {
		for (const status of [400, 403, 404, 405, 413, 499, 501, 502, 503, 504, 599, 0, 200])
			expect(mayHaveActed(status)).toBe(false);
	});
});

describe('unansweredSaid', () => {
	it('says what came, then to look first, whatever the status', () => {
		// Whether it was done cannot be told: kb-api's refusals are thrown after their call.
		expect(unansweredSaid(undefined, undefined)).toBe(`No answer came. ${LOOK_FIRST}`);
		expect(unansweredSaid(403, { message: 'Admins only.' })).toBe(`Admins only. ${LOOK_FIRST}`);
		expect(unansweredSaid(500, { message: 'Internal Error' })).toBe(
			`The server failed (500). ${LOOK_FIRST}`
		);
		expect(LOOK_FIRST).toMatch(/^Look before you send it again: .+ The page is as you left it\.$/);
	});
});
