/**
 * AI Management (web/routers/pipeline.py and its templates: ai_management.html,
 * _gateway_status_panel.html, _llm_config_panel.html, _llm_prompts_panel.html,
 * _usage_costs_panel.html, _ai_interactions_panel.html, _ai_interaction_detail.html): what the
 * router made of a form or an address, and what each panel showed of the pipeline's answers.
 * Pure, and held to the router's functions and Jinja's own rendering in the tests.
 *
 * A part Python could not draw (a 500: a token count that is no number, a cost that is text) is
 * drawn empty here. A value the pipeline sends as a float is written as Python wrote it (`120.0`):
 * JSON.parse cannot tell 120.0 from 120.
 */
import type { ChartSeries } from '#lib/components/charts/chart-theme.ts';
import { PALETTE } from '#lib/components/charts/chart-theme.ts';
import * as jinja from '#lib/jinja.ts';
import * as py from '#lib/python.ts';
import { truthy as formTruthy } from './ingest.ts';

type Dict = Record<string, unknown>;

const isDict = (x: unknown): x is Dict => x !== null && typeof x === 'object' && !Array.isArray(x);

/** `d.get(key)` of a dict, or `d.key` (Jinja tries the item of a dict): undefined when missing. */
export function got(d: unknown, key: string): unknown {
	return isDict(d) && Object.hasOwn(d, key) ? d[key] : undefined;
}

/** `container[key]` in a template (Jinja's `getitem`): a dict's item, or a list's item or a
 * string's character by an int index (True is 1; from the end when negative); undefined where
 * Jinja gave Undefined. */
export function subscript(container: unknown, key: unknown): unknown {
	const indexed =
		typeof container === 'string' ? [...container] : Array.isArray(container) ? container : null;
	if (indexed !== null)
		return typeof key === 'boolean' || (typeof key === 'number' && Number.isInteger(key))
			? indexed.at(Number(key))
			: undefined;
	return typeof key === 'string' ? got(container, key) : undefined;
}

/** `d.get(key, otherwise)`. */
export function getOr(d: unknown, key: string, otherwise: unknown): unknown {
	const value = got(d, key);
	return value === undefined ? otherwise : value;
}

/** `a or b`. */
export const or = (a: unknown, b: unknown) => (jinja.truthy(a) ? a : b);

/** `{{ value }}` of a value the pipeline sends as a float: `120.0`, as Python wrote it. */
export function floatShown(value: unknown): string {
	return typeof value === 'number' ? py.floatRepr(value) : jinja.shown(value);
}

/** `d.get(key, otherwise)` of a float the pipeline sends: the template's own default (an int)
 * when it sends none. */
export function floatOr(d: unknown, key: string, otherwise: string): string {
	const value = got(d, key);
	return value === undefined ? otherwise : floatShown(value);
}

/** `'%.Nf'|format(value)`: null where Python raised (a value that is no number). */
export function percent(value: unknown, digits: number): string | null {
	return typeof value === 'number' || typeof value === 'boolean'
		? py.fixed(Number(value), digits)
		: null;
}

/** `str(value)` of what a pipeline's refusal named: None when it named nothing. */
function str(value: unknown): string {
	return value === undefined ? 'None' : jinja.shown(value);
}

/** `for x in value`: a list's items, a string's characters, a dict's keys; null where Python
 * raised (a number, None). */
export function items(value: unknown): unknown[] | null {
	if (Array.isArray(value)) return value;
	if (typeof value === 'string') return [...value];
	if (isDict(value)) return Object.keys(value);
	return null;
}

/** `item in container`: a list's items (Python's ==), a dict's keys, a string's substrings. */
function contains(container: unknown, item: unknown): boolean {
	if (Array.isArray(container)) return container.some((x) => jinja.equal(x, item));
	if (isDict(container)) return typeof item === 'string' && Object.hasOwn(container, item);
	if (typeof container === 'string') return typeof item === 'string' && container.includes(item);
	return false;
}

/** `a + b + …` (Jinja's `+`, left to right): numbers added (a float's sum a float), strings
 * joined; null where Python raised. */
export function plus(...values: unknown[]): string | null {
	const number = (x: unknown) => typeof x === 'number' || typeof x === 'boolean';
	if (values.every(number)) {
		const sum = values.reduce<number>((a, x) => a + Number(x), 0);
		const float = values.some((x) => typeof x === 'number' && !Number.isInteger(x));
		return float ? py.floatRepr(sum) : jinja.shown(sum);
	}
	if (values.every((x) => typeof x === 'string')) return values.join('');
	return null;
}

/** What the forms of AI Management answer: done, or why not, said where the form is. */
export type Which = 'ping' | 'gateway' | 'models' | 'prompt';

export interface Said {
	which: Which;
	message?: string;
	saved?: boolean;
	/** A test's outcome: the pipeline's answer, or why there is none. */
	ping?: Record<string, unknown>;
	/** A refused save of the Models: what was sent, as the panel shows it. */
	typed?: Record<string, unknown>;
}

// ---- the forms, as the router read them ---------------------------------------------------------

/** The last value of each field, as `dict(await request.form())` kept it. */
export function lastOf(form: FormData): Map<string, string> {
	const out = new Map<string, string>();
	for (const [key, value] of form) out.set(key, typeof value === 'string' ? value : '');
	return out;
}

/** What a gateway field becomes: a value, or null for the deployment's. */
export type GatewayBody = {
	url?: string | null;
	agent_id?: string | null;
	idle_timeout_seconds?: number | null;
	api_key?: string | null;
};

const trailing = (text: string) => text.replace(/\/+$/, '');

/**
 * `gateway_config_body`: the form as the pipeline's PUT body (a field only when it changed, or
 * back to the deployment's), and why it cannot be sent. An idle timeout of nan or inf that would
 * be sent is refused here, after Python's own checks: its httpx would not put one in JSON, and
 * null would mean the deployment's.
 */
export function gatewayBody(form: Map<string, string>): {
	body: GatewayBody;
	error: string | null;
} {
	const get = (key: string) => form.get(key) ?? '';
	const body: GatewayBody = {};
	if (get('url_deployment')) body.url = null;
	else {
		const url = py.strip(get('url'));
		if (trailing(url) !== trailing(py.strip(get('url_current')))) body.url = url;
	}
	if (get('agent_id_deployment')) body.agent_id = null;
	else {
		const agent = py.strip(get('agent_id'));
		if (agent !== py.strip(get('agent_id_current'))) body.agent_id = agent;
	}
	if (get('idle_timeout_deployment')) body.idle_timeout_seconds = null;
	else {
		const raw = py.strip(get('idle_timeout_seconds'));
		if (raw) {
			const idle = py.float(raw);
			if (idle === null) return { body, error: IDLE };
			const current = py.float(get('idle_timeout_current'));
			if (idle !== current) body.idle_timeout_seconds = idle;
		}
	}
	// An action not known is Keep (`_KEY_ACTIONS`): only these two change the key.
	const action = form.get('key_action');
	if (action === 'set') {
		const key = py.strip(get('api_key'));
		if (!key) return { body, error: 'Enter the key, or choose Keep.' };
		body.api_key = key;
	} else if (action === 'deployment') body.api_key = null;
	const idle = body.idle_timeout_seconds;
	return { body, error: typeof idle === 'number' && !Number.isFinite(idle) ? IDLE : null };
}

const IDLE = 'The idle timeout must be a number of seconds.';

const MODEL_FIELDS = ['converter_model', 'security_model', 'extract_model', 'assist_model'];
const NUMBERS: [string, 'int' | 'float'][] = [
	['converter_max_tokens', 'int'],
	['converter_temperature', 'float'],
	['extract_max_tokens', 'int']
];

/** The pipeline's sentence for a value pydantic refused (Python's, for a 422 with a list). */
export const INVALID = 'Invalid value: model names are provider/model or a template @name.';

/** A temperature JSON cannot carry (nan, inf): Python's httpx refused to send it. */
export const NOT_A_TEMPERATURE = 'The temperature must be a number.';

/**
 * `update_llm_config`'s body: the names given, the numbers `int()` and `float()` read (one they
 * could not read left out), and the temperature switch; and why it cannot be sent, where Python's
 * could not be either (a temperature of nan or inf, which httpx refused to put in JSON) or the
 * pipeline refused it (an int past 2^53, beyond any bound, its 422; JSON here cannot carry it).
 */
export function modelsBody(form: FormData): { body: Dict; refused: string | null } {
	const last = lastOf(form);
	const body: Dict = {};
	for (const key of MODEL_FIELDS) {
		const value = py.strip(last.get(key) ?? '');
		if (value) body[key] = value;
	}
	if (last.has('assist_model') && !('assist_model' in body)) body.assist_model = '';
	let nan = false;
	let big = false;
	for (const [key, cast] of NUMBERS) {
		const raw = py.strip(last.get(key) ?? '');
		if (!raw) continue;
		if (cast === 'int') {
			const read = py.int(raw);
			if (read === null) continue;
			if (read >= 2n ** 53n || read <= -(2n ** 53n)) big = true;
			body[key] = Number(read);
		} else {
			const read = py.float(raw);
			if (read === null) continue;
			if (!Number.isFinite(read)) nan = true;
			body[key] = read;
		}
	}
	body.converter_temperature_enabled = formTruthy(last.get('converter_temperature_enabled') ?? '');
	return { body, refused: nan ? NOT_A_TEMPERATURE : big ? INVALID : null };
}

/** What the Models panel shows of a body sent: the names as typed, the numbers as Python wrote
 * them (`{{ }}` of an int, a float's repr). */
export function typedOf(form: FormData): Dict {
	const last = lastOf(form);
	const { body } = modelsBody(form);
	const typed: Dict = {};
	for (const [key, value] of Object.entries(body)) {
		if (typeof value !== 'number') typed[key] = value;
		else if (NUMBERS.some(([k, cast]) => k === key && cast === 'float'))
			typed[key] = py.floatRepr(value);
		else typed[key] = String(py.int(py.strip(last.get(key) ?? '')));
	}
	return typed;
}

/** A refusal of the Models' save (409, 422) as the panel said it: the pipeline's message or
 * code, or pydantic's list as one sentence. */
export function modelsRefusal(detail: unknown): string {
	return isDict(detail) ? str(or(got(detail, 'message'), got(detail, 'code'))) : INVALID;
}

/** A prompt's save the reading agent's version refused (409): its message or code. */
export function promptRefusal(detail: unknown): string | null {
	return isDict(detail) ? str(or(got(detail, 'message'), got(detail, 'code'))) : null;
}

/** `_refusal`: the gateway's change refused, by the pipeline's message. */
export function gatewayRefusal(body: unknown, status: number): string {
	const detail = got(body, 'detail');
	const message = got(detail, 'message');
	return jinja.truthy(message)
		? jinja.shown(message)
		: `The pipeline refused the change (HTTP ${status}).`;
}

/** The address's filters for the AI calls, as FastAPI read them; null where it refused one. */
export interface CallFilters {
	provider: string;
	purpose: string;
	status: string;
	turn_id: string;
	doc_id: string;
	limit: number;
	offset: number;
}

const CALL_TEXTS = ['provider', 'purpose', 'status', 'turn_id', 'doc_id'] as const;

/** The last of a key, or its default. */
const lastIn = (query: URLSearchParams, key: string) => query.getAll(key).at(-1);

export function callFiltersOf(query: URLSearchParams): CallFilters | null {
	const number = (key: string, otherwise: number) => {
		const given = lastIn(query, key);
		if (given === undefined) return otherwise;
		const read = py.laxInt(given);
		return read === null || read >= 2n ** 53n || read <= -(2n ** 53n) ? null : Number(read);
	};
	const limit = number('limit', 50);
	const offset = number('offset', 0);
	if (limit === null || offset === null) return null;
	const texts = Object.fromEntries(CALL_TEXTS.map((k) => [k, lastIn(query, k) ?? '']));
	return { ...(texts as Pick<CallFilters, (typeof CALL_TEXTS)[number]>), limit, offset };
}

/** The usage panel's filters (each the last given, or its default). */
export interface UsageFilters {
	bucket: string;
	provider: string;
	model: string;
	range_start: string;
	range_end: string;
	metric: string;
}

export function usageFiltersOf(query: URLSearchParams): UsageFilters {
	const get = (key: string, otherwise = '') => lastIn(query, key) ?? otherwise;
	return {
		bucket: get('bucket', 'day'),
		provider: get('provider'),
		model: get('model'),
		range_start: get('range_start'),
		range_end: get('range_end'),
		metric: get('metric', 'cost')
	};
}

// ---- the AI gateway's panel ---------------------------------------------------------------------

/** `m.source_badge(source)`. */
export function sourceBadge(source: unknown): { tone: string; text: string } {
	if (source === 'console') return { tone: 'info', text: 'set here' };
	if (source === 'deployment') return { tone: 'neutral', text: 'deployment' };
	return { tone: 'neutral', text: 'none' };
}

export interface InUse {
	label: string;
	name: string;
	uses: string | null;
}

export interface GatewayView {
	configured: boolean;
	address: string;
	/** The address's source is shown: the connection has an address. */
	addressBadge: boolean;
	addressSource: unknown;
	inUse: InUse[];
	/** The models in use the gateway does not offer, or null. */
	missing: string[] | null;
}

export function gatewayOf(state: unknown, conn: unknown): GatewayView {
	const c = or(conn, {});
	const use = (label: string, key: string): InUse => ({
		label,
		name: jinja.shown(or(got(state, key), '—')),
		uses: jinja.truthy(got(state, `${key}_uses`)) ? jinja.shown(got(state, `${key}_uses`)) : null
	});
	const missing = got(state, 'models_missing');
	return {
		configured: jinja.truthy(got(state, 'configured')),
		address: jinja.shown(or(got(state, 'url'), '—')),
		addressBadge: jinja.truthy(got(c, 'url')),
		addressSource: got(getOr(c, 'url', {}), 'source'),
		inUse: [
			use('conversion', 'converter_model'),
			use('security screen', 'security_model'),
			use('advanced reading', 'extract_model')
		],
		missing: jinja.truthy(missing) ? (items(missing) ?? []).map(jinja.shown) : null
	};
}

/** A test's outcome, as the panel said it. */
export type PingView =
	| {
			ok: true;
			mode: 'models';
			latency: string;
			models: number;
			templates: number;
			names: string[];
	  }
	| {
			ok: true;
			mode: 'completion';
			model: string;
			latency: string;
			cost: string | null;
			currency: string;
			request: string | null;
	  }
	| { ok: false; error: string }
	| null;

export function pingOf(ping: unknown): PingView {
	if (!jinja.truthy(ping)) return null;
	if (!jinja.truthy(got(ping, 'ok')))
		return { ok: false, error: jinja.shown(or(got(ping, 'error'), 'The test failed.')) };
	const latency = jinja.shown(getOr(ping, 'latency_ms', 0));
	if (got(ping, 'mode') === 'models') {
		const models = getOr(ping, 'models', []);
		const templates = getOr(ping, 'templates', []);
		const count = (x: unknown) => items(x)?.length ?? 0;
		// `ping_models + ping_templates`: two lists joined, or two strings (their characters).
		const names =
			Array.isArray(models) && Array.isArray(templates)
				? [...models, ...templates]
				: typeof models === 'string' && typeof templates === 'string'
					? [...(models + templates)]
					: [];
		return {
			ok: true,
			mode: 'models',
			latency,
			models: count(models),
			templates: count(templates),
			names: names.map(jinja.shown)
		};
	}
	const cost = got(ping, 'cost');
	const request = got(ping, 'request_id');
	return {
		ok: true,
		mode: 'completion',
		// `ping.get('model')`: None (shown "None") when the answer names none.
		model: jinja.shown(or(got(ping, 'model_served'), getOr(ping, 'model', null))),
		latency,
		cost: cost === undefined || cost === null ? null : (percent(cost, 6) ?? ''),
		currency: jinja.shown(or(got(ping, 'currency'), 'USD')),
		request: jinja.truthy(request) ? jinja.shown(request) : null
	};
}

/** One of the connection's fields: its value, where it comes from, the deployment's. */
export interface ConnField {
	value: string;
	source: unknown;
	deployment: string;
	/** "Use the deployment's" can be ticked: it is set here. */
	ownSet: boolean;
}

export interface ConnView {
	overridden: boolean;
	url: ConnField;
	agent: ConnField;
	idle: ConnField & { min: string; max: string };
	key: {
		source: unknown;
		configured: boolean;
		last4: string | null;
		/** "the deployment's" or "saved here". */
		whose: string;
		unreadable: boolean;
		ownSet: boolean;
	};
	editable: boolean;
}

/** The connection's form; null where the pipeline gave none (`{% if conn %}`). */
export function connOf(conn: unknown): ConnView | null {
	const c = or(conn, {});
	if (!jinja.truthy(c)) return null;
	const url = getOr(c, 'url', {});
	const key = getOr(c, 'api_key', {});
	const agent = getOr(c, 'agent_id', {});
	const idle = getOr(c, 'idle_timeout_seconds', {});
	const bounds = getOr(getOr(c, 'bounds', {}), 'idle_timeout_seconds', {});
	const field = (f: unknown, shown = jinja.shown): ConnField => ({
		value: shown(getOr(f, 'value', '')),
		source: got(f, 'source'),
		deployment: jinja.shown(or(got(f, 'default'), '—')),
		ownSet: got(f, 'source') === 'console'
	});
	const sources = [url, key, agent, idle].map((f) => got(f, 'source'));
	const last4 = got(key, 'last4');
	return {
		overridden: sources.some((s) => jinja.equal(s, 'console')),
		url: field(url),
		agent: field(agent),
		idle: {
			...field(idle, floatShown),
			deployment: floatOr(idle, 'default', '120'),
			min: floatOr(bounds, 'min', '10'),
			max: floatOr(bounds, 'max', '900')
		},
		key: {
			source: got(key, 'source'),
			configured: jinja.truthy(got(key, 'configured')),
			last4: jinja.truthy(last4) ? jinja.shown(last4) : null,
			whose: got(key, 'source') === 'deployment' ? "the deployment's" : 'saved here',
			unreadable: jinja.truthy(got(key, 'unreadable')),
			ownSet: got(key, 'source') === 'console'
		},
		editable: jinja.truthy(got(c, 'editable'))
	};
}

// ---- the Models panel ---------------------------------------------------------------------------

export interface Option {
	value: string;
	label: string;
	selected: boolean;
}

export interface ModelSelect {
	field: string;
	disabled: boolean;
	blank: Option | null;
	templates: Option[];
	models: Option[];
	/** The broker's models the gateway does not offer: shown, never chosen. */
	broker: string[];
	/** The name in force when the gateway does not list it. */
	current: Option | null;
}

export interface ModelsView {
	conversion: ModelSelect;
	security: ModelSelect;
	extract: ModelSelect;
	assist: ModelSelect;
	brokerError: string | null;
	/** Each hint's deployment default, as shown. */
	defaults: { converter: string; security: string; extract: string; assist: string | null };
	managed: { extract: boolean; extractTokens: boolean };
	extractTokens: string;
	converterTokens: string;
	temperature: string;
	temperatureOn: boolean;
}

/** The panel's state: the pipeline's, with a refused save's values over what is in force. */
export function modelsOf(state: unknown, typed?: Dict): ModelsView {
	const cfg = {
		...(isDict(got(state, 'effective')) ? (got(state, 'effective') as Dict) : {}),
		...typed
	};
	const defaults = getOr(state, 'env_default', {});
	const models = getOr(state, 'available_models', []);
	const templates = getOr(state, 'templates', {});
	const managed = getOr(state, 'managed', []);
	const broker = getOr(state, 'broker_models', []);
	const listed = items(models) ?? [];
	const missing = (items(broker) ?? []).filter((b) => !jinja.truthy(got(b, 'usable')));
	const select = (field: string, blank: string | null): ModelSelect => {
		const current = or(getOr(cfg, field, ''), getOr(defaults, field, ''));
		const option = (m: unknown, label: string): Option => ({
			value: jinja.shown(m),
			label,
			selected: jinja.equal(m, current)
		});
		return {
			field,
			disabled: contains(managed, field),
			blank: blank === null ? null : { value: '', label: blank, selected: !jinja.truthy(current) },
			templates: listed
				.filter((m) => contains(templates, m))
				.map((m) => option(m, `${jinja.shown(m)} — uses ${jinja.shown(subscript(templates, m))}`)),
			models: listed.filter((m) => !contains(templates, m)).map((m) => option(m, jinja.shown(m))),
			broker: missing.map((b) => {
				const price = got(b, 'price');
				return `${jinja.shown(got(b, 'name'))}${jinja.truthy(price) ? ` (${jinja.shown(price)})` : ''}`;
			}),
			current:
				jinja.truthy(current) && !contains(models, current)
					? {
							value: jinja.shown(current),
							label: `${jinja.shown(current)} (current)`,
							selected: true
						}
					: null
		};
	};
	const assistDefault = got(defaults, 'assist_model');
	const extractName = or(got(cfg, 'extract_model'), getOr(defaults, 'extract_model', '—'));
	const brokerError = got(state, 'broker_error');
	return {
		conversion: select('converter_model', null),
		security: select('security_model', null),
		extract: select('extract_model', null),
		assist: select(
			'assist_model',
			jinja.truthy(assistDefault) ? null : `The reading's model (${jinja.shown(extractName)})`
		),
		brokerError: jinja.truthy(brokerError) ? jinja.shown(brokerError) : null,
		defaults: {
			converter: jinja.shown(getOr(defaults, 'converter_model', '—')),
			security: jinja.shown(getOr(defaults, 'security_model', '—')),
			extract: jinja.shown(getOr(defaults, 'extract_model', '—')),
			assist: jinja.truthy(assistDefault) ? jinja.shown(assistDefault) : null
		},
		managed: {
			extract: contains(managed, 'extract_model'),
			extractTokens: contains(managed, 'extract_max_tokens')
		},
		extractTokens: jinja.shown(
			getOr(cfg, 'extract_max_tokens', getOr(defaults, 'extract_max_tokens', 32000))
		),
		converterTokens: jinja.shown(
			getOr(cfg, 'converter_max_tokens', getOr(defaults, 'converter_max_tokens', 64000))
		),
		temperature: floatShown(
			getOr(cfg, 'converter_temperature', getOr(defaults, 'converter_temperature', 0.2))
		),
		temperatureOn: jinja.truthy(got(cfg, 'converter_temperature_enabled'))
	};
}

// ---- the prompts --------------------------------------------------------------------------------

export interface PromptView {
	id: string;
	label: string;
	description: string;
	value: string;
	managed: boolean;
	badge: { tone: string; text: string };
}

export function promptsOf(state: unknown): PromptView[] {
	return (items(getOr(state, 'prompts', [])) ?? []).map((p) => {
		const managed = jinja.truthy(got(p, 'managed'));
		const overridden = jinja.truthy(got(p, 'overridden'));
		return {
			id: jinja.shown(got(p, 'id')),
			label: jinja.shown(got(p, 'label')),
			description: jinja.shown(got(p, 'description')),
			value: jinja.shown(got(p, 'value')),
			managed,
			badge: managed
				? { tone: 'info', text: 'reading agent' }
				: overridden
					? { tone: 'info', text: 'custom' }
					: { tone: 'neutral', text: 'default' }
		};
	});
}

// ---- usage and costs ----------------------------------------------------------------------------

export const BUCKETS = ['hour', 'day', 'week', 'month'];

export interface Figure {
	label: string;
	cost: string | null;
	tokens: string | null;
	calls: string;
}

/** The four windows of the overview. */
export function figuresOf(overview: unknown): Figure[] {
	return BUCKETS.map((label) => {
		const w = getOr(overview, label, {});
		return {
			label,
			cost: percent(getOr(w, 'cost_usd', 0.0), 4),
			tokens: plus(
				getOr(w, 'input_tokens', 0),
				getOr(w, 'output_tokens', 0),
				getOr(w, 'cached_tokens', 0)
			),
			calls: jinja.shown(getOr(w, 'event_count', 0))
		};
	});
}

export interface UsageRow {
	name: string;
	cost: string | null;
	input: string;
	output: string;
	cached: string;
	calls: string;
}

/** A table of the summary: its rows by `key` (provider, purpose, model, user_id). */
export function usageRowsOf(summary: unknown, table: string, key: string): UsageRow[] {
	return (items(getOr(summary, table, [])) ?? []).map((row) => ({
		name: jinja.shown(got(row, key)),
		cost: percent(got(row, 'cost_usd'), 4),
		input: jinja.shown(got(row, 'input_tokens')),
		output: jinja.shown(got(row, 'output_tokens')),
		cached: jinja.shown(got(row, 'cached_tokens')),
		calls: jinja.shown(got(row, 'event_count'))
	}));
}

/** The panel's selects as Jinja drew them: the bucket and metric chosen, and the options. */
export function usageChoicesOf(summary: unknown, filters: UsageFilters) {
	return {
		bucket: jinja.shown(or(filters.bucket, getOr(summary, 'bucket', 'day'))),
		metric: filters.metric || 'cost',
		providers: (items(getOr(summary, 'provider_options', [])) ?? []).map(jinja.shown),
		models: (items(getOr(summary, 'model_options', [])) ?? []).map(jinja.shown)
	};
}

/** `providerOf` in the panel's script (pipeline.llm_management.provider_of): who serves a model. */
export function providerOf(value: unknown): string {
	const raw = String(value || '')
		.trim()
		.toLowerCase();
	if (!raw) return 'unknown';
	if (raw.charAt(0) === '@') return 'pool';
	if (['openai', 'anthropic', 'gemini', 'deepseek', 'glm'].includes(raw)) return raw;
	if (raw.includes('/')) return raw.split('/', 1)[0];
	if (raw.startsWith('claude')) return 'anthropic';
	if (raw.startsWith('gpt') || raw.startsWith('o1') || raw.startsWith('o3')) return 'openai';
	if (raw.startsWith('gemini')) return 'gemini';
	if (raw.startsWith('deepseek')) return 'deepseek';
	if (raw.startsWith('glm')) return 'glm';
	return raw;
}

/**
 * What the panel's script left in the model select once the page was shown: only the provider's
 * models (all of them for none, or a provider not offered), the one chosen kept if among them.
 */
export function modelChoicesOf(
	summary: unknown,
	provider: string,
	model: string
): { provider: string; models: string[]; model: string } {
	const providers = (items(getOr(summary, 'provider_options', [])) ?? []).map(jinja.shown);
	const chosen = providers.includes(provider) ? provider : '';
	const all = got(summary, 'model_options');
	const models: unknown[] = Array.isArray(all) ? all : [];
	const visible = chosen ? models.filter((m) => providerOf(m) === chosen) : models;
	return {
		provider: chosen,
		models: visible.map((m) => String(m)),
		// `visible.indexOf(selectedModelNow)`: the JSON values, so a number is never kept.
		model: model && visible.includes(model) ? model : ''
	};
}

/** The trend chart: a column for each bucket, stacked by model, of cost or tokens. */
export function chartOf(
	summary: unknown,
	metric: string
): { labels: string[]; series: ChartSeries[] } {
	const timeseries = or(got(summary, 'timeseries'), []);
	const seriesOf = or(got(summary, 'model_series'), []);
	if (!Array.isArray(timeseries) || !Array.isArray(seriesOf)) return { labels: [], series: [] };
	const key = metric === 'tokens' ? 'tokens' : 'cost_usd';
	return {
		labels: timeseries.map((x) => String(got(x, 'bucket'))),
		series: seriesOf.map((s, i) => {
			const values = or(got(s, key), []);
			return {
				name: String(got(s, 'model')),
				values: (Array.isArray(values) ? values : []).map((v) =>
					typeof v === 'number' ? v : Number(v) || 0
				),
				colour: PALETTE[i % PALETTE.length]
			};
		})
	};
}

/** The chart's tooltip: `$0.0123`, or `1,234 tokens`. */
export function chartValue(metric: string): (value: number) => string {
	return metric === 'tokens'
		? (v) => `${v.toLocaleString('en-US')} tokens`
		: (v) => `$${v.toFixed(4)}`;
}

// ---- the AI calls -------------------------------------------------------------------------------

export interface CallRow {
	id: string;
	time: string | null;
	model: string;
	purpose: string;
	level: boolean;
	tokens: string | null;
	duration: string;
	/** null: not priced. */
	cost: string | null;
	ok: boolean;
}

/** `r.created_at[11:19]`: null where Python could not cut it. */
function clock(value: unknown): string | null {
	return typeof value === 'string' ? [...value].slice(11, 19).join('') : null;
}

export function callRowOf(r: unknown): CallRow {
	return {
		id: jinja.shown(got(r, 'id')),
		time: clock(got(r, 'created_at')),
		model: jinja.shown(got(r, 'model')),
		purpose: jinja.shown(got(r, 'purpose')),
		level: jinja.truthy(got(r, 'level')),
		tokens: plus(got(r, 'input_tokens'), got(r, 'output_tokens'), got(r, 'cached_tokens')),
		duration: jinja.shown(got(r, 'duration_ms')),
		cost: got(r, 'cost_source') === 'unpriced' ? null : (percent(got(r, 'cost_usd'), 4) ?? ''),
		ok: got(r, 'status') === 'ok'
	};
}

export function callsOf(state: unknown): unknown[] {
	return items(got(state, 'interactions')) ?? [];
}

export interface CallsPaging {
	total: string;
	shown: string;
	newer: string | null;
	older: string | null;
}

/** The address of a page of calls: the filters given, then the page's limit and offset. */
export function callsQuery(filters: CallFilters, offset: string, limit: unknown): string {
	const query = new URLSearchParams();
	for (const key of CALL_TEXTS) if (filters[key]) query.set(key, filters[key]);
	query.set('limit', jinja.shown(limit));
	query.set('offset', offset);
	return query.toString();
}

/** A value as Jinja's arithmetic took it (True is 1); null where it raised. */
const numeric = (x: unknown) =>
	typeof x === 'number' ? x : typeof x === 'boolean' ? Number(x) : null;

/** A sum as Python wrote it: a float's (`4.0`) when a float went into it. */
const sumShown = (value: number, ...operands: unknown[]) =>
	operands.some((x) => typeof x === 'number' && !Number.isInteger(x))
		? py.floatRepr(value)
		: String(value);

/** The paging's line and links, as the panel's buttons went: none at either end. */
export function callsPagingOf(state: unknown, filters: CallFilters, count: number): CallsPaging {
	const s = or(state, {});
	const given = getOr(s, 'total', 0);
	const limit = or(filters.limit, getOr(s, 'limit', 50));
	const offset = or(filters.offset, getOr(s, 'offset', 0));
	const [l, o, total] = [numeric(limit), numeric(offset), numeric(given)];
	return {
		total: jinja.shown(given),
		shown:
			o === null ? '' : `${count ? sumShown(o + 1, offset) : 0}–${sumShown(o + count, offset)}`,
		newer:
			l !== null && o !== null && o > 0
				? callsQuery(filters, o - l > 0 ? sumShown(o - l, offset, limit) : '0', limit)
				: null,
		older:
			l !== null && o !== null && total !== null && o + l < total
				? callsQuery(filters, sumShown(o + l, offset, limit), limit)
				: null
	};
}

export interface CallFacts {
	id: string;
	ok: boolean;
	facts: [string, string, 'code' | 'small' | 'text'][];
	level: boolean;
	texts: [string, string][];
	error: string | null;
}

/** A call's detail: its facts, and what it was sent and answered. */
export function callOf(x: unknown): CallFacts {
	const fact = (key: string) => jinja.shown(got(x, key));
	const facts: CallFacts['facts'] = [
		['Time', fact('created_at'), 'text'],
		['Provider', fact('provider'), 'text'],
		['Model', fact('model'), 'code'],
		['Purpose', fact('purpose'), 'text']
	];
	if (jinja.truthy(got(x, 'model_role'))) facts.push(['Role', fact('model_role'), 'text']);
	facts.push(['Duration', `${fact('duration_ms')} ms`, 'text']);
	facts.push([
		'Tokens',
		`in ${fact('input_tokens')} · out ${fact('output_tokens')} · cached ${fact('cached_tokens')}`,
		'text'
	]);
	facts.push([
		'Cost',
		got(x, 'cost_source') === 'unpriced'
			? 'not priced by the gateway'
			: `${percent(got(x, 'cost_usd'), 6) ?? ''} ${jinja.shown(or(got(x, 'currency'), 'USD'))}`,
		'text'
	]);
	const optional: [string, string, CallFacts['facts'][number][2]][] = [
		['model_served', 'Model served', 'small'],
		['request_id', 'Gateway request', 'small']
	];
	for (const [key, label, kind] of optional)
		if (jinja.truthy(got(x, key))) facts.push([label, fact(key), kind]);
	// `is not none`: a key the call does not have is Jinja's Undefined, which is not None.
	const temperature = got(x, 'temperature');
	if (temperature !== null) facts.push(['Temperature', floatShown(temperature), 'text']);
	if (jinja.truthy(got(x, 'max_tokens'))) facts.push(['Max tokens', fact('max_tokens'), 'text']);
	if (jinja.truthy(got(x, 'finish_reason')))
		facts.push(['Finish reason', fact('finish_reason'), 'text']);
	const ids: [string, string][] = [
		['turn_id', 'Turn id'],
		['doc_id', 'Doc id']
	];
	for (const [key, label] of ids)
		if (jinja.truthy(got(x, key))) facts.push([label, fact(key), 'small']);
	if (jinja.truthy(got(x, 'user_id'))) facts.push(['User', fact('user_id'), 'text']);
	const texts: [string, string][] = [];
	const parts: [string, string][] = [
		['request_system', 'System prompt'],
		['request_user', 'Request'],
		['response_text', 'Response'],
		['meta_json', 'Metadata']
	];
	for (const [key, label] of parts) if (jinja.truthy(got(x, key))) texts.push([label, fact(key)]);
	return {
		id: fact('id'),
		ok: got(x, 'status') === 'ok',
		facts,
		level: jinja.truthy(got(x, 'level')),
		texts,
		error: jinja.truthy(got(x, 'error')) ? fact('error') : null
	};
}
