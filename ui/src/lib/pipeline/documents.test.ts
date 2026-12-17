// Python's answers (generated from the router's functions and the templates' own expressions):
// what the documents' pages make of the pipeline's and kb-api's answers.
import { describe, expect, it } from 'vitest';
import type { PlacedDocument } from '#lib/api/levels.ts';
import {
	badgeOf,
	bodyCounts,
	documentOf,
	documentPath,
	documentsCounted,
	eventsOf,
	got,
	headOf,
	ingestedOf,
	manifestsOf,
	newestFirst,
	sharedOf,
	shownOf,
	sizeText,
	sourceOf,
	spaceRowsOf,
	spacesLooked,
	titleOf,
	whereText
} from './documents.ts';

describe('the shared project’s documents (shared_documents)', () => {
	it('are the dicts the pipeline listed, by tab, and the active project its settings name', () => {
		// [the pipeline's settings and list (status, body), the tab, the ids listed, the active project]
		const cases: [[number, unknown], [number, unknown], string, string[], unknown][] = [
			[[200, {}], [503, {}], 'foo', [], ''],
			[[500, { other: 1 }], [200, { documents: null }], 'foo', [], ''],
			[
				[200, {}],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: null },
							{ doc_id: 'd1', status: 'review', valid_until: true },
							{ doc_id: 'd2', status: null, valid_until: true },
							{ doc_id: 'd3', status: 'ok' },
							{ doc_id: 'd4', status: 'ok', valid_until: 'x' },
							{ doc_id: 'd5', status: true, valid_until: true }
						]
					}
				],
				'foo',
				['d0', 'd1', 'd2', 'd3', 'd4', 'd5'],
				''
			],
			[[500, { other: 1 }], [200, { documents: [{ doc_id: 'd0' }, 'x'] }], 'active', [], ''],
			[[500, { active_project: 'alpha' }], [200, { documents: null }], 'error', [], ''],
			[[200, {}], [200, { documents: [] }], 'active', [], ''],
			[[200, { other: 1 }], [200, { documents: [] }], 'active', [], ''],
			[
				[200, { active_project: null }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: 'review' },
							{ doc_id: 'd1', status: '' },
							{ doc_id: 'd2', valid_until: 'x' },
							{ doc_id: 'd3', status: 1, valid_until: null },
							{ doc_id: 'd4', status: 'failed', valid_until: null },
							{ doc_id: 'd5', status: '', valid_until: '' }
						]
					}
				],
				'active',
				[],
				null
			],
			[[500, { other: 1 }], [200, ['x']], 'active', [], ''],
			[
				[500, { active_project: 'alpha' }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: 'review', valid_until: '2026-01-01' },
							{ doc_id: 'd1', status: '' },
							{ doc_id: 'd2', status: true, valid_until: 'x' }
						]
					}
				],
				'',
				['d0', 'd1', 'd2'],
				''
			],
			[
				[200, {}],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: 'failed' },
							{ doc_id: 'd1', status: 1, valid_until: 0 },
							{ doc_id: 'd2', status: 'OK', valid_until: null },
							{ doc_id: 'd3', status: 'ok', valid_until: 'x' }
						]
					}
				],
				'superseded',
				['d3'],
				''
			],
			[
				[200, { other: 1 }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: null, valid_until: 0 },
							{ doc_id: 'd1', status: 'review' },
							{ doc_id: 'd2' }
						]
					}
				],
				'superseded',
				[],
				''
			],
			[[200, { other: 1 }], [503, { documents: null }], '', [], ''],
			[[200, { active_project: true }], [503, { documents: 'x' }], 'error', [], true],
			[
				[200, { other: 1 }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: 'ok', valid_until: '2026-01-01' },
							{ doc_id: 'd1', status: 1 },
							{ doc_id: 'd2', status: 'review', valid_until: 'x' },
							{ doc_id: 'd3', status: 1, valid_until: '2026-01-01' }
						]
					}
				],
				'superseded',
				['d0', 'd2', 'd3'],
				''
			],
			[[200, { other: 1 }], [200, { documents: null }], 'active', [], ''],
			[
				[500, { active_project: null }],
				[200, { documents: [{ doc_id: 'd0', status: 'ok' }] }],
				'active',
				['d0'],
				''
			],
			[
				[200, {}],
				[200, { documents: [{ doc_id: 'd0', status: true, valid_until: 'x' }] }],
				'foo',
				['d0'],
				''
			],
			[
				[200, { active_project: null }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: 'ok', valid_until: '2026-01-01' },
							{ doc_id: 'd1', status: null }
						]
					}
				],
				'error',
				['d1'],
				null
			],
			[[200, { active_project: '' }], [200, {}], '', [], ''],
			[[500, { other: 1 }], [200, { documents: [] }], 'active', [], ''],
			[[200, { active_project: null }], [200, {}], 'superseded', [], null],
			[
				[500, { active_project: '' }],
				[200, { documents: [{ doc_id: 'd0', status: true }] }],
				'foo',
				['d0'],
				''
			],
			[[200, { other: 1 }], [200, {}], '', [], ''],
			[
				[200, {}],
				[200, { documents: [{ doc_id: 'd0', status: 'failed', valid_until: 'x' }] }],
				'foo',
				['d0'],
				''
			],
			[[500, { other: 1 }], [503, ['x']], 'foo', [], ''],
			[[500, {}], [503, {}], '', [], ''],
			[[500, { active_project: '' }], [503, ['x']], 'superseded', [], ''],
			[
				[200, {}],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: 'ok' },
							{ doc_id: 'd1', status: '' }
						]
					}
				],
				'superseded',
				[],
				''
			],
			[[500, { active_project: null }], [503, {}], 'foo', [], ''],
			[
				[200, { other: 1 }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: 'OK', valid_until: true },
							{ doc_id: 'd1', status: true, valid_until: null },
							{ doc_id: 'd2', status: 'OK', valid_until: '' },
							{ doc_id: 'd3', status: 'OK', valid_until: null },
							{ doc_id: 'd4', valid_until: null }
						]
					}
				],
				'foo',
				['d0', 'd1', 'd2', 'd3', 'd4'],
				''
			],
			[[200, { active_project: '' }], [200, { documents: [] }], 'active', [], ''],
			[
				[200, { active_project: 'x y' }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: true, valid_until: null },
							{ doc_id: 'd1', status: 'ok' },
							{ doc_id: 'd2', valid_until: 0 }
						]
					}
				],
				'foo',
				['d0', 'd1', 'd2'],
				'x y'
			],
			[
				[500, { other: 1 }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: 'review' },
							{ doc_id: 'd1', status: 'OK', valid_until: 'x' },
							{ doc_id: 'd2', status: 'failed' },
							{ doc_id: 'd3', status: 'failed', valid_until: '2026-01-01' },
							'x',
							{ doc_id: 'd5', status: 'failed', valid_until: 'x' }
						]
					}
				],
				'',
				['d0', 'd1', 'd2', 'd3', 'd5'],
				''
			],
			[[200, {}], [503, { documents: 'x' }], 'active', [], ''],
			[[200, { active_project: true }], [200, { documents: null }], 'foo', [], true],
			[
				[500, { other: 1 }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: null },
							{ doc_id: 'd1', status: 'failed', valid_until: true },
							{ doc_id: 'd2', valid_until: 0 },
							{ doc_id: 'd3', status: 'failed', valid_until: true },
							{ doc_id: 'd4', status: 'failed' },
							{ doc_id: 'd5', status: null, valid_until: 'x' }
						]
					}
				],
				'',
				['d0', 'd1', 'd2', 'd3', 'd4', 'd5'],
				''
			],
			[
				[200, { other: 1 }],
				[200, { documents: [{ doc_id: 'd0', status: null, valid_until: 0 }] }],
				'error',
				['d0'],
				''
			],
			[
				[500, { other: 1 }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: 1, valid_until: '' },
							{ doc_id: 'd1', status: true },
							{ doc_id: 'd2', status: 'review', valid_until: '' }
						]
					}
				],
				'error',
				['d0', 'd1', 'd2'],
				''
			],
			[[200, { active_project: true }], [200, {}], 'active', [], true],
			[
				[200, { other: 1 }],
				[
					200,
					{
						documents: [
							[],
							{ doc_id: 'd1', status: true, valid_until: '2026-01-01' },
							{ doc_id: 'd2', status: null, valid_until: 'x' }
						]
					}
				],
				'foo',
				['d1', 'd2'],
				''
			],
			[[200, { other: 1 }], [200, { documents: [] }], 'active', [], ''],
			[
				[500, { other: 1 }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: true },
							{ doc_id: 'd1', status: true },
							{ doc_id: 'd2' }
						]
					}
				],
				'error',
				['d0', 'd1', 'd2'],
				''
			],
			[[500, {}], [200, ['x']], '', [], ''],
			[[500, { active_project: 0 }], [200, {}], 'foo', [], ''],
			[
				[200, { other: 1 }],
				[503, { documents: [{ doc_id: 'd0', status: 'OK', valid_until: null }, 1] }],
				'error',
				[],
				''
			],
			[[200, {}], [200, ['x']], 'active', [], ''],
			[[500, { other: 1 }], [200, { documents: [] }], 'superseded', [], ''],
			[[200, { other: 1 }], [200, { documents: [] }], 'foo', [], ''],
			[[200, { active_project: 'alpha' }], [200, {}], 'error', [], 'alpha'],
			[
				[500, {}],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', valid_until: '2026-01-01' },
							{ doc_id: 'd1', status: 'failed', valid_until: true }
						]
					}
				],
				'foo',
				['d0', 'd1'],
				''
			],
			[
				[200, {}],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: 1, valid_until: 'x' },
							{ doc_id: 'd1', status: 'ok' },
							{ doc_id: 'd2', status: 'review', valid_until: '2026-01-01' },
							{ doc_id: 'd3', valid_until: '2026-01-01' }
						]
					}
				],
				'active',
				['d1'],
				''
			],
			[[200, { other: 1 }], [200, ['x']], 'superseded', [], ''],
			[
				[200, { active_project: null }],
				[
					503,
					{
						documents: [
							{ doc_id: 'd0', status: '' },
							{ doc_id: 'd1' },
							{ doc_id: 'd2', status: true, valid_until: true },
							{ doc_id: 'd3', valid_until: true },
							{ doc_id: 'd4', status: 'failed', valid_until: null }
						]
					}
				],
				'error',
				[],
				null
			],
			[
				[200, { active_project: 'alpha' }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: null },
							{ doc_id: 'd1', status: true },
							{ doc_id: 'd2', status: null },
							{ doc_id: 'd3', status: null }
						]
					}
				],
				'',
				['d0', 'd1', 'd2', 'd3'],
				'alpha'
			],
			[[200, { other: 1 }], [200, { documents: null }], 'active', [], ''],
			[[500, {}], [200, ['x']], '', [], ''],
			[
				[500, { other: 1 }],
				[
					200,
					{
						documents: [
							{ doc_id: 'd0', status: true, valid_until: null },
							{ doc_id: 'd1', status: 'failed', valid_until: true },
							{ doc_id: 'd2', valid_until: '' },
							{ doc_id: 'd3', status: 'OK', valid_until: '2026-01-01' },
							{ doc_id: 'd4', status: 'ok', valid_until: 'x' },
							{ doc_id: 'd5', status: 'review', valid_until: '2026-01-01' }
						]
					}
				],
				'active',
				[],
				''
			],
			[
				[200, { active_project: 0 }],
				[
					503,
					{
						documents: [
							{ doc_id: 'd0', status: 'review', valid_until: '' },
							{ doc_id: 'd1', status: '', valid_until: '' },
							{ doc_id: 'd2', status: 1, valid_until: '' },
							{ doc_id: 'd3', status: null, valid_until: true },
							{ doc_id: 'd4', status: null, valid_until: 'x' },
							{ doc_id: 'd5', status: 1, valid_until: true }
						]
					}
				],
				'foo',
				[],
				0
			],
			[[200, { active_project: 0 }], [503, { documents: [] }], 'active', [], 0]
		];
		for (const [settings, listed, tab, ids, active] of cases) {
			const given = ([status, body]: [number, unknown]) => (status === 200 ? body : null);
			const shown = sharedOf(manifestsOf(given(listed)), tab);
			expect(
				shown.map((m) => m.doc_id),
				JSON.stringify([listed, tab])
			).toEqual(ids);
			expect(got(given(settings), 'active_project', '')).toEqual(active);
		}
		// dict.get on keys a plain object inherits: the dict has none of them.
		expect(got({}, 'constructor', 'x')).toEqual('x');
		expect(got({}, 'toString', 'x')).toEqual('x');
		expect(got({}, 'hasOwnProperty', 'x')).toEqual('x');
	});
});

describe('a shared document’s row and badges', () => {
	it('reads its state, title, id and date as the templates did', () => {
		// [the manifest, the list's badge, the page's badge, title, id[:8], ingested, chunks]
		const cases: [
			Record<string, unknown>,
			string,
			string,
			string | null,
			string | null,
			string | null,
			string
		][] = [
			[
				{
					doc_id: '',
					status: 'OK',
					valid_until: '2026-01-01',
					title: 'Report',
					retrieved_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					chunk_count: 3
				},
				'bad|OK',
				'bad|OK',
				'Report',
				'',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'3'
			],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					status: 1,
					valid_until: 0,
					title: 'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x ',
					retrieved_at: '2026-12',
					chunk_count: 2.5
				},
				'bad|1',
				'bad|1',
				'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x...',
				'3f2a9c1e',
				'2026-12',
				'2.5'
			],
			[
				{ doc_id: '', status: 'failed', valid_until: true, retrieved_at: '', chunk_count: 3 },
				'bad|failed',
				'bad|failed',
				'\u2014',
				'',
				'',
				'3'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: 'OK',
					valid_until: null,
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					chunk_count: '3'
				},
				'bad|OK',
				'bad|OK',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'',
				'3'
			],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					status: 'failed',
					valid_until: null,
					title: 'Report',
					retrieved_at: '2026-12',
					chunk_count: true
				},
				'bad|failed',
				'bad|failed',
				'Report',
				'3f2a9c1e',
				'2026-12',
				'True'
			],
			[
				{
					doc_id: 'abc',
					status: 'failed',
					title:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					retrieved_at: '',
					chunk_count: '3'
				},
				'bad|failed',
				'bad|failed',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'abc',
				'',
				'3'
			],
			[
				{
					status: 'review',
					valid_until: 'x',
					title: 'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x ',
					retrieved_at: '2026-12-17T10:20:30Z',
					chunk_count: 2.5
				},
				'warn|review',
				'warn|review',
				'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x...',
				null,
				'2026-12-17',
				'2.5'
			],
			[
				{ status: 'OK', valid_until: '2026-01-01', title: 'Report', retrieved_at: '2026-12' },
				'bad|OK',
				'bad|OK',
				'Report',
				null,
				'2026-12',
				'0'
			],
			[
				{
					doc_id: 'abc',
					status: 'review',
					valid_until: 'x',
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					retrieved_at: '2026-12-17T10:20:30Z',
					chunk_count: '3'
				},
				'warn|review',
				'warn|review',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				'abc',
				'2026-12-17',
				'3'
			],
			[
				{ doc_id: '', status: 'OK', valid_until: 'x', retrieved_at: '', chunk_count: null },
				'bad|OK',
				'bad|OK',
				'\u2014',
				'',
				'',
				'None'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: true,
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					retrieved_at: null,
					chunk_count: 2.5
				},
				'bad|True',
				'bad|True',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'',
				'2.5'
			],
			[
				{ doc_id: '3f2a9c1e7b4d5a6c8e9f', retrieved_at: '2026-12-17T10:20:30Z', chunk_count: 2.5 },
				'bad|error',
				'bad|error',
				'\u2014',
				'3f2a9c1e',
				'2026-12-17',
				'2.5'
			],
			[
				{
					doc_id: '',
					status: 1,
					title: 'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x ',
					retrieved_at: '2026-12-17T10:20:30Z',
					chunk_count: true
				},
				'bad|1',
				'bad|1',
				'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x...',
				'',
				'2026-12-17',
				'True'
			],
			[
				{
					doc_id: '',
					status: 1,
					valid_until: '',
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					chunk_count: 0
				},
				'bad|1',
				'bad|1',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				'',
				'',
				'0'
			],
			[
				{ doc_id: '', status: 'ok', valid_until: '', retrieved_at: '', chunk_count: 2.5 },
				'good|active',
				'good|active',
				'\u2014',
				'',
				'',
				'2.5'
			],
			[
				{
					doc_id: '',
					status: 'OK',
					valid_until: '2026-01-01',
					title:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					retrieved_at: null,
					chunk_count: '3'
				},
				'bad|OK',
				'bad|OK',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'',
				'',
				'3'
			],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					status: null,
					valid_until: '',
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					retrieved_at: null,
					chunk_count: 2.5
				},
				'bad|error',
				'bad|error',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				'3f2a9c1e',
				'',
				'2.5'
			],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					valid_until: '2026-01-01',
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT'
				},
				'bad|error',
				'bad|error',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				'3f2a9c1e',
				'',
				'0'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: 1,
					valid_until: true,
					title: '',
					retrieved_at: '2026-12-17T10:20:30Z',
					chunk_count: 3
				},
				'bad|1',
				'bad|1',
				'',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'2026-12-17',
				'3'
			],
			[
				{ status: 'review', valid_until: null, retrieved_at: '2026-12', chunk_count: 3 },
				'warn|review',
				'warn|review',
				'\u2014',
				null,
				'2026-12',
				'3'
			],
			[
				{
					doc_id: '',
					status: 'ok',
					valid_until: 'x',
					title: '',
					retrieved_at: '2026-12-17T10:20:30Z',
					chunk_count: 3
				},
				'neutral|superseded',
				'neutral|superseded x',
				'',
				'',
				'2026-12-17',
				'3'
			],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					status: 'failed',
					title: 'a & <b>',
					retrieved_at: null,
					chunk_count: true
				},
				'bad|failed',
				'bad|failed',
				'a & <b>',
				'3f2a9c1e',
				'',
				'True'
			],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					valid_until: true,
					retrieved_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					chunk_count: 3
				},
				'bad|error',
				'bad|error',
				'\u2014',
				'3f2a9c1e',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'3'
			],
			[
				{
					doc_id: 'abc',
					status: true,
					valid_until: 'x',
					title:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					retrieved_at: null,
					chunk_count: '3'
				},
				'bad|True',
				'bad|True',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'abc',
				'',
				'3'
			],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					status: true,
					valid_until: 0,
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					retrieved_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					chunk_count: '3'
				},
				'bad|True',
				'bad|True',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				'3f2a9c1e',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'3'
			],
			[
				{
					status: 'ok',
					valid_until: '2026-01-01',
					title:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					retrieved_at: '2026-12',
					chunk_count: null
				},
				'neutral|superseded',
				'neutral|superseded 2026-01-01',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				null,
				'2026-12',
				'None'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: 1,
					title: 'a & <b>',
					retrieved_at: '2026-12',
					chunk_count: '3'
				},
				'bad|1',
				'bad|1',
				'a & <b>',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'2026-12',
				'3'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: null,
					retrieved_at: '',
					chunk_count: true
				},
				'bad|error',
				'bad|error',
				'\u2014',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'',
				'True'
			],
			[
				{
					status: null,
					valid_until: '',
					title:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					chunk_count: '3'
				},
				'bad|error',
				'bad|error',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				null,
				'',
				'3'
			],
			[
				{
					status: 'failed',
					valid_until: '',
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					chunk_count: 0
				},
				'bad|failed',
				'bad|failed',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				null,
				'',
				'0'
			],
			[
				{
					doc_id: 'abc',
					status: 'review',
					valid_until: null,
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					retrieved_at: null,
					chunk_count: '3'
				},
				'warn|review',
				'warn|review',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				'abc',
				'',
				'3'
			],
			[
				{ doc_id: '', valid_until: 0, title: '', retrieved_at: '', chunk_count: null },
				'bad|error',
				'bad|error',
				'',
				'',
				'',
				'None'
			],
			[
				{
					doc_id: '',
					status: 'review',
					valid_until: 'x',
					retrieved_at: '2026-12',
					chunk_count: '3'
				},
				'warn|review',
				'warn|review',
				'\u2014',
				'',
				'2026-12',
				'3'
			],
			[
				{
					status: 'OK',
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					retrieved_at: '2026-12',
					chunk_count: 2.5
				},
				'bad|OK',
				'bad|OK',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				null,
				'2026-12',
				'2.5'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: 'failed',
					title: 'Report',
					retrieved_at: '',
					chunk_count: 2.5
				},
				'bad|failed',
				'bad|failed',
				'Report',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'',
				'2.5'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: '',
					valid_until: 0,
					retrieved_at: '2026-12',
					chunk_count: '3'
				},
				'bad|error',
				'bad|error',
				'\u2014',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'2026-12',
				'3'
			],
			[
				{ status: 'review', valid_until: 'x', title: 'Report', retrieved_at: null, chunk_count: 3 },
				'warn|review',
				'warn|review',
				'Report',
				null,
				'',
				'3'
			],
			[
				{
					doc_id: 'abc',
					status: null,
					valid_until: true,
					title: 'Report',
					retrieved_at: '2026-12',
					chunk_count: 3
				},
				'bad|error',
				'bad|error',
				'Report',
				'abc',
				'2026-12',
				'3'
			],
			[{ doc_id: '', status: 1 }, 'bad|1', 'bad|1', '\u2014', '', '', '0'],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					status: true,
					valid_until: null,
					title:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					chunk_count: 3
				},
				'bad|True',
				'bad|True',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'3f2a9c1e',
				'',
				'3'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: '',
					valid_until: 0,
					title: 'Report',
					retrieved_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					chunk_count: true
				},
				'bad|error',
				'bad|error',
				'Report',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'True'
			],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					status: 'failed',
					valid_until: true,
					title: 'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x ',
					chunk_count: 0
				},
				'bad|failed',
				'bad|failed',
				'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x...',
				'3f2a9c1e',
				'',
				'0'
			],
			[
				{ doc_id: '', valid_until: true, title: 'a & <b>', retrieved_at: '' },
				'bad|error',
				'bad|error',
				'a & <b>',
				'',
				'',
				'0'
			],
			[
				{ doc_id: '', status: true, valid_until: true, title: '', chunk_count: 0 },
				'bad|True',
				'bad|True',
				'',
				'',
				'',
				'0'
			],
			[
				{
					valid_until: true,
					title: 'a & <b>',
					retrieved_at: '2026-12-17T10:20:30Z',
					chunk_count: null
				},
				'bad|error',
				'bad|error',
				'a & <b>',
				null,
				'2026-12-17',
				'None'
			],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					status: null,
					valid_until: true,
					title: 'a & <b>',
					chunk_count: null
				},
				'bad|error',
				'bad|error',
				'a & <b>',
				'3f2a9c1e',
				'',
				'None'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: 'review',
					valid_until: '',
					title: '',
					retrieved_at: null,
					chunk_count: 3
				},
				'warn|review',
				'warn|review',
				'',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'',
				'3'
			],
			[
				{
					status: true,
					title: 'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x ',
					retrieved_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					chunk_count: 0
				},
				'bad|True',
				'bad|True',
				'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x...',
				null,
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'0'
			],
			[
				{
					status: '',
					valid_until: '2026-01-01',
					title: 'a & <b>',
					retrieved_at: '2026-12',
					chunk_count: 0
				},
				'bad|error',
				'bad|error',
				'a & <b>',
				null,
				'2026-12',
				'0'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: 'OK',
					valid_until: true,
					retrieved_at: '2026-12',
					chunk_count: 2.5
				},
				'bad|OK',
				'bad|OK',
				'\u2014',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'2026-12',
				'2.5'
			],
			[
				{ doc_id: '', status: 'review', title: '', chunk_count: true },
				'warn|review',
				'warn|review',
				'',
				'',
				'',
				'True'
			],
			[
				{
					doc_id: 'abc',
					status: 'review',
					valid_until: 'x',
					title: 'Report',
					retrieved_at: '',
					chunk_count: 3
				},
				'warn|review',
				'warn|review',
				'Report',
				'abc',
				'',
				'3'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: 'ok',
					valid_until: 0,
					retrieved_at: '2026-12-17T10:20:30Z'
				},
				'good|active',
				'good|active',
				'\u2014',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'2026-12-17',
				'0'
			],
			[
				{ doc_id: '', status: 'OK', valid_until: true, retrieved_at: '', chunk_count: 2.5 },
				'bad|OK',
				'bad|OK',
				'\u2014',
				'',
				'',
				'2.5'
			],
			[
				{
					status: '',
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					retrieved_at: '2026-12-17T10:20:30Z'
				},
				'bad|error',
				'bad|error',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				null,
				'2026-12-17',
				'0'
			],
			[
				{
					doc_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					status: null,
					valid_until: 0,
					title: 'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x ',
					retrieved_at: '2026-12',
					chunk_count: true
				},
				'bad|error',
				'bad|error',
				'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x...',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'2026-12',
				'True'
			],
			[
				{
					doc_id: '',
					status: '',
					valid_until: '',
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					retrieved_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					chunk_count: 0
				},
				'bad|error',
				'bad|error',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				'',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'0'
			],
			[
				{
					doc_id: 'abc',
					valid_until: 0,
					title: 'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x ',
					retrieved_at: '2026-12-17T10:20:30Z',
					chunk_count: 3
				},
				'bad|error',
				'bad|error',
				'x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x x...',
				'abc',
				'2026-12-17',
				'3'
			],
			[
				{
					status: '',
					valid_until: '',
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					retrieved_at: '2026-12-17T10:20:30Z',
					chunk_count: 2.5
				},
				'bad|error',
				'bad|error',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				null,
				'2026-12-17',
				'2.5'
			],
			[
				{
					doc_id: '3f2a9c1e7b4d5a6c8e9f',
					status: null,
					valid_until: 0,
					title: 'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
					retrieved_at: null,
					chunk_count: 2.5
				},
				'bad|error',
				'bad|error',
				'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
				'3f2a9c1e',
				'',
				'2.5'
			]
		];
		for (const [m, listBadge, pageBadge, title, id, ingested, chunks] of cases) {
			const why = JSON.stringify(m);
			expect(badgeOf(m).join('|'), why).toBe(listBadge);
			expect(badgeOf(m, true).join('|'), why).toBe(pageBadge);
			// null: the Python UI's page failed there (a missing id sliced); the UI shows nothing.
			if (title !== null) expect(titleOf(m), why).toBe(title);
			if (id !== null) expect(headOf(m.doc_id, 8), why).toBe(id);
			if (ingested !== null) expect(ingestedOf(m), why).toBe(ingested);
			expect(shownOf(m, 'chunk_count', 0), why).toBe(chunks);
		}
	});
});

describe('a shared document’s page (document_detail)', () => {
	it('reads the pipeline’s answer as the router did', () => {
		// [the answer, the manifest, body, superseded_by, source_size the template got]
		const cases: [Record<string, unknown>, unknown, string, unknown, number | null][] = [
			[{ manifest: {}, body: 5, superseded_by: [], source_size: null }, {}, '5', null, null],
			[
				{
					manifest: { doc_id: 'd1', title: 'T' },
					body: null,
					superseded_by: null,
					source_size: true
				},
				{ doc_id: 'd1', title: 'T' },
				'',
				null,
				1
			],
			[
				{ manifest: { doc_id: 'd1', title: 'T' }, superseded_by: 'x', source_size: 1048576 },
				{ doc_id: 'd1', title: 'T' },
				'',
				null,
				1048576
			],
			[{ source_size: 1099511627776 }, {}, '', null, 1099511627776],
			[
				{ manifest: null, body: 0, superseded_by: 'x', source_size: 1099511627776 },
				{},
				'',
				null,
				1099511627776
			],
			[{ manifest: 'x', body: '', source_size: 1.5 }, {}, '', null, null],
			[
				{ manifest: {}, body: 0, superseded_by: null, source_size: 1099511627776 },
				{},
				'',
				null,
				1099511627776
			],
			[
				{ manifest: {}, body: 0, superseded_by: null, source_size: 1099511627776 },
				{},
				'',
				null,
				1099511627776
			],
			[{ body: '', superseded_by: [], source_size: 1024 }, {}, '', null, 1024],
			[
				{ manifest: [], body: 1.5, superseded_by: { doc_id: 'd2' }, source_size: 1.5 },
				{},
				'1.5',
				{ doc_id: 'd2' },
				null
			],
			[
				{ manifest: { doc_id: 'd1', title: 'T' }, body: 'text', source_size: '1024' },
				{ doc_id: 'd1', title: 'T' },
				'text',
				null,
				null
			],
			[{ manifest: null, body: 1.5, superseded_by: 'x', source_size: null }, {}, '1.5', null, null],
			[{ manifest: 'x', body: '', superseded_by: null, source_size: true }, {}, '', null, 1],
			[{ manifest: {}, superseded_by: null, source_size: true }, {}, '', null, 1],
			[
				{ body: 1.5, superseded_by: { doc_id: 'd2' }, source_size: 1048576 },
				{},
				'1.5',
				{ doc_id: 'd2' },
				1048576
			],
			[{ manifest: {}, body: 'text' }, {}, 'text', null, null],
			[
				{ manifest: 'x', body: true, superseded_by: { doc_id: 'd2' } },
				{},
				'True',
				{ doc_id: 'd2' },
				null
			],
			[
				{
					manifest: { doc_id: 'd1', title: 'T' },
					body: null,
					superseded_by: { doc_id: 'd2' },
					source_size: 1.5
				},
				{ doc_id: 'd1', title: 'T' },
				'',
				{ doc_id: 'd2' },
				null
			],
			[{ body: 5, superseded_by: 'x', source_size: 1099511627776 }, {}, '5', null, 1099511627776],
			[{ manifest: [], body: 'text', source_size: true }, {}, 'text', null, 1],
			[{ manifest: 'x', body: 1.5, source_size: 1048576 }, {}, '1.5', null, 1048576],
			[
				{ manifest: 'x', body: null, superseded_by: { doc_id: 'd2' }, source_size: '1024' },
				{},
				'',
				{ doc_id: 'd2' },
				null
			],
			[{ manifest: [], superseded_by: [], source_size: 1.5 }, {}, '', null, null],
			[{ manifest: null, superseded_by: 'x' }, {}, '', null, null],
			[{ manifest: 'x', source_size: '1024' }, {}, '', null, null],
			[
				{ manifest: [], body: 0, superseded_by: { doc_id: 'd2' }, source_size: -5 },
				{},
				'',
				{ doc_id: 'd2' },
				-5
			],
			[{ manifest: 'x', body: 'text' }, {}, 'text', null, null],
			[{ manifest: {}, body: 5, superseded_by: null, source_size: '1024' }, {}, '5', null, null],
			[
				{
					manifest: { doc_id: 'd1', title: 'T' },
					body: 'a\nb',
					superseded_by: [],
					source_size: null
				},
				{ doc_id: 'd1', title: 'T' },
				'a\nb',
				null,
				null
			],
			[{ manifest: 'x', body: false, superseded_by: 'x', source_size: 0 }, {}, '', null, 0],
			[
				{
					manifest: { doc_id: 'd1', title: 'T' },
					body: '',
					superseded_by: null,
					source_size: '1024'
				},
				{ doc_id: 'd1', title: 'T' },
				'',
				null,
				null
			],
			[{ body: 1.5, source_size: -5 }, {}, '1.5', null, -5],
			[
				{ manifest: 'x', body: null, superseded_by: { doc_id: 'd2' }, source_size: true },
				{},
				'',
				{ doc_id: 'd2' },
				1
			],
			[
				{ manifest: [], body: 'text', superseded_by: 'x', source_size: '1024' },
				{},
				'text',
				null,
				null
			],
			[{ body: 1.5, superseded_by: 'x', source_size: '1024' }, {}, '1.5', null, null],
			[{ manifest: [], body: '', source_size: 1048576 }, {}, '', null, 1048576],
			[{ manifest: [], body: 0, superseded_by: null, source_size: 1048576 }, {}, '', null, 1048576],
			[{ manifest: [], body: 'a\nb', superseded_by: [], source_size: 0 }, {}, 'a\nb', null, 0],
			[{ manifest: null, body: true, superseded_by: [], source_size: false }, {}, 'True', null, 0],
			[{ superseded_by: { doc_id: 'd2' }, source_size: 1048576 }, {}, '', { doc_id: 'd2' }, 1048576]
		];
		for (const [answer, manifest, body, by, size] of cases)
			expect(documentOf(answer), JSON.stringify(answer)).toEqual({
				manifest,
				body,
				supersededBy: by,
				sourceSize: size
			});
	});

	it('gives the source file’s size as the template rounded and wrote it', () => {
		expect(sizeText(0)).toBe('0 B');
		expect(sizeText(1)).toBe('1 B');
		expect(sizeText(1023)).toBe('1023 B');
		expect(sizeText(1024)).toBe('1.0 KB');
		expect(sizeText(1280)).toBe('1.2 KB');
		expect(sizeText(1536)).toBe('1.5 KB');
		expect(sizeText(2048)).toBe('2.0 KB');
		expect(sizeText(10240)).toBe('10.0 KB');
		expect(sizeText(1048575)).toBe('1024.0 KB');
		expect(sizeText(1048576)).toBe('1.0 MB');
		expect(sizeText(1179648)).toBe('1.12 MB');
		expect(sizeText(1572864)).toBe('1.5 MB');
		expect(sizeText(5248123)).toBe('5.01 MB');
		expect(sizeText(123456789)).toBe('117.74 MB');
		expect(sizeText(1000000000000000)).toBe('953674316.41 MB');
		expect(sizeText(4503599627370497)).toBe('4294967296.0 MB');
		expect(sizeText(-5)).toBe('-5 B');
		expect(sizeText(8530605177)).toBe('8135.42 MB');
		expect(sizeText(168461027)).toBe('160.66 MB');
		expect(sizeText(13918354651)).toBe('13273.58 MB');
		expect(sizeText(607942710)).toBe('579.78 MB');
		expect(sizeText(14165092238)).toBe('13508.88 MB');
		expect(sizeText(9577237187)).toBe('9133.57 MB');
		expect(sizeText(1087524347)).toBe('1037.14 MB');
		expect(sizeText(13922919383)).toBe('13277.93 MB');
		expect(sizeText(1982377040)).toBe('1890.54 MB');
		expect(sizeText(8299822654)).toBe('7915.33 MB');
		expect(sizeText(10153298663)).toBe('9682.94 MB');
		expect(sizeText(6918735642)).toBe('6598.22 MB');
		expect(sizeText(4465367265)).toBe('4258.51 MB');
		expect(sizeText(8101911139)).toBe('7726.58 MB');
		expect(sizeText(7915829797)).toBe('7549.12 MB');
		expect(sizeText(14521848155)).toBe('13849.11 MB');
		expect(sizeText(3355852016)).toBe('3200.39 MB');
		expect(sizeText(13810004594)).toBe('13170.25 MB');
		expect(sizeText(5787090795)).toBe('5519.0 MB');
		expect(sizeText(13588712727)).toBe('12959.21 MB');
		expect(sizeText(13759547926)).toBe('13122.13 MB');
		expect(sizeText(14210075089)).toBe('13551.78 MB');
		expect(sizeText(14805224983)).toBe('14119.36 MB');
		expect(sizeText(7212091308)).toBe('6877.99 MB');
		expect(sizeText(16590275635)).toBe('15821.72 MB');
		expect(sizeText(14529705505)).toBe('13856.61 MB');
		expect(sizeText(312601430)).toBe('298.12 MB');
		expect(sizeText(11559282218)).toBe('11023.79 MB');
		expect(sizeText(7366695615)).toBe('7025.43 MB');
		expect(sizeText(1153722957)).toBe('1100.28 MB');
	});

	it('counts the text’s characters and lines as Python did', () => {
		expect(bodyCounts('')).toBe('0 chars \u00b7 0 lines');
		expect(bodyCounts('a')).toBe('1 chars \u00b7 1 lines');
		expect(bodyCounts('a\n')).toBe('2 chars \u00b7 1 lines');
		expect(bodyCounts('a\r\nb\rc')).toBe('6 chars \u00b7 3 lines');
		expect(bodyCounts('\ud83d\ude00\n')).toBe('2 chars \u00b7 1 lines');
		expect(bodyCounts('x\u001cy\u001dz')).toBe('5 chars \u00b7 3 lines');
		expect(bodyCounts('\ud800')).toBe('1 chars \u00b7 1 lines');
		expect(bodyCounts('line\u2028line\u2029')).toBe('10 chars \u00b7 2 lines');
		expect(bodyCounts('\n\n\n')).toBe('3 chars \u00b7 3 lines');
		expect(bodyCounts('\u0435\u0301')).toBe('2 chars \u00b7 1 lines');
	});

	it('links its source when it starts with http', () => {
		expect(sourceOf({ source_uri: 'http://x.org/a?b=1&c=2' })).toEqual({
			link: 'http://x.org/a?b=1&c=2',
			text: 'http://x.org/a?b=1&c=2'
		});
		expect(sourceOf({ source_uri: 'https://x.org' })).toEqual({
			link: 'https://x.org',
			text: 'https://x.org'
		});
		expect(sourceOf({ source_uri: 'httpx' })).toEqual({ link: 'httpx', text: 'httpx' });
		expect(sourceOf({ source_uri: 'file:///a.pdf' })).toEqual({
			link: null,
			text: 'file:///a.pdf'
		});
		expect(sourceOf({ source_uri: '' })).toEqual({ link: null, text: '' });
		expect(sourceOf({})).toEqual({ link: null, text: '\u2014' });
		expect(sourceOf({ source_uri: 'HTTP://x' })).toEqual({ link: null, text: 'HTTP://x' });
		expect(sourceOf({ source_uri: ' http://x' })).toEqual({ link: null, text: ' http://x' });
	});

	it('lists its lifecycle events as the template iterated them', () => {
		expect(eventsOf({})).toEqual([]);
		expect(eventsOf({ events: null })).toEqual([]);
		expect(eventsOf({ events: [] })).toEqual([]);
		expect(eventsOf({ events: '' })).toEqual([]);
		expect(eventsOf({ events: 'ab' })).toEqual([
			{ tone: 'neutral', word: '', at: '', detail: '' },
			{ tone: 'neutral', word: '', at: '', detail: '' }
		]);
		expect(eventsOf({ events: { x: 1, y: 2 } })).toEqual([
			{ tone: 'neutral', word: '', at: '', detail: '' },
			{ tone: 'neutral', word: '', at: '', detail: '' }
		]);
		expect(eventsOf({ events: { ingested: { event: 'ingested', at: 't', detail: 'd' } } })).toEqual(
			[{ tone: 'neutral', word: '', at: '', detail: '' }]
		);
		expect(
			eventsOf({
				events: [
					{ event: 'ingested', at: '2026', detail: 'first' },
					{ event: 'reindexed', at: null },
					{ event: null }
				]
			})
		).toEqual([
			{ tone: 'good', word: 'ingested', at: '2026', detail: 'first' },
			{ tone: 'info', word: 'reindexed', at: 'None', detail: '' },
			{ tone: 'neutral', word: 'None', at: '', detail: '' }
		]);
		expect(eventsOf({ events: [{ event: 'other', detail: 3 }, { event: 'superseded' }] })).toEqual([
			{ tone: 'neutral', word: 'other', at: '', detail: '3' },
			{ tone: 'neutral', word: 'superseded', at: '', detail: '' }
		]);
		expect(eventsOf({ events: [{ event: null }] })).toEqual([
			{ tone: 'neutral', word: 'None', at: '', detail: '' }
		]);
		expect(eventsOf({ events: [3, { event: 'superseded' }, 'ingested', { event: null }] })).toEqual(
			[
				{ tone: 'neutral', word: '', at: '', detail: '' },
				{ tone: 'neutral', word: 'superseded', at: '', detail: '' },
				{ tone: 'neutral', word: '', at: '', detail: '' },
				{ tone: 'neutral', word: 'None', at: '', detail: '' }
			]
		);
		expect(
			eventsOf({ events: [null, {}, { event: 'ingested', at: '2026', detail: 'first' }] })
		).toEqual([
			{ tone: 'neutral', word: '', at: '', detail: '' },
			{ tone: 'neutral', word: '', at: '', detail: '' },
			{ tone: 'good', word: 'ingested', at: '2026', detail: 'first' }
		]);
		expect(eventsOf({ events: ['ingested', [], { event: 'other', detail: 3 }] })).toEqual([
			{ tone: 'neutral', word: '', at: '', detail: '' },
			{ tone: 'neutral', word: '', at: '', detail: '' },
			{ tone: 'neutral', word: 'other', at: '', detail: '3' }
		]);
		expect(
			eventsOf({
				events: [
					{ event: 'ingested', at: '2026', detail: 'first' },
					{ event: 'other', detail: 3 },
					{ event: 'reindexed', at: null },
					null
				]
			})
		).toEqual([
			{ tone: 'good', word: 'ingested', at: '2026', detail: 'first' },
			{ tone: 'neutral', word: 'other', at: '', detail: '3' },
			{ tone: 'info', word: 'reindexed', at: 'None', detail: '' },
			{ tone: 'neutral', word: '', at: '', detail: '' }
		]);
		expect(
			eventsOf({
				events: [
					{ event: 'ingested', at: '2026', detail: 'first' },
					{ event: 'other', detail: 3 }
				]
			})
		).toEqual([
			{ tone: 'good', word: 'ingested', at: '2026', detail: 'first' },
			{ tone: 'neutral', word: 'other', at: '', detail: '3' }
		]);
		expect(eventsOf({ events: ['ingested', 'ingested', 3] })).toEqual([
			{ tone: 'neutral', word: '', at: '', detail: '' },
			{ tone: 'neutral', word: '', at: '', detail: '' },
			{ tone: 'neutral', word: '', at: '', detail: '' }
		]);
		expect(eventsOf({ events: [null, null] })).toEqual([
			{ tone: 'neutral', word: '', at: '', detail: '' },
			{ tone: 'neutral', word: '', at: '', detail: '' }
		]);
	});
});

describe('the spaces’ documents', () => {
	const row = (id: string, status: string, added: string) =>
		({ id, status, added_at: added }) as unknown as PlacedDocument;
	const rows = [
		{ id: 'doc_0', status: 'sending', added_at: '2026-12-02' },
		{ id: 'doc_1', status: 'reading', added_at: '2026-12-02' },
		{ id: 'doc_2', status: 'ok', added_at: '\ud83d\ude00' },
		{ id: 'doc_3', status: 'held', added_at: '\ud83d\ude00' },
		{ id: 'doc_4', status: 'failed', added_at: '2026-12-02' },
		{ id: 'doc_5', status: 'erasing', added_at: '2026-12-02' },
		{ id: 'doc_6', status: 'sending', added_at: '2026-12-02' },
		{ id: 'doc_7', status: 'reading', added_at: '\ue000' },
		{ id: 'doc_8', status: 'ok', added_at: '\ud83d\ude00' },
		{ id: 'doc_9', status: 'held', added_at: '\ud83d\ude00' },
		{ id: 'doc_10', status: 'failed', added_at: '2026-12-02' },
		{ id: 'doc_11', status: 'erasing', added_at: '\ud83d\ude00' }
	].map((d) => row(d.id, d.status, d.added_at));
	it('shows those of a tab (an unknown one, all), as Python filtered them', () => {
		expect(spaceRowsOf(rows, '').map((d) => d.id)).toEqual([
			'doc_0',
			'doc_1',
			'doc_2',
			'doc_3',
			'doc_4',
			'doc_5',
			'doc_6',
			'doc_7',
			'doc_8',
			'doc_9',
			'doc_10',
			'doc_11'
		]);
		expect(spaceRowsOf(rows, 'active').map((d) => d.id)).toEqual(['doc_2', 'doc_8']);
		expect(spaceRowsOf(rows, 'error').map((d) => d.id)).toEqual([
			'doc_3',
			'doc_4',
			'doc_9',
			'doc_10'
		]);
		expect(spaceRowsOf(rows, 'superseded').map((d) => d.id)).toEqual([]);
		expect(spaceRowsOf(rows, 'foo').map((d) => d.id)).toEqual([
			'doc_0',
			'doc_1',
			'doc_2',
			'doc_3',
			'doc_4',
			'doc_5',
			'doc_6',
			'doc_7',
			'doc_8',
			'doc_9',
			'doc_10',
			'doc_11'
		]);
		expect(spaceRowsOf(rows, 'ok').map((d) => d.id)).toEqual([
			'doc_0',
			'doc_1',
			'doc_2',
			'doc_3',
			'doc_4',
			'doc_5',
			'doc_6',
			'doc_7',
			'doc_8',
			'doc_9',
			'doc_10',
			'doc_11'
		]);
	});
	it('puts the newest first, by code point, equal ones as they came', () => {
		expect(newestFirst(rows).map((d) => d.id)).toEqual([
			'doc_2',
			'doc_3',
			'doc_8',
			'doc_9',
			'doc_11',
			'doc_7',
			'doc_0',
			'doc_1',
			'doc_4',
			'doc_5',
			'doc_6',
			'doc_10'
		]);
	});
	it('says where each is, as the macro where_label did', () => {
		expect(
			whereText({
				id: 'spc_x',
				kind: 'private',
				name: 'Sales <b>',
				organisation: 'Acme & Co',
				owner: '',
				mine: true
			} as never)
		).toBe('Your private space \u00b7 Acme & Co');
		expect(
			whereText({
				id: 'spc_x',
				kind: 'private',
				name: 'Sales <b>',
				organisation: 'Acme & Co',
				owner: 'Ann',
				mine: false
			} as never)
		).toBe('Private space of Ann \u00b7 Acme & Co');
		expect(
			whereText({
				id: 'spc_x',
				kind: 'private',
				name: 'Sales <b>',
				organisation: 'Acme & Co',
				owner: '',
				mine: false
			} as never)
		).toBe('Private space of someone \u00b7 Acme & Co');
		expect(
			whereText({
				id: 'spc_x',
				kind: 'workspace',
				name: 'Sales <b>',
				organisation: 'Acme & Co',
				owner: '',
				mine: false
			} as never)
		).toBe('Acme & Co \u203a Sales <b>');
		expect(
			whereText({
				id: 'spc_x',
				kind: 'organisation',
				name: 'Sales <b>',
				organisation: 'Acme & Co',
				owner: '',
				mine: false
			} as never)
		).toBe('Acme & Co');
	});
});

describe('the pages’ addresses and counts', () => {
	it('keep a document’s id one segment of its addresses', () => {
		expect(documentPath('a/b?%')).toBe('/kb/pipeline/documents/a%2Fb%3F%25');
		expect(documentPath('d1', '/download/original')).toBe(
			'/kb/pipeline/documents/d1/download/original'
		);
		expect(documentPath(undefined)).toBe('/kb/pipeline/documents/');
		expect(documentPath(7)).toBe('/kb/pipeline/documents/7');
	});

	it('count the documents as the list did', () => {
		expect(documentsCounted(0)).toBe('0 documents');
		expect(documentsCounted(1)).toBe('1 document');
		expect(documentsCounted(2)).toBe('2 documents');
	});
});

describe('a look at the spaces’ rows', () => {
	const rows = [{ id: 'doc_a' }];
	const answered = (status: number) => ({ status, redirected: false });

	it('takes the rows from a 200, and whether any is under way', () => {
		expect(spacesLooked(answered(200), { rows, busy: true })).toEqual({
			kind: 'rows',
			rows,
			busy: true
		});
		expect(spacesLooked(answered(200), { rows, busy: 'yes' })).toEqual({
			kind: 'rows',
			rows,
			busy: false
		});
	});

	it('ends the looks when the answer sends the page elsewhere', () => {
		expect(spacesLooked({ status: 0, redirected: true }, null)).toEqual({ kind: 'ended' });
	});

	it('keeps the rows shown when there is nothing to go by', () => {
		expect(spacesLooked(null, null)).toEqual({ kind: 'again' });
		expect(spacesLooked(answered(503), { rows })).toEqual({ kind: 'again' });
		expect(spacesLooked(answered(200), { rows: 'none' })).toEqual({ kind: 'again' });
		expect(spacesLooked(answered(200), null)).toEqual({ kind: 'again' });
	});
});
