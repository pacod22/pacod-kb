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
 * A form drawn from loaded data that stays on its page, made again for each load
 * (`{#key <the load's object>}`): a save keeps what the form holds while the page is read again.
 * Kit's default resets the form first, and Svelte draws an input's `value` and `checked` as
 * properties only, so its boxes would stand empty until the page came back.
 */
export const keeping: SubmitFunction =
	() =>
	({ update }) =>
		update({ reset: false });
