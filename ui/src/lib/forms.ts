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
 * A form action of the page shown, its address's query kept: `?<query>&/<name>`. After an
 * enhanced form's answer Kit 3 goes to the address it was posted to, less its `/action` key,
 * unless that is the address shown, and a browser without scripts lands there too: `?/<name>`
 * alone would drop the filters or the search the address holds (and the page would be read again
 * without them). Keys that start with `/` are left out: Kit takes the first as the action's name.
 */
export function actionHere(
	url: { readonly searchParams: Iterable<[string, string]> },
	name: string
): string {
	const kept = new URLSearchParams();
	for (const [key, value] of url.searchParams) if (!key.startsWith('/')) kept.append(key, value);
	const query = kept.toString();
	return `?${query ? `${query}&` : ''}/${name}`;
}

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
