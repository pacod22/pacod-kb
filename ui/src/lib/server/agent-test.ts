/**
 * The Agent editor's Test tab on the server (web/routers/agents.py `_testing`, `start_test`,
 * `test_result`): kb-api asked as the admin. The area is an admin's by the gate, which leaves
 * anyone else no clients. A test reading calls the AI model, which is billed: it is started only by
 * the tab's Run, asked first.
 */
import { error, fail } from '@sveltejs/kit';
import * as testing from '#lib/agents/testing.ts';
import type { TestLook, TestView } from '#lib/agents/testing.ts';
import { isId } from '#lib/levels/ids.ts';
import { problemCode } from '#lib/problem.ts';
import * as py from '#lib/python.ts';
import { kbOf } from './clients.ts';

type Locals = Pick<App.Locals, 'kb' | 'pipeline' | 'person' | 'refused'>;
type Asked = { ok: true; data: unknown } | { ok: false; status: number; said: string };

/** The longest space or document id the Python UI took (`max_length=64`, in characters). */
const LONGEST = 64;
/** kb-api's answer to an id that is none of its own (kb_api/errors.py `not_found`). */
export const NOTHING_HERE = 'There is nothing here that you can see.';
/** A query FastAPI refused (its bare 422): said before kb-api or the pipeline is asked. */
export const UNREADABLE = 'This address cannot be read.';

/** What the Test tab's Run answered: said in the tab, with the tab as it is now. */
export interface TestAnswer {
	which: 'test';
	tone: 'good' | 'bad';
	message: string;
	/** The tab drawn again; null: the form could not be read, and the tab stays as shown. */
	test: TestView | null;
}

/** kb-api's answer (web/kb_api.py `Levels.call`): a 2xx's data, else what its refusal says. A 2xx
 * that is no JSON (openapi-fetch's reading of it throws) cannot be read either. */
async function asked(
	call: Promise<{ data?: unknown; error?: unknown; response: Response }>
): Promise<Asked> {
	let answer;
	try {
		answer = await call;
	} catch {
		return { ok: false, status: 502, said: testing.KB_UNREAD };
	}
	const { data, error: e, response } = answer;
	if (response.ok) return { ok: true, data };
	const gone = problemCode(e) === 'unreachable';
	return { ok: false, status: gone ? 503 : response.status, said: testing.kbSaid(e, gone) };
}

/** What a query gives under `name` as FastAPI read it: the last, or none. */
function queried(url: URL, name: string): string | null {
	const all = url.searchParams.getAll(name);
	return all.length ? all[all.length - 1] : null;
}

/** What the tab shows for the space and document chosen (`_testing`): the spaces the admin may
 * save in, the chosen one's documents that can be tested, the chosen document's last test
 * reading. kb-api refusing is said in the tab, with what was read before it. */
export async function testView(locals: Locals, space: string, document: string): Promise<TestView> {
	const kb = kbOf(locals);
	const view: TestView = { spaces: [], documents: [], error: null, space, document, reading: null };
	const tree = await asked(kb.GET('/v1/spaces'));
	if (!tree.ok) return { ...view, error: tree.said };
	view.spaces = testing.writableSpaces(tree.data);
	const chosen = testing.chosenOf(view.spaces, space);
	if (chosen) {
		const listed = await asked(
			kb.GET('/v1/spaces/{space_id}/documents', { params: { path: { space_id: space } } })
		);
		if (!listed.ok) return { ...view, error: listed.said };
		view.documents = testing.testableOf(chosen, listed.data);
	}
	if (!testing.isListed(view, document)) return { ...view, document: '' };
	const doc = await asked(
		kb.GET('/v1/documents/{document_id}', { params: { path: { document_id: document } } })
	);
	if (!doc.ok) return { ...view, error: doc.said };
	const reading = (doc.data as Record<string, unknown> | null)?.test_reading;
	return { ...view, reading: reading ?? null };
}

/** The tab as the pane asks for it (`test_pane`): the space and document the address names. */
export async function testPane(locals: Locals, url: URL): Promise<TestView> {
	const space = queried(url, 'space') ?? '';
	const document = queried(url, 'document') ?? '';
	if (py.length(space) > LONGEST || py.length(document) > LONGEST) error(400, UNREADABLE);
	return testView(locals, space, document);
}

/** Have kb-api read the document with the dev version, saving nothing (`start_test`); then the
 * tab as it is now, the reading under way in it. It is billed. */
export async function startTest(locals: Locals, data: FormData) {
	const kb = kbOf(locals);
	const last = (name: string) => {
		const given = data.getAll(name).at(-1);
		return typeof given === 'string' ? given : '';
	};
	const [space, document] = [last('space'), last('document')];
	if (!space || !document || py.length(space) > LONGEST || py.length(document) > LONGEST)
		return fail(400, {
			which: 'test',
			tone: 'bad',
			message: testing.NO_DOCUMENT,
			test: null
		} satisfies TestAnswer);
	// An id kb-api has none of is never put in its path: it would answer that there is nothing.
	const started = isId(document)
		? await asked(
				kb.POST('/v1/documents/{document_id}/extract', {
					params: { path: { document_id: document } },
					body: { test: true }
				})
			)
		: ({ ok: false, status: 404, said: NOTHING_HERE } as const);
	const answer: TestAnswer = {
		which: 'test',
		tone: started.ok ? 'good' : 'bad',
		message: started.ok ? testing.STARTED : started.said,
		test: await testView(locals, space, document)
	};
	return started.ok ? answer : fail(started.status, answer);
}

/** The document's test reading again, while it is under way (`test_result`). */
export async function lookAgain(locals: Locals, url: URL): Promise<TestLook> {
	const kb = kbOf(locals);
	const space = queried(url, 'space');
	const document = queried(url, 'document');
	if (space === null || document === null) error(400, UNREADABLE);
	if (py.length(space) > LONGEST || py.length(document) > LONGEST) error(400, UNREADABLE);
	const look: TestLook = { space, document, reading: null, error: null };
	if (!isId(document)) return { ...look, error: NOTHING_HERE };
	const doc = await asked(
		kb.GET('/v1/documents/{document_id}', { params: { path: { document_id: document } } })
	);
	if (!doc.ok) return { ...look, error: doc.said };
	const reading = (doc.data as Record<string, unknown> | null)?.test_reading;
	return { ...look, reading: reading ?? null };
}
