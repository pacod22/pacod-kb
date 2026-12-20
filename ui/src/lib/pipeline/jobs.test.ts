// What the jobs pages show of a job, branch for branch as _jobs_table.html and job_status.html
// had it. (The templates themselves were rendered against the components over 3600 random jobs
// while this was written, with no differences; these are the branches, one case each.)
import { describe, expect, it } from 'vitest';
import type { Job } from '#lib/api/pipeline.ts';
import { automatic, cellOf, finished, looked, over, settled, statusOf, when } from './jobs.ts';

const ASTRAL = String.fromCodePoint(0x10428);

const job = (more: Partial<Job> = {}): Job => ({
	job_id: '0123456789abcdef0123456789abcdef',
	type: 'rebuild',
	status: 'done',
	created_at: '2026-12-17T10:00:00.123456+00:00',
	finished_at: null,
	params: {},
	result: null,
	error: null,
	progress: null,
	...more
});

describe('a job’s state', () => {
	it('is over when done or failed, and may be restarted or deleted unless it runs', () => {
		expect(['pending', 'running', 'done', 'error'].map((status) => over({ status }))).toEqual([
			false,
			false,
			true,
			true
		]);
		expect(['pending', 'running', 'done'].map((status) => settled({ status }))).toEqual([
			true,
			false,
			true
		]);
	});

	it('shows its times to the second, every T a space, and `-` for no finish', () => {
		expect(when('2026-12-17T10:00:00.123456+00:00')).toBe('2026-12-17 10:00:00');
		expect(when('Tuesday T T')).toBe(' uesday    ');
		expect(when(`${ASTRAL.repeat(20)}`)).toBe(ASTRAL.repeat(19));
		expect(finished(job())).toBe('-');
		expect(finished(job({ finished_at: '' }))).toBe('-');
		expect(finished(job({ finished_at: '2026-12-17T10:01:00Z' }))).toBe('2026-12-17 10:01:00');
	});

	it('is marked auto when the watcher started its scan', () => {
		expect(automatic(job({ result: { source: 'auto' } }))).toBe(true);
		expect(automatic(job({ result: { source: 'manual' } }))).toBe(false);
		expect(automatic(job())).toBe(false);
	});
});

describe('the table’s Result', () => {
	it('is the progress of a running job, a 0 percent kept', () => {
		const running = (progress: Job['progress']) => cellOf(job({ status: 'running', progress }));
		expect(running({ percent: 0 })).toEqual({ kind: 'progress', percent: '0', message: '' });
		expect(running({ percent: null as never, message: 'reading' })).toEqual({
			kind: 'progress',
			percent: null,
			message: 'reading'
		});
		// An empty progress is none: the error or the result is shown.
		expect(running({})).toEqual({ kind: 'nothing' });
		expect(cellOf(job({ status: 'done', progress: { percent: 50 } }))).toEqual({ kind: 'nothing' });
	});

	it('is the error, its first 100 characters, before any result', () => {
		const long = `${ASTRAL}${'x'.repeat(200)}`;
		const cell = cellOf(job({ error: long, result: { ok: 1 } }));
		expect(cell).toEqual({ kind: 'error', text: long.slice(0, 101) });
		expect(cellOf(job({ error: '', result: { ok: 1, errors: 2 } }))).toEqual({
			kind: 'counts',
			ok: '1',
			errors: '2'
		});
	});

	it('is a scan’s files, or nothing processed when it counted none', () => {
		const scan = (result: Job['result']) => cellOf(job({ type: 'dropzone_scan', result }));
		expect(scan({ ingested: 0, skipped: null, files: [{ file: 'a' }] })).toEqual({
			kind: 'scan',
			lines: null
		});
		expect(
			scan({
				skipped: 1,
				files: [
					{ file: 'a.pdf', status: 'ingested', doc_id: 'doc_1', chunks: 3 },
					{ file: 'b.pdf', status: 'skipped', doc_id: null },
					{ file: 'c.pdf', status: 'weird', error: 'e'.repeat(90) }
				]
			})
		).toEqual({
			kind: 'scan',
			lines: [
				{ name: 'a.pdf', how: 'ingested', doc: 'doc_1', chunks: '3', error: '' },
				{ name: 'b.pdf', how: 'skipped', doc: 'None', chunks: '', error: '' },
				{ name: 'c.pdf', how: 'error', doc: '', chunks: '', error: 'e'.repeat(80) }
			]
		});
		expect(scan({ error: 2, files: null })).toEqual({ kind: 'scan', lines: [] });
		expect(scan({ error: 1, files: [{ status: 'error', error: 0 }] })).toMatchObject({
			lines: [{ name: '', error: '' }]
		});
		expect(scan({ ingested: [], skipped: {}, error: '', files: [{}] })).toEqual({
			kind: 'scan',
			lines: null
		});
		// Through kb-api: sent, refused (an error, with why) and waiting.
		expect(
			scan({
				sent: 1,
				refused: 1,
				waiting: 1,
				files: [
					{ file: 'a.pdf', status: 'sent', document: 'doc_a' },
					{ file: 'b.pdf', status: 'refused', error: 'These options are not offered here.' },
					{ file: 'c.pdf', status: 'waiting', error: 'kb-api cannot be reached' }
				]
			})
		).toEqual({
			kind: 'scan',
			lines: [
				{ name: 'a.pdf', how: 'sent', doc: 'doc_a', chunks: '', error: '' },
				{
					name: 'b.pdf',
					how: 'error',
					doc: '',
					chunks: '',
					error: 'These options are not offered here.'
				},
				{ name: 'c.pdf', how: 'waiting', doc: '', chunks: '', error: 'kb-api cannot be reached' }
			]
		});
		expect(scan({ sent: 0, refused: 0, waiting: 0, files: [] })).toEqual({
			kind: 'scan',
			lines: null
		});
		// An empty result is none, whatever the job.
		expect(scan({})).toEqual({ kind: 'nothing' });
	});

	it('is an ingest of addresses: its counts other than 0, and its addresses', () => {
		expect(
			cellOf(
				job({
					type: 'ingest_urls',
					result: {
						ingested: 2,
						skipped: 0,
						error: null,
						urls: [{ url: 'https://x', status: 'skipped' }]
					}
				})
			)
		).toEqual({
			kind: 'urls',
			ingested: '2',
			skipped: null,
			failed: null,
			lines: [{ name: 'https://x', how: 'skipped', doc: '', chunks: '', error: '' }]
		});
	});

	it('is a document’s first 8 characters and its chunks, if it gave them', () => {
		expect(cellOf(job({ result: { doc_id: `${ASTRAL}abcdefghij`, chunks: 0 } }))).toEqual({
			kind: 'doc',
			doc: `${ASTRAL}abcdefg`,
			chunks: '0'
		});
		expect(cellOf(job({ result: { doc_id: 'abc', chunks: null } }))).toMatchObject({
			chunks: null
		});
	});

	it('is the counts, the sources’ number, or nothing', () => {
		expect(cellOf(job({ result: { ok: 0 } }))).toEqual({ kind: 'counts', ok: '0', errors: '' });
		expect(cellOf(job({ result: { ok: null, sources: [1, 2] } }))).toEqual({
			kind: 'sources',
			count: 2
		});
		expect(cellOf(job({ result: { sources: `a${ASTRAL}` } }))).toEqual({
			kind: 'sources',
			count: 2
		});
		expect(cellOf(job({ result: { sources: [] } }))).toEqual({ kind: 'nothing' });
		expect(cellOf(job({ result: {} }))).toEqual({ kind: 'nothing' });
	});
});

describe('the job status', () => {
	it('spins until the job has an error or a result', () => {
		expect(statusOf(job({ status: 'pending' }))).toEqual({
			spinner: true,
			progress: null,
			outcome: null
		});
		expect(statusOf(job({ result: {} })).spinner).toBe(true);
	});

	it('shows the progress beside whatever the job left', () => {
		const status = statusOf(
			job({
				status: 'running',
				progress: { percent: 40, message: 'm' },
				result: { ok: 1, errors: 0 }
			})
		);
		expect(status).toEqual({
			spinner: false,
			progress: { percent: '40', message: 'm' },
			outcome: { kind: 'counts', ok: '1', errors: '0' }
		});
	});

	it('shows the whole error, and a result it has no words for as JSON', () => {
		const long = 'x'.repeat(300);
		expect(statusOf(job({ error: long, result: { ok: 1 } })).outcome).toEqual({
			kind: 'error',
			text: long
		});
		expect(statusOf(job({ result: { sources: [1], erased: 'doc' } })).outcome).toEqual({
			kind: 'json',
			text: '{\n  "erased": "doc",\n  "sources": [\n    1\n  ]\n}'
		});
	});

	it('cuts a failed file’s reason at 120 characters', () => {
		const status = statusOf(
			job({
				type: 'dropzone_scan',
				result: { error: 1, files: [{ file: 'a', status: 'error', error: 'e'.repeat(130) }] }
			})
		);
		expect(status.outcome).toMatchObject({ kind: 'scan', lines: [{ error: 'e'.repeat(120) }] });
	});
});

describe('one look at a job’s status', () => {
	const answer = (status: number, redirected = false) => ({ status, redirected });

	it('is the job the pipeline gave, over or not', () => {
		const done = job({ status: 'done' });
		expect(looked(answer(200), done)).toEqual({ kind: 'job', job: done });
		expect(looked(answer(200), job({ status: 'running' }))).toMatchObject({ kind: 'job' });
	});

	it('is gone when the job was deleted meanwhile', () => {
		expect(looked(answer(404), { detail: 'Job not found' })).toEqual({ kind: 'gone' });
	});

	it('ends the looks when the answer sends the page elsewhere: signed out, or no access', () => {
		// fetch's `redirect: 'manual'` gives an opaque redirect, its status 0.
		expect(looked(answer(0, true), null)).toEqual({ kind: 'ended' });
	});

	it('keeps what is shown and looks again when there is nothing to go by', () => {
		for (const [status, body] of [
			[502, { detail: 'The pipeline did not answer' }],
			[500, null],
			[200, null],
			[200, []],
			[200, 'job'],
			[200, { job_id: 'x' }],
			[500, job()]
		] as const)
			expect(looked(answer(status), body), `${status} ${JSON.stringify(body)}`).toEqual({
				kind: 'again'
			});
		expect(looked(null, null)).toEqual({ kind: 'again' });
	});
});
