/**
 * The pipeline's answers the pages read, typed by hand as `levels.ts` types kb-api's: its routes
 * return plain dicts, so the OpenAPI schema says nothing of them.
 */

/** A job (`pipeline/api.py`: `_create_job`, and `_job_from_row` for one read back from the
 * database). `result` is what the job's runner finished with; its shape depends on `type`. */
export interface Job {
	job_id: string;
	type: string;
	/** pending, running, done or error. */
	status: string;
	created_at: string;
	finished_at: string | null;
	params: Record<string, unknown>;
	result: Record<string, unknown> | null;
	error: string | null;
	/** `_update_job_progress`: how far a running job is; `percent` is a whole number. */
	progress: { current?: number; total?: number; percent?: number; message?: string } | null;
}

/** `GET /jobs`: the last 50, newest first. */
export interface JobList {
	jobs: Job[];
}

/** `POST /jobs/{id}/restart`: the new job. */
export interface Restarted {
	job_id: string;
	restarted_from: string;
}
