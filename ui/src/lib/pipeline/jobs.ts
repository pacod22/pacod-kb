/**
 * What the jobs pages show of a job: `pipeline/_jobs_table.html`'s Result column and
 * `pipeline/job_status.html`, branch for branch, as the text they put on the page. Pure: its
 * tests take each branch, and the templates themselves were held to the components while it was
 * written (random jobs rendered by both, compared as text).
 */
import type { Job } from '#lib/api/pipeline.ts';
import { shown, tojson, truthy } from '#lib/jinja.ts';
import { head } from '#lib/python.ts';

/** A job is over when it is done or failed: its status is not looked at again. */
export function over(job: Pick<Job, 'status'>): boolean {
	return job.status === 'done' || job.status === 'error';
}

/** A job may be restarted or deleted unless it is running (a pending one may). */
export function settled(job: Pick<Job, 'status'>): boolean {
	return job.status !== 'running';
}

/** `value[:19].replace('T', ' ')`: an ISO time to the second, as the table shows it. */
export function when(value: string): string {
	return head(String(value), 19).replaceAll('T', ' ');
}

/** When it finished, or `-` (`(finished_at or '-')`). */
export function finished(job: Pick<Job, 'finished_at'>): string {
	return when(truthy(job.finished_at) ? String(job.finished_at) : '-');
}

type Dict = Record<string, unknown>;

const dict = (value: unknown): Dict =>
	value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Dict) : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** `dict.get(key)` with Jinja's `is not none`. */
const given = (value: unknown) => value !== null && value !== undefined;

/** One file of a dropzone scan, or one address of an ingest of addresses. */
export interface Line {
	name: string;
	how: 'ingested' | 'skipped' | 'sent' | 'waiting' | 'error';
	doc: string;
	chunks: string;
	/** Why it failed, cut to the length the place shows. */
	error: string;
}

function lineOf(item: unknown, name: string, length: number): Line {
	const it = dict(item);
	// A dropzone's file is sent to kb-api, or waits for it; refused, it is an error.
	const how = (['ingested', 'skipped', 'sent', 'waiting'] as const).find((s) => s === it.status);
	return {
		name: shown(it[name]),
		how: how ?? 'error',
		doc: shown(it.document ?? it.doc_id),
		chunks: shown(it.chunks),
		error: head(truthy(it.error) ? String(it.error) : '', length)
	};
}

/** The counts of an ingest of addresses, each only when it is not 0. */
export interface Counts {
	ingested: string | null;
	skipped: string | null;
	failed: string | null;
}

function countsOf(result: Dict): Counts {
	// `result.get(key, 0)`, shown only when true: a missing key is as false as its 0.
	const count = (key: string) => (truthy(result[key]) ? shown(result[key]) : null);
	return { ingested: count('ingested'), skipped: count('skipped'), failed: count('error') };
}

/** A dropzone scan's files, or null when it sent, refused and left waiting none (a scan before
 * kb-api took the dropzone's files: ingested, skipped or failed none). */
function scanned(result: Dict, length: number): Line[] | null {
	const counts = countsOf(result);
	const toKbApi = ['sent', 'refused', 'waiting'].some((key) => truthy(result[key]));
	if (!toKbApi && !counts.ingested && !counts.skipped && !counts.failed) return null;
	return list(truthy(result.files) ? result.files : []).map((f) => lineOf(f, 'file', length));
}

function addresses(result: Dict, length: number): Line[] {
	return truthy(result.urls) ? list(result.urls).map((u) => lineOf(u, 'url', length)) : [];
}

/** How far a running job is: its percent (null when it gave none) and its message. */
export interface Progress {
	percent: string | null;
	message: string;
}

function progressOf(job: Job): Progress | null {
	if (job.status !== 'running' || !truthy(job.progress)) return null;
	const progress = dict(job.progress);
	return {
		percent: given(progress.percent) ? shown(progress.percent) : null,
		message: truthy(progress.message) ? shown(progress.message) : ''
	};
}

/** What a finished job left that both places show alike. */
export type Outcome =
	| { kind: 'scan'; lines: Line[] | null }
	| ({ kind: 'urls'; lines: Line[] } & Counts)
	| { kind: 'doc'; doc: string; chunks: string | null }
	| { kind: 'counts'; ok: string; errors: string };

function outcomeOf(job: Job, length: number): Outcome | null {
	const result = dict(job.result);
	if (job.type === 'dropzone_scan') return { kind: 'scan', lines: scanned(result, length) };
	if (job.type === 'ingest_urls')
		return { kind: 'urls', lines: addresses(result, length), ...countsOf(result) };
	if (truthy(result.doc_id))
		return {
			kind: 'doc',
			doc: head(String(result.doc_id), 8),
			chunks: given(result.chunks) ? shown(result.chunks) : null
		};
	if (given(result.ok))
		return { kind: 'counts', ok: shown(result.ok), errors: shown(result.errors) };
	return null;
}

/** The table's Result column: one of progress, the error, or what the job left. */
export type Cell =
	| ({ kind: 'progress' } & Progress)
	| { kind: 'error'; text: string }
	| Outcome
	| { kind: 'sources'; count: number }
	| { kind: 'nothing' };

export function cellOf(job: Job): Cell {
	const progress = progressOf(job);
	if (progress) return { kind: 'progress', ...progress };
	if (truthy(job.error)) return { kind: 'error', text: head(String(job.error), 100) };
	if (!truthy(job.result)) return { kind: 'nothing' };
	const outcome = outcomeOf(job, 80);
	if (outcome) return outcome;
	const sources = dict(job.result).sources;
	if (truthy(sources))
		return {
			kind: 'sources',
			count: Array.isArray(sources)
				? sources.length
				: typeof sources === 'string'
					? [...sources].length
					: Object.keys(dict(sources)).length
		};
	return { kind: 'nothing' };
}

/** A row's "auto" badge: a scan the dropzone's watcher started. */
export function automatic(job: Job): boolean {
	return truthy(job.result) && dict(job.result).source === 'auto';
}

/** What one look at a job's status found, from what the page's fetch answered (null: nothing). */
export type Look =
	{ kind: 'job'; job: Job } | { kind: 'gone' } | { kind: 'ended' } | { kind: 'again' };

const isJob = (body: unknown): body is Job =>
	body !== null && typeof body === 'object' && typeof (body as Job).status === 'string';

/**
 * The job; or gone (a 404: deleted meanwhile); or ended, when the answer sends the page elsewhere
 * (signed out, or no access any more: following it would start a sign-in every 2 s, and take the
 * `pid_login` of one under way in another tab); else nothing to go by (the pipeline busy or away,
 * an answer that is no job): what is shown stays, and it is looked at again, as htmx kept the
 * fragment when its poll failed.
 */
export function looked(
	answer: { status: number; redirected: boolean } | null,
	body: unknown
): Look {
	if (answer === null) return { kind: 'again' };
	if (answer.redirected) return { kind: 'ended' };
	if (answer.status === 404) return { kind: 'gone' };
	if (answer.status === 200 && isJob(body)) return { kind: 'job', job: body };
	return { kind: 'again' };
}

/** The job status block (job_status.html): its spinner, progress, and the error or result. */
export interface Status {
	spinner: boolean;
	progress: Progress | null;
	outcome: { kind: 'error'; text: string } | Outcome | { kind: 'json'; text: string } | null;
}

export function statusOf(job: Job): Status {
	const failed = truthy(job.error);
	const left = truthy(job.result);
	return {
		spinner: !failed && !left,
		progress: progressOf(job),
		outcome: failed
			? { kind: 'error', text: String(job.error) }
			: left
				? (outcomeOf(job, 120) ?? { kind: 'json', text: tojson(job.result) })
				: null
	};
}
