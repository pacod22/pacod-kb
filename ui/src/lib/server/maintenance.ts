/**
 * The dashboard's changes (web/routers/pipeline.py): the configuration's switches, the active
 * collection and project, and the maintenance jobs. Each answers `{ which, job? }` done, or a
 * `fail()` with `{ which, message }`, so the page says it where the form is. A project's
 * regenerate and convert are also its own page's (4c), through the same functions; a document's
 * re-index is the documents' (4d), its outcome naming the document.
 */
import { fail } from '@sveltejs/kit';
import type { Started } from '#lib/api/pipeline.ts';
import type { Outcome, Which } from '#lib/pipeline/dashboard.ts';
import { problemText } from '#lib/problem.ts';
import type { PipelineApi } from './api.ts';
import { needRole, pipelineOf } from './clients.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;

type Answer = { data?: unknown; error?: unknown; response: Response };

const refused = (which: Which, status: number, message: string, doc?: string) =>
	fail(status, { which, message, ...(doc !== undefined && { doc }) } satisfies Outcome);

/** The settings each switch sets, and whose it is: the content scan and the converter are an
 * admin's (they change what every document goes through, and the converter spends money). */
const SWITCHES = {
	security: { key: 'content_security_enabled', role: 'admin' },
	converter: { key: 'llm_converter_enabled', role: 'admin' },
	language: { key: 'language_validation_enabled', role: 'editor' }
} as const;

export async function setSwitch(
	locals: Locals,
	which: keyof typeof SWITCHES,
	enabled: boolean
): Promise<Outcome | ReturnType<typeof refused>> {
	needRole(locals, SWITCHES[which].role);
	const { error, response } = await pipelineOf(locals).POST('/settings', {
		body: { [SWITCHES[which].key]: enabled }
	});
	if (!response.ok)
		return refused(which, response.status, problemText(error, response.status, 'The pipeline'));
	return { which };
}

/** Another collection or project, while no job runs. */
export async function switchTo(locals: Locals, which: 'collection' | 'project', to: string) {
	const pipeline = pipelineOf(locals);
	if (!to) return refused(which, 400, `No ${which} was chosen.`);
	const { error, response } = await pipeline.POST('/settings', {
		body: which === 'collection' ? { active_collection: to } : { active_project: to }
	});
	if (response.status === 409) return refused(which, 409, 'Cannot switch while a job is running.');
	if (!response.ok)
		return refused(which, response.status, problemText(error, response.status, 'The pipeline'));
	return { which } satisfies Outcome;
}

/** A job the pipeline queued: its id, or why there is none. */
async function started(
	which: Which,
	call: Promise<Answer>,
	said: (problem: string, status: number) => string,
	doc?: string
) {
	const { data, error, response } = await call;
	if (!response.ok)
		return refused(
			which,
			response.status,
			said(problemText(error, response.status, 'The pipeline'), response.status),
			doc
		);
	const job = (data as Partial<Started> | undefined)?.job_id;
	if (typeof job !== 'string' || !job)
		return refused(which, 502, 'The pipeline started no job.', doc);
	return { which, job, ...(doc !== undefined && { doc }) } satisfies Outcome;
}

const as = (problem: string) => problem;

/** Rebuild the active project's index from its stored documents. */
export function rebuild(locals: Locals) {
	return started('rebuild', pipelineOf(locals).POST('/rebuild'), (problem, status) =>
		status === 409 ? 'Another job is already running' : problem
	);
}

/** Ingest what was dropped in the watch folder. */
export function scanDropzone(locals: Locals) {
	return started('scan', pipelineOf(locals).POST('/dropzone/scan'), as);
}

/** Fetch the watched addresses again, and ingest what changed. */
export function runWatch(locals: Locals) {
	return started('watch', pipelineOf(locals).POST('/watch'), as);
}

function forProject(
	locals: Locals,
	which: 'regenerate' | 'convert',
	slug: string,
	call: (pipeline: PipelineApi) => Promise<Answer>
) {
	const pipeline = pipelineOf(locals);
	if (!slug) return refused(which, 400, 'No project was named.');
	const what = which === 'regenerate' ? 'regeneration' : 'conversion';
	return started(which, call(pipeline), (problem) => `Failed to start ${what}: ${problem}`);
}

/** A project's documents listed again from its Qdrant collection. */
export function regenerate(locals: Locals, slug: string) {
	return forProject(locals, 'regenerate', slug, (pipeline) =>
		pipeline.POST('/projects/{slug}/regenerate-from-vector-db', {
			params: { path: { slug } }
		})
	);
}

/** A project's documents converted again, without indexing them. */
export function convertWithoutIndex(locals: Locals, slug: string) {
	return forProject(locals, 'convert', slug, (pipeline) =>
		pipeline.POST('/projects/{slug}/convert-without-index', { params: { path: { slug } } })
	);
}

/** A shared document read and indexed again (the list's rows, and its own page). Refused, the
 * pipeline's reason is said (the Python UI answered 500, and htmx showed nothing). */
export function reindex(locals: Locals, doc: string) {
	const pipeline = pipelineOf(locals);
	if (!doc) return refused('reindex', 400, 'No document was named.', doc);
	return started(
		'reindex',
		pipeline.POST('/reindex/{doc_id}', { params: { path: { doc_id: doc } } }),
		as,
		doc
	);
}
