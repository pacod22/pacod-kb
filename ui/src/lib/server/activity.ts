/**
 * Activity (web/routers/activity.py), for kb's administrators (the gate's admin area): the log of
 * what AI, searches and AI agents asked and were answered, read through kb-api's `/v1/activity…`
 * as the signed-in admin (only kb-api's key reaches the levels' runs; kb-api is required, so the
 * Python UI's fallback to the pipeline's own `/traces` is not kept), and how long it is kept, the
 * pipeline's `/traces/settings`.
 */
import { error, fail, json, redirect } from '@sveltejs/kit';
import * as activity from '#lib/activity/activity.ts';
import * as jinja from '#lib/jinja.ts';
import { at } from '#lib/paths.ts';
import { got } from '#lib/pipeline/documents.ts';
import { problemText } from '#lib/problem.ts';
import * as py from '#lib/python.ts';
import { kbOf, pipelineOf } from './clients.ts';
import { NOT_FOUND } from './levels.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;
type Answer = { data?: unknown; error?: unknown; response: Response };

/** A query FastAPI refused (its bare 422): said before kb-api is asked. */
export const UNREADABLE = 'The filters in this address cannot be read.';
const NO_RUN = 'There is no such run: it may have been deleted.';
const NO_STEP = 'There is no such step: it may have been deleted.';
const UNREAD = 'The pipeline’s answer could not be read.';

/** `_read`: kb-api's answer; null when it has no such thing (404); anything else it refuses is
 * the page's error, in kb-api's words. */
async function read(call: Promise<Answer>): Promise<unknown> {
	const { data, error: e, response } = await call;
	if (response.status === 404) return null;
	if (!response.ok) error(response.status || 502, problemText(e, response.status, 'kb-api'));
	return data ?? null;
}

/** `_retention`: how long the log is kept; null when the pipeline does not say (not a 200, no
 * JSON, no answer). */
async function retentionOf(locals: Locals): Promise<unknown> {
	try {
		const { data, response } = await pipelineOf(locals).GET('/traces/settings');
		return response.status === 200 ? (data ?? null) : null;
	} catch {
		return null;
	}
}

/** A number in the address (a path's part), read as FastAPI did; anything else no such page. */
function numberOf(given: string): bigint {
	const read = py.laxInt(given);
	if (read === null || read >= 2n ** 53n || read <= -(2n ** 53n)) error(404, NOT_FOUND);
	return read;
}

/** The list: runs newest first, with the filters, a page of them, and how long they are kept. */
export async function activityPage(locals: Locals, url: URL) {
	const given = activity.filtersOf(url.searchParams);
	if (!given) error(400, UNREADABLE);
	const { filters, offset } = given;
	const kb = kbOf(locals);
	const [found, retention] = await Promise.all([
		read(
			kb.GET('/v1/activity', {
				params: { query: activity.askedOf(filters, offset) as never }
			})
		),
		retentionOf(locals)
	]);
	const state = jinja.truthy(found) ? found : { runs: [], total: 0, kinds: [] };
	const runs = activity.runsOf(state);
	const total = got(state, 'total', 0);
	return {
		filters: { ...filters, interaction_id: filters.interaction_id?.toString() ?? null },
		kinds: activity
			.kindOptions(got(state, 'kinds', []))
			.map((k) => [k, activity.named(activity.KINDS, k)] as const),
		rows: runs.map(activity.rowOf),
		total: jinja.shown(total),
		filtered: activity.queryText(filters) !== '',
		paging: activity.pagingOf(filters, offset, runs.length, total),
		retention: activity.retentionOf(retention)
	};
}

/** What the retention form answers: how long the log is kept now, and what was done or why not. */
export interface Kept {
	retention: activity.Retention | null;
	saved?: boolean;
	error?: string;
}

/** `change_retention`: keep the log so many days, or (`deployment`) the deployment's number. */
export async function changeRetention(locals: Locals, form: FormData) {
	const last = (name: string) => {
		const value = form.getAll(name).at(-1);
		return typeof value === 'string' ? value : '';
	};
	const chosen = activity.daysChosen(last('days'), last('deployment'));
	const now = await retentionOf(locals);
	if (chosen !== null && typeof chosen === 'object')
		return fail(400, { retention: activity.retentionOf(now), error: chosen.error } satisfies Kept);
	// A pipeline that does not answer is api.ts's 502, said here as any refusal is; an answer that
	// is no JSON is said too (Python answered 500).
	let answer: Answer;
	try {
		answer = await pipelineOf(locals).PUT('/traces/settings', {
			body: { retention_days: chosen === null ? null : Number(chosen) }
		});
	} catch {
		return fail(502, { retention: activity.retentionOf(now), error: UNREAD } satisfies Kept);
	}
	const { data, error: e, response } = answer;
	if (response.status !== 200)
		// Another 2xx was not saved either (Python took a 200 alone); a failure carries no 2xx.
		return fail(response.status >= 400 ? response.status : 502, {
			retention: activity.retentionOf(now),
			error: problemText(e, response.status, 'The pipeline', 'The setting was not saved.')
		} satisfies Kept);
	return { retention: activity.retentionOf(data), saved: true } satisfies Kept;
}

/** `of_call`: the run a model's call was made in, or the runs that made it when there are more. */
export async function ofCall(locals: Locals, given: string): Promise<never> {
	const id = numberOf(given);
	const found = await read(
		kbOf(locals).GET('/v1/activity', {
			params: { query: { interaction_id: String(id), limit: '2' } as never }
		})
	);
	const runs = got(jinja.truthy(found) ? found : {}, 'runs', []);
	const only = Array.isArray(runs) && runs.length === 1 ? got(runs[0], 'id', undefined) : undefined;
	if (typeof only === 'string') redirect(303, at(`/activity/runs/${py.quote(only, '')}`));
	redirect(303, at(`/activity?interaction_id=${id}`));
}

/** A run: its facts, and its steps with their bars on the timeline. */
export async function runPage(locals: Locals, runId: string) {
	const found = await read(
		kbOf(locals).GET('/v1/activity/{run_id}', { params: { path: { run_id: runId } } })
	);
	if (found === null) error(404, NO_RUN);
	const steps = activity.stepsOf(found);
	const bars = activity.bars(found, steps);
	return {
		run: activity.factsOf(found),
		path: activity.runPath(got(found, 'id', undefined)),
		steps: steps.map((step, i) => activity.stepLineOf(step, bars[i]))
	};
}

/** A step's whole texts, as JSON for the run's page, which asks when a step is first opened. */
export async function stepTexts(locals: Locals, runId: string, given: string) {
	const stepId = numberOf(given);
	const found = await read(
		kbOf(locals).GET('/v1/activity/{run_id}/steps/{step_id}', {
			params: { path: { run_id: runId, step_id: Number(stepId) } }
		})
	);
	if (found === null) error(404, NO_STEP);
	return json(activity.stepTextsOf(found));
}
