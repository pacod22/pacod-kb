/**
 * AI Management (web/routers/pipeline.py: ai_management, llm_config_panel, update_llm_config,
 * ping_gateway, save_gateway_config, reset_gateway_config, update_llm_prompt, usage_summary_panel,
 * ai_interactions_panel, ai_interaction_detail): an admin's alone, each load and action asking it
 * itself (the pipeline's area lets a viewer look, and layouts run for neither actions nor in
 * time). Each change answers `{ which, … }` done, or a `fail()` with `{ which, message }`, so the
 * page says it where the form is; a change done loads the page again, as `gateway-changed` did.
 * The gateway's key goes to the pipeline and nowhere else: no answer carries it.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type {
	GatewayConnection,
	GatewayState,
	Interactions,
	LlmState,
	Prompts,
	UsageOverview,
	UsageSummary
} from '#lib/api/pipeline.ts';
import { at } from '#lib/paths.ts';
import * as ai from '#lib/pipeline/ai.ts';
import type { Said } from '#lib/pipeline/ai.ts';
import { problemCode, problemText } from '#lib/problem.ts';
import * as py from '#lib/python.ts';
import { needRole, pipelineOf } from './clients.ts';
import { soft } from './read.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;

export const UNREAD = 'The pipeline’s answer could not be read.';
export const UNREADABLE = 'The filters in this address cannot be read.';
export const NO_CALL = 'No such AI call.';

const EMPTY_GATEWAY: GatewayState = {
	configured: false,
	url: '',
	models_missing: null,
	converter_model: '',
	security_model: '',
	extract_model: ''
};

const EMPTY_LLM: LlmState = { effective: {}, env_default: {}, available_models: [] };

const EMPTY_SUMMARY: UsageSummary = {
	totals: {},
	timeseries: [],
	model_series: [],
	by_model: [],
	by_provider: [],
	by_purpose: [],
	by_user: [],
	provider_options: [],
	model_options: []
};

const isDict = (x: unknown): x is Record<string, unknown> =>
	x !== null && typeof x === 'object' && !Array.isArray(x);

/** A refusal's status for `fail()`, which carries no 2xx. */
const failing = (status: number) => (status >= 400 ? status : 502);

/** The gateway and the Models (the page's first tab). */
export async function gatewayPage(locals: Locals) {
	needRole(locals, 'admin');
	const pipeline = pipelineOf(locals);
	const [gateway, conn, llm] = await Promise.all([
		soft<GatewayState>(pipeline.GET('/ai/gateway'), EMPTY_GATEWAY),
		soft<GatewayConnection>(pipeline.GET('/ai/gateway/config'), {}),
		soft<LlmState>(pipeline.GET('/llm-config'), EMPTY_LLM)
	]);
	return { gateway, conn, llm };
}

/** The Models panel's own address, which htmx asked again after the gateway changed: the page. */
export function modelsPanel(locals: Locals): never {
	needRole(locals, 'admin');
	redirect(303, at('/pipeline/ai-management'));
}

/** Usage and costs, for the filters in the address. */
export async function usagePage(locals: Locals, url: URL) {
	needRole(locals, 'admin');
	const filters = ai.usageFiltersOf(url.searchParams);
	const pipeline = pipelineOf(locals);
	const { bucket, provider, model, range_start, range_end } = filters;
	const [overview, summary] = await Promise.all([
		soft<UsageOverview>(pipeline.GET('/usage-events/overview'), {}),
		soft<UsageSummary>(
			pipeline.GET('/usage-events/summary', {
				params: { query: { bucket, provider, model, range_start, range_end } }
			}),
			EMPTY_SUMMARY
		)
	]);
	return { overview, summary, filters };
}

/** The AI calls, newest first, for the filters and the page in the address. */
export async function callsPage(locals: Locals, url: URL) {
	needRole(locals, 'admin');
	const filters = ai.callFiltersOf(url.searchParams);
	if (filters === null) error(400, UNREADABLE);
	const state = await soft<Interactions>(
		pipelineOf(locals).GET('/ai-interactions', { params: { query: { ...filters } } }),
		{ interactions: [], total: 0 }
	);
	return { state, filters };
}

/** One call, with what it was sent and answered. */
export async function callPage(locals: Locals, given: string) {
	needRole(locals, 'admin');
	const id = py.laxInt(given);
	if (id === null || id >= 2n ** 53n || id <= -(2n ** 53n)) error(404, NO_CALL);
	let answer;
	try {
		answer = await pipelineOf(locals).GET('/ai-interactions/{interaction_id}', {
			params: { path: { interaction_id: Number(id) } }
		});
	} catch {
		error(502, UNREAD);
	}
	const { data, error: e, response } = answer;
	if (response.status === 404) error(404, NO_CALL);
	if (response.status !== 200)
		error(failing(response.status), problemText(e, response.status, 'The pipeline'));
	if (!isDict(data)) error(502, UNREAD);
	// An empty answer: Python drew "No interaction".
	if (Object.keys(data).length === 0) error(404, NO_CALL);
	return { call: data };
}

/** The prompts' texts. */
export async function promptsPage(locals: Locals) {
	needRole(locals, 'admin');
	const prompts = await soft<Prompts>(pipelineOf(locals).GET('/llm-prompts'), { prompts: [] });
	return { prompts };
}

/** Tests the gateway: its model list (free), or one tiny call through the conversion model
 * (billed, and recorded as usage). A test that fails is said, not refused. */
export async function ping(locals: Locals, form: FormData): Promise<Said> {
	needRole(locals, 'admin');
	const mode = ai.lastOf(form).get('mode') ?? 'models';
	const failed = (why: string): Said => ({ which: 'ping', ping: { ok: false, mode, error: why } });
	let answer;
	try {
		answer = await pipelineOf(locals).POST('/ai/gateway/ping', {
			body: { mode: mode === 'completion' ? 'completion' : 'models' }
		});
	} catch {
		return failed(UNREAD);
	}
	const { data, error: e, response } = answer;
	if (!response.ok) return failed(problemText(e, response.status, 'The pipeline'));
	if (!isDict(data)) return failed(UNREAD);
	return { which: 'ping', ping: data };
}

/** The gateway's connection: only what changed is sent. */
export async function saveGateway(locals: Locals, form: FormData) {
	needRole(locals, 'admin');
	const refused = (status: number, message: string) =>
		fail(status, { which: 'gateway', message } satisfies Said);
	const { body, error: why } = ai.gatewayBody(ai.lastOf(form));
	if (why !== null) return refused(400, why);
	if (Object.keys(body).length === 0) return refused(400, 'Nothing changed.');
	const { error: e, response } = await pipelineOf(locals).PUT('/ai/gateway/config', {
		body,
		parseAs: 'text'
	});
	if (problemCode(e) === 'unreachable')
		return refused(502, problemText(e, response.status, 'The pipeline'));
	if (response.status !== 200)
		return refused(failing(response.status), ai.gatewayRefusal(e, response.status));
	return { which: 'gateway', saved: true } satisfies Said;
}

/** The gateway's connection back to the deployment's. */
export async function resetGateway(locals: Locals) {
	needRole(locals, 'admin');
	const { error: e, response } = await pipelineOf(locals).DELETE('/ai/gateway/config', {
		parseAs: 'text'
	});
	if (!response.ok)
		return fail(failing(response.status), {
			which: 'gateway',
			message: problemText(e, response.status, 'The pipeline')
		} satisfies Said);
	return { which: 'gateway', saved: true } satisfies Said;
}

/** The models and their settings. A refusal keeps what was sent on the form. */
export async function saveModels(locals: Locals, form: FormData) {
	needRole(locals, 'admin');
	const { body, refused } = ai.modelsBody(form);
	const kept = (status: number, message: string) =>
		fail(status, { which: 'models', message, typed: ai.typedOf(form) } satisfies Said);
	// nan or inf (Python's httpx would not send it), or an int past 2^53 (the pipeline's 422).
	if (refused !== null) return kept(refused === ai.INVALID ? 422 : 400, refused);
	let answer;
	try {
		answer = await pipelineOf(locals).PATCH('/llm-config', { body });
	} catch {
		return kept(502, UNREAD);
	}
	const { data, error: e, response } = answer;
	if (response.status === 409 || response.status === 422)
		return kept(response.status, ai.modelsRefusal(ai.got(e, 'detail')));
	if (!response.ok)
		return kept(failing(response.status), problemText(e, response.status, 'The pipeline'));
	if (!isDict(data)) return kept(502, UNREAD);
	return { which: 'models', saved: true } satisfies Said;
}

/** A prompt's text; one the reading agent's version sets is refused (409). */
export async function savePrompt(locals: Locals, form: FormData) {
	needRole(locals, 'admin');
	const last = ai.lastOf(form);
	const id = last.get('prompt') ?? '';
	const refused = (status: number, message: string) =>
		fail(status, { which: 'prompt', message } satisfies Said);
	if (!id) return refused(400, 'No prompt was named.');
	const { error: e, response } = await pipelineOf(locals).PATCH('/llm-prompts/{prompt_id}', {
		params: { path: { prompt_id: id } },
		body: { value: last.get('value') ?? '' },
		parseAs: 'text'
	});
	if (response.status === 409) {
		const said = ai.promptRefusal(ai.got(e, 'detail'));
		if (said !== null) return refused(409, said);
	}
	if (!response.ok)
		return refused(failing(response.status), problemText(e, response.status, 'The pipeline'));
	return { which: 'prompt', saved: true } satisfies Said;
}
