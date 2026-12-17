// The Search page's action against a stub pipeline (web/routers/pipeline.py query_submit): what
// it sends the pipeline, and what it makes of the answers.
import { describe, expect, it } from 'vitest';
import { actions } from '../../routes/(app)/pipeline/query/+page.server.ts';
import { event, formOf, garbled, ok, stubKbApi } from './stub-kb-api.ts';

const stub = stubKbApi();

const said = (detail: unknown, status: number) => [{ status, body: { detail } }];

async function outcome(call: unknown): Promise<{ status: number; body?: unknown }> {
	const result = (await call) as { status?: number; data?: unknown } | undefined;
	return { status: result?.status ?? 200, body: result?.data ?? result };
}

/** The form sent by a viewer (the gate lets them: gates.test.ts). */
const searching = (pairs: [string, string][]) =>
	outcome(
		actions.default(event(formOf(pairs), {}, '', { sub: 'usr_me', role: 'viewer' }) as never)
	);

const sent = () => stub.sent.map((s) => [s.method, s.path, s.json]);

describe('a search', () => {
	it('is the page’s one action: the gate takes any POST to the page for a read', () => {
		expect(Object.keys(actions)).toEqual(['default']);
	});

	it('asks the pipeline for the active project’s results, unfenced, and gives them with the form as sent', async () => {
		const results = [{ source_id: 'd1', score: 0.5, text: 't' }];
		stub.answers['POST /query'] = ok({ results, reranked: false, score_kind: 'rrf' });
		expect(
			await searching([
				['query', ' annual report '],
				['top_k', ' 5.0 ']
			])
		).toEqual({ status: 200, body: { query: ' annual report ', topK: ' 5.0 ', results } });
		expect(sent()).toEqual([
			['POST', '/query', { query: ' annual report ', top_k: 5, wrap_untrusted: false }]
		]);
	});

	it('reads the form as Starlette did: no Top K is 5, and of a field sent twice the last', async () => {
		stub.answers['POST /query'] = ok({ results: [] });
		await searching([['query', 'a']]);
		await searching([
			['query', 'a'],
			['top_k', '']
		]);
		await searching([
			['query', 'a'],
			['query', 'b'],
			['top_k', '3'],
			['top_k', '07']
		]);
		expect(sent().map(([, , json]) => json)).toEqual([
			{ query: 'a', top_k: 5, wrap_untrusted: false },
			{ query: 'a', top_k: 5, wrap_untrusted: false },
			{ query: 'b', top_k: 7, wrap_untrusted: false }
		]);
	});

	it('reads missing results as none found, and keeps null, as the router did', async () => {
		stub.answers['POST /query'] = ok({ reranked: false });
		expect(await searching([['query', 'a']])).toMatchObject({ body: { results: [] } });
		stub.answers['POST /query'] = ok({ results: null });
		expect(await searching([['query', 'a']])).toMatchObject({ body: { results: null } });
	});

	it('asks nothing for an empty query or a Top K FastAPI refused, and says why', async () => {
		expect(await searching([['top_k', '5']])).toEqual({
			status: 400,
			body: { query: '', topK: '5', error: 'Enter a query.' }
		});
		expect(
			await searching([
				['query', 'a'],
				['top_k', '1e1']
			])
		).toEqual({
			status: 400,
			body: { query: 'a', topK: '1e1', error: 'Top K must be a whole number.' }
		});
		expect(
			await searching([
				['query', 'a'],
				['top_k', '9'.repeat(20)]
			])
		).toMatchObject({ status: 400, body: { error: 'Top K is out of range.' } });
		// Past 2^53 a number is no longer the one typed: refused, either way.
		for (const topK of ['9007199254740992', '-9007199254740992'])
			expect(
				await searching([
					['query', 'a'],
					['top_k', topK]
				])
			).toMatchObject({ status: 400, body: { error: 'Top K is out of range.' } });
		expect(stub.sent).toEqual([]);
	});

	it('sends the pipeline the largest Top K a number holds, for it to refuse', async () => {
		stub.answers['POST /query'] = ok({ results: [] });
		for (const topK of ['9007199254740991', '-9007199254740991'])
			await searching([
				['query', 'a'],
				['top_k', topK]
			]);
		expect(sent().map(([, , json]) => (json as { top_k: number }).top_k)).toEqual([
			9007199254740991, -9007199254740991
		]);
	});

	it('leaves the pipeline to refuse a Top K beyond its own range, and says its reason', async () => {
		stub.answers['POST /query'] = said(
			[
				{
					type: 'less_than_equal',
					loc: ['body', 'top_k'],
					msg: 'Input should be less than or equal to 50',
					input: 51
				}
			],
			422
		);
		expect(
			await searching([
				['query', 'a'],
				['top_k', '51']
			])
		).toEqual({
			status: 422,
			body: { query: 'a', topK: '51', error: 'top_k: Input should be less than or equal to 50' }
		});
		expect(sent()).toEqual([['POST', '/query', { query: 'a', top_k: 51, wrap_untrusted: false }]]);
	});

	it('says the pipeline’s reason when it refuses, and that it did not answer', async () => {
		stub.answers['POST /query'] = said('No active project', 409);
		expect(await searching([['query', 'a']])).toEqual({
			status: 409,
			body: { query: 'a', topK: '', error: 'No active project' }
		});
		delete stub.answers['POST /query'];
		expect(await searching([['query', 'a']])).toEqual({
			status: 502,
			body: { query: 'a', topK: '', error: 'The pipeline did not answer' }
		});
	});

	it('refuses an answer it cannot read, and one that is no search’s', async () => {
		stub.answers['POST /query'] = garbled();
		expect(await searching([['query', 'a']])).toMatchObject({
			status: 502,
			body: { error: 'The pipeline’s answer could not be read.' }
		});
		stub.answers['POST /query'] = ok([{ score: 1 }]);
		expect(await searching([['query', 'a']])).toMatchObject({
			status: 502,
			body: { error: 'The pipeline’s answer was not a search’s.' }
		});
	});
});
