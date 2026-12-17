// A job, for the job status a page shows to look at again (web/routers/pipeline.py job_status,
// which answered the fragment htmx polled): the pipeline's job as JSON, or its refusal.
import { json } from '@sveltejs/kit';
import { problemText } from '#lib/problem.ts';
import { pipelineOf } from '#lib/server/clients.ts';
import type { RequestHandler } from './$types';

const FRESH = { 'cache-control': 'no-store' };

export const GET: RequestHandler = async ({ locals, params }) => {
	const { data, error, response } = await pipelineOf(locals).GET('/jobs/{job_id}', {
		params: { path: { job_id: params.job_id } }
	});
	if (response.ok && data) return json(data, { headers: FRESH });
	const status = response.status || 502;
	return json({ detail: problemText(error, status, 'The pipeline') }, { status, headers: FRESH });
};
