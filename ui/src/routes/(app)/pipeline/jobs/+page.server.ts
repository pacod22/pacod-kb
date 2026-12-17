// Recent jobs (web/routers/pipeline.py list_jobs): the pipeline's last 50, looked at again while
// one runs; restart and delete (restart_job, delete_job), the job named by the form, where the
// Python UI had it in the address.
import { error } from '@sveltejs/kit';
import type { JobList } from '#lib/api/pipeline.ts';
import { lastText } from '#lib/levels/publishing.ts';
import { pipelineOf } from '#lib/server/clients.ts';
import { deleteJob, restartJob } from '#lib/server/jobs.ts';
import { read } from '#lib/server/read.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, depends }) => {
	depends('kb:jobs');
	const listed = (await read(pipelineOf(locals).GET('/jobs'), 'The pipeline')) as Partial<JobList>;
	const jobs = listed.jobs ?? [];
	return { jobs, running: jobs.some((j) => String(j.status) === 'running') };
};

async function named(request: Request): Promise<string> {
	const id = lastText(await request.formData(), 'job');
	if (!id) error(400, 'No job was named.');
	return id;
}

export const actions: Actions = {
	restart: async ({ locals, request }) => restartJob(locals, await named(request)),
	delete: async ({ locals, request }) => deleteJob(locals, await named(request))
};
