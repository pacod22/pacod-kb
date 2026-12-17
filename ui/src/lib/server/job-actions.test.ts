// The jobs pages against a stub pipeline (web/routers/pipeline.py list_jobs, job_status,
// job_detail_page, restart_job, delete_job): what they ask the pipeline, and what they make of its
// answers.
import { describe, expect, it } from 'vitest';
import type { Job } from '#lib/api/pipeline.ts';
import { GET as jobAnswer } from '../../routes/(app)/pipeline/jobs/[job_id]/+server.ts';
import {
	actions as onJob,
	load as jobPage
} from '../../routes/(app)/pipeline/jobs/[job_id]/view/+page.server.ts';
import {
	actions as onJobs,
	load as jobsPage
} from '../../routes/(app)/pipeline/jobs/+page.server.ts';
import { event, formOf, ok, stubKbApi, viewing } from './stub-kb-api.ts';

const stub = stubKbApi();

const ID = '0123456789abcdef0123456789abcdef';
const NEW = 'fedcba9876543210fedcba9876543210';

const job = (more: Partial<Job> = {}): Job => ({
	job_id: ID,
	type: 'rebuild',
	status: 'done',
	created_at: '2026-12-17T10:00:00.123456+00:00',
	finished_at: '2026-12-17T10:01:00.123456+00:00',
	params: {},
	result: { ok: 3, errors: 0 },
	error: null,
	progress: null,
	...more
});

const said = (detail: unknown, status: number) => [{ status, body: { detail } }];

async function outcome(
	call: unknown
): Promise<{ status: number; location?: string; body?: unknown }> {
	try {
		const result = (await call) as { status?: number; data?: unknown } | undefined;
		return { status: result?.status ?? 200, body: result?.data ?? result };
	} catch (e) {
		const thrown = e as { status: number; location?: string; body?: unknown };
		return { status: thrown.status, location: thrown.location, body: thrown.body };
	}
}

const sent = () => stub.sent.map((s) => `${s.method} ${s.path}`);

const listing = () => ({ ...(viewing('/pipeline/jobs') as object), depends: () => {} }) as never;
const viewingJob = (id = ID) =>
	({ ...(viewing(`/pipeline/jobs/${id}/view`) as object), params: { job_id: id } }) as never;
const onTheList = (pairs: [string, string][]) => event(formOf(pairs), {});
const onItsPage = (id = ID) => event(formOf([]), { job_id: id });

describe('the jobs list', () => {
	it('is the pipeline’s jobs, looked at again while one runs', async () => {
		stub.answers['GET /jobs'] = ok({ jobs: [job(), job({ job_id: NEW, status: 'pending' })] });
		expect(await jobsPage(listing())).toMatchObject({ running: false });
		stub.answers['GET /jobs'] = ok({ jobs: [job(), job({ job_id: NEW, status: 'running' })] });
		const shown = (await jobsPage(listing())) as { jobs: Job[]; running: boolean };
		expect(shown.running).toBe(true);
		expect(shown.jobs.map((j) => j.job_id)).toEqual([ID, NEW]);
	});

	it('is empty when the pipeline lists none', async () => {
		stub.answers['GET /jobs'] = ok({});
		expect(await jobsPage(listing())).toEqual({ jobs: [], running: false });
	});

	it('is the pipeline’s refusal, or that it did not answer', async () => {
		stub.answers['GET /jobs'] = said('no', 500);
		expect(await outcome(jobsPage(listing()))).toMatchObject({
			status: 500,
			body: { message: 'no' }
		});
		delete stub.answers['GET /jobs'];
		expect(await outcome(jobsPage(listing()))).toMatchObject({
			status: 502,
			body: { message: 'The pipeline did not answer' }
		});
	});

	it('asks as the UI, for the person', async () => {
		stub.answers['GET /jobs'] = ok({ jobs: [] });
		await jobsPage(listing());
		expect(stub.sent[0].headers.get('x-api-key')).toBe('the-key');
		expect(stub.sent[0].headers.get('x-kb-actor')).toBe('usr_me');
	});
});

describe('a job’s page', () => {
	it('is the job', async () => {
		stub.answers[`GET /jobs/${ID}`] = ok(job());
		expect(await jobPage(viewingJob())).toEqual({ job: job() });
	});

	it('is not found when the pipeline has no such job', async () => {
		stub.answers[`GET /jobs/${ID}`] = said('Job not found', 404);
		expect(await outcome(jobPage(viewingJob()))).toMatchObject({
			status: 404,
			body: { message: 'Job not found' }
		});
	});

	it('names the job in one segment of the pipeline’s path, whatever it is', async () => {
		stub.answers['GET /jobs/a%2F..%2Fb%3Fc'] = said('Job not found', 404);
		await outcome(jobPage(viewingJob('a/../b?c')));
		expect(sent()).toEqual(['GET /jobs/a%2F..%2Fb%3Fc']);
	});
});

describe('the job status a page looks at again', () => {
	const asked = (id = ID) =>
		({ ...(viewing(`/pipeline/jobs/${id}`) as object), params: { job_id: id } }) as never;

	it('is the job as JSON, never kept by the browser', async () => {
		stub.answers[`GET /jobs/${ID}`] = ok(job({ status: 'running' }));
		const answer = await jobAnswer(asked());
		expect(answer.status).toBe(200);
		expect(answer.headers.get('cache-control')).toBe('no-store');
		expect(await answer.json()).toEqual(job({ status: 'running' }));
	});

	it('is the pipeline’s 404, or its reason with its status', async () => {
		stub.answers[`GET /jobs/${ID}`] = said('Job not found', 404);
		let answer = await jobAnswer(asked());
		expect([answer.status, await answer.json()]).toEqual([404, { detail: 'Job not found' }]);
		delete stub.answers[`GET /jobs/${ID}`];
		answer = await jobAnswer(asked());
		expect([answer.status, await answer.json()]).toEqual([
			502,
			{ detail: 'The pipeline did not answer' }
		]);
	});
});

describe('restarting a job', () => {
	it('goes to the new job’s page, from the list or the job’s own', async () => {
		stub.answers[`POST /jobs/${ID}/restart`] = ok({ job_id: NEW, restarted_from: ID });
		const landed = { status: 303, location: `/kb/pipeline/jobs/${NEW}/view` };
		expect(await outcome(onJobs.restart(onTheList([['job', ID]])))).toMatchObject(landed);
		expect(await outcome(onJob.restart(onItsPage()))).toMatchObject(landed);
		expect(sent()).toEqual([`POST /jobs/${ID}/restart`, `POST /jobs/${ID}/restart`]);
	});

	it('restarts the last job the form named, as Starlette read it', async () => {
		stub.answers[`POST /jobs/${NEW}/restart`] = ok({ job_id: ID });
		await outcome(
			onJobs.restart(
				onTheList([
					['job', ID],
					['job', NEW]
				])
			)
		);
		expect(sent()).toEqual([`POST /jobs/${NEW}/restart`]);
	});

	it('goes to the list when the pipeline names no new job', async () => {
		stub.answers[`POST /jobs/${ID}/restart`] = ok({ job_id: '  ' });
		expect(await outcome(onJob.restart(onItsPage()))).toMatchObject({
			status: 303,
			location: '/kb/pipeline/jobs'
		});
	});

	it('keeps the new job’s id in one segment of the address', async () => {
		stub.answers[`POST /jobs/${ID}/restart`] = ok({ job_id: ' a/b?c ' });
		expect(await outcome(onJob.restart(onItsPage()))).toMatchObject({
			location: '/kb/pipeline/jobs/a%2Fb%3Fc/view'
		});
	});

	it('says why the pipeline refused, or the Python UI’s sentence when it gave no reason', async () => {
		stub.answers[`POST /jobs/${ID}/restart`] = said('another job is already running', 409);
		expect(await outcome(onJob.restart(onItsPage()))).toEqual({
			status: 409,
			body: { message: 'another job is already running' }
		});
		stub.answers[`POST /jobs/${ID}/restart`] = [{ status: 500, body: {} }];
		expect(await outcome(onJobs.restart(onTheList([['job', ID]])))).toEqual({
			status: 500,
			body: { message: 'failed to restart job 01234567' }
		});
	});

	it('asks nothing of the pipeline when the form names no job', async () => {
		expect(await outcome(onJobs.restart(onTheList([])))).toMatchObject({ status: 400 });
		expect(await outcome(onJobs.restart(onTheList([['job', '']])))).toMatchObject({ status: 400 });
		expect(stub.sent).toEqual([]);
	});
});

describe('deleting a job', () => {
	it('goes back to the list', async () => {
		stub.answers[`DELETE /jobs/${ID}`] = ok({ deleted: ID });
		const landed = { status: 303, location: '/kb/pipeline/jobs' };
		expect(await outcome(onJobs.delete(onTheList([['job', ID]])))).toMatchObject(landed);
		expect(await outcome(onJob.delete(onItsPage()))).toMatchObject(landed);
		expect(sent()).toEqual([`DELETE /jobs/${ID}`, `DELETE /jobs/${ID}`]);
	});

	it('says why the pipeline refused, or the Python UI’s sentence when it gave no reason', async () => {
		stub.answers[`DELETE /jobs/${ID}`] = said('cannot delete a running job', 409);
		expect(await outcome(onJobs.delete(onTheList([['job', ID]])))).toEqual({
			status: 409,
			body: { message: 'cannot delete a running job' }
		});
		stub.answers[`DELETE /jobs/${ID}`] = [{ status: 404, body: {} }];
		expect(await outcome(onJob.delete(onItsPage()))).toEqual({
			status: 404,
			body: { message: 'failed to delete job 01234567' }
		});
	});

	it('names the job in one segment of the pipeline’s path', async () => {
		stub.answers['DELETE /jobs/x%2Fy'] = ok({});
		await outcome(onJobs.delete(onTheList([['job', 'x/y']])));
		expect(sent()).toEqual(['DELETE /jobs/x%2Fy']);
	});

	it('asks nothing of the pipeline when the form names no job', async () => {
		expect(await outcome(onJobs.delete(onTheList([])))).toMatchObject({ status: 400 });
		expect(stub.sent).toEqual([]);
	});
});
