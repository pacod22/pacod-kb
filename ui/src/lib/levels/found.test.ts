import { describe, expect, it } from 'vitest';
import type { SearchHit } from '#lib/api/levels.ts';
import { readingMeta, shownHit, underWay } from './found.ts';

function hit(text: string, more: Partial<SearchHit> = {}): SearchHit {
	return {
		text,
		heading_path: [],
		score: 0.5,
		space: 'spc_a',
		project: null,
		document: 'doc_abcdefghijklmnop',
		entry: null,
		...more
	};
}

describe('shownHit', () => {
	it('leaves out the trail the chunker put first, and a heading that is the title', () => {
		const shown = shownHit(
			hit('[Handbook > Leave > Sick]\n## Sick\nCall in by nine.', {
				title: 'Handbook',
				heading_path: ['Leave', 'Sick']
			})
		);
		expect(shown).toEqual({
			title: 'Handbook',
			whereIn: 'Leave › Sick',
			passage: 'Call in by nine.'
		});
	});

	it('leaves out the line an entry’s text begins with', () => {
		const entry = {
			id: 'ent_a',
			title: 'Acme Ltd',
			space: 'spc_a',
			type: { id: 'typ_a', key: 'supplier', name: 'Supplier', icon: 'truck' }
		};
		const shown = shownHit(hit('Supplier: Acme Ltd\nPays late.', { entry, title: 'Acme Ltd' }));
		expect(shown.passage).toBe('Pays late.');
	});

	it('names a passage without a title by its first heading, or its document', () => {
		expect(shownHit(hit('text', { heading_path: ['Intro'] })).title).toBe('Intro');
		expect(shownHit(hit('text')).title).toBe('doc_abcdefgh');
	});

	it('keeps a first line that only looks like a trail', () => {
		const shown = shownHit(hit('[draft]\nThe rest', { heading_path: ['Intro'], title: 'T' }));
		expect(shown.passage).toBe('[draft]\nThe rest');
	});
});

describe('underWay', () => {
	const doc = { status: 'ok' as const, read_for_entries: null };
	it('is so while a document is read, read for entries or erased', () => {
		expect(underWay([doc])).toBe(false);
		expect(underWay([doc, { ...doc, status: 'reading' }])).toBe(true);
		expect(underWay([{ ...doc, status: 'erasing' }])).toBe(true);
		const read = { id: 'x', round: 1, turns: 0, error: null, started_at: null, finished_at: null };
		expect(
			underWay([{ ...doc, read_for_entries: { ...read, status: 'asking', test: false } }])
		).toBe(true);
		expect(underWay([{ ...doc, read_for_entries: { ...read, status: 'done', test: false } }])).toBe(
			false
		);
	});
});

describe('readingMeta', () => {
	const x = {
		id: 'ext_1',
		status: 'done' as const,
		round: 2,
		turns: 1,
		error: null,
		started_at: null,
		finished_at: '2026-12-17T10:42:13',
		test: false,
		model: 'gpt-x',
		input_tokens: 1200,
		output_tokens: 300,
		cached_tokens: 0,
		cost: '0.02',
		currency: 'EUR',
		report: { agent: true, calls: 3 }
	};

	it('says how it went, as the Python page did', () => {
		expect(readingMeta(x)).toBe(
			'1 turn, 3 tool calls, gpt-x, 1200 tokens in, 300 out, 0.02 EUR; 2026-12-17 10:42'
		);
		expect(readingMeta({ ...x, report: null, cached_tokens: 100 })).toBe(
			'2 rounds, gpt-x, 1200 tokens in (100 from the cache), 300 out, 0.02 EUR; 2026-12-17 10:42'
		);
	});

	it('says only what it knows while under way', () => {
		expect(
			readingMeta({ ...x, status: 'asking', cost: null, finished_at: null, input_tokens: null })
		).toBe('gpt-x');
	});
});
