import { describe, expect, it, vi } from 'vitest';
import { keeping } from './forms.ts';

describe('keeping', () => {
	it('keeps what the form holds, and leaves reading the page again to Kit', async () => {
		const update = vi.fn(async () => {});
		const after = await keeping({} as never);
		await (after as (input: unknown) => Promise<void>)({ update });
		expect(update).toHaveBeenCalledTimes(1);
		expect(update).toHaveBeenCalledWith({ reset: false });
	});
});
