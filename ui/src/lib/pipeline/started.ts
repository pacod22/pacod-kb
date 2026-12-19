/**
 * A form that starts a maintenance job (the dashboard's, a project's page): its button spins
 * while it is on its way, and its outcome (the job, or why there is none) is kept in the page's
 * state, so a switch pressed meanwhile does not hide it. A redirect (signed out) is followed as
 * SvelteKit would; an answer that never came is said by `#lib/stays.ts` `stays`, which sends
 * every such form, the page kept as it is.
 */
import type { SubmitFunction } from '$app/forms';
import type { Outcome, Which } from './dashboard.ts';

/** The page's `$state`: which job is on its way, and the last one's outcome. */
export interface Running {
	busy: Which | null;
	started: Outcome | null;
}

export const startsJob =
	(running: Running, which: Which, question?: string): SubmitFunction =>
	({ cancel }) => {
		if (question && !confirm(question)) {
			cancel();
			return;
		}
		running.busy = which;
		return async ({ result, update }) => {
			running.busy = null;
			if (result.type === 'success' || result.type === 'failure')
				running.started = (result.data as Outcome | undefined) ?? {
					which,
					message: 'It was refused.'
				};
			else await update();
		};
	};

/**
 * A form of the same page that starts no job (activate, delete): its answer takes the place of
 * what the last job said, as the Python UI's page, loaded again with `?error=` or after a
 * deletion, showed none. `question`: asked first, nothing sent unless the person agrees.
 */
export const answers =
	(running: Running, question?: string | (() => string)): SubmitFunction =>
	({ cancel }) => {
		const asked = typeof question === 'function' ? question() : question;
		if (asked !== undefined && !confirm(asked)) {
			cancel();
			return;
		}
		return async ({ update }) => {
			running.started = null;
			await update();
		};
	};
