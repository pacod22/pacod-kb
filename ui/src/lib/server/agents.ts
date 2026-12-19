/**
 * The Agent editor (web/routers/agents.py): the reading agent's draft, laid out, its settings in
 * one form; Save keeps the form as the draft, the live check says what is wrong with it unsaved,
 * "Inherit everything" empties it; Deploy to dev and Publish freeze it as a version (saved first
 * when the form differs), and the Versions tab rolls back to a release or loads a version into
 * the draft. An admin's area: the gate refuses anyone else before a load, an action or the check
 * runs, and the refused get no clients. The Test tab's reads and test readings are
 * `agent-test.ts`'s; the AI assistant's texts for a step are asked here (`assistStep`).
 *
 * Each change is sent with the draft's revision the page showed: a change to a draft changed
 * meanwhile is refused (409), and the page shows the draft as it is now.
 */
import { error, fail } from '@sveltejs/kit';
import * as assist from '#lib/agents/assist.ts';
import * as agents from '#lib/agents/editor.ts';
import type { Tab } from '#lib/agents/editor.ts';
import * as versions from '#lib/agents/versions.ts';
import type {
	AgentDeployments,
	AgentEffective,
	AgentGraph,
	AgentIssue,
	AgentReader,
	AgentRegistry,
	AgentSaved,
	AgentVersions
} from '#lib/api/pipeline.ts';
import type { TypeList } from '#lib/api/levels.ts';
import { problemCode } from '#lib/problem.ts';
import * as py from '#lib/python.ts';
import { UNREADABLE, testView } from './agent-test.ts';
import type { PipelineApi } from './api.ts';
import { kbOf, pipelineOf } from './clients.ts';

export { UNREADABLE };

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;

/** What the page's address may hold, as FastAPI read it (`max_length`, in characters). */
const QUERY: [string, number][] = [
	['step', 40],
	['tab', 20],
	['space', 64],
	['document', 64]
];
export const NO_REVISION = 'The form did not say which revision of the draft it was made from.';
export const NO_VERSION = 'The form did not say which version it is about.';
/** A change answered with no JSON, or a save without the revision it made (Python: a 500). */
export const UNREAD = "The pipeline's answer cannot be read.";

/** One of the installation's types, for the type map's key suggestions (and the assistant). */
export interface TypeKey {
	key: string;
	name: string;
	about: string;
}

/** What an action answers: said in the editor's banner, with the step and tab to show. */
export interface Answer {
	tone: 'good' | 'bad';
	message: string;
	/** The issues a refusal names. */
	refused: AgentIssue[];
	view: { step: string; tab: string };
	/** The draft was changed meanwhile: the page reads it again. */
	stale?: boolean;
	/** The form was saved before what was asked was refused: the page reads the draft again. */
	saved?: boolean;
}

const isDict = (x: unknown): x is Record<string, unknown> =>
	x !== null && typeof x === 'object' && !Array.isArray(x);

/** A graph as the pipeline's schema has it: a dict. */
const asDict = (graph: AgentGraph) => graph as unknown as Record<string, unknown>;

/** `_get`: the JSON of a 200 that is an object, else null. */
async function got<T>(call: Promise<{ data?: unknown; response: Response }>): Promise<T | null> {
	try {
		const { data, response } = await call;
		return response.status === 200 && isDict(data) ? (data as T) : null;
	} catch {
		return null;
	}
}

/** The installation's types (`_types`): none when kb-api cannot say. */
async function typeKeys(locals: Locals): Promise<TypeKey[]> {
	const listed = await got<TypeList>(kbOf(locals).GET('/v1/types'));
	const types = listed && Array.isArray(listed.types) ? listed.types : [];
	return types
		.slice(0, 200)
		.filter((t) => isDict(t) && Boolean(t.key))
		.map((t) => ({
			key: py.head(py.str(t.key), 64),
			name: py.head(py.str(t.plural || t.name || ''), 200),
			about: py.head(py.str(t.about || ''), 1000)
		}));
}

/** The page: the editor, or that the pipeline cannot show it. */
export async function editorPage(locals: Locals, url: URL) {
	const asked: Record<string, string> = {};
	for (const [name, longest] of QUERY) {
		const all = url.searchParams.getAll(name);
		const value = all.length ? all[all.length - 1] : '';
		if (py.length(value) > longest) error(400, UNREADABLE);
		asked[name] = value;
	}
	const pipeline = pipelineOf(locals);
	const [registry, reader] = await Promise.all([
		got<AgentRegistry>(pipeline.GET('/agents/registry')),
		got<AgentReader>(pipeline.GET('/agents/reader'))
	]);
	if (registry === null || reader === null) return { unavailable: true as const };
	const [base, draft, keys, listed, log, test] = await Promise.all([
		got<AgentEffective>(
			pipeline.GET('/agents/reader/effective', { params: { query: { source: 'base' } } })
		),
		got<AgentEffective>(
			pipeline.GET('/agents/reader/effective', { params: { query: { source: 'draft' } } })
		),
		typeKeys(locals),
		// Read with every page, where Python read them when the tab was first opened: switching to
		// it then reads nothing.
		got<AgentVersions>(pipeline.GET('/agents/reader/versions')),
		got<AgentDeployments>(pipeline.GET('/agents/reader/deployments')),
		// The Test tab's, when the address asks for it (as Python): else the tab asks itself.
		asked.tab === 'test' ? testView(locals, asked.space, asked.document) : null
	]);
	return {
		unavailable: false as const,
		editor: agents.editorOf(registry, reader, base, draft, asked.step, asked.tab),
		versions: versions.versionsOf(reader.published, reader.dev, listed?.versions, log?.deployments),
		typeKeys: keys.map(({ key, name }) => ({ key, name })),
		test
	};
}

/** The stored draft, the draft as the form has it, and the steps' types (`_draft_and_form`):
 * null when the pipeline cannot be asked. */
async function draftAndForm(pipeline: PipelineApi, form: agents.Form) {
	const [registry, reader] = await Promise.all([
		got<AgentRegistry>(pipeline.GET('/agents/registry')),
		got<AgentReader>(pipeline.GET('/agents/reader'))
	]);
	if (registry === null || reader === null) return null;
	const types = new Map(registry.node_types.map((nt) => [nt.type, nt]));
	return {
		stored: reader.draft,
		graph: agents.graphFromForm(reader.draft, types, form),
		types
	};
}

/** `_int(value) or 0`: the revision the form says, or 0. */
function revisionOf(form: agents.Form): number {
	const read = py.int(form.get('revision') ?? 'None');
	return read === null ? 0 : Number(read);
}

const said = (
	status: number,
	message: string,
	view: Answer['view'],
	refused: AgentIssue[] = [],
	saved = false
) =>
	fail(status >= 400 ? status : 502, {
		tone: 'bad',
		message,
		refused,
		view,
		...(message === agents.STALE ? { stale: true } : {}),
		...(saved ? { saved: true } : {})
	} satisfies Answer);

/** A change the pipeline answered: done (said as `done`), or its refusal. */
function answered(
	e: unknown,
	response: Response,
	view: Answer['view'],
	done: (data: unknown) => string,
	data: unknown,
	saved = false
) {
	if (problemCode(e) === 'unreachable') return said(503, agents.UNAVAILABLE, view, [], saved);
	if (response.status === 200)
		return { tone: 'good', message: done(data), refused: [], view } satisfies Answer;
	const [message, issues] = agents.problemOf(response.status, e);
	return said(response.status, message, view, issues, saved);
}

/** A change sent: null when its answer, a 2xx, is no JSON (openapi-fetch's reading of it
 * throws). */
async function sending<T>(call: Promise<T>): Promise<T | null> {
	try {
		return await call;
	} catch {
		return null;
	}
}

/** A whole number a form gives as FastAPI read `Form(...)` (pydantic's lax int, the last of it),
 * or null: none, one it could not read, or one JSON cannot carry. */
function laxField(data: FormData, name: string): number | null {
	const given = data.getAll(name);
	const last = given.length ? given[given.length - 1] : null;
	const read = typeof last === 'string' ? py.laxInt(last) : null;
	return read === null ||
		read > BigInt(Number.MAX_SAFE_INTEGER) ||
		read < -BigInt(Number.MAX_SAFE_INTEGER)
		? null
		: Number(read);
}

/** The form saved first when it differs from the stored draft, as pacod-ap's Deploy and Publish
 * do (`_saved_first`): the revision to act on and whether it was saved, or what to answer. */
async function savedFirst(
	pipeline: PipelineApi,
	form: agents.Form,
	view: Answer['view']
): Promise<{ revision: number; saved: boolean } | { answer: ReturnType<typeof said> }> {
	const drafted = await draftAndForm(pipeline, form);
	if (drafted === null) return { answer: said(503, agents.UNAVAILABLE, view) };
	const revision = revisionOf(form);
	if (agents.isUnchanged(drafted.graph, drafted.stored)) return { revision, saved: false };
	const put = await sending(
		pipeline.PUT('/agents/reader/draft', { body: { graph: asDict(drafted.graph), revision } })
	);
	if (put === null) return { answer: said(502, UNREAD, view, [], true) };
	const { data, error: e, response } = put;
	if (problemCode(e) === 'unreachable') return { answer: said(503, agents.UNAVAILABLE, view) };
	if (response.status !== 200) {
		const [message, issues] = agents.problemOf(response.status, e);
		return { answer: said(response.status, message, view, issues) };
	}
	const made = isDict(data) ? data.revision : undefined;
	if (typeof made !== 'number' || !Number.isSafeInteger(made))
		return { answer: said(502, UNREAD, view, [], true) };
	return { revision: made, saved: true };
}

/** Publish the draft as the form has it (saved first when it differs): readings from now on run
 * it. The release note is the form's, its first 500 characters. */
export async function publishDraft(locals: Locals, data: FormData) {
	const pipeline = pipelineOf(locals);
	const form = agents.formOf(data);
	const view = agents.viewOf(form.get);
	const first = await savedFirst(pipeline, form, view);
	if ('answer' in first) return first.answer;
	const note = py.head(form.get('note') ?? '', versions.NOTE_LONGEST);
	const posted = await sending(
		pipeline.POST('/agents/reader/publish', { body: { revision: first.revision, note } })
	);
	if (posted === null) return said(502, UNREAD, view, [], first.saved);
	const { data: done, error: e, response } = posted;
	return answered(
		e,
		response,
		view,
		(answer) => versions.publishedSaid(first.saved, versions.numberOf(answer, 'published')),
		done,
		first.saved
	);
}

/** Make the draft as the form has it (saved first when it differs) the dev version, which test
 * readings run. */
export async function deployDraft(locals: Locals, data: FormData) {
	const pipeline = pipelineOf(locals);
	const form = agents.formOf(data);
	const view = agents.viewOf(form.get);
	const first = await savedFirst(pipeline, form, view);
	if ('answer' in first) return first.answer;
	const posted = await sending(
		pipeline.POST('/agents/reader/deploy-dev', { body: { revision: first.revision } })
	);
	if (posted === null) return said(502, UNREAD, view, [], first.saved);
	const { data: done, error: e, response } = posted;
	return answered(
		e,
		response,
		view,
		(answer) => versions.deployedSaid(first.saved, versions.numberOf(answer, 'dev')),
		done,
		first.saved
	);
}

/** The Versions tab, where rolling back and loading leave the page. */
const VERSIONS = { step: '', tab: 'versions' satisfies Tab };

/** Readings from now on run an earlier release. */
export async function rollBack(locals: Locals, data: FormData) {
	const pipeline = pipelineOf(locals);
	const id = laxField(data, 'version_id');
	if (id === null) return said(400, NO_VERSION, VERSIONS);
	const posted = await sending(
		pipeline.POST('/agents/reader/rollback', { body: { version_id: id } })
	);
	if (posted === null) return said(502, UNREAD, VERSIONS);
	const { data: done, error: e, response } = posted;
	return answered(
		e,
		response,
		VERSIONS,
		(answer) => versions.ROLLED_BACK(versions.numberOf(answer, 'published')),
		done
	);
}

/** The draft becomes a copy of a version (`load_version`). */
export async function loadVersion(locals: Locals, data: FormData) {
	const pipeline = pipelineOf(locals);
	const id = laxField(data, 'version_id');
	if (id === null) return said(400, NO_VERSION, VERSIONS);
	const revision = laxField(data, 'revision');
	if (revision === null) return said(400, NO_REVISION, VERSIONS);
	const posted = await sending(
		pipeline.POST('/agents/reader/draft/reset', { body: { version_id: id, revision } })
	);
	if (posted === null) return said(502, UNREAD, VERSIONS);
	const { data: done, error: e, response } = posted;
	return answered(e, response, VERSIONS, () => versions.LOADED, done);
}

/** Save the draft as the form has it, over the revision the page showed. A form that changes
 * nothing saves nothing: the revision stays, so no one else's open page goes stale. */
export async function saveDraft(locals: Locals, data: FormData) {
	const pipeline = pipelineOf(locals);
	const form = agents.formOf(data);
	const view = agents.viewOf(form.get);
	const drafted = await draftAndForm(pipeline, form);
	if (drafted === null) return said(503, agents.UNAVAILABLE, view);
	if (agents.isUnchanged(drafted.graph, drafted.stored))
		return {
			tone: 'good',
			message: 'Nothing to save: the draft is as it was.',
			refused: [],
			view
		} satisfies Answer;
	const body = { graph: asDict(drafted.graph), revision: revisionOf(form) };
	const {
		data: saved,
		error: e,
		response
	} = await pipeline.PUT('/agents/reader/draft', {
		body
	});
	return answered(
		e,
		response,
		view,
		(answer) =>
			agents.errorCount(answer as AgentSaved)
				? 'Saved, with errors to fix before it can go out.'
				: 'Draft saved.',
		saved
	);
}

/** The draft sets nothing of its own again: every setting is inherited. */
export async function adoptDraft(locals: Locals, data: FormData) {
	const pipeline = pipelineOf(locals);
	const view = { step: '', tab: 'agent' satisfies Tab };
	const revision = laxField(data, 'revision');
	if (revision === null) return said(400, NO_REVISION, view);
	const {
		data: done,
		error: e,
		response
	} = await pipeline.POST('/agents/reader/adopt', {
		body: { revision }
	});
	return answered(e, response, view, () => 'The draft sets nothing of its own any more.', done);
}

/** What would be wrong with the draft as the form has it now, unsaved (`check`): no issues when
 * the pipeline cannot say (saving will). */
export async function checkDraft(
	locals: Locals,
	data: FormData
): Promise<{ issues: AgentIssue[] }> {
	const pipeline = pipelineOf(locals);
	const drafted = await draftAndForm(pipeline, agents.formOf(data));
	if (drafted === null) return { issues: [] };
	try {
		const { data: checked, response } = await pipeline.POST('/agents/reader/validate', {
			body: { graph: asDict(drafted.graph) }
		});
		const issues = isDict(checked) ? checked.issues : null;
		return { issues: response.status === 200 && Array.isArray(issues) ? issues : [] };
	} catch {
		return { issues: [] };
	}
}

/** What the assistant answers the page (`assist`, _assist.html's context): its suggestion (the
 * pipeline's answer as it came), or why there is none; and the step's settings' titles and widgets,
 * by which the suggestion's texts are named and applied. */
export interface Assisted {
	error: string | null;
	suggestion: unknown;
	titles: Record<string, unknown>;
	widgets: Record<string, unknown>;
}

/** The assistant's texts for a step of the draft as the form has it, unsaved, as the admin asks
 * (`assist`): a suggestion, which Apply puts in the form; saved only with it. It calls a model,
 * which is billed. */
export async function assistStep(locals: Locals, step: string, data: FormData): Promise<Assisted> {
	const pipeline = pipelineOf(locals);
	const form = agents.formOf(data);
	const { instruction, field } = assist.askedOf(form, step);
	const out: Assisted = { error: null, suggestion: null, titles: {}, widgets: {} };
	const drafted = await draftAndForm(pipeline, form);
	if (drafted === null) return { ...out, error: agents.UNAVAILABLE };
	const node = drafted.graph.nodes.find((n) => n.id === step);
	if (!node) return { ...out, error: assist.NO_STEP };
	const labelled = { ...out, ...assist.labelsOf(drafted.types.get(node.type)) };
	if (!instruction) return { ...labelled, error: assist.NO_INSTRUCTION };
	const body = {
		graph: asDict(drafted.graph),
		node_id: step,
		instruction: py.head(instruction, assist.INSTRUCTION_LONGEST),
		types: await typeKeys(locals),
		...(field === null ? {} : { field })
	};
	const posted = await sending(pipeline.POST('/agents/reader/assist', { body }));
	if (posted === null) return { ...labelled, error: UNREAD };
	const { data: answer, error: e, response } = posted;
	if (problemCode(e) === 'unreachable') return { ...labelled, error: agents.UNAVAILABLE };
	if (response.status !== 200)
		return { ...labelled, error: agents.problemOf(response.status, e)[0] };
	return { ...labelled, suggestion: answer };
}
