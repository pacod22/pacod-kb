// Several documents of a space erased at once from its Documents tab, against a stub kb-api.
import { describe, expect, it } from 'vitest';
import { actions } from '../../routes/(app)/spaces/[space_id=id]/documents/+page.server.ts';
import { event, formOf, ok, refused, stubKbApi } from './stub-kb-api.ts';

const stub = stubKbApi();

async function outcome(call: unknown): Promise<unknown> {
	try {
		const result = (await call) as { status?: number; data?: unknown } | undefined;
		return { status: result?.status ?? 200, data: result?.data ?? result };
	} catch (e) {
		return e;
	}
}

const erase = (pairs: [string, string][]) =>
	outcome(actions.erase!(event(formOf(pairs), { space_id: 'spc_sales' }) as never));
const ERASE = 'POST /v1/spaces/spc_sales/documents/erase';

describe('the chosen documents', () => {
	it('are sent to kb-api at once, each once; done, the tab names those being erased', async () => {
		stub.answers[ERASE] = ok(
			{
				erased: [
					{ id: 'doc_a', name: 'a.md' },
					{ id: 'doc_b', name: 'b.md' }
				],
				refused: []
			},
			202
		);
		expect(
			await erase([
				['document', 'doc_a'],
				['document', 'doc_b'],
				['document', 'doc_a']
			])
		).toEqual({ status: 200, data: { erased: ['a.md', 'b.md'] } });
		expect(stub.sent.map((s) => s.json)).toEqual([{ documents: ['doc_a', 'doc_b'] }]);
	});

	it('none, or what is no id: nothing is sent', async () => {
		expect(await erase([])).toEqual({
			status: 422,
			data: { error: 'Choose the documents to erase.' }
		});
		expect(await erase([['document', '../x']])).toMatchObject({ status: 404 });
		expect(stub.sent).toEqual([]);
	});

	it('those refused are said, by why', async () => {
		stub.answers[ERASE] = ok(
			{
				erased: [{ id: 'doc_a', name: 'a.md' }],
				refused: [
					{ id: 'doc_b', code: 'busy', message: 'It is being read just now.' },
					{ id: 'doc_c', code: 'busy', message: 'It is being read just now.' },
					{ id: 'doc_d', code: 'not_found', message: 'There is no such thing.' }
				]
			},
			202
		);
		const four = ['doc_a', 'doc_b', 'doc_c', 'doc_d'].map((id): [string, string] => [
			'document',
			id
		]);
		expect(await erase(four)).toEqual({
			status: 409,
			data: {
				error: [
					'“a.md” is being erased.',
					'2 documents not erased: It is being read just now.',
					'One document not erased: There is no such thing.'
				].join('\n')
			}
		});
		stub.answers[ERASE] = refused(403, 'not_allowed', 'Your role here does not allow this.');
		expect(await erase(four)).toMatchObject({ status: 403 });
	});
});
