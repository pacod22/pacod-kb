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

/**
 * What an enhanced form's `error` result says, as a sentence. Kit gives one when no answer of the
 * server's came (the connection dropped, a proxy answered with a page of its own: no status), or
 * when the server failed: an `error()` thrown (the gate's refusal: its status and sentence), or
 * anything else (Kit's own "Internal Error", which says nothing to the person).
 */
export function whatCame(status: number | undefined, error: unknown): string {
	if (status === undefined) return 'No answer came.';
	const message = (error as { message?: unknown } | null | undefined)?.message;
	const said = typeof message === 'string' ? message.trim() : '';
	return said && said !== 'Internal Error' ? said : `The server failed (${status}).`;
}

/**
 * Whether a form action whose `error` result came may still have done something: no answer came
 * (no status), or Kit's own for an unexpected failure (500), which may follow a call. Any other
 * status was thrown before the action called anything: the gate's refusal (`refuse`: 403, 404, 502,
 * 503), Kit's checks (a body too large, an unknown action), or the action's refusal of a form it
 * cannot read (400). Holds for actions whose own failures after a call are `fail()`s, as the Agent
 * editor's and the Test tab's Run.
 */
export const mayHaveActed = (status: number | undefined) => status === undefined || status === 500;

/**
 * What a form whose page stays (`#lib/stays.ts` `stays`) says when its request got no answer
 * of its own: what came, and to look before sending it again. Whether it was done cannot be told
 * from the status: kb-api's helpers throw its refusals after their call, a request kb-api did not
 * answer in time (made a 502 here) may still be done, and an upload of several files throws after
 * those before it were added.
 */
export const LOOK_FIRST =
	'Look before you send it again: it may have been done, or only in part. The page is as you ' +
	'left it.';
export const unansweredSaid = (status: number | undefined, error: unknown) =>
	`${whatCame(status, error)} ${LOOK_FIRST}`;
