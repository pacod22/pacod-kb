/**
 * The Search page (pipeline/query.html and _query_results.html): what FastAPI made of its form,
 * and what the results partial made of the pipeline's answer. Pure: its tests are Python's answers
 * (pydantic's, Jinja's).
 */
import * as jinja from '#lib/jinja.ts';
import { field, isDict } from '#lib/pipeline/projects.ts';
import * as py from '#lib/python.ts';

/** Top K as FastAPI read the form (`top_k: int = Form(5)`): nothing sent, or an empty field, is
 * 5; else pydantic's int of it; null where FastAPI refused it (422). */
export function topKOf(given: string): bigint | null {
	return given === '' ? 5n : py.laxInt(given);
}

/** The router's `resp.json().get("results", [])` of an answer that is a dict. */
export function resultsOf(answer: Record<string, unknown>): unknown {
	return Object.hasOwn(answer, 'results') ? answer.results : [];
}

/** What the partial drew for `results`: nothing for None (`results is not none`), "No results."
 * for anything Python finds false, else each item it iterated (a list's items, a string's
 * characters, a dict's keys). */
export type Found = { kind: 'none' } | { kind: 'empty' } | { kind: 'items'; items: unknown[] };

export function foundOf(results: unknown): Found {
	if (results === null) return { kind: 'none' };
	if (!jinja.truthy(results)) return { kind: 'empty' };
	const items = Array.isArray(results)
		? results
		: typeof results === 'string'
			? [...results]
			: isDict(results)
				? Object.keys(results)
				: [];
	return { kind: 'items', items };
}

/** One result's card: its heading path, its score's badge, its text, and where it is. */
export interface Card {
	trail: string;
	badge: { tone: 'info' | 'neutral'; title: string; text: string };
	text: string;
	source: string;
	bytes: string;
}

/** `"%.Nf"|format(x)` of a number or a bool; anything else (where Python raised) as "—". */
function score(value: unknown, digits: number): string {
	if (typeof value === 'boolean') return py.fixed(Number(value), digits);
	return typeof value === 'number' ? py.fixed(value, digits) : '—';
}

export function cardOf(r: unknown): Card {
	const rerank = field(r, 'rerank_score');
	const source = field(r, 'source_id');
	return {
		trail: jinja.joined(field(r, 'heading_path'), ' › '),
		badge:
			rerank !== undefined && rerank !== null
				? {
						tone: 'info',
						title: 'cross-encoder relevance, 0–1',
						text: `relevance ${score(rerank, 2)}`
					}
				: {
						tone: 'neutral',
						title: 'reciprocal rank fusion score (relative, not a probability)',
						text: `RRF ${score(field(r, 'score'), 4)}`
					},
		text: jinja.shown(field(r, 'text')),
		source: typeof source === 'string' ? py.head(source, 16) : '',
		bytes: `${jinja.shown(field(r, 'byte_start'))}–${jinja.shown(field(r, 'byte_end'))}`
	};
}
