/**
 * What the publication form would hold, asked for again as the form changes, as htmx's
 * `hx-trigger="change from:#publication delay:200ms"` asked: 200 ms after the last change, with
 * the form as it is then. An answer to an ask before the last is given up; a refusal, or no
 * answer, leaves what is shown. It never touches the form's own result: a refused save stays said,
 * and a save is never held up.
 */
import type { Contents } from '#lib/api/levels.ts';

/** What is shown: the page's `$state`. */
export interface Preview {
	seen: Contents | null;
}

type Send = (url: string, init: RequestInit) => Promise<Response>;

export class Previewing {
	readonly preview: Preview;
	private readonly url: string;
	private readonly send: Send;
	private readonly delay: number;
	private timer: ReturnType<typeof setTimeout> | undefined;
	private last: AbortController | undefined;

	constructor(preview: Preview, url: string, send: Send = (u, i) => fetch(u, i), delay = 200) {
		this.preview = preview;
		this.url = url;
		this.send = send;
		this.delay = delay;
	}

	/** On the form's `change`. */
	changed = (event: Event & { currentTarget: HTMLFormElement }) => {
		const form = event.currentTarget;
		this.soon(() => new FormData(form));
	};

	/** Asks with what `read` gives, once nothing has changed for a while. */
	soon(read: () => FormData): void {
		clearTimeout(this.timer);
		this.timer = setTimeout(() => void this.ask(read()), this.delay);
	}

	async ask(body: FormData): Promise<void> {
		this.last?.abort();
		const controller = new AbortController();
		this.last = controller;
		try {
			const response = await this.send(this.url, {
				method: 'POST',
				body,
				signal: controller.signal,
				headers: { accept: 'application/json' }
			});
			if (!response.ok) return;
			const { seen } = (await response.json()) as Preview;
			if (this.last === controller) this.preview.seen = seen;
		} catch {
			// Given up for a later ask, or no answer: what is shown stays.
		}
	}

	/** When the form goes. */
	stop(): void {
		clearTimeout(this.timer);
		this.last?.abort();
	}
}
