/**
 * What the dashboard and the top bar's project picker show (pipeline/index.html, its toggles and
 * selectors, `_project_bar.html`, and web/app.py's `_fetch_sidebar`), each `.get(key, default)`
 * and `or` as the templates read them. Pure: its tests take each rule, and the templates
 * themselves were held to the components while it was written.
 */
import type { Collections, Manifest, ProjectLine, Projects, Settings } from '#lib/api/pipeline.ts';
import { equal, shown, truthy } from '#lib/jinja.ts';
import { strip } from '#lib/python.ts';

type Dict = Record<string, unknown>;

const has = (dict: object, key: string) => Object.hasOwn(dict, key);

/** `dict.get(key, fallback)`. */
const got = (dict: object, key: string, fallback: unknown) =>
	has(dict, key) ? (dict as Dict)[key] : fallback;

const dicts = <T>(value: unknown): T[] =>
	Array.isArray(value)
		? (value.filter((x) => x !== null && typeof x === 'object' && !Array.isArray(x)) as T[])
		: [];

/** An HTML form's yes (`_truthy`): on, true, 1 or yes, spaces and case aside. */
export function yes(value: string): boolean {
	return ['on', 'true', '1', 'yes'].includes(strip(value).toLowerCase());
}

/** The document cards: all, active (read and not replaced), superseded, and failed. A replaced
 * document that failed counts in both of the last two, as the Python UI counted it. Only the
 * list's dicts are documents; anything but a list is none. */
export function countsOf(documents: unknown) {
	const docs = dicts<Manifest>(documents);
	return {
		total: docs.length,
		active: docs.filter((m) => m.status === 'ok' && !truthy(m.valid_until)).length,
		superseded: docs.filter((m) => truthy(m.valid_until)).length,
		errored: docs.filter((m) => m.status !== 'ok').length
	};
}

/** The project the dashboard names: the pipeline's settings say it (`settings.get(…, '')`). */
export function activeProjectOf(settings: Settings): unknown {
	return got(settings, 'active_project', '');
}

/** A switch of the configuration: whether it is on, a key that is missing being `fallback`. */
export function isOn(settings: Settings, key: string, fallback: boolean): boolean {
	return truthy(got(settings, key, fallback));
}

/** The converter is on but the gateway is not set up: documents keep their deterministic parse. */
export function converterWithoutGateway(settings: Settings): boolean {
	return (
		isOn(settings, 'llm_converter_enabled', false) && !isOn(settings, 'gateway_configured', true)
	);
}

/** An option of a picker: what it sends, what it says, whether it is the active one. */
export interface Option {
	value: string;
	label: string;
	selected: boolean;
}

/** `_collection_selector.html`: kb's collections, with their points when Qdrant counted them;
 * none listed, the active one alone (or "(unknown)"). */
export function collectionOptions(cols: Collections, settings: Settings): Option[] {
	const active = truthy(got(cols, 'active', undefined))
		? cols.active
		: got(settings, 'active_collection', '');
	const listed = got(cols, 'collections', []);
	if (!truthy(listed))
		return [
			{ value: shown(active), label: truthy(active) ? shown(active) : '(unknown)', selected: true }
		];
	return dicts<Dict>(listed).map((col) => ({
		value: shown(col.name),
		// `col.points_count is not none`: a missing count is Jinja's Undefined, which is not None.
		label: `${shown(col.name)}${col.points_count !== null ? ` (${shown(col.points_count)})` : ''}`,
		selected: equal(col.name, active)
	}));
}

/** `_project_selector.html`'s active project: the settings', else the list's. */
function dashboardActive(projects: Projects, settings: Settings): unknown {
	const fromSettings = activeProjectOf(settings);
	if (truthy(fromSettings)) return fromSettings;
	const fromList = got(projects, 'active', undefined);
	return truthy(fromList) ? fromList : fromSettings;
}

/** The dashboard's project picker: each project with its documents counted. */
export function projectOptions(projects: Projects, settings: Settings): Option[] {
	const active = dashboardActive(projects, settings);
	const listed = got(projects, 'projects', []);
	if (!truthy(listed))
		return [
			{ value: shown(active), label: truthy(active) ? shown(active) : '(none)', selected: true }
		];
	return dicts<Dict>(listed).map((p) => ({
		value: shown(p.slug),
		label: `${shown(p.name)} (${shown(p.doc_count)})`,
		selected: equal(p.slug, active)
	}));
}

/** The top bar's project: web/app.py's `_fetch_sidebar`, which read the settings' with `str()`,
 * and the projects listed (dicts only). */
export interface Bar {
	active: string;
	projects: ProjectLine[];
}

export function barOf(settings: unknown, listed: unknown): Bar {
	const s =
		settings !== null && typeof settings === 'object' && !Array.isArray(settings) ? settings : null;
	const l = listed !== null && typeof listed === 'object' && !Array.isArray(listed) ? listed : null;
	return {
		active: s ? shown(got(s, 'active_project', '')) : '',
		projects: l ? dicts<ProjectLine>(got(l, 'projects', [])) : []
	};
}

/** The top bar's picker (`_project_bar.html`): the projects by name; none listed, the active one
 * alone (or "(none)"). The active one is a string here, so Python's `==` is JavaScript's `===`. */
export function barOptions(bar: Bar): Option[] {
	if (bar.projects.length === 0)
		return [{ value: bar.active, label: bar.active || '(none)', selected: true }];
	return bar.projects.map((p) => ({
		value: shown(p.slug),
		label: shown(p.name),
		selected: p.slug === bar.active
	}));
}

/** What a dashboard action changes or starts; a document's re-index (4d); Ingest's shared forms
 * (4f). */
export type Which =
	| 'security'
	| 'converter'
	| 'language'
	| 'collection'
	| 'project'
	| 'rebuild'
	| 'scan'
	| 'watch'
	| 'regenerate'
	| 'convert'
	| 'reindex'
	| 'ingest'
	| 'urls';

/** What an action answers: done (with the job it started), or why not, for the form it came from. */
export interface Outcome {
	which: Which;
	job?: string;
	message?: string;
	/** The document a re-index was for, on the list of documents (a row of its own each). */
	doc?: string;
}
