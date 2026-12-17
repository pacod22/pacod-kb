// Files passed on from kb-api and the pipeline (#lib/server/downloads.ts): a document's, as it was
// added or as it was read, and the pipeline's exports. Always a download, whatever the service
// says the file is; its name kept when the service gave it as one.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as sharedMarkdown } from '../../routes/(app)/pipeline/documents/[doc_id]/download/markdown/+server.ts';
import { GET as sharedOriginal } from '../../routes/(app)/pipeline/documents/[doc_id]/download/original/+server.ts';
import { GET as everything } from '../../routes/(app)/pipeline/export/+server.ts';
import { GET as sourcesCsv } from '../../routes/(app)/pipeline/export/sources/csv/+server.ts';
import { GET as sources } from '../../routes/(app)/pipeline/export/sources/+server.ts';
import { GET as documentFile } from '../../routes/(app)/spaces/documents/[document_id=id]/[kind=download]/+server.ts';
import { viewing } from './stub-kb-api.ts';

afterEach(() => vi.unstubAllGlobals());

function answering(status: number, headers: Record<string, string>, body = 'Barley grows.') {
	const asked: string[] = [];
	vi.stubGlobal('fetch', async (input: Request) => {
		const url = new URL(input.url);
		asked.push(url.pathname + url.search);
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

describe('a shared document’s files and the pipeline’s exports', () => {
	const at = (path: string, params: Record<string, string> = {}) =>
		({ ...(viewing(path) as object), params }) as never;

	it('are asked for by the document’s id, one segment, and keep the name the pipeline gave', async () => {
		const asked = answering(200, {
			'content-type': 'text/html',
			'content-disposition': "attachment; filename*=UTF-8''report.pdf"
		});
		const original = await sharedOriginal(
			at('/pipeline/documents/x/download/original', { doc_id: 'a/b?%' })
		);
		const markdown = await sharedMarkdown(
			at('/pipeline/documents/x/download/markdown', { doc_id: 'd1' })
		);
		expect(asked).toEqual([
			'/documents/a%2Fb%3F%25/download/original',
			'/documents/d1/download/markdown'
		]);
		for (const answer of [original, markdown]) {
			expect(answer.headers.get('content-type')).toBe('application/octet-stream');
			expect(answer.headers.get('content-disposition')).toBe(
				"attachment; filename*=UTF-8''report.pdf"
			);
		}
		expect(await original.text()).toBe('Barley grows.');
	});

	it('end with the pipeline’s refusal, in its words', async () => {
		answering(
			404,
			{ 'content-type': 'application/json' },
			'{"detail": "Document source \'d1\' not found"}'
		);
		await expect(
			sharedOriginal(at('/pipeline/documents/d1/download/original', { doc_id: 'd1' }))
		).rejects.toMatchObject({ status: 404, body: { message: "Document source 'd1' not found" } });
		answering(503, {}, '');
		await expect(everything(at('/pipeline/export'))).rejects.toMatchObject({
			status: 503,
			body: { message: 'The pipeline answered 503' }
		});
	});

	it('export everything, or the sources of the documents ticked (all when none is), as JSON or CSV', async () => {
		const asked = answering(200, { 'content-disposition': 'attachment; filename="kb.json"' });
		await everything(at('/pipeline/export'));
		await sources(at('/pipeline/export/sources'));
		await sources(at('/pipeline/export/sources?doc_ids=d1&doc_ids=a%2Fb'));
		await sourcesCsv(at('/pipeline/export/sources/csv?doc_ids=d1'));
		await sourcesCsv(at('/pipeline/export/sources/csv'));
		expect(asked).toEqual([
			'/export',
			'/export/sources',
			'/export/sources?doc_ids=d1&doc_ids=a%2Fb',
			'/export/sources?format=csv&doc_ids=d1',
			'/export/sources?format=csv'
		]);
	});
});
