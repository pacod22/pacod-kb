// Files passed on from kb-api (#lib/server/downloads.ts): a document's, as it was added or as it
// was read. Always a download, whatever kb-api says the file is; its name kept when kb-api gave
// it as one.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as documentFile } from '../../routes/(app)/spaces/documents/[document_id=id]/[kind=download]/+server.ts';
import { viewing } from './stub-kb-api.ts';

afterEach(() => vi.unstubAllGlobals());

function answering(status: number, headers: Record<string, string>, body = 'Barley grows.') {
	const asked: string[] = [];
	vi.stubGlobal('fetch', async (input: Request) => {
		asked.push(new URL(input.url).pathname);
		return new Response(body, { status, headers });
	});
	return asked;
}

const looking = (kind: string) =>
	documentFile({
		...(viewing(`/spaces/documents/doc_barley/${kind}`) as object),
		params: { document_id: 'doc_barley', kind }
	} as never);

describe('a document’s file', () => {
	it('is asked for as it was added or as it was read, and keeps the name kb-api gave', async () => {
		const asked = answering(200, {
			'content-type': 'text/html',
			'content-disposition': 'attachment; filename="barley.md"'
		});
		const answer = await looking('markdown');
		expect(asked).toEqual(['/v1/documents/doc_barley/markdown']);
		expect(answer.headers.get('content-type')).toBe('application/octet-stream');
		expect(answer.headers.get('content-disposition')).toBe('attachment; filename="barley.md"');
		expect(await answer.text()).toBe('Barley grows.');
	});

	it('is never shown in the browser', async () => {
		answering(200, { 'content-type': 'text/html', 'content-disposition': 'inline' });
		const answer = await looking('original');
		expect(answer.headers.get('content-disposition')).toBe('attachment');
		expect(answer.headers.get('x-content-type-options')).toBe('nosniff');
	});

	it('ends with kb-api’s refusal', async () => {
		answering(404, { 'content-type': 'application/json' }, '{"detail": "No such document."}');
		await expect(looking('original')).rejects.toMatchObject({ status: 404 });
	});
});
