/**
 * The Agent editor's AI assistant (web/routers/agents.py `assist`, _assist.html, agent-editor.js's
 * Apply): texts for a step's prompts and type maps, written by a model as the admin asks, from the
 * draft as the form has it. A suggestion is only put in the form by Apply, and kept by Save.
 * Pure: the form and the pipeline's answer in, what is asked and shown out.
 */
import type { AgentNodeType } from '#lib/api/pipeline.ts';
import * as jinja from '#lib/jinja.ts';
import * as py from '#lib/python.ts';
import type { Form, Setting } from './editor.ts';

type Dict = Record<string, unknown>;

const isDict = (x: unknown): x is Dict => x !== null && typeof x === 'object' && !Array.isArray(x);
/** Jinja's `x.key`: a dict's item, else nothing (Undefined). */
const attr = (x: unknown, key: string): unknown => (isDict(x) ? x[key] : undefined);

/** The most the pipeline reads of an instruction. */
export const INSTRUCTION_LONGEST = 2000;
export const NO_STEP = 'The draft has no such step.';
export const NO_INSTRUCTION = 'Say what the assistant should write.';

/** What the admin asked: the instruction (the step's own field, else a plain one, stripped as
 * Python strips) and the one text to write, or all of them (null). */
export function askedOf(form: Form, step: string): { instruction: string; field: string | null } {
	const said = form.get(`${step}.assist_instruction`) || form.get('assist_instruction') || '';
	const field = py.strip(form.get(`${step}.assist_field`) || '');
	return { instruction: py.strip(said), field: field || null };
}

/** Each setting's title and widget, from the step's kind (`title or name`, `x-widget or ""`), as
 * the suggestion names them. */
export function labelsOf(nt: AgentNodeType | undefined): {
	titles: Record<string, unknown>;
	widgets: Record<string, unknown>;
} {
	const titles: Record<string, unknown> = {};
	const widgets: Record<string, unknown> = {};
	const props = nt ? attr(nt.config_schema, 'properties') : undefined;
	if (jinja.truthy(props) && isDict(props))
		for (const [name, prop] of Object.entries(props)) {
			const title = attr(prop, 'title');
			const widget = attr(prop, 'x-widget');
			titles[name] = jinja.truthy(title) ? title : name;
			widgets[name] = jinja.truthy(widget) ? widget : '';
		}
	return { titles, widgets };
}

/** What the page draws of the assistant's answer (_assist.html). */
export interface AssistView {
	notes: string | null;
	suggestions: {
		name: string;
		title: string;
		widget: string;
		/** A type map's texts by key; null: one text. */
		list: [string, string][] | null;
		text: string;
		/** What Apply puts in the form. */
		value: unknown;
	}[];
	/** More than one: Apply all. */
	all: boolean;
	/** The texts not suggested, and why. */
	issues: string[];
	/** It suggested nothing. */
	none: boolean;
	model: string;
	/** Its call in Activity. */
	run: string;
}

/** `titles.get(key, key)`: the title of a setting a suggestion names. */
const titled = (titles: Record<string, unknown>, key: unknown): string =>
	jinja.shown(typeof key === 'string' && Object.hasOwn(titles, key) ? titles[key] : key);

/** The view of a suggestion; null when there is none to draw (Python drew nothing for a falsy
 * answer). Throws where Jinja raised: fields that are no dict. */
export function viewOf(
	suggestion: unknown,
	titles: Record<string, unknown>,
	widgets: Record<string, unknown>
): AssistView | null {
	if (!jinja.truthy(suggestion)) return null;
	const fields = attr(suggestion, 'fields');
	if (!isDict(fields)) throw new TypeError('the suggestion has no fields');
	const issues = attr(suggestion, 'issues');
	const listed: unknown[] =
		typeof issues === 'string'
			? [...issues]
			: Array.isArray(issues)
				? issues
				: isDict(issues)
					? Object.keys(issues)
					: [];
	const notes = attr(suggestion, 'notes');
	return {
		notes: jinja.truthy(notes) ? jinja.shown(notes) : null,
		suggestions: Object.entries(fields).map(([name, value]) => ({
			name,
			title: titled(titles, name),
			widget: jinja.shown(Object.hasOwn(widgets, name) ? widgets[name] : ''),
			list: isDict(value)
				? Object.entries(value).map(([key, text]) => [key, jinja.shown(text)])
				: null,
			text: isDict(value) ? '' : jinja.shown(value),
			value
		})),
		all: Object.keys(fields).length > 1,
		issues: listed.map(
			(i) =>
				`${titled(titles, attr(i, 'field'))}: ${jinja.shown(attr(i, 'message'))} (not suggested)`
		),
		none: !jinja.truthy(fields) && !jinja.truthy(issues),
		model: jinja.shown(attr(suggestion, 'model')),
		run: `/activity/runs/${jinja.urlencode(attr(suggestion, 'run_id'))}`
	};
}

/** What a text box holds once a value is put in it (`box.value = value`): nothing for none, else
 * the value written as a string. */
const boxed = (value: unknown): string =>
	value === null || value === undefined ? '' : String(value);

/**
 * Apply (agent-editor.js `apply`): the suggested value put in the setting, which is then set here.
 * A type map's texts go by key: into the row with that key, else the first blank one, else a new
 * row. A widget that is no type map puts the value in the setting's box.
 */
export function apply(setting: Setting, widget: string, value: unknown): void {
	setting.own = true;
	if (widget !== 'type_map') {
		setting.value = boxed(value);
		return;
	}
	const texts = value !== null && typeof value === 'object' ? (value as Dict) : {};
	for (const key of Object.keys(texts)) {
		let row =
			setting.rows.find((r) => r.key.trim() === key) ??
			setting.rows.find((r) => !r.key.trim() && !r.text.trim());
		if (!row) {
			row = { key: '', text: '' };
			setting.rows.push(row);
			row = setting.rows[setting.rows.length - 1];
		}
		row.key = key;
		row.text = boxed(texts[key]);
	}
}
