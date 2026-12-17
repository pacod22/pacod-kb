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

/** `GET /settings` (`_settings_view`): the runtime switches, what is active, and the gateway's
 * state. Any key may be missing where the pages read it (they read `{}` when the call fails). */
export interface Settings {
	content_security_enabled?: boolean | null;
	llm_converter_enabled?: boolean | null;
	language_validation_enabled?: boolean | null;
	gateway_configured?: boolean | null;
	active_collection?: string | null;
	active_project?: string | null;
	[key: string]: unknown;
}

/** `GET /collections`: kb's Qdrant collections, and the active one. */
export interface Collections {
	collections?: { name?: string; points_count?: number | null }[] | null;
	active?: string | null;
}

/** A project of `GET /projects`, with its documents counted. */
export interface ProjectLine {
	slug: string;
	name: string;
	collection_name?: string;
	created_at?: string;
	description?: string;
	doc_count?: number;
}

/** `GET /projects`. */
export interface Projects {
	projects?: ProjectLine[] | null;
	active?: string | null;
}

/** A document's manifest, as far as the dashboard counts it (`GET /documents`). */
export interface Manifest {
	doc_id?: string;
	status?: string | null;
	valid_until?: string | null;
	[key: string]: unknown;
}

/** What a maintenance call answers when it has queued its job. */
export interface Started {
	job_id: string;
}
