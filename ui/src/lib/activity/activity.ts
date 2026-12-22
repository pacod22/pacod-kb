/**
 * Activity's pure parts (web/routers/activity.py and its templates): the filters as FastAPI read
 * them, the runs' rows and a run's facts as the templates drew them, and `_timed`'s bars. Held to
 * the Python functions' and Jinja's own answers in the tests. kb-api's answers come as JSON, so a
 * value may be of any of its kinds: where Python raised (a 500), a part is drawn empty here.
 */
import { got } from '#lib/pipeline/documents.ts';
import * as jinja from '#lib/jinja.ts';
import * as py from '#lib/python.ts';

/** `KINDS`: a run's kind, named. A Map, so that `constructor` is a kind of its own. */
export const KINDS = new Map([
	['entry_reading', 'Reading for entries'],
	['reading_test', 'Test reading'],
	['ingest', 'Ingest'],
	['search', 'Search'],
	['agent_tool', "AI agent's tool call"],
	['editor_assist', "Editor's assistant"],
	['gateway_test', 'Gateway test'],
	['job', 'Job']
]);

/** `STEP_KINDS`: a step's kind, named. */
export const STEP_KINDS = new Map([
	['llm', 'AI'],
	['rag', 'Search'],
	['tool', 'Tool'],
	['check', 'Check'],
	['decision', 'Decision']
]);

/** A page of runs. */
export const PAGE = 50;

/** `names.get(kind, kind)`, shown. */
export function named(names: Map<string, string>, kind: unknown): string {
	return (typeof kind === 'string' && names.get(kind)) || jinja.shown(kind);
}

/** The list's filters, as the page's query gives them. */
export interface Filters {
	kind: string;
	status: string;
	words: string;
	actor: string;
	agent: string;
	doc_id: string;
	interaction_id: bigint | null;
}

/** The query's text filters, each with FastAPI's `max_length`. */
const LONGEST = { kind: 32, status: 16, words: 200, actor: 128, agent: 128, doc_id: 64 } as const;
const SAFE = 2n ** 53n;

/**
 * The query as FastAPI read it (`activity()`'s parameters): the last of each, a text no longer than
 * its `max_length` (in code points), `interaction_id` and `offset` pydantic's lax ints, the offset
 * not below 0. Null where FastAPI answered 422; also for a number past 2^53, which no run has.
 */
export function filtersOf(query: URLSearchParams): { filters: Filters; offset: bigint } | null {
	const last = (name: string) => query.getAll(name).at(-1);
	const texts = {} as Record<keyof typeof LONGEST, string>;
	for (const [name, longest] of Object.entries(LONGEST) as [keyof typeof LONGEST, number][]) {
		const value = last(name) ?? '';
		if (py.length(value) > longest) return null;
		texts[name] = value;
	}
	const number = (name: string, fallback: bigint | null) => {
		const given = last(name);
		if (given === undefined) return { ok: true, value: fallback };
		const value = py.laxInt(given);
		return { ok: value !== null && value < SAFE && value > -SAFE, value };
	};
	const interaction = number('interaction_id', null);
	const offset = number('offset', 0n);
	if (!interaction.ok || !offset.ok || offset.value === null || offset.value < 0n) return null;
	return { filters: { ...texts, interaction_id: interaction.value }, offset: offset.value };
}

/** What kb-api is asked (`_read`'s `given`): the filters that are not empty, a page of runs. */
export function askedOf(filters: Filters, offset: bigint): Record<string, string> {
	const asked: Record<string, string> = {};
	for (const [name, value] of Object.entries(filters))
		if (value !== '' && value !== null) asked[name] = String(value);
	return { ...asked, limit: String(PAGE), offset: String(offset) };
}

/** `_query`: the filters given, for the paging links. */
export function queryText(filters: Filters): string {
	return Object.entries(filters)
		.filter(([, value]) => value !== '' && value !== null)
		.map(([name, value]) => `${name}=${py.quote(String(value), '')}`)
		.join('&');
}

/** `sorted({*KINDS, *state.get("kinds", [])})`: the kinds offered, the log's own among them. */
export function kindOptions(kinds: unknown): string[] {
	const given =
		typeof kinds === 'string'
			? [...kinds]
			: Array.isArray(kinds)
				? kinds
				: kinds !== null && typeof kinds === 'object'
					? Object.keys(kinds)
					: [];
	const all = new Set([...KINDS.keys(), ...given.filter((k) => typeof k === 'string')]);
	return [...all].sort(py.compare);
}

/** A badge's tone by a status (`'good' if ok, else 'warn' if running, else 'bad'`). */
export function tone(status: unknown, waiting = 'running', partly = 'warn'): string {
	return status === 'ok' ? 'good' : status === waiting ? partly : 'bad';
}

/** `(when or '')[:19].replace('T', ' ')`: a time as the lists show it (one that is no string
 * Python could not cut, a 500: nothing). */
export function startedText(when: unknown): string {
	return typeof when === 'string' ? py.head(when, 19).replaceAll('T', ' ') : '';
}

/** `a + b` of two token counts (Jinja's `+`): numbers added (a float's sum a float, `3.0`),
 * strings joined; else nothing. */
export function tokens(a: unknown, b: unknown): string {
	const number = (x: unknown) => typeof x === 'number' || typeof x === 'boolean';
	if (number(a) && number(b)) {
		const sum = Number(a) + Number(b);
		const float = [a, b].some((x) => typeof x === 'number' && !Number.isInteger(x));
		return float ? py.floatRepr(sum) : jinja.shown(sum);
	}
	if (typeof a === 'string' && typeof b === 'string') return a + b;
	return '';
}

/** `'%.Nf'|format(cost)` of a cost; null when there is none (`{% if cost %}`). */
export function costText(cost: unknown, digits: number): string | null {
	if (!jinja.truthy(cost)) return null;
	return typeof cost === 'number' || typeof cost === 'boolean'
		? py.fixed(Number(cost), digits)
		: '';
}

/** A run as the list's row shows it. */
export interface Row {
	href: string;
	started: string;
	kind: string;
	level: boolean;
	title: string;
	/** Who ran it, a person's or an AI agent's id shortened (`shortId`). */
	who: string;
	/** The whole id, for the hover, where `who` shortened it; else null. */
	whoWhole: string | null;
	steps: string;
	tokens: string;
	cost: string | null;
	time: string;
	status: string;
	tone: string;
}

const or = (...values: unknown[]) => values.find((v) => jinja.truthy(v)) ?? values.at(-1);

/** `/kb/activity/runs/{{ id | urlencode }}`'s path below Activity; the id left out where
 * `urlencode` raised (a list that is no list of pairs: Python's 500). */
export function runPath(id: unknown): string {
	try {
		return `/activity/runs/${jinja.urlencode(id)}`;
	} catch {
		return '/activity/runs/';
	}
}

/** A pacod-id id (`usr_`, `svc_` and 32 more) as the list shows it: its prefix and the first
 * six after it, then `…`. Anything else (`deleted-user`, a short value) whole. Not as
 * _runs.html drew it (the whole id): the one part of the row that departs from the template. */
export function shortId(id: string): string {
	const parts = /^([a-z]{2,8}_)([0-9A-Za-z]{12,})$/.exec(id);
	return parts === null ? id : `${parts[1]}${parts[2].slice(0, 6)}…`;
}

/** _runs.html's row, the Who column's id shortened. */
export function rowOf(run: unknown): Row {
	const field = (key: string) => got(run, key, undefined);
	const cost = costText(field('cost_usd'), 4);
	const who = jinja.shown(or(field('agent'), field('actor'), ''));
	const whoShort = shortId(who);
	return {
		href: runPath(field('id')),
		started: startedText(field('started_at')),
		kind: named(KINDS, field('kind')),
		level: jinja.truthy(field('level')),
		title: jinja.shown(or(field('title'), field('id'))),
		who: whoShort,
		whoWhole: whoShort === who ? null : who,
		steps: jinja.shown(field('steps')),
		tokens: tokens(field('input_tokens'), field('output_tokens')),
		cost: cost === null ? null : `${cost} ${jinja.shown(or(field('currency'), 'USD'))}`,
		time: `${jinja.shown(field('duration_ms'))} ms`,
		status: jinja.shown(field('status')),
		tone: tone(field('status'))
	};
}

/** The runs kb-api gave (`state.get('runs', [])`), a list; anything else none. */
export function runsOf(state: unknown): unknown[] {
	const runs = got(state, 'runs', []);
	return Array.isArray(runs) ? runs : [];
}

/** The paging under the list. */
export interface Paging {
	shown: string;
	newer: string | null;
	older: string | null;
}

/** The list's paging: what is shown of how many, and the links (none at either end). */
export function pagingOf(filters: Filters, offset: bigint, count: number, total: unknown): Paging {
	const query = queryText(filters);
	const at = (n: bigint) => `/activity?${query}${query ? '&' : ''}offset=${n}`;
	const next = offset + BigInt(PAGE);
	const previous = offset - BigInt(PAGE) > 0n ? offset - BigInt(PAGE) : 0n;
	return {
		shown: `Showing ${count ? offset + 1n : 0}–${offset + BigInt(count)} of ${jinja.shown(total)}`,
		newer: offset <= 0n ? null : at(previous),
		older: typeof total === 'number' && Number(next) < total ? at(next) : null
	};
}

/** How long the log is kept, as _retention.html shows it (null: it cannot be read now). */
export interface Retention {
	days: string;
	/** The deployment's number (KB_TRACE_RETENTION_DAYS) is in force. */
	deployment: boolean;
	/** Set here: the deployment's number may be taken again. */
	console: boolean;
	deploymentDays: string;
}

/** The pipeline's `/traces/settings`, as the section shows it (`{% if retention %}`). */
export function retentionOf(settings: unknown): Retention | null {
	if (!jinja.truthy(settings)) return null;
	const field = (key: string) => got(settings, key, undefined);
	return {
		days: jinja.shown(field('retention_days')),
		deployment: jinja.equal(field('source'), 'deployment'),
		console: jinja.equal(field('source'), 'console'),
		deploymentDays: jinja.shown(field('deployment_days'))
	};
}

/** `change_retention`'s check: the days chosen (null: the deployment's), or why not. */
export function daysChosen(days: string, deployment: string): bigint | null | { error: string } {
	if (deployment) return null;
	const chosen = py.int(days) ?? 0n;
	return chosen >= 1n && chosen <= 3650n
		? chosen
		: { error: 'Give a number of days from 1 to 3650.' };
}

// ---- a run ----------------------------------------------------------------------------------------

const TIME =
	/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(?:(Z)|([+-])(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?)?$/;
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * `_when`: a time as microseconds since 1970 (UTC; one without an offset is UTC), or null. It reads
 * the pipeline's own form, `isoformat()`'s (`2026-12-14T10:00:00.500000+00:00`, `Z` for `+00:00`),
 * where Python's `fromisoformat` also read others (week dates, `20261214T1000`, a comma): those are
 * no time here, as malformed ones were there.
 */
export function when(value: unknown): bigint | null {
	if (typeof value !== 'string') return null;
	const m = TIME.exec(value);
	if (!m) return null;
	const [y, mo, d, h, mi, s = 0] = m.slice(1, 7).map((x) => Number(x ?? 0));
	const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
	const days = mo === 2 && leap ? 29 : DAYS[mo - 1];
	if (y < 1 || !days || d < 1 || d > days || h > 23 || mi > 59 || s > 59) return null;
	let offset = 0n;
	if (m[9]) {
		const [oh, om, os] = [m[10], m[11], m[12] ?? '0'].map(Number);
		if (oh > 23 || om > 59 || os > 59) return null;
		const fraction = BigInt((m[13] ?? '').padEnd(6, '0'));
		offset = (BigInt(oh * 3600 + om * 60 + os) * 1_000_000n + fraction) * (m[9] === '-' ? -1n : 1n);
	}
	const day = new Date(0);
	day.setUTCFullYear(y, mo - 1, d);
	const seconds = BigInt(day.getTime() / 1000) + BigInt(h * 3600 + mi * 60 + s);
	const micro = BigInt((m[7] ?? '').slice(0, 6).padEnd(6, '0'));
	return seconds * 1_000_000n + micro - offset;
}

/** `int(x or 0)` of a duration; 0 where Python raised. */
function whole(value: unknown): number {
	const read = py.int(jinja.truthy(value) ? value : 0);
	return read === null ? 0 : Number(read);
}

/** The milliseconds between two times, as `(at - start).total_seconds() * 1000` (its division
 * exact while the microseconds fit a float's 53 bits: 285 years). */
function between(at: bigint, start: bigint): number {
	const micro = at - start;
	if (micro < 2n ** 53n && micro > -(2n ** 53n)) return (Number(micro) / 1e6) * 1000;
	const seconds = micro / 1_000_000n;
	return (Number(seconds) + Number(micro - seconds * 1_000_000n) / 1e6) * 1000;
}

/** A step's bar on the run's timeline: where it starts and how long it takes, in percent. */
export interface Bar {
	left: string;
	width: string;
}

/** `_timed`: each step's bar, as shares of the whole run (the longest of the run and its steps). */
export function bars(run: unknown, steps: unknown[]): Bar[] {
	const start = when(got(run, 'started_at', undefined));
	const spans = steps.map((step) => {
		const at = when(got(step, 'started_at', undefined));
		const begin = at !== null && start !== null ? between(at, start) : 0;
		return [Math.max(0, begin), Math.max(0, whole(got(step, 'duration_ms', undefined)))];
	});
	const longest = Math.max(
		...spans.map(([begin, duration]) => begin + duration),
		whole(got(run, 'duration_ms', undefined)),
		1
	);
	return spans.map(([begin, duration]) => {
		const left = Math.min(100, (100 * begin) / longest);
		const width = Math.max(1, Math.min(100 - left, (100 * duration) / longest));
		return { left: py.floatRepr(py.round(left, 1)), width: py.floatRepr(py.round(width, 1)) };
	});
}

/** The steps kb-api gave (`steps_list`): its dicts. */
export function stepsOf(run: unknown): Record<string, unknown>[] {
	const steps = got(run, 'steps_list', []);
	return Array.isArray(steps)
		? steps.filter(
				(s): s is Record<string, unknown> =>
					s !== null && typeof s === 'object' && !Array.isArray(s)
			)
		: [];
}

/** A step as the run's list shows it, closed. */
export interface StepLine {
	id: string;
	seq: string;
	kind: string;
	name: string;
	model: string | null;
	tokens: string | null;
	cost: string | null;
	time: string;
	meter: string;
	bar: Bar;
	erased: boolean;
	status: string;
	tone: string;
	preview: string | null;
}

/** run.html's step. */
export function stepLineOf(step: unknown, bar: Bar): StepLine {
	const field = (key: string) => got(step, key, undefined);
	const input = field('input_tokens');
	const output = field('output_tokens');
	const preview = or(field('response_preview'), field('request_preview'));
	return {
		id: jinja.shown(field('id')),
		seq: jinja.shown(field('seq')),
		kind: named(STEP_KINDS, field('kind')),
		name: jinja.shown(field('name')),
		model: jinja.truthy(field('model')) ? jinja.shown(field('model')) : null,
		tokens: jinja.truthy(input) || jinja.truthy(output) ? `${tokens(input, output)} tok` : null,
		cost: costText(field('cost_usd'), 4),
		time: `${jinja.shown(field('duration_ms'))} ms`,
		meter: tone(field('status'), 'problems', 'near'),
		bar,
		erased: jinja.truthy(field('erased')),
		status: jinja.shown(field('status')),
		tone: tone(field('status'), 'problems'),
		preview: jinja.truthy(preview) ? jinja.shown(preview) : null
	};
}

/** A run's facts, as run.html shows them. */
export interface Facts {
	title: string;
	status: string;
	tone: string;
	kind: string;
	level: boolean;
	id: string;
	started: string;
	actor: string | null;
	agent: string | null;
	project: string | null;
	doc: string | null;
	steps: string;
	tokens: string;
	cost: string;
	time: string;
	error: string | null;
}

/** run.html's header and facts. */
export function factsOf(run: unknown): Facts {
	const field = (key: string) => got(run, key, undefined);
	const maybe = (key: string) => (jinja.truthy(field(key)) ? jinja.shown(field(key)) : null);
	const finished = field('finished_at');
	const done =
		jinja.truthy(finished) && typeof finished === 'string'
			? `, done ${[...finished].slice(11, 19).join('')}`
			: '';
	const cost = costText(field('cost_usd'), 6);
	return {
		title: jinja.shown(or(field('title'), field('id'))),
		status: jinja.shown(field('status')),
		tone: tone(field('status')),
		kind: named(KINDS, field('kind')),
		level: jinja.truthy(field('level')),
		id: jinja.shown(field('id')),
		started: startedText(field('started_at')) + done,
		actor: maybe('actor'),
		agent: maybe('agent'),
		project: maybe('project'),
		doc: maybe('doc_id'),
		steps: jinja.shown(field('steps')),
		tokens: `in ${jinja.shown(field('input_tokens'))} · out ${jinja.shown(field('output_tokens'))}`,
		cost: cost === null ? 'none recorded' : `${cost} ${jinja.shown(or(field('currency'), 'USD'))}`,
		time: `${jinja.shown(field('duration_ms'))} ms`,
		error: maybe('error')
	};
}

// ---- a step's texts ---------------------------------------------------------------------------------

/** _step.html: what a step was given and gave back, and the AI call it made. */
export interface StepTexts {
	erased: boolean;
	error: string | null;
	ai: {
		id: string;
		purpose: string;
		model: string;
		finish: string | null;
		system: string | null;
		request: string | null;
		response: string | null;
		error: string | null;
	} | null;
	given: string | null;
	answered: string | null;
	none: boolean;
}

/** _step.html's sections. */
export function stepTextsOf(step: unknown): StepTexts {
	const field = (key: string) => got(step, key, undefined);
	const text = (of: unknown, key: string) => {
		const value = got(of, key, undefined);
		return jinja.truthy(value) ? jinja.shown(value) : null;
	};
	const interaction = field('interaction');
	const ai = jinja.truthy(interaction)
		? {
				id: jinja.shown(got(interaction, 'id', undefined)),
				purpose: jinja.shown(got(interaction, 'purpose', undefined)),
				model: jinja.shown(
					or(got(interaction, 'model_served', undefined), got(interaction, 'model', undefined))
				),
				finish: text(interaction, 'finish_reason'),
				system: text(interaction, 'request_system'),
				request: text(interaction, 'request_user'),
				response: text(interaction, 'response_text'),
				error: jinja.truthy(field('error')) ? null : text(interaction, 'error')
			}
		: null;
	const erased = jinja.truthy(field('erased'));
	const given = text(step, 'request');
	const answered = text(step, 'response');
	return {
		erased,
		error: text(step, 'error'),
		ai,
		given,
		answered,
		none: !(ai && (ai.request || ai.response)) && !given && !answered && !erased
	};
}
