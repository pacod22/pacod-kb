/**
 * Restarting and deleting a job (web/routers/pipeline.py restart_job, delete_job), for the jobs
 * list and a job's page alike. Done, each goes where the Python UI's form went without htmx: the
 * new job's page, or the list. Refused, the pipeline's reason is said on the form, or the Python
 * UI's own sentence when it gave none.
 */
import { fail, redirect } from '@sveltejs/kit';
import type { Restarted } from '#lib/api/pipeline.ts';
import { at } from '#lib/paths.ts';
import { problemText } from '#lib/problem.ts';
import { head } from '#lib/python.ts';
import { pipelineOf } from './clients.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;

const LIST = at('/pipeline/jobs');

export async function restartJob(locals: Locals, id: string) {
	const { data, error, response } = await pipelineOf(locals).POST('/jobs/{job_id}/restart', {
		params: { path: { job_id: id } }
	});
	if (!response.ok)
		return fail(response.status, {
			message: problemText(
				error,
				response.status,
				'The pipeline',
				`failed to restart job ${head(id, 8)}`
			)
		});
	const raw = (data as Partial<Restarted> | undefined)?.job_id;
	const fresh = raw ? String(raw).trim() : '';
	redirect(303, fresh ? `${LIST}/${encodeURIComponent(fresh)}/view` : LIST);
}

export async function deleteJob(locals: Locals, id: string) {
	const { error, response } = await pipelineOf(locals).DELETE('/jobs/{job_id}', {
		params: { path: { job_id: id } }
	});
	if (!response.ok)
		return fail(response.status, {
			message: problemText(
				error,
				response.status,
				'The pipeline',
				`failed to delete job ${head(id, 8)}`
			)
		});
	redirect(303, LIST);
}
