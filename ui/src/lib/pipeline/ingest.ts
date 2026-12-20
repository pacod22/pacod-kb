/**
 * Ingest as the Python UI read its forms and drew its page (web/routers/ingest.py ingest_page,
 * _folder, _hidden; web/routers/pipeline.py ingest_context, ingest_submit, ingest_urls_submit,
 * _truthy, _tri_state; pipeline/ingest.html).
 */
import type { Place } from '#lib/levels/places.ts';
import { shown, truthy as jinjaTruthy } from '#lib/jinja.ts';
import { got, headOf } from '#lib/pipeline/documents.ts';
import type { Dict } from '#lib/pipeline/projects.ts';
import { LINE_END, quote, strip } from '#lib/python.ts';

const TRUTHY = new Set(['on', 'true', '1', 'yes']);

/** `_truthy`: a form's yes, as the Python UI read it. */
export function truthy(value: string): boolean {
	return TRUTHY.has(strip(value).toLowerCase());
}

/** `_tri_state`: `auto` follows the pipeline's own setting (null); anything else is yes or no. */
export function triState(value: string): boolean | null {
	return value === 'auto' ? null : truthy(value);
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

/**
 * A file's name as the Python UI sent it to the pipeline: NFC, then percent-encoded but for
 * letters, digits and `_.-~` (`urllib.parse.quote(name, safe="._-")`). The pipeline keeps it so:
 * `Закон.pdf` is stored as `%D0%97%D0%B0%D0%BA%D0%BE%D0%BD.pdf`.
 */
export function uploadName(name: string): string {
	return quote((name || 'upload').normalize('NFC'), '');
}

/** The bulk form's addresses: one a line, its spaces taken off, the empty lines left out. */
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

/** A shared document a new one may take the place of, as the select offers it. */
export interface Supersedable {
	value: string;
	text: string;
}

/**
 * `ingest_context`'s documents: those read (`ok`), with an id and not yet replaced, each as
 * `id[:8] · title[:65]` (`Untitled` when it has no title). An id or title that is no string
 * failed the Python UI's page; its part is empty here.
 */
export function supersedable(manifests: Dict[]): Supersedable[] {
	return manifests
		.filter(
			(m) =>
				jinjaTruthy(got(m, 'doc_id', undefined)) &&
				got(m, 'status', undefined) === 'ok' &&
				!jinjaTruthy(got(m, 'valid_until', undefined))
		)
		.map((m) => {
			const id = got(m, 'doc_id', '');
			return {
				value: shown(id),
				text: `${headOf(id, 8)} · ${headOf(got(m, 'title', 'Untitled'), 65)}`
			};
		});
}

/** What the page says of the pipeline's settings: the scan and the language check, each on
 * unless it says otherwise, and the active project, by the Where select's Shared. */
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

/** `date.today().isoformat()`: the day where the server is. */
export function today(now = new Date()): string {
	const two = (n: number) => String(n).padStart(2, '0');
	return `${String(now.getFullYear()).padStart(4, '0')}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** What the page is drawn from (its load: lib/server/ingest.ts `ingestPage`). */
export interface IngestData {
	/** `?done=`'s sentence. */
	done: string | null;
	/** Whether they see the shared project: any kb role. */
	shared: boolean;
	/** Whether they may add to it: an editor and up. */
	editor: boolean;
	/** The space the page adds to, or null for the shared project (or none at all). */
	place: Place | null;
	groups: [string, Place[]][];
	/** Why the spaces cannot be offered, to someone who may still add to the shared project. */
	trouble: string;
	/** The shared forms' choices, for those who see the shared project. */
	offer: {
		documents: Supersedable[];
		prefill: string;
		today: string;
		settings: ReturnType<typeof settingsShown>;
	} | null;
}
