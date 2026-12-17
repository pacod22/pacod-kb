/**
 * A form sent whole whenever something in it changes, and shown again with what would happen
 * (an import's form, as htmx's `hx-sync="this:replace"` sent it): the answer to the last one sent
 * is shown, those before it are given up. What the button `do` `import` sends is never given up,
 * and nothing is sent while it is on its way: it would be done twice, or its answer lost.
 */
import type { SubmitFunction } from '$app/forms';

export class Looking {
	/** Something is on its way. */
	sending = $state(false);
	/** An import is on its way. */
	importing = $state(false);
	private last: AbortController | undefined;

	submit: SubmitFunction = ({ controller, cancel, formData }) => {
		if (this.importing) return cancel();
		this.last?.abort();
		this.last = controller;
		this.sending = true;
		this.importing = formData.get('do') === 'import';
		return async ({ update }) => {
			if (this.last === controller) {
				this.last = undefined;
				this.sending = this.importing = false;
			}
			// The file stays chosen, and the page needs nothing else again.
			await update({ reset: false, refreshAll: false });
		};
	};

	/** Sends the form when something in it changed. */
	changed = (event: Event & { currentTarget: HTMLFormElement }) => {
		event.currentTarget.requestSubmit();
	};
}
