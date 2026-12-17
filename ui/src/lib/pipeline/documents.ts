/**
 * What the documents' pages show (pipeline/documents.html, `_space_rows.html`, document.html) and
 * what web/routers/pipeline.py and ingest.py worked out for them: the shared project's documents
 * by state, the spaces' ones, a document's page. The templates read the pipeline's answers with
 * Jinja's `.get`, `==`, `or`, slices and `| round`; the router with Python's `isinstance`. Pure:
 * its tests are Python's answers.
 */
import type { DocumentPlace, DocumentStatus, PlacedDocument } from '#lib/api/levels.ts';
import { truncate } from '#lib/entries/fields.ts';
import * as jinja from '#lib/jinja.ts';
import { at } from '#lib/paths.ts';
import * as py from '#lib/python.ts';
import { field, isDict, type Dict } from './projects.ts';

/** `dict.get(key, fallback)`: a key the dict has, whatever its value, else the fallback. */
export function got(item: unknown, key: string, fallback: unknown): unknown {
	return isDict(item) && Object.hasOwn(item, key) ? item[key] : fallback;
}

/** Documents' tabs: what each shows, by `?status=`. */
export const TABS = [
	['', 'All'],
	['active', 'Active'],
	['superseded', 'Superseded'],
	['error', 'Errors']
] as const;

/** `_fetch_documents`: the dicts the pipeline listed, from a 200 that is a dict with a list;
 * anything else is none. */
export function manifestsOf(answer: unknown): Dict[] {
	const listed = got(answer, 'documents', []);
	return Array.isArray(listed) ? listed.filter(isDict) : [];
}

/** `shared_documents`: the shared project's documents of a tab (an unknown one, all of them). */
export function sharedOf(manifests: Dict[], status: string): Dict[] {
	const replaced = (m: Dict) => jinja.truthy(got(m, 'valid_until', undefined));
	if (status === 'active')
		return manifests.filter((m) => jinja.equal(got(m, 'status', undefined), 'ok') && !replaced(m));
	if (status === 'superseded') return manifests.filter(replaced);
	if (status === 'error')
		return manifests.filter((m) => !jinja.equal(got(m, 'status', undefined), 'ok'));
	return manifests;
}

/** A shared document's state as a badge: active, superseded (with since when on its page),
 * review, or what went wrong. */
export function badgeOf(manifest: unknown, since = false): [string, string] {
	const state = got(manifest, 'status', '');
	const replaced = jinja.truthy(got(manifest, 'valid_until', undefined));
	if (jinja.equal(state, 'ok') && !replaced) return ['good', 'active'];
	if (jinja.equal(state, 'ok'))
		return [
			'neutral',
			since ? `superseded ${jinja.shown(field(manifest, 'valid_until'))}` : 'superseded'
		];
	if (jinja.equal(state, 'review')) return ['warn', 'review'];
	return ['bad', jinja.truthy(state) ? jinja.shown(state) : 'error'];
}

/** `{{ m.get(key, fallback) }}`. */
export function shownOf(manifest: unknown, key: string, fallback: unknown = undefined): string {
	return jinja.shown(got(manifest, key, fallback));
}

/** A document's id as its addresses have it: one segment, whatever it holds. */
export function documentPath(id: unknown, then = ''): string {
	return at(`/pipeline/documents/${encodeURIComponent(jinja.shown(id))}${then}`);
}

/** `x[:n]` of a document's id or a date: Python's first characters of a string. Anything else
 * failed the Python UI's page; it shows nothing here. */
export function headOf(value: unknown, n: number): string {
	return typeof value === 'string' ? py.head(value, n) : '';
}

/** The title of a shared row, `m.get('title', '—') | truncate(70)`. */
export function titleOf(manifest: unknown, length = 70): string {
	return truncate(shownOf(manifest, 'title', '—'), length);
}

/** `(m.get('retrieved_at', '') or '')[:10]`: when it was ingested. */
export function ingestedOf(manifest: unknown): string {
	const when = got(manifest, 'retrieved_at', '');
	return jinja.truthy(when) ? headOf(when, 10) : '';
}

/** `{{ total }} document{{ 's' if total != 1 }}`. */
export function documentsCounted(total: number): string {
	return `${total} document${total !== 1 ? 's' : ''}`;
}

// ---- The spaces' documents ----------------------------------------------------------------

/** Of a space's documents, which each tab shows (none is superseded: a space replaces a
 * document in place); an unknown tab shows all. */
const SPACE_STATUS: Record<string, readonly DocumentStatus[]> = {
	active: ['ok'],
	error: ['held', 'failed'],
	superseded: []
};

export function spaceRowsOf<T extends Pick<PlacedDocument, 'status'>>(
	rows: T[],
	status: string
): T[] {
	const shows = Object.hasOwn(SPACE_STATUS, status) ? SPACE_STATUS[status] : null;
	return shows ? rows.filter((d) => shows.includes(d.status)) : rows;
}

/** Newest first, as Python sorted `str(added_at)` (by code point; equal ones as they came). */
export function newestFirst<T extends Pick<PlacedDocument, 'added_at'>>(rows: T[]): T[] {
	return [...rows].sort((a, b) => py.compare(String(b.added_at), String(a.added_at)));
}

/** The macro `where_label`'s words: whose private space, or which organisation and workspace. */
export function whereText(where: DocumentPlace): string {
	if (where.kind === 'private')
		return `${where.mine ? 'Your private space' : `Private space of ${where.owner || 'someone'}`} · ${where.organisation}`;
	if (where.kind === 'workspace') return `${where.organisation} › ${where.name}`;
	return where.organisation;
}

// ---- A document's page --------------------------------------------------------------------

/** What `document_detail` gave its template: the manifest (a dict, or nothing), the text as
 * Python's `str()` of it, the document that replaced it (a dict, or none), and the source file's
 * size (an int: a bool is one in Python, so `true` is 1). */
export interface DocumentPage {
	manifest: Dict;
	body: string;
	supersededBy: Dict | null;
	sourceSize: number | null;
}

export function documentOf(answer: Dict): DocumentPage {
	const manifest = got(answer, 'manifest', {});
	const body = got(answer, 'body', '');
	const by = got(answer, 'superseded_by', null);
	const size = got(answer, 'source_size', null);
	return {
		manifest: isDict(manifest) ? manifest : {},
		body: jinja.truthy(body) ? jinja.shown(body) : '',
		supersededBy: isDict(by) ? by : null,
		sourceSize:
			typeof size === 'boolean' ? Number(size) : Number.isInteger(size) ? (size as number) : null
	};
}

/** The source file's size: MB to two places, KB to one, or bytes, as Python's `round()` and
 * `repr()` give them (1280 B is "1.2 KB", 2048 B "2.0 KB"). */
export function sizeText(size: number): string {
	if (size >= 1048576) return `${py.floatRepr(py.round(size / 1048576, 2))} MB`;
	if (size >= 1024) return `${py.floatRepr(py.round(size / 1024, 1))} KB`;
	return `${size} B`;
}

/** `{{ body | length }} chars · {{ body.splitlines() | length }} lines`. */
export function bodyCounts(body: string): string {
	return `${py.length(body)} chars · ${py.lineCount(body)} lines`;
}

/** Where the source came from: a link when it starts with "http". A source that is not a string
 * failed the Python UI's page; it shows as text here. */
export function sourceOf(manifest: Dict): { link: string | null; text: string } {
	const uri = got(manifest, 'source_uri', '');
	if (typeof uri === 'string' && uri.startsWith('http')) return { link: uri, text: uri };
	return { link: null, text: shownOf(manifest, 'source_uri', '—') };
}

/** A lifecycle event's row: its badge, when and what. */
export interface Event {
	tone: string;
	word: string;
	at: string;
	detail: string;
}

const EVENT_TONES: Record<string, string> = {
	ingested: 'good',
	superseded: 'neutral',
	reindexed: 'info'
};

/** `{% for ev in manifest.events %}`: a list's items, a dict's keys, a string's characters (a
 * number failed the Python UI's page; it has none here); `ev.event`, `ev.at` and `ev.detail` are
 * a dict item's keys, nothing of anything else. */
export function eventsOf(manifest: Dict): Event[] {
	const events = got(manifest, 'events', undefined);
	if (!jinja.truthy(events)) return [];
	const items: unknown[] = Array.isArray(events)
		? events
		: typeof events === 'string'
			? [...events]
			: isDict(events)
				? Object.keys(events)
				: [];
	return items.map((ev) => {
		const what = field(ev, 'event');
		const known = typeof what === 'string' && Object.hasOwn(EVENT_TONES, what);
		return {
			tone: known ? EVENT_TONES[what] : 'neutral',
			word: known ? what : jinja.shown(what),
			at: jinja.shown(field(ev, 'at')),
			detail: jinja.shown(field(ev, 'detail'))
		};
	});
}

// ---- Looking at the spaces' rows again ----------------------------------------------------

/** What one look at the spaces' rows found: the rows, and whether any is still under way; or
 * ended, when the answer sends the page elsewhere (signed out: following it would start a sign-in
 * every 3 s); else nothing to go by (kb-api busy or away), and the rows shown stay. */
export type SpacesLook =
	{ kind: 'rows'; rows: PlacedDocument[]; busy: boolean } | { kind: 'ended' } | { kind: 'again' };

export function spacesLooked(
	answer: { status: number; redirected: boolean } | null,
	body: unknown
): SpacesLook {
	if (answer === null) return { kind: 'again' };
	if (answer.redirected) return { kind: 'ended' };
	const rows = got(body, 'rows', null);
	if (answer.status === 200 && Array.isArray(rows))
		return {
			kind: 'rows',
			rows: rows as PlacedDocument[],
			busy: got(body, 'busy', false) === true
		};
	return { kind: 'again' };
}
