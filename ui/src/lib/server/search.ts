/**
 * A search (web/routers/pipeline.py query_submit): the form read as FastAPI read it, then the
 * pipeline's /query over the active project, the text unfenced (the untrusted-data fence is for
 * LLMs, not people). A viewer's: the gate takes this page's POST for a read, so the page has this
 * one action and no other.
 */
import { fail } from '@sveltejs/kit';
import { lastText } from '#lib/levels/publishing.ts';
import { isDict } from '#lib/pipeline/projects.ts';
import { resultsOf, topKOf } from '#lib/pipeline/search.ts';
import { problemText } from '#lib/problem.ts';
import { pipelineOf } from './clients.ts';

/** What the page gets back: the form as it was sent, and the results or why there are none. */
export interface Searched {
	query: string;
	topK: string;
	results?: unknown;
	error?: string;
}

const LARGEST = BigInt(Number.MAX_SAFE_INTEGER);

export async function search(locals: App.Locals, form: FormData) {
	const sent = { query: lastText(form, 'query'), topK: lastText(form, 'top_k') };
	const refused = (status: number, error: string) =>
		fail(status, { ...sent, error } satisfies Searched);
	// FastAPI refused these with a bare 422, which htmx did not show.
	if (sent.query === '') return refused(400, 'Enter a query.');
	const topK = topKOf(sent.topK);
	if (topK === null) return refused(400, 'Top K must be a whole number.');
	if (topK > LARGEST || topK < -LARGEST) return refused(400, 'Top K is out of range.');
	const pipeline = pipelineOf(locals);
	let answer;
	try {
		answer = await pipeline.POST('/query', {
			body: { query: sent.query, top_k: Number(topK), wrap_untrusted: false }
		});
	} catch {
		return refused(502, 'The pipeline’s answer could not be read.');
	}
	const { data, error: e, response } = answer;
	if (!response.ok)
		return refused(response.status, problemText(e, response.status, 'The pipeline'));
	if (!isDict(data)) return refused(502, 'The pipeline’s answer was not a search’s.');
	return { ...sent, results: resultsOf(data) } satisfies Searched;
}
