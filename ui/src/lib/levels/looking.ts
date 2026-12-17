/**
 * A form sent whole whenever something in it changes, and shown again with what would happen
 * (an import's form, as htmx's `hx-sync="this:replace"` sent it): the answer to the last one sent
 * is shown, those before it are given up. What the button `do` `import` sends is never given up,
 * and nothing is sent while it is on its way: it would be done twice, or its answer lost.
 */
import type { SubmitFunction } from '$app/forms';

/** Whether something, and whether an import, is on its way: the page's `$state`. */
export interface Going {
	sending: boolean;
	importing: boolean;
}

export class Looking {
	readonly going: Going;
	private last: AbortController | undefined;

	constructor(going: Going) {
		this.going = going;
	}

	submit: SubmitFunction = ({ controller, cancel, formData }) => {
		const going = this.going;
		if (going.importing) return cancel();
		this.last?.abort();
		this.last = controller;
		going.sending = true;
		going.importing = formData.get('do') === 'import';
		return async ({ update }) => {
			if (this.last === controller) {
				this.last = undefined;
				going.sending = going.importing = false;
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
