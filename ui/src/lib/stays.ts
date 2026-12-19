/**
 * Forms that keep their page when their request gets no answer of its own: Kit's `error` result
 * (the connection dropped, a proxy answered with a page of its own, the server failed). Kit's
 * default draws the error page in the page's place, and what the page held (typed text, ticked
 * boxes, chosen files) is lost; the address is unchanged, so Back leads to the page before. The
 * Python UI's plain forms showed the browser's error page, whose Back restores what was typed,
 * and its htmx forms kept the page. Here the page stays as it is, nothing is read again (a page
 * drawn anew for each load would lose what was typed, and a reading during an outage would draw
 * the error page all the same), and the (app) layout says what came above the page
 * (`unanswered`), until the next answer or the next page.
 *
 * Every enhanced form is sent through `stays`, but the Agent editor's and the Test tab's Run, which
 * keep their page themselves and say it in their own place: `stays.test.ts` holds the routes and
 * components to it. A form's own answer must not apply an `error` result itself either.
 */
import type { SubmitFunction } from '$app/forms';
import { writable } from 'svelte/store';
import { unansweredSaid } from './forms.ts';

/** What the last form that got no answer of its own said. Module state, so that the layout reads
 * what any form says: written only in the browser (a form's answer), never while a page is drawn
 * on the server, so it is no other person's. A store, not `$state`, so that vitest runs it without
 * Svelte's compiler. A new one each time, though it says what it said before: the layout draws it
 * anew, so that a second request that got no answer is seen and heard as the first was. */
export const unanswered = writable<{ said: string } | null>(null);

/**
 * `submit`: the form's own (`asking`, `keeping`, one of its page's), run first as Kit runs it; its
 * answer then handles every result as before, but for an `error` its `update()` does nothing
 * (so that what it does after, a flag put back, still runs); without one, Kit's `update()` does.
 */
export function stays(submit?: SubmitFunction): SubmitFunction {
	return async (input) => {
		const own = submit ? await submit(input) : undefined;
		return async (answer) => {
			const { result } = answer;
			unanswered.set(
				result.type === 'error' ? { said: unansweredSaid(result.status, result.error) } : null
			);
			const update: typeof answer.update =
				result.type === 'error' ? async () => undefined : answer.update;
			if (own) await own({ ...answer, update });
			else await update();
		};
	};
}
