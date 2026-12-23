// Reading failed documents again, against a stub kb-api: one on its page, or a space's failed
// ones from its Documents tab; what is asked first and what is said after.
import { describe, expect, it } from 'vitest';
import type { DocumentRow } from '#lib/api/levels.ts';
import { againAsked, againSaid } from '#lib/levels/again.ts';
import { actions as onDocument } from '../../routes/(app)/spaces/documents/[document_id=id]/+page.server.ts';
import { actions as onDocuments } from '../../routes/(app)/spaces/[space_id=id]/documents/+page.server.ts';
import { event, formOf, ok, refused, stubKbApi } from './stub-kb-api.ts';

const stub = stubKbApi();

const sent = () => stub.sent.map((s) => `${s.method} ${s.path}`);

async function outcome(call: unknown): Promise<unknown> {
	try {
		const result = (await call) as { status?: number; data?: unknown } | undefined;
		return { status: result?.status ?? 200, data: result?.data ?? result };
	} catch (e) {
		return e;
	}
}

const again = (id = 'doc_a') =>
	outcome(onDocument.again!(event(formOf([]), { document_id: id }) as never));
const failedAgain = (space = 'spc_sales') =>
	outcome(onDocuments.again!(event(formOf([]), { space_id: space }) as never));

describe('a document read again', () => {
	it('is asked of kb-api, then its page says it is being read', async () => {
		stub.answers['POST /v1/documents/doc_a/again'] = ok({ read_again: true }, 202);
		expect(await again()).toMatchObject({
			status: 303,
			location: '/kb/spaces/documents/doc_a?done=reading-again'
		});
		expect(sent()).toEqual(['POST /v1/documents/doc_a/again']);
	});

	it('whose file is no longer kept: its page, drawn again, says to add it again', async () => {
		stub.answers['POST /v1/documents/doc_a/again'] = refused(
			410,
			'not_kept',
			'Its file is no longer kept. Add it again.'
		);
		expect(await again()).toMatchObject({ status: 303, location: '/kb/spaces/documents/doc_a' });
	});

	it('says why kb-api refused it, and leaves who may not to the error page', async () => {
		stub.answers['POST /v1/documents/doc_a/again'] = refused(
			409,
			'busy',
			'The document store is busy. Try again in a moment.'
		);
		expect(await again()).toMatchObject({
			status: 409,
			data: { error: 'The document store is busy. Try again in a moment.', code: 'busy' }
		});
		stub.answers['POST /v1/documents/doc_a/again'] = refused(403, 'not_allowed', 'Not yours.');
		expect(await again()).toMatchObject({ status: 403 });
	});
});

describe('a space’s failed documents read again', () => {
	it('are asked of kb-api at once, and what came of it is said', async () => {
		const told = { read_again: 2, not_kept: 1, left: 0 };
		stub.answers['POST /v1/spaces/spc_sales/documents/again'] = ok(told, 202);
		expect(await failedAgain()).toEqual({ status: 200, data: { again: told } });
		expect(sent()).toEqual(['POST /v1/spaces/spc_sales/documents/again']);
		expect(againSaid(told)).toBe(
			'2 are being read again. One had its file no longer kept: add it again on Ingest.'
		);
		expect(againSaid({ read_again: 1, not_kept: 3, left: 4 })).toBe(
			'One is being read again. 3 had their files no longer kept: add them again on Ingest. 4 were left for now: read the failed ones again in a moment.'
		);
		expect(againSaid({ read_again: 0, not_kept: 0, left: 0 })).toBe('None was left to read again.');
	});

	it('are asked about first, the Advanced ones said: AI reads them once read', () => {
		const row = (id: string, mode: string, may_read_again = true) =>
			({ id, mode, may_read_again }) as DocumentRow;
		expect(againAsked([row('a', 'basic')])).toBe(
			'Read the one that failed again, from the copy of its file the knowledge base kept?'
		);
		expect(againAsked([row('a', 'basic'), row('b', 'advanced'), row('c', 'advanced', false)])).toBe(
			'Read the 2 that failed again, from the copies of their files the knowledge base kept? One of them is in Advanced mode: once read, an AI model reads it for entries.'
		);
		expect(againAsked([row('a', 'advanced'), row('b', 'advanced')])).toBe(
			'Read the 2 that failed again, from the copies of their files the knowledge base kept? They are in Advanced mode: once read, an AI model reads them for entries.'
		);
	});
});
