/**
 * The top bar's active project and the projects to pick from (web/app.py's sidebar cache): the
 * pipeline's /settings and /projects, asked together and kept 5 s for everyone, as the Python UI
 * kept them. A call that fails or does not answer within 2 s counts as nothing (an empty bar),
 * kept as long: every page waits on this. Any change sent to the UI forgets it (`forget`, from
 * the `app` handle), so a switch or a new project shows at once.
 */
import { barOf, type Bar } from '#lib/pipeline/dashboard.ts';
import type { PipelineApi } from './api.ts';

export function barCache(keepMs = 5_000, timeoutMs = 2_000) {
	let known: { bar: Bar; until: number } | null = null;
	// Counts the forgets: a look that began before one may have read what the change replaced, so
	// it is shown to its own page but not kept.
	let forgotten = 0;
	const ask = async (call: Promise<{ data?: unknown; response: Response }>) => {
		try {
			const { data, response } = await call;
			return response.status === 200 ? data : null;
		} catch {
			return null; // Not JSON.
		}
	};
	async function projectBar(pipeline: PipelineApi, now = Date.now()): Promise<Bar> {
		if (known && now < known.until) return known.bar;
		const began = forgotten;
		const signal = AbortSignal.timeout(timeoutMs);
		const [settings, projects] = await Promise.all([
			ask(pipeline.GET('/settings', { signal })),
			ask(pipeline.GET('/projects', { signal }))
		]);
		const bar = barOf(settings, projects);
		if (began === forgotten) known = { bar, until: now + keepMs };
		return bar;
	}
	const forget = () => {
		known = null;
		forgotten += 1;
	};
	return Object.assign(projectBar, { forget });
}

export const projectBar = barCache();
