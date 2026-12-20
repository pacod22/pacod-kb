/**
 * Ingest as the Python UI read its forms and drew its page (web/routers/ingest.py ingest_page,
 * _folder, _hidden; pipeline/ingest.html), and the shared project's options, which a shared
 * space's forms offer (web/routers/pipeline.py ingest_context).
 */
import type { Place } from '#lib/levels/places.ts';
import { shown, truthy as jinjaTruthy } from '#lib/jinja.ts';
import { got } from '#lib/pipeline/documents.ts';
import { LINE_END, strip } from '#lib/python.ts';

const TRUTHY = new Set(['on', 'true', '1', 'yes']);

/** `_truthy`: a form's yes, as the Python UI read it. */
export function truthy(value: string): boolean {
	return TRUTHY.has(strip(value).toLowerCase());
}

/** The security scan's choice: `true` (and its spellings) bypasses it; `auto` leaves it to the
 * pipeline's setting, which it applies on top. */
export function trustedOf(value: string): boolean {
	return ['true', '1', 'bypass', 'yes'].includes(value.toLowerCase());
}

/** JSON's handling: Markdown unless it is said no to. */
export function jsonConvertOf(value: string): boolean {
	return !['false', '0', 'off', 'no'].includes(value.toLowerCase());
}

/** The options a shared space's forms send kb-api (`Reading`): what was chosen, and nothing a
 * space of the levels' forms leave out, so theirs send none. The security scan is bypassed or
 * left to the pipeline's setting; `auto` of the others is sent as it is, which kb-api takes. */
export interface SharedOptions {
	doc_type?: string;
	llm_convert?: 'auto' | 'true' | 'false';
	validate_language?: 'auto' | 'true' | 'false';
	trusted?: true;
	json_convert?: boolean;
}

const TRI = new Set(['auto', 'true', 'false']);

/** {@link SharedOptions} of a form's fields (`field`: a field's value, blank for none). */
export function sharedOptionsOf(field: (name: string) => string): SharedOptions {
	const options: SharedOptions = {};
	const docType = field('doc_type');
	if (docType) options.doc_type = docType;
	for (const name of ['llm_convert', 'validate_language'] as const) {
		const value = field(name).toLowerCase();
		if (TRI.has(value)) options[name] = value as 'auto' | 'true' | 'false';
	}
	if (trustedOf(field('trusted'))) options.trusted = true;
	const json = field('json_convert');
	if (json) options.json_convert = jsonConvertOf(json);
	return options;
}

const TRUE = new Set(['1', 'on', 't', 'true', 'y', 'yes']);
const FALSE = new Set(['0', 'off', 'f', 'false', 'n', 'no']);

/** A form's boolean as pydantic read it (`replace: bool = Form(False)`): null when it is none. */
export function formBool(value: string): boolean | null {
	const word = value.toLowerCase();
	return TRUE.has(word) ? true : FALSE.has(word) ? false : null;
}

/** The web pages' addresses: one a line, its spaces taken off, the empty lines left out. */
export function urlsOf(text: string): string[] {
	return text
		.split(LINE_END)
		.map(strip)
		.filter((u) => u !== '');
}

/** `_folder`: the folders a file came from, as the page said (a picked folder's files), or the
 * path some browsers send as its name. */
export function folderOf(paths: string[], index: number, name: string): string {
	const given = index < paths.length ? paths[index] : '';
	if (!given && name.replaceAll('\\', '/').includes('/')) return name;
	return given;
}

/** `_hidden`: whether a picked folder's file is a hidden one, or in a hidden folder. */
export function hiddenFile(folder: string, name: string): boolean {
	if (!folder) return false; // chosen by itself
	return `${folder}/${name}`
		.replaceAll('\\', '/')
		.split('/')
		.some((part) => part.startsWith('.') && part !== '.' && part !== '..');
}

/** What the page says of the pipeline's settings: the scan and the language check, each on
 * unless it says otherwise, and the active project, whose shared space editors find chosen. */
export function settingsShown(settings: unknown) {
	const project = got(settings, 'active_project', null);
	return {
		security: jinjaTruthy(got(settings, 'content_security_enabled', true)),
		language: jinjaTruthy(got(settings, 'language_validation_enabled', true)),
		project: jinjaTruthy(project) ? shown(project) : ''
	};
}

/** The spaces they may add to, by organisation (by its name, as the Python UI grouped them). */
export function groupsOf(places: Place[]): [string, Place[]][] {
	const groups = new Map<string, Place[]>();
	for (const place of places) {
		const name = place.organisation.name;
		groups.set(name, [...(groups.get(name) ?? []), place]);
	}
	return [...groups];
}

/** What the page is drawn from (its load: lib/server/ingest.ts `ingestPage`). */
export interface IngestData {
	/** `?done=`'s sentence. */
	done: string | null;
	/** Whether they see the shared projects: any kb role. */
	shared: boolean;
	/** The space the page adds to (none: there is none they may add to). */
	place: Place | null;
	groups: [string, Place[]][];
	/** The pipeline's settings, as a shared space's options say them, for those with a kb role. */
	settings: ReturnType<typeof settingsShown> | null;
	/** The file a new version is added of. */
	replacing: { id: string; name: string } | null;
	/** Whether they may skip the security scan: kb's editors and administrators. */
	mayTrust: boolean;
}
