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
