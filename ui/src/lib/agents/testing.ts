/**
 * The Agent editor's Test tab (web/routers/agents.py `_testing`, _test.html, _test_result.html):
 * a test reading reads a document as the dev version would, round after round, and saves nothing
 * (kb_api/extracting.py). The tab offers the spaces the admin may save in, the chosen one's
 * documents that can be tested, and the chosen document's last test reading, read through kb-api
 * as the admin. Pure: kb-api's answers in, what the tab shows out.
 */
import * as jinja from '#lib/jinja.ts';
import { at } from '#lib/paths.ts';
import * as py from '#lib/python.ts';

type Dict = Record<string, unknown>;

const isDict = (x: unknown): x is Dict => x !== null && typeof x === 'object' && !Array.isArray(x);
/** Jinja's `x.key`: a dict's item, else nothing (Undefined). */
const attr = (x: unknown, key: string): unknown => (isDict(x) ? x[key] : undefined);

/** A space the admin may save in, by the name the tab shows it under (an organisation's own, as
 * kb-api gave it). */
export interface TestSpace {
	id: unknown;
	kind: unknown;
	name: unknown;
}

/** What the tab shows (`_testing`'s answer): `document` is blank unless it is one of the space's
 * documents that can be tested (but for kb-api failing before that was known). */
export interface TestView {
	spaces: TestSpace[];
	documents: Dict[];
	/** kb-api's refusal, said in the tab. */
	error: string | null;
	space: string;
	document: string;
	/** The document's last test reading (kb-api's `test_reading`), or none. */
	reading: unknown;
}

/** What `/test/result` answers while a reading is under way: the document's reading again. */
export interface TestLook {
	space: string;
	document: string;
	reading: unknown;
	error: string | null;
}

export const KB_GONE = 'kb-api cannot be reached. Try again in a moment.';
/** kb-api's answer could not be read (web/kb_api.py `_error`). */
export const KB_UNREAD = 'That did not work.';
export const STARTED = 'The test reading has begun: its result shows here.';
/** Run got no answer of its own (the connection dropped, the server failed): said after what
 * came (#lib/forms.ts `whatCame`), and the tab is read again; or, refused before any call
 * (`mayHaveActed`), that none began (a test reading is billed). */
export const READ_AGAIN = 'The tab is read again: it shows whether the test reading began.';
export const NOT_STARTED = 'No test reading was started.';
/** Python's `Form(...)` for the space or the document, missing or too long (FastAPI: a bare 422). */
export const NO_DOCUMENT = 'The form did not say which document to test.';

/**
 * What kb-api's refusal says (web/kb_api.py `_error`): its `error`'s message, written by Python's
 * `str`, when the error names a code and a message; else that it did not work. Not answering at
 * all is said as the Python UI said it.
 */
export function kbSaid(body: unknown, unreachable: boolean): string {
	if (unreachable) return KB_GONE;
	const error = attr(body, 'error');
	if (isDict(error) && 'code' in error && 'message' in error) return py.str(error.message);
	return KB_UNREAD;
}

/** The spaces the admin may save in, each organisation's own first, then its workspaces and its
 * private space, named as the tab names them. Raises where Python did (no organisations' list:
 * kb-api's answer is a tree). */
export function writableSpaces(tree: unknown): TestSpace[] {
	const out: TestSpace[] = [];
	const organisations = attr(tree, 'organisations');
	for (const organisation of Array.isArray(organisations) ? organisations : []) {
		const o = organisation as Dict;
		const workspaces = Array.isArray(o.workspaces) ? o.workspaces : [];
		const ones = [o, ...workspaces, ...(jinja.truthy(o.private) ? [o.private] : [])] as Dict[];
		for (const one of ones) {
			if (!jinja.truthy(attr(one.may, 'write'))) continue;
			const named = py.str(o.name);
			let name: unknown = one === o ? o.name : `${named} / ${py.str(one.name)}`;
			if (one.kind === 'private') name = `${named} / your private space`;
			out.push({ id: one.id, kind: one.kind, name });
		}
	}
	return out;
}

/** The chosen space among them (`x["id"] == space_id`, the address's string). */
export function chosenOf(spaces: TestSpace[], space: string): TestSpace | null {
	return spaces.find((x) => x.id === space) ?? null;
}

/** A document read for its text, not an entry's file; a private one only when its owner let it go
 * to AI (Advanced mode). */
export function testable(space: TestSpace, doc: Dict): boolean {
	const plain = doc.status === 'ok' && !jinja.truthy(doc.entry);
	return plain && (space.kind !== 'private' || doc.mode === 'advanced');
}

/** The space's documents that can be tested, by folder and name, as Python's `sorted` put them (by
 * code points). */
export function testableOf(space: TestSpace, listed: unknown): Dict[] {
	const all = attr(listed, 'documents');
	const docs = (Array.isArray(all) ? all : []).filter((d): d is Dict => testable(space, d as Dict));
	const keyOf = (d: Dict) => [jinja.truthy(d.path) ? py.str(d.path) : '', py.str(d.name)];
	return docs
		.map((d) => ({ d, key: keyOf(d) }))
		.sort((a, b) => py.compare(a.key[0], b.key[0]) || py.compare(a.key[1], b.key[1]))
		.map(({ d }) => d);
}

/** Whether the chosen document is one of those listed (else the tab chooses none). */
export function isListed(view: Pick<TestView, 'documents'>, document: string): boolean {
	return Boolean(document) && view.documents.some((d) => d.id === document);
}

// ---- addresses ------------------------------------------------------------------------------

/** The editor's query with the Test tab open on a space and a document (those given). */
export function testQuery(space: string, document: string): string {
	const query = new URLSearchParams({ tab: 'test' });
	if (space) query.set('space', space);
	if (document) query.set('document', document);
	return query.toString();
}

/** The editor with the Test tab open on the space and document an address names (the last of
 * each): where the tab's own addresses send a browser. */
export function testAddress(url: URL): string {
	const last = (name: string) => url.searchParams.getAll(name).at(-1) ?? '';
	return `${at('/agents/reader')}?${testQuery(last('space'), last('document'))}`;
}

/** Run's action, on the editor's page with the tab's query: without scripts, the page drawn after
 * it has the tab open on the document. */
export function runAction(space: string, document: string): string {
	return `?${testQuery(space, document)}&/test`;
}

// ---- what the tab shows ---------------------------------------------------------------------

/** The heading's mark of the dev version a test reads with. */
export function devMark(dev: unknown): string | null {
	return jinja.truthy(dev) ? `dev v${jinja.shown(attr(dev, 'number'))}` : null;
}

/** What Run asks first. */
export function runQuestion(dev: unknown): string {
	const which = jinja.truthy(dev) ? ` (v${jinja.shown(attr(dev, 'number'))})` : '';
	return `Read this document with the dev version${which}? It calls the AI model, which is billed; nothing is saved.`;
}

/** A document as its option names it: its folder, then its name. */
export function documentLabel(doc: Dict): string {
	return (jinja.truthy(doc.path) ? `${jinja.shown(doc.path)}/` : '') + jinja.shown(doc.name);
}

/** "No document there can be tested", and why a private space may have none. */
export function noneTestable(view: TestView): { private: boolean } | null {
	if (!view.space || view.documents.length) return null;
	return {
		// Against a string, Python's `==` is JavaScript's `===`.
		private: view.spaces.some((x) => x.id === view.space && x.kind === 'private')
	};
}

/** A test reading's result as _test_result.html draws it. */
export interface TestResult {
	/** Under way: asked for again in 4 s. */
	looks: boolean;
	error: string | null;
	reading: {
		/** Under way, failed, or done (anything else). */
		state: 'reading' | 'failed' | 'done';
		/** ": N turns so far", while under way. */
		soFar: string;
		/** Why it failed. */
		failed: string;
		/** When it was done, to the minute. */
		when: string;
		report: unknown;
		/** The report is an agent's (else rounds'). */
		agent: boolean;
		/** The line of turns, model, tokens and cost; null when it has no model or tokens. */
		meta: string | null;
		/** Its run in Activity. */
		run: string;
	} | null;
}

const READING = ['waiting', 'asking'];
const plural = (n: unknown, word: string) =>
	`${jinja.shown(n)} ${word}${jinja.equal(n, 1) ? '' : 's'}`;

/** The line under a test's report (_test_result.html): turns and tool calls or rounds once it is
 * over, then the model, the tokens and the cost. */
export function metaOf(reading: unknown): string | null {
	const x = (key: string) => attr(reading, key);
	if (!jinja.truthy(x('model')) && !jinja.truthy(x('input_tokens'))) return null;
	const r = x('report');
	let line = '';
	if (x('status') === 'done' || x('status') === 'failed') {
		if (jinja.truthy(r) && jinja.truthy(attr(r, 'agent'))) {
			line = plural(x('turns'), 'turn');
			if (jinja.truthy(attr(r, 'calls'))) line += `, ${plural(attr(r, 'calls'), 'tool call')}`;
		} else line = plural(x('round'), 'round');
		if (jinja.truthy(x('model'))) line += ', ';
	}
	if (jinja.truthy(x('model'))) line += jinja.shown(x('model'));
	if (jinja.truthy(x('input_tokens'))) {
		line += `, ${jinja.shown(x('input_tokens'))} tokens in`;
		if (jinja.truthy(x('cached_tokens')))
			line += ` (${jinja.shown(x('cached_tokens'))} from the cache)`;
		line += `, ${jinja.shown(x('output_tokens'))} out`;
	}
	if (jinja.truthy(x('cost'))) line += `, ${jinja.shown(x('cost'))} ${jinja.shown(x('currency'))}`;
	return line;
}

export function resultOf(view: Pick<TestView, 'reading' | 'error'>): TestResult {
	const reading = view.reading;
	const error = jinja.truthy(view.error) ? jinja.shown(view.error) : null;
	if (!jinja.truthy(reading)) return { looks: false, error, reading: null };
	// Jinja's `x.key`: a test reading that is no dict has none of them.
	const x = (key: string) => attr(reading, key);
	const under = READING.includes(x('status') as string);
	const r = x('report');
	return {
		looks: under,
		error,
		reading: {
			state: under ? 'reading' : x('status') === 'failed' ? 'failed' : 'done',
			soFar: jinja.truthy(x('turns')) ? `: ${plural(x('turns'), 'turn')} so far` : '',
			failed: `The test reading went wrong: ${jinja.shown(x('error'))}`,
			when: jinja.truthy(x('finished_at'))
				? py.head(py.str(x('finished_at')), 16).replaceAll('T', ' ')
				: '',
			report: jinja.truthy(r) ? r : null,
			agent: jinja.truthy(r) && jinja.truthy(attr(r, 'agent')),
			meta: metaOf(reading),
			run: `/activity/runs/${jinja.urlencode(x('id'))}`
		}
	};
}
