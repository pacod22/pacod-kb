/**
 * The Qdrant pages (web/templates/qdrant/, web/routers/qdrant.py): what FastAPI made of their
 * queries and forms, and what the templates made of each part they drew. The Python UI read
 * Qdrant itself; here the pipeline's routes (pipeline/api_routes/qdrant.py) give the same parts.
 * A payload is whatever whoever wrote the point put there, so each part is any JSON value, drawn
 * as Jinja drew it. Pure: its tests are Python's answers (FastAPI's, Jinja's).
 */
import type { QdrantPoint } from '#lib/api/pipeline.ts';
import * as jinja from '#lib/jinja.ts';
import { lastText } from '#lib/levels/publishing.ts';
import { formBool } from '#lib/pipeline/ingest.ts';
import { field, isDict } from '#lib/pipeline/projects.ts';
import * as py from '#lib/python.ts';

export const PAGE_SIZES = ['50', '100', '1000', '2000', '5000', 'all'] as const;

/**
 * How many points one export may name. Each is 47 bytes of the export's address (`point_ids=`, a
 * UUID, `&`), and the proxy in front refuses a request whose line and headers pass its limit (the
 * stack's Caddy: 16 KiB). The rest of the budget is the page's address as the Referer (Chromium
 * cuts it at 4 KiB; a form's `rel="noreferrer"` does not drop it), the session cookie (the admin's
 * 1,709 bytes) and the browser's other headers (Chromium's about 690). `export-limit.test.ts`
 * holds the sum to the proxy's limit, and Node's (`ui/Dockerfile`) above what the proxy lets by.
 */
export const EXPORT_MOST = 150;
export type PageSize = (typeof PAGE_SIZES)[number];

const lastOf = (query: URLSearchParams, name: string, fallback: string) => {
	const all = query.getAll(name);
	return all.length ? all[all.length - 1] : fallback;
};

/**
 * The browse view's query as FastAPI read it (`browse_points`, each the last given). Only
 * "true" is on, and nothing sent is "true": an unticked box sent nothing there, so the filter
 * could not be turned off; here the form sends "false" for it. A page size not offered is 50.
 */
export interface Browse {
	offset: string;
	activeOnly: string;
	docTitle: string;
	pageSize: PageSize;
}

export function browseOf(query: URLSearchParams): Browse {
	const size = lastOf(query, 'page_size', '50');
	return {
		offset: lastOf(query, 'offset', ''),
		activeOnly: lastOf(query, 'active_only', 'true'),
		docTitle: lastOf(query, 'doc_title', ''),
		pageSize: (PAGE_SIZES as readonly string[]).includes(size) ? (size as PageSize) : '50'
	};
}

/** Why the pipeline would refuse this query (its limits; Python had none), or null. */
export function browseRefusal(browse: Browse): string | null {
	if (py.length(browse.offset) > 100) return 'The point to go on from is not one.';
	if (py.length(browse.docTitle) > 1000) return 'The document title is too long.';
	return null;
}

/** The query of a link to the browse view: the parts given, in the order the partial wrote them. */
export function browseQuery(parts: [string, string][]): string {
	return new URLSearchParams(parts).toString();
}

/** `x[:n]` (Jinja slices as Python does): a string's first n characters. Anything else is shown
 * whole: Python failed there, or (a list's first n items) showed what `jinja.shown` writes as JSON,
 * its known gap. */
function sliced(value: unknown, n: number): string {
	return typeof value === 'string' ? py.head(value, n) : jinja.shown(value);
}

/** `x[:n]` with `…` after when `x | length` is over n, as the partials cut a part. */
function cut(value: unknown, n: number): string {
	return sliced(value, n) + (lengthOf(value) > n ? '…' : '');
}

export interface Badge {
	tone: 'good' | 'warn' | 'info' | 'neutral';
	text: string;
}

/** A point's extraction method's badge; `other`: what the badge says for any other. */
function methodBadge(method: unknown, other: (m: unknown) => string): Badge {
	if (jinja.equal(method, 'ocr')) return { tone: 'warn', text: 'OCR' };
	if (jinja.equal(method, 'vlm')) return { tone: 'info', text: 'VLM' };
	return { tone: 'neutral', text: other(method) };
}

/** Until when a point is valid: none, it is the current one. */
function validBadge(until: unknown): Badge {
	return jinja.truthy(until)
		? { tone: 'neutral', text: jinja.shown(until) }
		: { tone: 'good', text: 'active' };
}

/** One row of the browse view (_browse.html). */
export interface Row {
	id: string;
	chunk: string;
	chunkTitle: string;
	title: string;
	/** The whole title, which the row's link also filters by (Python's link wrote `p.title |
	 * urlencode`: the same for a string). */
	titleFull: string;
	trail: string;
	sequence: string;
	method: Badge;
	valid: Badge;
}

export function rowOf(p: QdrantPoint): Row {
	return {
		id: p.id,
		chunk: cut(p.chunk_id, 28),
		chunkTitle: jinja.shown(p.chunk_id),
		title: cut(p.title, 40),
		titleFull: jinja.shown(p.title),
		trail: jinja.joined(p.heading_path, ' › '),
		sequence: jinja.shown(p.sequence),
		method: methodBadge(p.extraction_method, () => 'det.'),
		valid: validBadge(p.valid_until)
	};
}

/**
 * The titles offered to filter by: `points | map(attribute='title') | unique`, which compares a
 * string by its `lower()` and keeps the first; a number as Python compares it (True is 1).
 */
export function titlesOf(points: QdrantPoint[]): string[] {
	const seen = new Set<string>();
	const out: string[] = [];
	for (const { title } of points) {
		const key =
			typeof title === 'string'
				? `s${py.lower(title)}`
				: typeof title === 'number' || typeof title === 'boolean'
					? `n${Number(title)}`
					: `j${JSON.stringify(title ?? null)}`;
		if (seen.has(key)) continue;
		seen.add(key);
		out.push(jinja.shown(title));
	}
	return out;
}

/** `value | float` (Jinja): Python's float() of it, 0.0 where that fails. */
export function jinjaFloat(value: unknown): number {
	if (typeof value === 'number') return value;
	if (typeof value === 'boolean') return Number(value);
	if (typeof value === 'string') return py.float(value) ?? 0;
	return 0;
}

/** The point page's facts (point.html), each part as it drew it. */
export interface Facts {
	chunk: string;
	doc: string;
	/** The heading path's parts, each a badge; null: "(none)". */
	headings: string[] | null;
	level: string;
	sequence: string;
	parent: string | null;
	byteStart: string;
	byteEnd: string;
	method: Badge;
	confidence: { tone: 'good' | 'near' | 'bad'; width: string; text: string };
	valid: Badge;
	/** `payload.text | length` (characters, or a list's items). */
	textLength: string;
	text: string;
}

/** What `{% for h in value %}` goes through: a list's items, a string's characters, a dict's keys. */
function items(value: unknown): unknown[] {
	if (Array.isArray(value)) return value;
	if (typeof value === 'string') return [...value];
	return isDict(value) ? Object.keys(value) : [];
}

/** `value | length`: a string's characters, a list's or a dict's items; 0 for a missing key. */
function lengthOf(value: unknown): number {
	if (typeof value === 'string') return py.length(value);
	if (Array.isArray(value)) return value.length;
	return isDict(value) ? Object.keys(value).length : 0;
}

export function factsOf(payload: Record<string, unknown>): Facts {
	const at = (key: string) => field(payload, key);
	const conf = jinjaFloat(at('confidence'));
	return {
		chunk: jinja.shown(at('chunk_id')),
		doc: jinja.shown(at('doc_id')),
		headings: jinja.truthy(at('heading_path')) ? items(at('heading_path')).map(jinja.shown) : null,
		level: `H${jinja.shown(at('heading_level'))}`,
		sequence: jinja.shown(at('sequence')),
		parent: jinja.truthy(at('parent_chunk')) ? jinja.shown(at('parent_chunk')) : null,
		byteStart: jinja.shown(at('byte_start')),
		byteEnd: jinja.shown(at('byte_end')),
		method: methodBadge(at('extraction_method'), jinja.shown),
		confidence: {
			tone: conf >= 0.9 ? 'good' : conf >= 0.7 ? 'near' : 'bad',
			width: String(jinja.int(conf * 100)),
			text: py.fixed(conf, 2)
		},
		valid: validBadge(at('valid_until')),
		textLength: String(lengthOf(at('text'))),
		text: jinja.shown(at('text'))
	};
}

/** `"%.Nf" | format(x)` of a number or a bool; anything else (where Python raised) as "—". */
function score(value: unknown, digits: number): string {
	if (typeof value === 'boolean') return py.fixed(Number(value), digits);
	return typeof value === 'number' ? py.fixed(value, digits) : '—';
}

const number = (value: unknown) => (typeof value === 'boolean' ? Number(value) : value);

/** One result of a collection's search (_search_results.html). */
export interface Hit {
	trail: string | null;
	text: string;
	chunk: string;
	chunkTitle: string;
	source: string;
	sourceTitle: string;
	superseded: string | null;
	tone: 'good' | 'warn' | 'neutral';
	pct: string;
	width: string;
	scoreTitle: string;
}

export interface Hits {
	reranked: boolean;
	hits: Hit[];
}

/**
 * The results as the partial drew them; null: "No results". Reranked, the score is a relevance
 * from 0 to 1; else an RRF score, shown relative to the first (the best). `results` is the
 * pipeline's list: anything but a list of dicts cannot be read (Python failed on most).
 */
export function hitsOf(results: unknown[]): Hits | null {
	if (!results.length) return null;
	const first = results[0];
	const rerank = field(first, 'rerank_score');
	const reranked = rerank !== undefined && rerank !== null;
	const best = number(field(first, 'score'));
	const hits = results.map((r) => {
		const s = number(field(r, 'score'));
		let pct: bigint;
		if (typeof s !== 'number') pct = 0n;
		else if (reranked) pct = jinja.int(py.round(s * 100, 0));
		else pct = typeof best === 'number' && best > 0 ? jinja.int((s / best) * 100) : 0n;
		const chunk = field(r, 'chunk_id');
		const source = field(r, 'source_id');
		const trail = field(r, 'heading_path');
		const until = field(r, 'valid_until');
		return {
			trail: jinja.truthy(trail) ? jinja.joined(trail, ' › ') : null,
			text: cut(field(r, 'text'), 300),
			chunk: `${sliced(chunk, 32)}…`,
			chunkTitle: jinja.shown(chunk),
			source: `doc ${sliced(source, 8)}…`,
			sourceTitle: `source_id: ${jinja.shown(source)}`,
			superseded: jinja.truthy(until) ? `superseded ${jinja.shown(until)}` : null,
			tone: pct >= 75n ? 'good' : pct >= 50n ? 'warn' : 'neutral',
			pct: String(pct),
			width: String(pct < 100n ? pct : 100n),
			scoreTitle: reranked
				? `reranker relevance: ${score(field(r, 'score'), 3)} (RRF ${score(field(r, 'rrf_score'), 6)})`
				: `RRF score: ${score(field(r, 'score'), 6)} (relative to the best result)`
		} satisfies Hit;
	});
	return { reranked, hits };
}

/** Whether a field was sent at all (FastAPI's `Form(...)`: one not sent, or sent empty, is
 * missing). */
const given = (form: FormData, name: string) => lastText(form, name) !== '';

const LARGEST = BigInt(Number.MAX_SAFE_INTEGER);

/** An int Form field with a default, as FastAPI read it: none or '' is the default; else
 * pydantic's int of it, null where it refused (422), or past what JSON carries here. */
function intField(form: FormData, name: string, fallback: number): number | null {
	if (!given(form, name)) return fallback;
	const n = py.laxInt(lastText(form, name));
	return n === null || n > LARGEST || n < -LARGEST ? null : Number(n);
}

/** A collection's search, as FastAPI read the form (`search`); `refused`: why nothing is sent. */
export interface SearchAsked {
	query: string;
	topK: number;
	historical: boolean;
}

export function searchOf(form: FormData): SearchAsked | { refused: string } {
	if (!given(form, 'query')) return { refused: 'Enter a query.' };
	const topK = intField(form, 'top_k', 10);
	if (topK === null) return { refused: 'Top K must be a whole number.' };
	const historical = given(form, 'include_historical')
		? formBool(lastText(form, 'include_historical'))
		: false;
	if (historical === null) return { refused: 'Include superseded must be yes or no.' };
	return { query: lastText(form, 'query'), topK, historical };
}

export const DISTANCES = ['Cosine', 'Dot', 'Euclid'] as const;

/** A new collection, as FastAPI read the form (`create_collection`): a distance not offered was
 * Cosine there; `refused`: why nothing is sent. */
export function newCollectionOf(
	form: FormData
):
	| { name: string; vector_size: number; distance: (typeof DISTANCES)[number] }
	| { refused: string } {
	if (!given(form, 'name')) return { refused: 'Name the collection.' };
	const size = intField(form, 'vector_size', 1024);
	if (size === null) return { refused: 'Dims must be a whole number.' };
	const distance = lastText(form, 'distance');
	return {
		name: lastText(form, 'name'),
		vector_size: size,
		distance: (DISTANCES as readonly string[]).includes(distance)
			? (distance as (typeof DISTANCES)[number])
			: 'Cosine'
	};
}

/** What bulk delete deletes, as `bulk_delete` read its form: any mode but `doc_id` is the
 * superseded points (an admin's); a doc_id is stripped first, and none is "No doc_id provided."
 * before anything is sent. */
export type Bulk =
	| { mode: 'doc_id'; docId: string }
	| { mode: 'superseded' }
	| { refused: string; tone: 'warn' | 'bad'; status: number };

export function bulkOf(form: FormData, admin: boolean): Bulk {
	if (!given(form, 'mode')) return { refused: 'Choose what to delete.', tone: 'bad', status: 400 };
	if (lastText(form, 'mode') !== 'doc_id') {
		return admin
			? { mode: 'superseded' }
			: {
					refused: 'Deleting all superseded points requires the admin role.',
					tone: 'bad',
					status: 403
				};
	}
	const docId = py.strip(lastText(form, 'doc_id'));
	return docId
		? { mode: 'doc_id', docId }
		: { refused: 'No doc_id provided.', tone: 'warn', status: 400 };
}

/** What bulk delete says when done. */
export function bulkDone(bulk: { mode: 'doc_id'; docId: string } | { mode: 'superseded' }): string {
	const label = bulk.mode === 'doc_id' ? `doc_id=${py.reprText(bulk.docId)}` : 'all superseded';
	return `Deleted points matching ${label}.`;
}

/** The status badge (collection.html: by the status's name, "green" or "yellow" for any that
 * names one). */
export function statusBadge(status: string): Badge {
	const named = status.toLowerCase();
	if (named.includes('green')) return { tone: 'good', text: 'green' };
	return named.includes('yellow')
		? { tone: 'warn', text: 'yellow' }
		: { tone: 'neutral', text: status };
}

/** The new name, as FastAPI read the rename's form (`new_name`, required: none or an empty one
 * was its 422); the pipeline strips it and decides the rest (kb's prefix, no level's, none taken). */
export function renameOf(form: FormData): { new_name: string } | { refused: string } {
	return given(form, 'new_name')
		? { new_name: lastText(form, 'new_name') }
		: { refused: 'Name the new collection.' };
}

/** A snapshot's size as collection.html wrote it, `(s.size / 1048576) | round(1)` MB: Python's
 * `round`, then the float as Python writes it. A size that is no number (Qdrant gives one) is "—". */
export function snapshotSize(size: unknown): string {
	if (typeof size !== 'number' && typeof size !== 'boolean') return '—';
	return `${py.floatRepr(py.round(Number(size) / 1048576, 1))} MB`;
}

/** One of the collection's snapshots: `name` when it can be named in an address (a download, a
 * delete), its text as Jinja wrote it either way. */
export interface SnapshotRow {
	name: string | null;
	shown: string;
	size: string;
}

/** The pipeline's snapshots (newest first, as it sorts them; Python showed Qdrant's order), or
 * null for an answer that cannot be read. */
export function snapshotsOf(answer: unknown): SnapshotRow[] | null {
	if (!isDict(answer) || !Array.isArray(answer.snapshots) || !answer.snapshots.every(isDict))
		return null;
	return answer.snapshots.map((s) => {
		const name = field(s, 'name');
		return {
			name: typeof name === 'string' && name !== '' ? name : null,
			shown: jinja.shown(name),
			size: snapshotSize(field(s, 'size'))
		};
	});
}
