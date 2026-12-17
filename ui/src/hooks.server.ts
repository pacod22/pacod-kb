/** The UI's handles (`#lib/server/handles.ts`), from its settings, and its error log. */
import { sequence, type HandleServerError } from '@sveltejs/kit/hooks';
import { KB_API_URL, PIPELINE_API_SECRET, PIPELINE_API_URL } from '$app/env/private';
import { handles } from '#lib/server/handles.ts';
import { identity } from '#lib/server/identity.ts';
import { log } from '#lib/server/log.ts';
import { projectBar } from '#lib/server/project-bar.ts';

export const handle = sequence(
	...handles({
		identity,
		kbApiUrl: KB_API_URL,
		pipelineUrl: PIPELINE_API_URL,
		pipelineKey: PIPELINE_API_SECRET,
		log,
		onWrite: projectBar.forget
	})
);

/**
 * An error no page expected (`kind` unknown): logged with its stack; the page shows SvelteKit's
 * "Internal Error". Errors the pages raise themselves (`error(...)`) and 404s keep their own
 * sentence and are not logged here: the request line has their status.
 */
export const handleError: HandleServerError = (caught) => {
	if (caught.kind !== 'unknown') return;
	const e = caught.error;
	log(
		'error',
		'kb_ui.error',
		`${caught.event.request.method} ${caught.event.url.pathname} failed`,
		{
			error: e instanceof Error ? e.message : String(e),
			stack_trace: e instanceof Error ? (e.stack ?? null) : null
		}
	);
};
