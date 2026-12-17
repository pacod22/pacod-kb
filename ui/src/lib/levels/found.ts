/**
 * What the levels' pages say of documents and of what was found: the badges of a document's
 * state and of its reading for entries, whether a list of documents is still changing, and a
 * search's passages without the lines the index put before them.
 */
import type {
	DocumentRow,
	DocumentStatus,
	Extraction,
	ExtractionStatus,
	SearchHit
} from '#lib/api/levels.ts';

export type Tone = 'good' | 'bad' | 'warn' | 'info' | 'neutral';

export const STATUS: Record<DocumentStatus, [Tone, string]> = {
	sending: ['info', 'being read'],
	reading: ['info', 'being read'],
	ok: ['good', 'ready'],
	held: ['warn', 'held back'],
	failed: ['bad', 'not read'],
	erasing: ['neutral', 'being erased']
};

/** A document's reading for entries (Advanced mode). */
export const READING: Record<ExtractionStatus, [Tone, string]> = {
	waiting: ['info', 'finding entries'],
	asking: ['info', 'finding entries'],
	done: ['good', 'entries found'],
	failed: ['bad', 'entries not found']
};

export function reading(status: ExtractionStatus): boolean {
	return status === 'waiting' || status === 'asking';
}

/**
 * Whether any of `docs` is being read, read for entries or erased: a table of them asks for
 * itself again while so.
 */
export function underWay(docs: Pick<DocumentRow, 'status' | 'read_for_entries'>[]): boolean {
	return docs.some(
		(d) =>
			d.status === 'sending' ||
			d.status === 'reading' ||
			d.status === 'erasing' ||
			(d.read_for_entries !== null && reading(d.read_for_entries.status))
	);
}

export interface Shown {
	title: string;
	/** Its headings, those not its title, as a trail. */
	whereIn: string;
	passage: string;
}

/** A passage without the lines the index puts before it, which say where it stands. */
export function shownHit(hit: SearchHit): Shown {
	const path = hit.heading_path.map(String);
	const title = String(hit.title || (path.length ? path[0] : (hit.document ?? '').slice(0, 12)));
	const lines = String(hit.text).trim().split(/\r?\n/);
	// pipeline/chunker.py: [the document's title > its headings]
	const trail = ['', ...path].join(' > ') + ']';
	if (lines.length && lines[0].startsWith('[') && lines[0].endsWith(trail)) lines.shift();
	// kb_api/fields.py begins an entry's text with its type and title, which stand above it.
	const entry = hit.entry;
	if (lines.length && entry && lines[0] === `${entry.type.name}: ${entry.title}`) lines.shift();
	if (lines.length && lines[0].startsWith('#')) {
		const heading = lines[0].replace(/^#+/, '').trim();
		if (heading === title || path.includes(heading)) lines.shift();
	}
	return {
		title,
		whereIn: path.filter((h) => h !== title).join(' › '),
		passage: lines.join('\n').trim()
	};
}

function plural(n: number, word: string): string {
	return `${n} ${word}${n !== 1 ? 's' : ''}`;
}

/**
 * The line under a reading's report: how long it went, the model, the tokens, the cost, when it
 * finished (web/templates/spaces/_found.html).
 */
export function readingMeta(x: Extraction): string {
	let line = '';
	if (x.status === 'done' || x.status === 'failed') {
		const r = x.report;
		line =
			r && r.agent
				? plural(x.turns, 'turn') + (r.calls ? `, ${plural(r.calls, 'tool call')}` : '')
				: plural(x.round, 'round');
		if (x.model) line += ', ';
	}
	if (x.model) line += x.model;
	if (x.input_tokens) {
		line += `, ${x.input_tokens} tokens in`;
		if (x.cached_tokens) line += ` (${x.cached_tokens} from the cache)`;
		line += `, ${x.output_tokens} out`;
	}
	if (x.cost) line += `, ${x.cost} ${x.currency}`;
	if (x.finished_at) line += `; ${x.finished_at.slice(0, 16).replace('T', ' ')}`;
	return line;
}

/** "is reading it for entries", and how far it got. */
export function readingSoFar(x: Pick<Extraction, 'turns'>): string {
	return x.turns ? `: ${plural(x.turns, 'turn')} so far` : '';
}
