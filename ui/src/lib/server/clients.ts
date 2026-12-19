/**
 * kb-api and the pipeline, for a load, a form action or an endpoint: the request's clients, which
 * the `app` handle set only when the request may go on (handles.ts, #lib/gates.ts). The layout's
 * check runs for pages alone; these throw the same refusal for the rest, which SvelteKit then
 * answers as it answers any `error()`: the error page, an enhanced form's error, or JSON.
 */
import { error } from '@sveltejs/kit';
import { refusalOf } from '#lib/gates.ts';
import type { Role } from '#lib/nav.ts';
import type { KbApi, PipelineApi } from './api.ts';

/** For a route's call that sends an upload (see `api.ts`). */
export { UPLOAD } from './api.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;

function refuse(locals: Locals): never {
	const why = locals.refused ?? refusalOf('viewer', locals.person?.role ?? null);
	error(why?.status ?? 403, why?.message ?? 'You may not do this.');
}

/** kb-api, as the person: it decides what they may see and do. */
export function kbOf(locals: Locals): KbApi {
	return locals.kb ?? refuse(locals);
}

/** The pipeline, for someone with a role at the platform. */
export function pipelineOf(locals: Locals): PipelineApi {
	return locals.pipeline ?? refuse(locals);
}

/** For a route that asks more than its area does: an admin's, within the pipeline's. */
export function needRole(locals: Locals, role: Role): void {
	if (locals.refused) refuse(locals);
	const why = refusalOf(role, locals.person?.role ?? null);
	if (why) error(why.status, why.message);
}
