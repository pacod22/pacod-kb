/**
 * The Agent editor's logic (web/routers/agents.py): what the page shows of the reading agent's
 * draft (`_fields`, `_changes`, `_context`), the draft as its form has it (`_config`,
 * `_graph_from_form`), and what a refusal of the pipeline says (`_problem`). Pure, and held to the
 * router's own functions in the tests.
 *
 * The form keeps the Python UI's names: `<step>.present` for a step it carries, `<step>.o_<name>`
 * ticked for a setting set here, its value `<step>.v_<name>` (a type map's rows `<step>.k_<name>`
 * and `<step>.t_<name>`), `<step>.enabled`; `meta.present`, `meta.name`, `meta.description`.
 */
import type {
	AgentDifference,
	AgentEffective,
	AgentGraph,
	AgentIssue,
	AgentNode,
	AgentNodeType,
	AgentReader,
	AgentRegistry,
	AgentSetting
} from '#lib/api/pipeline.ts';
import { whatCame } from '#lib/forms.ts';
import { equal, truthy } from '#lib/jinja.ts';
import * as py from '#lib/python.ts';

export const TABS = { step: 'Capability', agent: 'Agent', versions: 'Versions', test: 'Test' };
export type Tab = keyof typeof TABS;

/** Each kind of card by the name the editor shows it by (registry.NodeType.category). */
export const CATEGORIES: Record<string, string> = {
	input: 'Input',
	generate: 'Agent',
	tool: 'Tools',
	policy: 'Policies',
	output: 'Output'
};

/** The settings' widgets the assistant writes. */
const ASSISTED = ['prompt', 'type_map'];

/** Where a blank setting's value comes from, by the target's group. */
const FROM: Record<string, string> = {
	runtime: 'AI Management',
	prompt: "AI Management's Prompts",
	reading: 'the default',
	kb_api: 'the default'
};
/** Settings whose inherited value is not one figure. */
const INHERITED: Record<string, string> = {
	'reading.review_model': "the agent's model",
	'reading.review_max_tokens': "the agent's limit",
	'reading.reasoning_effort': "the model's own"
};
/** Settings that, left blank, follow the agent's: an Override starts from its. */
const FOLLOWS: Record<string, string> = {
	'reading.review_model': 'model',
	'reading.review_max_tokens': 'max_tokens'
};

export const STALE =
	'The draft was changed meanwhile, in another tab or by another admin: it is shown as it ' +
	'is now. Make your change again.';
export const UNAVAILABLE = 'The pipeline cannot be reached. Try again in a moment.';
export const READ_AGAIN = 'The editor is read again: it shows whether the change was made.';
export const NOT_READ_AGAIN =
	'The editor cannot be read again now: the change may have been made. Changes not saved are kept.';
export const NOT_CHANGED = 'Nothing was changed, and the changes not saved are kept.';
/** A reading again found the pipeline gone: the page keeps the editor it drew last. */
export const KEPT =
	'The pipeline cannot be reached: the editor is shown as it was last read, with its changes ' +
	'not saved. Try again in a moment.';

/**
 * Whether a change that got no answer of its own may have been made, so that reading the page
 * again would show it: no answer came (no status), or the server failed (5xx). A 4xx is the gate's
 * refusal (`pipelineOf`), thrown before any call (the editor's actions throw nothing else):
 * nothing was made, and reading the page again would be refused the same way, Kit's error page in
 * the editor's place.
 */
export const mayHaveChanged = (status: number | undefined) =>
	status === undefined || status < 400 || status >= 500;

/**
 * A change that got no answer of its own (Kit's `error` result: the connection dropped, a proxy
 * answered, the server failed), as a refusal for the banner. Kit's default would draw the error
 * page in the editor's place, its changes not saved lost; htmx kept the page and said nothing.
 * What came, then that nothing was changed (`mayHaveChanged`), or whether the page is read again
 * (`again`: only when it can be, #lib/health.ts `canReadAgain`) to show whether the change was
 * made. `here`: the address shown, the result's
 * location (Kit 3's results carry one; applied in place, it is not followed).
 */
export function unanswered(
	result: { status?: number; error?: unknown },
	view: { step: string; tab: string },
	again: boolean,
	here: string
) {
	const status = result.status ?? 0;
	return {
		type: 'failure' as const,
		status: status >= 400 && status <= 599 ? status : 502,
		location: here,
		data: {
			tone: 'bad' as const,
			message: `${whatCame(result.status, result.error)} ${
				!mayHaveChanged(result.status) ? NOT_CHANGED : again ? READ_AGAIN : NOT_READ_AGAIN
			}`,
			refused: [] as AgentIssue[],
			view: { step: view.step, tab: view.tab }
		}
	};
}

const isDict = (x: unknown): x is Record<string, unknown> =>
	x !== null && typeof x === 'object' && !Array.isArray(x);
const has = (x: object, key: string) => Object.prototype.hasOwnProperty.call(x, key);
/** dict.get(key): the value, or None when the dict has no such key. */
const get = (x: Record<string, unknown>, key: string): unknown => (has(x, key) ? x[key] : null);

// ---- what the page shows ------------------------------------------------------------------

/** A setting's JSON type, and the schema that has its limits (an optional one's is in `anyOf`). */
export function kindOf(prop: AgentSetting): [string, AgentSetting] {
	for (const part of [prop, ...(Array.isArray(prop.anyOf) ? prop.anyOf : [])]) {
		const type = isDict(part) ? get(part, 'type') : null;
		if (type !== null && type !== 'null') return [py.str(type), part];
	}
	return ['string', prop];
}

/** A value as the editor writes it: on or off, none, or Python's str of it. `decimal`: a
 * setting of kind number, which the pipeline sends as a float (`1.0`, which JSON.parse makes 1). */
export function shown(value: unknown, decimal = false): string {
	if (typeof value === 'boolean') return value ? 'on' : 'off';
	if (value === null || value === undefined || (isDict(value) && Object.keys(value).length === 0))
		return 'none';
	return written(value, decimal);
}

/** `{{ value }}` of a setting's value: Python's str of it, a number setting's as a float. */
export function written(value: unknown, decimal = false): string {
	return decimal && typeof value === 'number' ? py.floatRepr(value) : py.str(value);
}

/** What a text box holds of a value (`value if value is not none else ''`). */
export function boxText(value: unknown, decimal = false): string {
	return value === null || value === undefined ? '' : written(value, decimal);
}

const WIDGETS: Record<string, string> = { boolean: 'bool', integer: 'number', number: 'number' };

export function widgetOf(prop: AgentSetting): string {
	const [kind] = kindOf(prop);
	const named = get(prop as Record<string, unknown>, 'x-widget');
	return truthy(named) ? py.str(named) : (WIDGETS[kind] ?? 'text');
}

/** A setting as its panel shows it. */
export interface Field {
	name: string;
	title: string;
	widget: string;
	target: string;
	/** Set here, not inherited. */
	own: boolean;
	/** Its value here, or what it inherits: what an Override starts from. */
	value: unknown;
	/** Where an inherited value comes from, in words. */
	inherited: string;
	/** A prompt's inherited text. */
	inherited_text: string;
	/** A type map's rows, by key. */
	rows: [string, unknown][];
	min: unknown;
	max: unknown;
	/** The bounds, in words, when it has both. */
	range: string | null;
	/** A fraction too, as 0.8. */
	decimal: boolean;
	choices: string[];
	/** The assistant writes it. */
	text: boolean;
	/** What is wrong with it. */
	issue: string | null;
}

/** A step's settings as its panel shows them (`_fields`). */
export function fieldsOf(
	nodeType: AgentNodeType,
	node: AgentNode,
	base: Record<string, unknown>,
	prompts: Record<string, unknown>,
	issues: AgentIssue[]
): Field[] {
	const out: Field[] = [];
	const config: Record<string, unknown> = truthy(node.config) ? (node.config ?? {}) : {};
	const properties = truthy(nodeType.config_schema.properties)
		? (nodeType.config_schema.properties ?? {})
		: {};
	for (const [name, prop] of Object.entries(properties)) {
		const [kindName, limits] = kindOf(prop);
		const raw = prop as Record<string, unknown>;
		const target = has(raw, 'x-target') ? py.str(raw['x-target']) : '';
		const widget = widgetOf(prop);
		let inherited = get(base, target);
		let text = '';
		let told: string;
		if (widget === 'prompt') {
			const prompt = target.startsWith('prompt.')
				? get(prompts, target.slice('prompt.'.length))
				: null;
			const given = isDict(prompt) ? prompt : {};
			const written = truthy(get(given, 'value'))
				? get(given, 'value')
				: truthy(get(given, 'default'))
					? get(given, 'default')
					: '';
			text = py.str(written);
			inherited = text || inherited;
			told = `the text in ${FROM.prompt}`;
		} else if (has(INHERITED, target) && inherited === null) {
			told = INHERITED[target];
		} else {
			const group = target.split('.')[0];
			told = `${shown(inherited, kindName === 'number')} · ${has(FROM, group) ? FROM[group] : 'the default'}`;
		}
		const own = has(config, name);
		const value = own ? config[name] : inherited;
		const limit = limits as Record<string, unknown>;
		const choices = get(limit, 'enum');
		const [min, max] = [get(limit, 'minimum'), get(limit, 'maximum')];
		const decimal = kindName === 'number';
		out.push({
			name,
			title: truthy(get(raw, 'title')) ? py.str(raw.title) : name,
			widget,
			target,
			own,
			value,
			inherited: told,
			inherited_text: text,
			rows:
				widget === 'type_map' && isDict(value)
					? Object.entries(value).sort(([a], [b]) => py.compare(a, b))
					: [],
			min,
			max,
			range:
				min !== null && max !== null
					? `From ${written(min, decimal)} to ${written(max, decimal)}.`
					: null,
			decimal,
			choices: (Array.isArray(choices) ? choices : [])
				.filter((c) => c !== null)
				.map((c) => py.str(c)),
			text: ASSISTED.includes(widget),
			issue:
				issues.find(
					(i) => get(i as never, 'node_id') === node.id && get(i as never, 'field') === name
				)?.message ?? null
		});
	}
	return out;
}

/** The targets of settings of kind number: their values are floats. */
export function decimalsOf(registry: AgentRegistry): Set<string> {
	const out = new Set<string>();
	for (const nt of registry.node_types) {
		const properties = truthy(nt.config_schema.properties)
			? (nt.config_schema.properties ?? {})
			: {};
		for (const prop of Object.values(properties)) {
			const raw = prop as Record<string, unknown>;
			if (has(raw, 'x-target') && kindOf(prop)[0] === 'number') out.add(py.str(raw['x-target']));
		}
	}
	return out;
}

/** Each target and step by the name the editor shows it by (`_labels`). */
export function labelsOf(registry: AgentRegistry): Record<string, string> {
	const out: Record<string, string> = {};
	for (const nt of registry.node_types) {
		out[nt.type] = py.str(nt.label);
		const properties = truthy(nt.config_schema.properties)
			? (nt.config_schema.properties ?? {})
			: {};
		for (const prop of Object.values(properties)) {
			const raw = prop as Record<string, unknown>;
			if (truthy(get(raw, 'x-target')))
				out[py.str(raw['x-target'])] =
					`${py.str(nt.label)}: ${has(raw, 'title') ? py.str(raw.title) : ''}`;
		}
	}
	return out;
}

/** What publishing the draft would change, in words (`_changes`). */
export function changesOf(
	diff: AgentDifference[],
	labels: Record<string, string>,
	decimals: Set<string> = new Set()
): string[] {
	const named = (key: unknown) => {
		const k = py.str(key);
		return has(labels, k) ? labels[k] : k;
	};
	return diff.map((d) => {
		if (has(d, 'meta')) return `The agent's ${py.str(d.meta)}: changed`;
		if (has(d, 'step')) return `${named(d.step)}: ${truthy(d.on) ? 'turned on' : 'turned off'}`;
		if (truthy(get(d as never, 'text'))) return `${named(d.target)}: changed`;
		const decimal = decimals.has(py.str(d.target));
		return `${named(d.target)}: ${shown(get(d as never, 'prod'), decimal)} → ${shown(get(d as never, 'value'), decimal)}`;
	});
}

/** What a step's card says under its name: the model it reads with (`_chip`). */
function chipOf(fields: Field[]): string | null {
	const found = fields.find((f) => f.widget === 'model' && truthy(f.value));
	return found ? written(found.value, found.decimal) : null;
}

/** A step as the editor shows it. */
export interface Step {
	id: string;
	type: string;
	enabled: boolean;
	nt: AgentNodeType;
	category: string;
	fields: Field[];
	chip: string | null;
	/** Its issues that name no setting. */
	issues: AgentIssue[];
	errors: number;
	warnings: number;
}

/** The editor as the page shows it (`_context`). */
export interface Editor {
	tab: Tab;
	reader: AgentReader;
	meta: { name?: unknown; description?: unknown };
	revision: number;
	steps: Step[];
	groups: { category: string; steps: string[] }[];
	selected: string | null;
	errors: number;
	warnings: number;
	models: string[];
	/** What publishing the draft would change; null when the pipeline cannot say. */
	changes: string[] | null;
}

const severityCounts = (issues: AgentIssue[]) => {
	const errors = issues.filter((i) => get(i as never, 'severity') === 'error').length;
	return { errors, warnings: issues.length - errors };
};

/** A step's issues: all of them counted on its card, those naming no setting in its panel. */
export function issuesOf(issues: AgentIssue[], stepId: string) {
	const mine = issues.filter((i) => get(i as never, 'node_id') === stepId);
	return { ...severityCounts(mine), issues: mine.filter((i) => !truthy(get(i as never, 'field'))) };
}

/** What a setting's line says is wrong with it: the first issue naming it. */
export function fieldIssue(issues: AgentIssue[], stepId: string, name: string): string | null {
	return (
		issues.find((i) => get(i as never, 'node_id') === stepId && get(i as never, 'field') === name)
			?.message ?? null
	);
}

/** All the issues, counted for the header. */
export const countsOf = severityCounts;

export function editorOf(
	registry: AgentRegistry,
	reader: AgentReader,
	base: AgentEffective | null,
	draft: AgentEffective | null,
	step: string,
	tab: string
): Editor {
	const types = new Map(registry.node_types.map((nt) => [nt.type, nt]));
	const issues = truthy(reader.issues) ? [...(reader.issues ?? [])] : [];
	const prompts = truthy(registry.prompts) ? (registry.prompts ?? {}) : {};
	const values = base && truthy(base.values) ? (base.values ?? {}) : {};
	const steps: Step[] = [];
	for (const n of reader.draft.nodes) {
		const nt = types.get(n.type);
		if (nt === undefined) continue;
		const fields = fieldsOf(nt, n, values, prompts, issues);
		steps.push({
			id: n.id,
			type: n.type,
			enabled: n.enabled,
			nt,
			category: truthy(nt.category) ? py.str(nt.category) : n.type.split('.')[0],
			fields,
			chip: chipOf(fields),
			...issuesOf(issues, n.id)
		});
	}
	// A setting that follows the agent's starts an Override from its value, and a card that reads
	// with its model says so.
	const finding = steps.find((s) => s.type === 'generate.agent');
	const theirs = new Map((finding?.fields ?? []).map((f) => [f.name, f.value]));
	for (const s of steps) {
		for (const f of s.fields) {
			const follows = FOLLOWS[f.target];
			if (has(FOLLOWS, f.target) && !f.own && (f.value === null || f.value === undefined))
				f.value = theirs.has(follows) ? theirs.get(follows) : null;
		}
		if (s.chip === null) s.chip = chipOf(s.fields);
	}
	const selected = steps.find((s) => s.id === step) ?? null;
	// Python read `steps` as `step` first: the same tab, as `steps` is none.
	let open = tab;
	if (!has(TABS, open) || (open === 'step' && selected === null))
		open = selected !== null ? 'step' : 'agent';
	const groups: Editor['groups'] = [];
	for (const s of steps) {
		if (!groups.length || groups[groups.length - 1].category !== s.category)
			groups.push({ category: s.category, steps: [] });
		groups[groups.length - 1].steps.push(s.id);
	}
	const meta = reader.draft.meta;
	return {
		tab: open as Tab,
		reader,
		meta: truthy(meta) ? (meta ?? {}) : {},
		revision: reader.revision,
		steps,
		groups,
		selected: selected?.id ?? null,
		...severityCounts(issues),
		models: (truthy(registry.models) ? (registry.models ?? []) : []).map((m) => m.id),
		changes:
			draft === null
				? null
				: changesOf(draft.diff_vs_prod ?? [], labelsOf(registry), decimalsOf(registry))
	};
}

/** The step and tab the page had open, as its form sent them (`_view`). */
export function viewOf(form: (name: string) => string | null): { step: string; tab: string } {
	return { step: py.head(form('view.step') ?? '', 40), tab: py.head(form('view.tab') ?? '', 20) };
}

// ---- the draft, as the form has it ----------------------------------------------------------

/** A form as Starlette read it: a field's last value, or all of them. */
export interface Form {
	get(name: string): string | null;
	getAll(name: string): string[];
}

/** A form read from FormData: a file (which no browser sends here) as an empty text. */
export function formOf(data: FormData): Form {
	const text = (v: FormDataEntryValue) => (typeof v === 'string' ? v : '');
	return {
		get: (name) => {
			const all = data.getAll(name);
			return all.length ? text(all[all.length - 1]) : null;
		},
		getAll: (name) => data.getAll(name).map(text)
	};
}

/** A text with the line ends a browser sends (CRLF) made plain. */
const plain = (text: string) => text.replaceAll('\r\n', '\n');

/** A number the form gives, as JSON can carry it: else null, and the text is kept (for its issue
 * to say so), as the Python UI kept a text that was no number. Python sent a whole number past
 * 2^53 as it is and failed on NaN or an infinity; neither is a number here. */
function numberOf(text: string, kind: string): number | null {
	if (kind === 'integer') {
		const whole = py.int(text);
		return whole !== null &&
			whole >= BigInt(Number.MIN_SAFE_INTEGER) &&
			whole <= BigInt(Number.MAX_SAFE_INTEGER)
			? Number(whole)
			: null;
	}
	if (kind === 'number') {
		const read = py.float(text.replaceAll(',', '.'));
		return read !== null && Number.isFinite(read) ? read : null;
	}
	return null;
}

/** The settings the form sets here; the others (and blank ones) are left to inherit (`_config`).
 * A whole number is sent as one and a text with plain line ends, so that an unchanged form equals
 * the stored draft. */
export function configOf(nodeType: AgentNodeType, form: Form, prefix: string) {
	const config: Record<string, unknown> = {};
	const properties = truthy(nodeType.config_schema.properties)
		? (nodeType.config_schema.properties ?? {})
		: {};
	for (const [name, prop] of Object.entries(properties)) {
		if (form.get(`${prefix}o_${name}`) === null) continue;
		const [kind] = kindOf(prop);
		const widget = get(prop as Record<string, unknown>, 'x-widget');
		if (widget === 'type_map') {
			const keys = form.getAll(`${prefix}k_${name}`).map(py.strip);
			const texts = form.getAll(`${prefix}t_${name}`).map((t) => py.strip(plain(t)));
			const rows: Record<string, string> = {};
			// zip()'s pairs: a key past the last text has none, and is left out as an empty one is.
			for (let i = 0; i < keys.length; i++) if (keys[i] && texts[i]) rows[keys[i]] = texts[i];
			config[name] = rows;
		} else if (kind === 'boolean') {
			config[name] = form.get(`${prefix}v_${name}`) !== null;
		} else {
			const raw = plain(form.get(`${prefix}v_${name}`) ?? '');
			const text = py.strip(raw);
			if (!text) continue;
			const number = numberOf(text, kind);
			if (widget === 'prompt') config[name] = raw;
			else if (number !== null) config[name] = number;
			else config[name] = text;
		}
	}
	return config;
}

/** The draft with each step the form carries as the form has it, and the agent's name and
 * description when it carries them; any other step as it is stored (`_graph_from_form`). */
export function graphFromForm(
	draft: AgentGraph,
	types: Map<string, AgentNodeType>,
	form: Form
): AgentGraph {
	const graph: AgentGraph = structuredClone(draft);
	for (const node of graph.nodes) {
		const prefix = `${node.id}.`;
		const nodeType = types.get(node.type);
		if (nodeType === undefined || form.get(`${prefix}present`) === null) continue;
		node.config = configOf(nodeType, form, prefix);
		if (truthy(nodeType.toggleable)) node.enabled = form.get(`${prefix}enabled`) !== null;
	}
	if (form.get('meta.present') !== null)
		graph.meta = {
			name: py.head(py.strip(form.get('meta.name') ?? ''), 100),
			description: py.head(py.strip(plain(form.get('meta.description') ?? '')), 1000)
		};
	return graph;
}

/** `graph == stored`: Python's equality of the two (1 is 1.0 and True; a dict's keys in any
 * order). */
export function isUnchanged(graph: AgentGraph, stored: AgentGraph): boolean {
	return equal(graph, stored);
}

// ---- the pipeline's answers -----------------------------------------------------------------

/** What a refusal of the pipeline says, and the issues it names (`_problem`). */
export function problemOf(status: number, body: unknown): [string, AgentIssue[]] {
	const detail = isDict(body) ? get(body, 'detail') : null;
	if (isDict(detail)) {
		if (get(detail, 'code') === 'stale_revision') return [STALE, []];
		const message = get(detail, 'message');
		const issues = get(detail, 'issues');
		return [
			py.str(truthy(message) ? message : get(detail, 'code')),
			Array.isArray(issues) ? (issues as AgentIssue[]) : []
		];
	}
	return [`The pipeline refused it (${status}).`, []];
}

/** The errors among the issues a saved draft is answered with. */
export function errorCount(answer: unknown): number {
	const issues = isDict(answer) ? get(answer, 'issues') : null;
	return Array.isArray(issues)
		? issues.filter((i) => isDict(i) && get(i, 'severity') === 'error').length
		: 0;
}

// ---- the form's state in the page -----------------------------------------------------------

/** A setting as the form holds it: set here or not, its value (a box's or a list's), its tick, a
 * type map's rows (with one blank to fill). */
export interface Setting {
	own: boolean;
	value: string;
	checked: boolean;
	rows: { key: string; text: string }[];
}

/** A step as the form holds it. */
export interface StepModel {
	enabled: boolean;
	settings: Record<string, Setting>;
}

/** The form as the page first draws it (_editor.html's values). */
export interface DraftModel {
	steps: Record<string, StepModel>;
	name: string;
	description: string;
}

/** What a setting's control first holds, as the template drew it. */
export function settingOf(field: Field): Setting {
	const value = field.value;
	const setting: Setting = { own: field.own, value: '', checked: false, rows: [] };
	if (field.widget === 'bool') setting.checked = truthy(value);
	else if (field.widget === 'prompt')
		setting.value = truthy(value) ? written(value, field.decimal) : '';
	else if (field.widget === 'type_map')
		setting.rows = [
			...field.rows.map(([key, text]) => ({ key, text: py.str(text) })),
			{ key: '', text: '' }
		];
	else if (field.widget === 'choice')
		setting.value = typeof value === 'string' && field.choices.includes(value) ? value : '';
	else if (field.widget === 'model')
		setting.value = truthy(value) ? written(value, field.decimal) : '';
	else setting.value = boxText(value, field.decimal);
	return setting;
}

export function modelOf(editor: Editor): DraftModel {
	const steps: Record<string, StepModel> = {};
	for (const s of editor.steps)
		steps[s.id] = {
			enabled: truthy(s.enabled),
			settings: Object.fromEntries(s.fields.map((f) => [f.name, settingOf(f)]))
		};
	const { name, description } = editor.meta;
	return {
		steps,
		name: truthy(name) ? py.str(name) : '',
		description: truthy(description) ? py.str(description) : ''
	};
}

/** A choice's list starts with "Choose" when the value is none of its choices. */
export function choosing(field: Field): boolean {
	return !(typeof field.value === 'string' && field.choices.includes(field.value));
}

/** A model's list: "Choose a model" when it has none, and the model it names when the gateway
 * does not offer it. */
export function modelChoices(field: Field, models: string[]) {
	const named = truthy(field.value);
	return {
		choose: !named,
		other:
			named && !(typeof field.value === 'string' && models.includes(field.value))
				? written(field.value, field.decimal)
				: null
	};
}

/** The draft's revision, and when and by whom it was saved. */
export function revisionLine(reader: AgentReader): {
	revision: string;
	saved: string | null;
	by: string | null;
} {
	const saved = truthy(reader.updated_at)
		? py.head(py.str(reader.updated_at), 16).replaceAll('T', ' ')
		: null;
	return {
		revision: py.str(reader.revision),
		saved,
		/** Said after `saved` alone. */
		by: truthy(reader.updated_by) ? py.str(reader.updated_by) : null
	};
}

/** Which step and tab show (the Python UI's `_context`, for a view the page or a form gives). */
export function viewIn(
	steps: { id: string }[],
	step: string,
	tab: string
): { step: string; tab: Tab } {
	const selected = steps.some((s) => s.id === step) ? step : '';
	let open = tab;
	if (!has(TABS, open) || (open === 'step' && !selected)) open = selected ? 'step' : 'agent';
	return { step: selected, tab: open as Tab };
}

/** The editor's heading: the agent's name, or "Reader". */
export function titleOf(editor: Editor): string {
	return truthy(editor.meta.name) ? py.str(editor.meta.name) : 'Reader';
}
