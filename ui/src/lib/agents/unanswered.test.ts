// The editor's change that got no answer of its own (editor.ts `unanswered`), said in its banner.
import { describe, expect, it } from 'vitest';
import { NOT_READ_AGAIN, READ_AGAIN, unanswered } from './editor.ts';

describe('unanswered', () => {
	const view = { step: 'agent', tab: 'versions' };
	const HERE = '/kb/agents/reader?tab=versions';

	it('is a refusal for the banner, said after what came, the page read again or not', () => {
		expect(unanswered({ error: { message: 'Internal Error' } }, view, true, HERE)).toEqual({
			type: 'failure',
			status: 502,
			location: '/kb/agents/reader?tab=versions',
			data: {
				tone: 'bad',
				message: `No answer came. ${READ_AGAIN}`,
				refused: [],
				view: { step: 'agent', tab: 'versions' }
			}
		});
		expect(unanswered({ error: undefined }, view, false, HERE).data.message).toBe(
			`No answer came. ${NOT_READ_AGAIN}`
		);
	});

	it('keeps the view shown as it was, not the object itself', () => {
		const shown = { step: 's', tab: 'step', extra: 1 };
		const { data } = unanswered({}, shown, true, HERE);
		expect(data.view).toEqual({ step: 's', tab: 'step' });
		expect(data.view).not.toBe(shown);
	});

	it('says the server’s failure with its status, an error status alone kept', () => {
		const refused = unanswered(
			{ status: 403, error: { message: 'You may not do this.' } },
			view,
			true,
			HERE
		);
		expect(refused.status).toBe(403);
		expect(refused.data.message).toBe(`You may not do this. ${READ_AGAIN}`);
		expect(
			unanswered({ status: 500, error: { message: 'Internal Error' } }, view, false, HERE).data
				.message
		).toBe(`The server failed (500). ${NOT_READ_AGAIN}`);
		for (const [status, kept] of [
			[400, 400],
			[599, 599],
			[399, 502],
			[600, 502],
			[200, 502],
			[0, 502]
		])
			expect(unanswered({ status, error: null }, view, true, HERE).status).toBe(kept);
	});
});
