/**
 * Ingest as the Python UI read its forms and drew its page (web/routers/ingest.py ingest_page,
 * _folder, _hidden; pipeline/ingest.html), and the reading options, once the shared project's
 * (web/routers/pipeline.py ingest_context), which every space's form offers now.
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

/** The options Ingest's form sends kb-api (`Reading`), the same for every space and both modes:
 * what was chosen, and nothing of what was not. The security scan is bypassed or left to the
 * pipeline's setting; `auto` of the others is sent as it is, which kb-api takes. `vectors` is
 * sent when the documents are kept out of the vector store (keyword search alone). */
export interface ReadingOptions {
	doc_type?: string;
	llm_convert?: 'auto' | 'true' | 'false';
	validate_language?: 'auto' | 'true' | 'false';
	trusted?: true;
	json_convert?: boolean;
	vectors?: false;
}

const TRI = new Set(['auto', 'true', 'false']);

/** {@link ReadingOptions} of a form's fields (`field`: a field's value, the last one sent, blank
 * for none). In Advanced mode no conversion is sent: kb-api has the document converted by AI,
 * whatever a form without scripts still had chosen. */
export function readingOptionsOf(
	field: (name: string) => string,
	mode: 'basic' | 'advanced' = 'basic'
): ReadingOptions {
	const options: ReadingOptions = {};
	const docType = field('doc_type');
	if (docType) options.doc_type = docType;
	for (const name of ['llm_convert', 'validate_language'] as const) {
		const value = field(name).toLowerCase();
		if (TRI.has(value)) options[name] = value as 'auto' | 'true' | 'false';
	}
	if (mode === 'advanced') delete options.llm_convert;
	if (trustedOf(field('trusted'))) options.trusted = true;
	const json = field('json_convert');
	if (json) options.json_convert = jsonConvertOf(json);
	if (formBool(field('vectors')) === false) options.vectors = false;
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

/** What became of one file Ingest sent by itself: added, or the line that says why not, and
 * whether the upload stops there (`stop`: the files after it would fare the same). */
export type SentFile =
	{ added: true; location: string } | { added: false; line: string; stop: boolean };

/**
 * One file's answer, as Ingest's `sendEach` reads it: `result`, the action's answer as Kit's
 * `deserialize` read it (null when it was not an action's: a proxy's page, a sign-in page),
 * `status`, the response's, `documents`, the path of the space's Documents. Added means the
 * action sent the browser on to them; a redirect anywhere else came from the sign-in (it ended),
 * and stops the upload, as does a refusal of the person (401, 403). Each line names the file once:
 * the action's own lines name it already, its others (a form it could not read) do not.
 */
export function sentFile(
	name: string,
	status: number,
	result: unknown,
	documents: string
): SentFile {
	const named = (line: string) => (line.startsWith(`${name}: `) ? line : `${name}: ${line}`);
	const answer = (result ?? {}) as {
		type?: unknown;
		status?: unknown;
		location?: unknown;
		data?: { error?: unknown };
		error?: { message?: unknown };
	};
	const said = (text: unknown, otherwise: string) =>
		named(typeof text === 'string' && text !== '' ? text : otherwise);
	switch (answer.type) {
		case 'redirect': {
			const location = String(answer.location ?? '');
			if (new URL(location, 'http://here').pathname === documents) return { added: true, location };
			return {
				added: false,
				stop: true,
				line: named(
					'it was not added: the server sent the page elsewhere, most likely because the sign-in has ended. Sign in again, then add the files that are not in the space yet.'
				)
			};
		}
		case 'success':
			return { added: true, location: documents };
		case 'failure':
			return {
				added: false,
				stop: false,
				line: said(answer.data?.error, `it was not added (${status}).`)
			};
		case 'error': {
			const code = typeof answer.status === 'number' ? answer.status : status;
			return {
				added: false,
				stop: code === 401 || code === 403,
				line: said(answer.error?.message, `it was not added (${code}).`)
			};
		}
		default:
			return {
				added: false,
				stop: false,
				line: named(`it was not added: the server's answer could not be read (${status}).`)
			};
	}
}

/**
 * A picked file, read before Ingest sends it: a copy in memory, or null when the browser cannot
 * read it (moved, deleted or changed since it was picked). Sent from disk, such a file fails in
 * Chromium, but Firefox sends the request's headers and never its body, and the upload waits
 * (seen 2026-12-21, Firefox 162: Caddy read 0 bytes). A file over `most` is sent as it is: the
 * server refuses it from its length alone, and reading it first would only cost memory.
 */
export async function readFirst(file: File, most: number): Promise<File | null> {
	if (file.size > most) return file;
	try {
		const bytes = await file.arrayBuffer();
		return new File([bytes], file.name, { type: file.type, lastModified: file.lastModified });
	} catch {
		return null;
	}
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
	/** The pipeline's settings, as the options' hints say them, for those with a kb role (others
	 * are told that Auto follows the knowledge base's setting). */
	settings: ReturnType<typeof settingsShown> | null;
	/** The file a new version is added of. */
	replacing: { id: string; name: string } | null;
	/** Whether they may skip the security scan: kb's editors and administrators. */
	mayTrust: boolean;
}
