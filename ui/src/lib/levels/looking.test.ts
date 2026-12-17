// An import's form sent as it changes: the look before is given up, an import never is, and no
// look starts while one is on its way.
import { expect, it, vi } from 'vitest';
import { Looking, type Going } from './looking.ts';

type Callback = (opts: { update: (o: object) => Promise<void> }) => Promise<void>;

function send(looking: Looking, what = '') {
	const controller = new AbortController();
	const cancel = vi.fn();
	const formData = new FormData();
	if (what) formData.set('do', what);
	const callback = looking.submit({ controller, cancel, formData } as never) as Callback | void;
	return { controller, cancel, callback };
}

it('a look gives up the one before; its answer comes back as it was', async () => {
	const going: Going = { sending: false, importing: false };
	const looking = new Looking(going);
	const first = send(looking);
	const second = send(looking);
	expect([first.controller.signal.aborted, second.controller.signal.aborted]).toEqual([
		true,
		false
	]);
	expect(going.sending).toBe(true);
	// An answer to the one before, already on its way back, leaves the last one waited for.
	const update = vi.fn(async () => {});
	await (first.callback as Callback)({ update });
	expect(going.sending).toBe(true);
	await (second.callback as Callback)({ update });
	expect(going.sending).toBe(false);
	expect(update).toHaveBeenLastCalledWith({ reset: false, refreshAll: false });
});

it('an import is never given up, and no look starts while it is on its way', async () => {
	const going: Going = { sending: false, importing: false };
	const looking = new Looking(going);
	const look = send(looking);
	const real = send(looking, 'import');
	expect(look.controller.signal.aborted).toBe(true);
	expect([going.sending, going.importing]).toEqual([true, true]);
	const then = send(looking);
	expect(then.cancel).toHaveBeenCalledOnce();
	expect(then.callback).toBeUndefined();
	expect(real.controller.signal.aborted).toBe(false);
	expect(going.importing).toBe(true);
	const again = send(looking, 'import');
	expect(again.cancel).toHaveBeenCalledOnce();
	expect(real.controller.signal.aborted).toBe(false);
	const update = vi.fn(async () => {});
	await (real.callback as Callback)({ update });
	expect([going.sending, going.importing]).toEqual([false, false]);
	expect(update).toHaveBeenCalledWith({ reset: false, refreshAll: false });
	expect(send(looking).cancel).not.toHaveBeenCalled();
});
