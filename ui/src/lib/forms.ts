// What the pages' forms share in the browser.
import type { SubmitFunction } from '$app/forms';

/**
 * A form that asks first: nothing is sent unless the person agrees. `question` may depend on the
 * moment; null means there is nothing to ask about, and nothing is sent.
 */
export const asking =
	(question: string | (() => string | null)): SubmitFunction =>
	({ cancel }) => {
		const asked = typeof question === 'function' ? question() : question;
		if (asked === null || !confirm(asked)) cancel();
	};

/**
 * A form drawn from loaded data that stays on its page: a save keeps what the form holds while the
 * page is read again. Kit's default resets the form first, and Svelte draws an input's `value`
 * and `checked` as properties only, so its boxes would stand empty, and stay so where the save
 * changed nothing. Where the form holds what a save does not write back as shown (a key, an
 * action's radio or box, a button that leaves a box out), it is also made again for each load:
 * `{#key <the load's object>}`.
 */
export const keeping: SubmitFunction =
	() =>
	({ update }) =>
		update({ reset: false });
