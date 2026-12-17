// A job's page (web/routers/pipeline.py job_detail_page), with its restart and delete.
import type { Job } from '#lib/api/pipeline.ts';
import { pipelineOf } from '#lib/server/clients.ts';
import { deleteJob, restartJob } from '#lib/server/jobs.ts';
import { read } from '#lib/server/read.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const job = (await read(
		pipelineOf(locals).GET('/jobs/{job_id}', { params: { path: { job_id: params.job_id } } }),
		'The pipeline'
	)) as unknown as Job;
	return { job };
};

export const actions: Actions = {
	restart: async ({ locals, params }) => restartJob(locals, params.job_id),
	delete: async ({ locals, params }) => deleteJob(locals, params.job_id)
};
