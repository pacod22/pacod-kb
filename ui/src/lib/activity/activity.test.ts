// Python's answers (generated): FastAPI's reading of Activity's query (web/routers/activity.py
// activity(), run with its _read patched), _when, _timed, _query, the kinds' order, change_retention's
// check of the days, and the templates' expressions for a run's parts (Jinja).
import { describe, expect, it } from 'vitest';
import * as activity from './activity.ts';

describe('the list’s query, as FastAPI read it', () => {
	it('takes the last of each, a text no longer than its max_length, the numbers as pydantic read them', () => {
		const cases: [string, unknown][] = [
			[
				'',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'kind=ingest',
				{
					filters: {
						kind: 'ingest',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'kind=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
				{
					filters: {
						kind: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			['kind=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', null],
			[
				'status=ok',
				{
					filters: {
						kind: '',
						status: 'ok',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			['status=sssssssssssssssss', null],
			[
				'words=\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				{
					filters: {
						kind: '',
						status: '',
						words:
							'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'words=\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				null
			],
			[
				'words=a+b%20c',
				{
					filters: {
						kind: '',
						status: '',
						words: 'a b c',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'words=%E2%9C%93',
				{
					filters: {
						kind: '',
						status: '',
						words: '\u2713',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'words=%ZZ',
				{
					filters: {
						kind: '',
						status: '',
						words: '%ZZ',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'words=%FF',
				{
					filters: {
						kind: '',
						status: '',
						words: '\ufffd',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'actor=usr_ann&agent=agt_x&doc_id=abc',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: 'usr_ann',
						agent: 'agt_x',
						doc_id: 'abc',
						interaction_id: null
					},
					offset: 0n
				}
			],
			['doc_id=ddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd', null],
			[
				'kind=a&kind=b',
				{
					filters: {
						kind: 'b',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'kind=a&kind=',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'interaction_id=5',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: 5n
					},
					offset: 0n
				}
			],
			[
				'interaction_id=+5',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: 5n
					},
					offset: 0n
				}
			],
			[
				'interaction_id=%205%20',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: 5n
					},
					offset: 0n
				}
			],
			[
				'interaction_id=5.0',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: 5n
					},
					offset: 0n
				}
			],
			['interaction_id=5.5', null],
			['interaction_id=', null],
			['interaction_id=abc', null],
			[
				'interaction_id=0',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: 0n
					},
					offset: 0n
				}
			],
			[
				'interaction_id=-3',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: -3n
					},
					offset: 0n
				}
			],
			[
				'interaction_id=1_000',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: 1000n
					},
					offset: 0n
				}
			],
			['interaction_id=1__0', null],
			['interaction_id=%EF%BC%91', null],
			[
				'interaction_id=7&interaction_id=8',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: 8n
					},
					offset: 0n
				}
			],
			['offset=-1', null],
			[
				'offset=0',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'offset=50',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 50n
				}
			],
			[
				'offset=+50',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 50n
				}
			],
			['offset=', null],
			['offset=1e2', null],
			[
				'offset=50.00',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 50n
				}
			],
			[
				'offset=%0950',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 50n
				}
			],
			[
				'kind=search&status=error&offset=100&interaction_id=12',
				{
					filters: {
						kind: 'search',
						status: 'error',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: 12n
					},
					offset: 100n
				}
			],
			[
				'unknown=1',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'/retention',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 0n
				}
			],
			[
				'offset=0050',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: null
					},
					offset: 50n
				}
			],
			[
				'interaction_id=-0',
				{
					filters: {
						kind: '',
						status: '',
						words: '',
						actor: '',
						agent: '',
						doc_id: '',
						interaction_id: 0n
					},
					offset: 0n
				}
			]
		];
		for (const [query, read] of cases)
			expect(activity.filtersOf(new URLSearchParams(query)), query).toEqual(read);
	});

	it('refuses a number past 2^53, which FastAPI read (no run has one)', () => {
		expect(activity.filtersOf(new URLSearchParams('interaction_id=9007199254740992'))).toBeNull();
		expect(activity.filtersOf(new URLSearchParams('offset=9007199254740992'))).toBeNull();
		expect(activity.filtersOf(new URLSearchParams('interaction_id=-9007199254740992'))).toBeNull();
		expect(
			activity.filtersOf(new URLSearchParams('interaction_id=9007199254740991'))
		).not.toBeNull();
	});

	it('writes the filters given for the paging links, as _query did', () => {
		const cases: [activity.Filters, string][] = [
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: null },
				''
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: "a b/c?&=#%\u00e9\ud83d\ude00!*'()~",
					actor: 'usr_ann',
					agent: '',
					doc_id: 'd1',
					interaction_id: 0n
				},
				'kind=ingest&status=ok&words=a%20b%2Fc%3F%26%3D%23%25%C3%A9%F0%9F%98%80%21%2A%27%28%29~&actor=usr_ann&doc_id=d1&interaction_id=0'
			],
			[
				{
					kind: '',
					status: '',
					words: '',
					actor: '',
					agent: 'agt',
					doc_id: '',
					interaction_id: 12n
				},
				'agent=agt&interaction_id=12'
			]
		];
		for (const [filters, query] of cases) expect(activity.queryText(filters)).toBe(query);
	});

	it('offers the kinds in Python’s order, the log’s own among them', () => {
		const cases: [unknown, string[]][] = [
			[
				[],
				[
					'agent_tool',
					'editor_assist',
					'entry_reading',
					'gateway_test',
					'ingest',
					'job',
					'reading_test',
					'search'
				]
			],
			[
				['ingest'],
				[
					'agent_tool',
					'editor_assist',
					'entry_reading',
					'gateway_test',
					'ingest',
					'job',
					'reading_test',
					'search'
				]
			],
			[
				['zeta', 'Alpha', '\ud83d\ude00', '\uff21', '\u00e9', 'e', 'job'],
				[
					'Alpha',
					'agent_tool',
					'e',
					'editor_assist',
					'entry_reading',
					'gateway_test',
					'ingest',
					'job',
					'reading_test',
					'search',
					'zeta',
					'\u00e9',
					'\uff21',
					'\ud83d\ude00'
				]
			],
			[
				'ab',
				[
					'a',
					'agent_tool',
					'b',
					'editor_assist',
					'entry_reading',
					'gateway_test',
					'ingest',
					'job',
					'reading_test',
					'search'
				]
			],
			[
				{ x: 1, a: 2 },
				[
					'a',
					'agent_tool',
					'editor_assist',
					'entry_reading',
					'gateway_test',
					'ingest',
					'job',
					'reading_test',
					'search',
					'x'
				]
			]
		];
		for (const [kinds, offered] of cases) expect(activity.kindOptions(kinds)).toEqual(offered);
	});
});

describe('a run’s timeline', () => {
	it('reads the pipeline’s times as _when did, to the microsecond', () => {
		const cases: [unknown, bigint | null][] = [
			['2026-12-14T10:00:00+00:00', 1797242400000000n],
			['2026-12-14T10:00:01.500000+00:00', 1797242401500000n],
			['2026-12-14T10:00:01.5+00:00', 1797242401500000n],
			['2026-12-14T10:00:01.123456789Z', 1797242401123456n],
			['2026-12-14T10:00:00Z', 1797242400000000n],
			['2026-12-14T10:00:00', 1797242400000000n],
			['2026-12-14 10:00:00', 1797242400000000n],
			['2026-12-14T10:00', 1797242400000000n],
			['2026-12-14T10:00:00-05:30', 1797262200000000n],
			['2026-12-14T10:00:00+05:30:15.5', 1797222584500000n],
			['2026-12-14T23:59:59.999999+23:59', 1797206459999999n],
			['0001-01-01T00:00:00+01:00', -62135600400000000n],
			['9999-12-31T23:59:59-23:59', 253402387139000000n],
			['2024-02-29T00:00:00', 1709164800000000n],
			['2000-02-29T00:00:00', 951782400000000n],
			['1969-12-31T23:59:59.999999Z', -1n],
			['', null],
			['x', null],
			['2026-12-14T24:00:00', null],
			['2026-02-30T10:00:00', null],
			['2023-02-29T00:00:00', null],
			['1900-02-29T00:00:00', null],
			['2100-02-29T00:00:00', null],
			['2026-12-14T10:00:60', null],
			['2026-12-14T10:00:00+24:00', null],
			['2026-12-14T10:00:00z', null],
			['2026-12-14T10:00:00.', null],
			['+2026-12-14T10:00:00', null],
			['2026-13-01T00:00:00', null],
			['0000-01-01T00:00:00', null],
			['2026-12-14T10:60:00', null],
			[null, null],
			[5, null],
			[true, null],
			[['2026-12-14T10:00:00'], null]
		];
		for (const [given, read] of cases)
			expect(activity.when(given), JSON.stringify(given)).toBe(read);
	});

	it('reads no other form fromisoformat took: the pipeline writes isoformat()', () => {
		for (const other of [
			'2026-12-14',
			'20261214T100000',
			'2026-W51-1T10:00',
			'2026-12-14T10:00:00+0530',
			'2026-12-14T10:00:00+05',
			'2026-12-14T10Z',
			'2026-12-14T10:00:00 +00:00',
			'2026-12-14t10:00:00',
			'2026-12-14x10:00:00',
			'2026-12-14T10:00:00,5',
			'2026-12-14T1000'
		])
			expect(activity.when(other), other).toBeNull();
	});

	it('places each step’s bar as _timed did, its shares rounded and written as Python wrote them', () => {
		const cases: [unknown, unknown[], [string, string][]][] = [
			[
				{ started_at: '2026-12-14T10:00:00+00:00', duration_ms: 400 },
				[
					{ started_at: '2026-12-14T10:00:00.001000+00:00', duration_ms: 9 },
					{ started_at: '2026-12-14T10:00:00.003000+00:00', duration_ms: 13 }
				],
				[
					['0.2', '2.2'],
					['0.8', '3.2']
				]
			],
			[{ started_at: '2026-12-14T10:00:22.890241Z', duration_ms: 999999999 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:24.036848Z', duration_ms: 1500 },
				[
					{ started_at: '2026-12-14T10:00:10.776115+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:04.109445', duration_ms: 1500 },
					{ started_at: null, duration_ms: '1_000' }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '66.7']
				]
			],
			[
				{ started_at: '2026-12-14T09:59:58.059554+00:00', duration_ms: 400 },
				[{ started_at: '2026-12-14T10:00:07.707470+00:00', duration_ms: 999999999 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:30:21.174098+00:30', duration_ms: 0 },
				[{ started_at: '2026-12-14T10:00:06.852059+00:00', duration_ms: '1_000' }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:21.745671+00:00', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T10:00:13.855755+00:00', duration_ms: 0 },
					{ started_at: '1616-04-07T10:00:00+00:00', duration_ms: false }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T04:00:21.748426-06:00', duration_ms: 12000 },
				[
					{ started_at: '2026-12-14T10:00:09.904884+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:24.750488+00:00', duration_ms: '1500' },
					{ started_at: '1900-02-29T00:00:00', duration_ms: 1000.0 }
				],
				[
					['0.0', '1.0'],
					['25.0', '12.5'],
					['0.0', '8.3']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:09.407148Z', duration_ms: 1 },
				[{ started_at: '2026-12-14T10:00:24.802395+00:00', duration_ms: 7 }, { duration_ms: '' }],
				[
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:09.537117+00:00', duration_ms: '1500' },
				[
					{ started_at: null, duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:22.550584+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:03.007842+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:26.596854+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:07.195106+00:00', duration_ms: 250 }
				],
				[
					['0.0', '1.0'],
					['76.3', '8.8'],
					['0.0', '1.5'],
					['100.0', '1.0'],
					['0.0', '1.5']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:15.842631Z', duration_ms: 2.9 },
				[{ started_at: '2023-02-29T00:00:00', duration_ms: 1000.0 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:10.124096', duration_ms: null },
				[
					{ started_at: null, duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:07.423831+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:03.994478+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:07.183348', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:07.189741Z', duration_ms: '1500' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:27.189377+00:00', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:03.575827+00:00', duration_ms: 2.9 },
					{ started_at: null, duration_ms: '1500' },
					{ started_at: '2026-12-14T07:45:17.489934-02:15', duration_ms: true },
					{ started_at: '2026-12-14T10:00:22.173098+00:00', duration_ms: false }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:05.349701+00:00', duration_ms: 0 },
				[{ started_at: '2026-12-14T10:00:27.924173+00:00', duration_ms: 1500 }],
				[['93.8', '6.2']]
			],
			[
				{ started_at: '2026-12-14T10:00:11.941523+00:00' },
				[{ started_at: '2026-12-14T10:00:28.305769+00:00', duration_ms: 29999 }],
				[['35.3', '64.7']]
			],
			[
				{ started_at: '2026-12-14T10:00:21.114149+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:00+24:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:09.798348+00:00', duration_ms: false }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:02.768503+00:00', duration_ms: 2.9 },
				[{ started_at: '2026-12-14T10:00:09.781500Z', duration_ms: '' }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:18.641614+00:00', duration_ms: false },
				[
					{ started_at: '2026-12-14T10:30:14.556099+00:30', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:08.093263+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:29.190339+00:00', duration_ms: 3 }
				],
				[
					['0.0', '14.2'],
					['0.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:06.237623' },
				[
					{ started_at: '2026-12-14T10:00:06.169555', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:22.208055+00:00', duration_ms: '1_000' },
					{ duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:07.474008+00:00', duration_ms: 7 }
				],
				[
					['0.0', '70.7'],
					['94.1', '5.9'],
					['0.0', '1.0'],
					['7.3', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:02.445278+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:00.', duration_ms: true },
					{ started_at: '2026-12-14T10:00:25.096246+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:26.226001+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:23.440860', duration_ms: '1500' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:13.852780+00:00', duration_ms: 2.9 },
				[
					{ duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:25.501002+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:00.305344Z', duration_ms: 0 }
				],
				[
					['0.0', '1.0'],
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T20:00:18.621060+10:00', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T10:00:18.488736', duration_ms: 1 },
					{ started_at: null, duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:07.390893+00:00', duration_ms: '' }
				],
				[
					['0.0', '14.3'],
					['0.0', '42.9'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:12.484458Z', duration_ms: 2.9 },
				[
					{ started_at: '2026-12-14T09:59:59.870700+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:28.548711+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:06.529209+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:13.211506+00:00', duration_ms: 0 },
					{ duration_ms: 0 }
				],
				[
					['0.0', '1.0'],
					['57.2', '42.8'],
					['0.0', '1.0'],
					['2.6', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:17.930468+00:00', duration_ms: ' 42 ' },
				[{ started_at: '2026-12-14T10:00:00+24:00', duration_ms: 0 }, { duration_ms: 3 }],
				[
					['0.0', '1.0'],
					['0.0', '7.1']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:14.490181+00:00', duration_ms: '1_000' },
				[{ started_at: '2026-12-14T10:00:29.223741+00:00', duration_ms: '' }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:10.022966', duration_ms: '1500' },
				[
					{ started_at: '2026-12-14T10:00:17.885255+00:00', duration_ms: 1500 },
					{ started_at: '', duration_ms: 1500 }
				],
				[
					['84.0', '16.0'],
					['0.0', '16.0']
				]
			],
			[
				{ started_at: null, duration_ms: 2.9 },
				[
					{ started_at: null, duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:28.927582+00:00', duration_ms: 3 }
				],
				[
					['0.0', '66.7'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00.388755+00:00', duration_ms: 2.9 },
				[
					{ started_at: '0000-01-01T00:00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T09:59:59.112432+00:00', duration_ms: null }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:03.233465Z', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:03.477043Z', duration_ms: false },
					{ started_at: null, duration_ms: '' }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:20.834627+00:00' },
				[
					{ started_at: '2026-12-14T10:00:24.032936Z', duration_ms: 0 },
					{ started_at: '2026-12-13T10:00:00+00:00', duration_ms: '1500' },
					{ started_at: null, duration_ms: 1000.0 },
					{ duration_ms: 2.9 },
					{ started_at: '2026-12-14T09:59:59.693080', duration_ms: 0 }
				],
				[
					['100.0', '1.0'],
					['0.0', '46.9'],
					['0.0', '31.3'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T04:00:08.265941-06:00', duration_ms: 1000.0 },
				[{ started_at: '2026-12-14T10:00:00.830643', duration_ms: 1 }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:18.075164Z' },
				[
					{ started_at: '2026-12-14T10:00:12.199585+00:00', duration_ms: 999999999 },
					{ started_at: null, duration_ms: 7 },
					{ duration_ms: 2.9 },
					{ duration_ms: true }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T19:00:00.829467+09:00' },
				[
					{ started_at: '2026-12-14T10:00:21.608975+00:00', duration_ms: null },
					{ started_at: null, duration_ms: 1 },
					{ started_at: '2026-12-14T09:59:58.002526Z', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:25.407283', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:06.982349', duration_ms: true }
				],
				[
					['84.5', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['100.0', '1.0'],
					['25.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 1500 },
				[
					{ duration_ms: true },
					{ started_at: '2026-12-14T10:00:02.366042+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:05.754333+00:00', duration_ms: 400 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.3']
				]
			],
			[
				{ started_at: null, duration_ms: false },
				[{ started_at: '2026-12-14T10:00:01.197637Z', duration_ms: 999999999 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:29.492095+00:00', duration_ms: 1 },
				[{ started_at: '2026-12-14T10:00:12.567807+00:00', duration_ms: 1500 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-15T10:00:00', duration_ms: '1500' },
				[{ started_at: '2026-12-14T09:59:59.102954+00:00', duration_ms: null }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:07.296078+00:00', duration_ms: 1000.0 },
				[{ started_at: '2026-12-13T23:45:25.140197-10:15', duration_ms: 2.9 }],
				[['100.0', '1.0']]
			],
			[{ started_at: '2026-12-14T10:00:25.906516+00:00', duration_ms: 3 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:07.443821+00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:18.907880+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:18.835385+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:15.233268+00:00', duration_ms: '' }
				],
				[
					['100.0', '1.0'],
					['99.4', '1.0'],
					['67.9', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:17.440796Z', duration_ms: 0 },
				[
					{ duration_ms: 7 },
					{ started_at: '1900-02-29T00:00:00', duration_ms: '1_000' },
					{ duration_ms: 12000 }
				],
				[
					['0.0', '1.0'],
					['0.0', '8.3'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:20.479490+00:00', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:16.856653+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T19:30:16.252209+09:30', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:28.183438Z', duration_ms: 1 },
					{ started_at: '+2026-12-14T10:00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:06.355504+00:00', duration_ms: 7 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['100.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00.615140+00:00', duration_ms: 999999999 },
				[{ started_at: '2026-12-14T10:00:00.103487Z', duration_ms: 999999999 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:11.987130+00:00', duration_ms: '1_000' },
				[
					{ started_at: '2026-12-14T03:30:00.832820-06:30', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:16.623209+00:00', duration_ms: 400 }
				],
				[
					['0.0', '1.0'],
					['92.1', '7.9']
				]
			],
			[{ started_at: '2026-13-01T00:00:00', duration_ms: 1 }, [], []],
			[
				{ started_at: '2026-12-14T08:00:02.620709-02:00', duration_ms: ' 42 ' },
				[{ duration_ms: 3 }],
				[['0.0', '7.1']]
			],
			[
				{ started_at: '2026-12-14T10:00:01.744713+00:00', duration_ms: '1_000' },
				[
					{ started_at: '2026-12-14T10:00:22.703317', duration_ms: 1500 },
					{ started_at: '2026-12-14T01:30:17.475218-08:30', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:08.877551+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:13.636321+00:00', duration_ms: '1_000' }
				],
				[
					['93.3', '6.7'],
					['70.0', '1.0'],
					['31.8', '1.0'],
					['52.9', '4.5']
				]
			],
			[
				{ started_at: '2026-12-14T20:59:58.110186+11:00', duration_ms: 2.9 },
				[
					{ started_at: '2026-12-14T09:59:58.531211+00:00', duration_ms: null },
					{ started_at: '2026-12-14T10:00:09.530531+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:00.973091+00:00', duration_ms: 1 },
					{ duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:05.980501Z', duration_ms: 250 }
				],
				[
					['3.7', '1.0'],
					['100.0', '1.0'],
					['25.1', '1.0'],
					['0.0', '13.1'],
					['68.9', '2.2']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:60', duration_ms: '1500' },
				[
					{ started_at: '2026-12-14T10:00:26.705297+00:00', duration_ms: null },
					{ started_at: '0000-01-01T00:00:00', duration_ms: 250 },
					{ started_at: null, duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:27.130303+00:00', duration_ms: 400 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.3']
				]
			],
			[
				{ started_at: '2026-12-14T09:59:58.409282+00:00', duration_ms: 29999 },
				[
					{ started_at: '2026-12-14T09:59:58.754912+00:00', duration_ms: 1000.0 },
					{ duration_ms: false },
					{ started_at: null, duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:12.507201+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:24.203234', duration_ms: 1 }
				],
				[
					['1.2', '3.3'],
					['0.0', '1.0'],
					['0.0', '5.0'],
					['47.0', '5.0'],
					['86.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:12.140348+00:00', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:23.812361+00:00', duration_ms: 1 },
					{ started_at: null, duration_ms: '1500' },
					{ started_at: '2026-12-14T09:59:58.620153+00:00', duration_ms: 1 },
					{ duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:12.395495+00:00', duration_ms: 999999999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[{ started_at: '2026-12-14T20:45:03.099563+10:45', duration_ms: 1 }, [], []],
			[
				{ started_at: '2026-12-14T15:45:10.582537+05:45', duration_ms: ' 42 ' },
				[{ started_at: '2026-12-14T10:00:02.713296+00:00', duration_ms: '' }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:21.681335+00:00', duration_ms: 400 },
				[
					{ started_at: '2026-12-14T10:00:05.919834+00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:27.666294+00:00', duration_ms: 7 },
					{ started_at: 'x', duration_ms: null },
					{ started_at: '2026-12-14T10:30:17.565515+00:30', duration_ms: 1500 }
				],
				[
					['0.0', '16.7'],
					['99.9', '1.0'],
					['0.0', '1.0'],
					['0.0', '25.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:19.631322Z', duration_ms: 1000.0 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:08.039836+00:00', duration_ms: '1500' },
				[
					{ started_at: null, duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:13.231699Z', duration_ms: 3 }
				],
				[
					['0.0', '1.0'],
					['99.9', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:09.434755+00:00', duration_ms: 250 },
				[
					{ started_at: '2026-12-14T09:59:58.832640+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:17.864802+00:00', duration_ms: 1500 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:28.255583+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:14.588540Z', duration_ms: 0 },
					{ started_at: '+2026-12-14T10:00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:05.433021Z', duration_ms: 1 },
					{ started_at: '2026-12-14T09:59:59.427236+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:26.154995Z', duration_ms: 29999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:06.678912+00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T08:45:03.215071-01:15', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:00.654726+00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:02.657612+00:00', duration_ms: 1000.0 }
				],
				[
					['0.0', '40.0'],
					['0.0', '100.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '1616-04-07T10:00:00+00:00', duration_ms: 2.9 },
				[{ started_at: '2026-12-14T10:00:20.225843+00:00', duration_ms: 29999 }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:01.618013+00:00', duration_ms: 1000.0 },
				[
					{ started_at: '2026-12-14T10:00:00.894709+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:00.', duration_ms: 7 },
					{ started_at: '2026-12-14T09:59:59.672415+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T01:30:06.746844-08:30', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:27.181542+00:00', duration_ms: 1 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '5.9'],
					['20.1', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T11:00:24.526046+01:00', duration_ms: ' 42 ' },
				[{ started_at: '2026-12-14T10:00:29.517115+00:00', duration_ms: 3 }],
				[['99.9', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:10.152565+00:00', duration_ms: 3 },
				[{ duration_ms: 3 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:16.210831+00:00', duration_ms: 7 },
				[
					{ started_at: null, duration_ms: 1000.0 },
					{ duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:26.722484+00:00', duration_ms: ' 42 ' }
				],
				[
					['0.0', '9.5'],
					['0.0', '9.5'],
					['99.6', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:19.325104+00:00', duration_ms: 999999999 },
				[
					{ started_at: '2026-12-14T10:00:21.823782+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T02:00:23.804610-08:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T03:45:06.624208-06:15', duration_ms: 2.9 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:06.451623Z', duration_ms: true }, [], []],
			[
				{ started_at: '2026-12-14T09:59:58.796159+00:00', duration_ms: 999999999 },
				[
					{ started_at: '2026-12-14T10:00:07.464709+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:11.913215', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:22.437525+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:20.190880', duration_ms: false }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:22.556331+00:00', duration_ms: '1_000' }, [], []],
			[
				{ started_at: '2026-12-14T10:00:14.594014+00:00', duration_ms: 2.9 },
				[
					{ duration_ms: true },
					{ started_at: '2026-12-14T14:00:22.725683+04:00', duration_ms: '' }
				],
				[
					['0.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:19.633619Z', duration_ms: 0 },
				[{ started_at: '2026-12-14T10:00:22.944752+00:00', duration_ms: false }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:10.508905+00:00', duration_ms: ' 42 ' },
				[
					{ started_at: null, duration_ms: 29999 },
					{ duration_ms: '1500' },
					{ started_at: null, duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:12.711213+00:00', duration_ms: 7 },
					{ started_at: null, duration_ms: '1_000' }
				],
				[
					['0.0', '100.0'],
					['0.0', '5.0'],
					['0.0', '1.3'],
					['7.3', '1.0'],
					['0.0', '3.3']
				]
			],
			[
				{ started_at: '2026-12-14T17:00:18.604736+07:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:04.755341Z', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:00.992995+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:22.454075+00:00', duration_ms: 3 }
				],
				[
					['0.0', '10.4'],
					['0.0', '1.0'],
					['99.9', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T02:30:05.282230-07:30', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:21.267966', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:28.774388', duration_ms: true },
					{ started_at: '2026-12-14T10:00:12.878342+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:23.816548', duration_ms: 1500 }
				],
				[
					['34.8', '65.2'],
					['51.1', '1.0'],
					['16.5', '1.0'],
					['40.3', '3.3']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00z', duration_ms: '1500' },
				[{ started_at: '2026-12-15T10:00:00Z', duration_ms: 3 }],
				[['0.0', '1.0']]
			],
			[{ started_at: '2026-12-14T10:00:13.656691', duration_ms: 1 }, [], []],
			[
				{ started_at: '2026-12-13T10:00:00Z', duration_ms: null },
				[
					{ started_at: '2026-12-14T17:45:17.177628+07:45', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:12.774990+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:00.379256+00:00', duration_ms: 1 }
				],
				[
					['100.0', '1.0'],
					['100.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:01.164585+00:00', duration_ms: 1500 }, [], []],
			[
				{ started_at: '2026-12-14T00:45:20.740866-09:15' },
				[
					{ started_at: '2026-12-14T10:00:13.754121+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:00.386323+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:00.443275+00:00', duration_ms: 3 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:12.225114+00:00', duration_ms: 400 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:01.298462+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:29.230471+00:00', duration_ms: 7 },
					{ duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:27.619145Z', duration_ms: '1_000' }
				],
				[
					['100.0', '1.0'],
					['0.0', '3.6'],
					['94.2', '3.6']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:02.160993+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:29.531543+00:00', duration_ms: ' 42 ' },
					{ duration_ms: 0 }
				],
				[
					['99.8', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00.', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T10:00:12.545885+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:16.923245', duration_ms: '1_000' },
					{ started_at: null, duration_ms: null },
					{ started_at: '2026-12-14T10:00:18.971297+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:29.635764+00:00', duration_ms: '' }
				],
				[
					['0.0', '1.0'],
					['0.0', '3.3'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:02.367820', duration_ms: true },
				[{ started_at: '1616-04-07T10:00:00+00:00', duration_ms: 400 }, { duration_ms: '' }],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:20.112002Z', duration_ms: false }, [], []],
			[
				{ started_at: '2026-12-14T10:00:24.126540+00:00', duration_ms: 1 },
				[{ started_at: '2026-12-14T09:59:58.423898+00:00', duration_ms: 29999 }],
				[['0.0', '100.0']]
			],
			[{ started_at: '2026-12-14T08:00:28.911379-02:00', duration_ms: null }, [], []],
			[
				{ started_at: '2026-12-14T07:00:23.467939-03:00', duration_ms: 12000 },
				[
					{ started_at: '2026-12-14T10:60:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:24.261287+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:06.087614+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:05.792685Z', duration_ms: true },
					{ duration_ms: 29999 }
				],
				[
					['0.0', '1.0'],
					['2.6', '97.4'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '97.4']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:22.876168+00:00', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:26.083315+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T16:30:06.986516+06:30', duration_ms: ' 42 ' },
					{ started_at: null, duration_ms: false },
					{ started_at: '2026-12-14T10:00:16.929838+00:00', duration_ms: 400 }
				],
				[
					['100.0', '1.0'],
					['0.0', '1.3'],
					['0.0', '1.0'],
					['0.0', '12.5']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:05.305285Z', duration_ms: 400 },
				[{ started_at: '2026-12-14T10:00:00z', duration_ms: '1_000' }],
				[['0.0', '100.0']]
			],
			[{ started_at: '2026-12-14T10:00:14.347127+00:00', duration_ms: 7 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:17.790895+00:00', duration_ms: 3 },
				[
					{ started_at: '2026-12-13T22:30:13.943345-11:30', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:19.991239+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:09.314573+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:18.490063+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:04.660010+00:00', duration_ms: '' }
				],
				[
					['0.0', '1.0'],
					['99.9', '1.0'],
					['0.0', '1.0'],
					['31.7', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:19.467843Z', duration_ms: '1_000' },
				[
					{ duration_ms: 29999 },
					{ started_at: '2026-12-14T13:45:03.014728+03:45', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:18.562356+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:10.341451', duration_ms: 1500 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '5.0']
				]
			],
			[
				{ started_at: '2026-12-14T16:45:21.802792+06:45', duration_ms: '1_000' },
				[
					{ started_at: '2026-12-14T10:00:05.609574+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:29.526283Z', duration_ms: 12000 }
				],
				[
					['0.0', '7.6'],
					['39.2', '60.8']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:21.958299+00:00', duration_ms: 3 },
				[
					{ started_at: '2026-12-14T02:00:19.833573-08:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:02.707045', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:04.163110', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:20.396949', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:14.560450', duration_ms: true }
				],
				[
					['0.0', '66.7'],
					['0.0', '33.3'],
					['0.0', '33.3'],
					['0.0', '33.3'],
					['0.0', '33.3']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:17.713162+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:07.306891+00:00', duration_ms: 12000 },
					{ started_at: null, duration_ms: 2.9 },
					{ duration_ms: '1500' },
					{ started_at: '2026-12-14T24:00:00', duration_ms: 12000 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '12.5'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:29.606335', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T10:00:01.942720Z', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:01.530686+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:08.644799+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T09:59:58.103615', duration_ms: 1000.0 }
				],
				[
					['0.0', '1.0'],
					['0.0', '16.7'],
					['0.0', '100.0'],
					['0.0', '66.7']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:25.214776+00:00', duration_ms: true },
				[
					{ started_at: '2026-12-14T07:30:03.014791-02:30', duration_ms: 1 },
					{ duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:00.501378+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:15.031284+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:02.946208+00:00', duration_ms: '1_000' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: null, duration_ms: ' 42 ' },
				[{ started_at: '2026-12-14T10:00:28.404589+00:00', duration_ms: 2.9 }],
				[['0.0', '4.8']]
			],
			[
				{ started_at: null, duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:21.926321Z', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T09:59:59.693844+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:21.020708+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:28.227483+00:00', duration_ms: 250 }
				],
				[
					['0.0', '2.8'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '16.7']
				]
			],
			[
				{ started_at: '2026-12-14T07:00:10.175772-03:00', duration_ms: ' 42 ' },
				[
					{ started_at: '2026-12-14T10:00:29.357501+00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:28.488249+00:00', duration_ms: null }
				],
				[
					['95.0', '5.0'],
					['90.7', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:26.518129+00:00', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:29.783801+00:00', duration_ms: 0 },
					{ started_at: null, duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:15.632332+00:00', duration_ms: 3 }
				],
				[
					['100.0', '1.0'],
					['0.0', '12.2'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:05.364010+00:00', duration_ms: '' },
				[{ started_at: '2026-12-14T10:00:11.841028', duration_ms: 7 }],
				[['99.9', '1.0']]
			]
		];
		for (const [run, steps, placed] of cases)
			expect(
				activity.bars(run, steps).map((b) => [b.left, b.width]),
				JSON.stringify([run, steps])
			).toEqual(placed);
	});

	it('draws only the steps that are dicts (Python answered 500 for any other)', () => {
		expect(activity.stepsOf({ steps_list: [{ a: 1 }, [1], 'x', null, 5, { b: 2 }] })).toEqual([
			{ a: 1 },
			{ b: 2 }
		]);
		expect(activity.stepsOf({ steps_list: 'ab' })).toEqual([]);
		expect(activity.stepsOf({})).toEqual([]);
	});

	it('keeps every item of the runs, as {% for r in runs %} did; runs that are no list are none', () => {
		expect(activity.runsOf({ runs: [null, 0, { a: 1 }] })).toEqual([null, 0, { a: 1 }]);
		expect(activity.runsOf({ runs: 'ab' })).toEqual([]);
		expect(activity.runsOf(null)).toEqual([]);
	});

	it('leaves the id out of a run’s address where | urlencode raised (Python’s 500)', () => {
		expect(activity.runPath(['abc'])).toBe('/activity/runs/');
		expect(activity.runPath([['k', 'v w']])).toBe('/activity/runs/k=v+w');
	});
});

describe('how long the log is kept', () => {
	it('reads the days as change_retention did (int(), 1 to 3650), the deployment’s number as none', () => {
		const cases: [string, string, string][] = [
			['90', '', '90'],
			[' 90 ', '', '90'],
			['9_0', '', '90'],
			['90.0', '', 'error'],
			['0', '', 'error'],
			['3650', '', '3650'],
			['3651', '', 'error'],
			['-5', '', 'error'],
			['', '', 'error'],
			['abc', '', 'error'],
			['\u0669\u0660', '', '90'],
			['1', '', '1'],
			['', '1', 'null'],
			['abc', '1', 'null'],
			['+12', '', '12'],
			['1e2', '', 'error'],
			['\u00a0 7\u2003', '', '7'],
			['7\u001c', '', 'error']
		];
		for (const [days, deployment, read] of cases) {
			const chosen = activity.daysChosen(days, deployment);
			const got = chosen === null ? 'null' : typeof chosen === 'bigint' ? String(chosen) : 'error';
			expect(got, JSON.stringify([days, deployment])).toBe(read);
		}
	});
});

describe('a run’s parts, as the templates drew them', () => {
	it('adds the tokens as Jinja’s + did, where it did not raise', () => {
		const cases: [unknown, unknown, string][] = [
			[0, 0, '0'],
			[0, 1, '1'],
			[0, 7, '7'],
			[0, 1.5, '1.5'],
			[0, 0.1, '0.1'],
			[0, 2.25, '2.25'],
			[0, true, '1'],
			[0, false, '0'],
			[0, -3, '-3'],
			[1, 0, '1'],
			[1, 1, '2'],
			[1, 7, '8'],
			[1, 1.5, '2.5'],
			[1, 0.1, '1.1'],
			[1, 2.25, '3.25'],
			[1, true, '2'],
			[1, false, '1'],
			[1, -3, '-2'],
			[7, 0, '7'],
			[7, 1, '8'],
			[7, 7, '14'],
			[7, 1.5, '8.5'],
			[7, 0.1, '7.1'],
			[7, 2.25, '9.25'],
			[7, true, '8'],
			[7, false, '7'],
			[7, -3, '4'],
			[1.5, 0, '1.5'],
			[1.5, 1, '2.5'],
			[1.5, 7, '8.5'],
			[1.5, 1.5, '3.0'],
			[1.5, 0.1, '1.6'],
			[1.5, 2.25, '3.75'],
			[1.5, true, '2.5'],
			[1.5, false, '1.5'],
			[1.5, -3, '-1.5'],
			[0.1, 0, '0.1'],
			[0.1, 1, '1.1'],
			[0.1, 7, '7.1'],
			[0.1, 1.5, '1.6'],
			[0.1, 0.1, '0.2'],
			[0.1, 2.25, '2.35'],
			[0.1, true, '1.1'],
			[0.1, false, '0.1'],
			[0.1, -3, '-2.9'],
			[2.25, 0, '2.25'],
			[2.25, 1, '3.25'],
			[2.25, 7, '9.25'],
			[2.25, 1.5, '3.75'],
			[2.25, 0.1, '2.35'],
			[2.25, 2.25, '4.5'],
			[2.25, true, '3.25'],
			[2.25, false, '2.25'],
			[2.25, -3, '-0.75'],
			[true, 0, '1'],
			[true, 1, '2'],
			[true, 7, '8'],
			[true, 1.5, '2.5'],
			[true, 0.1, '1.1'],
			[true, 2.25, '3.25'],
			[true, true, '2'],
			[true, false, '1'],
			[true, -3, '-2'],
			[false, 0, '0'],
			[false, 1, '1'],
			[false, 7, '7'],
			[false, 1.5, '1.5'],
			[false, 0.1, '0.1'],
			[false, 2.25, '2.25'],
			[false, true, '1'],
			[false, false, '0'],
			[false, -3, '-3'],
			['', '', ''],
			['', '12', '12'],
			['', 'x', 'x'],
			['', '2026-12-14T10:00:00.5+00:00', '2026-12-14T10:00:00.5+00:00'],
			['12', '', '12'],
			['12', '12', '1212'],
			['12', 'x', '12x'],
			['12', '2026-12-14T10:00:00.5+00:00', '122026-12-14T10:00:00.5+00:00'],
			['x', '', 'x'],
			['x', '12', 'x12'],
			['x', 'x', 'xx'],
			['x', '2026-12-14T10:00:00.5+00:00', 'x2026-12-14T10:00:00.5+00:00'],
			['2026-12-14T10:00:00.5+00:00', '', '2026-12-14T10:00:00.5+00:00'],
			['2026-12-14T10:00:00.5+00:00', '12', '2026-12-14T10:00:00.5+00:0012'],
			['2026-12-14T10:00:00.5+00:00', 'x', '2026-12-14T10:00:00.5+00:00x'],
			[
				'2026-12-14T10:00:00.5+00:00',
				'2026-12-14T10:00:00.5+00:00',
				'2026-12-14T10:00:00.5+00:002026-12-14T10:00:00.5+00:00'
			],
			[-3, 0, '-3'],
			[-3, 1, '-2'],
			[-3, 7, '4'],
			[-3, 1.5, '-1.5'],
			[-3, 0.1, '-2.9'],
			[-3, 2.25, '-0.75'],
			[-3, true, '-2'],
			[-3, false, '-3'],
			[-3, -3, '-6']
		];
		for (const [a, b, sum] of cases)
			expect(activity.tokens(a, b), JSON.stringify([a, b])).toBe(sum);
	});

	it("writes a cost as '%.4f'|format did, none where {% if cost %} was false", () => {
		const cases: [unknown, string | null][] = [
			[null, null],
			[0, null],
			[1, '1.0000'],
			[7, '7.0000'],
			[1.5, '1.5000'],
			[0.1, '0.1000'],
			[2.25, '2.2500'],
			[true, '1.0000'],
			[false, null],
			['', null],
			[[], null],
			[{}, null],
			[-3, '-3.0000'],
			[5e-5, '0.0001'],
			[0.00015, '0.0001'],
			[1e-7, '0.0000'],
			[123456.123456789, '123456.1235'],
			[2.5e-5, '0.0000']
		];
		for (const [cost, text] of cases)
			expect(activity.costText(cost, 4), JSON.stringify(cost)).toBe(text);
	});

	it("shows when a run started as (started_at or '')[:19].replace('T', ' ') did", () => {
		const cases: [unknown, string][] = [
			[null, ''],
			['', ''],
			['2026-12-14T10:00:00.500000+00:00', '2026-12-14 10:00:00'],
			['2026-12-14', '2026-12-14'],
			['TTTTTTTTTTTTTTTTTTTTTTT', '                   '],
			[
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
			],
			[0, ''],
			[false, '']
		];
		for (const [started, text] of cases)
			expect(activity.startedText(started || ''), JSON.stringify(started)).toBe(text);
	});
	it('shortens a person’s or an agent’s id in Who, the whole id kept for the hover', () => {
		const person = 'usr_0123456789abcdef0123456789abcdef';
		const agent = 'svc_fedcba9876543210fedcba9876543210';
		const cases: [unknown, string, string | null][] = [
			[{ actor: person }, 'usr_012345…', person],
			[{ agent }, 'svc_fedcba…', agent],
			[{ actor: person, agent }, 'svc_fedcba…', agent],
			[{ actor: 'deleted-user' }, 'deleted-user', null],
			[{ actor: 'usr_short' }, 'usr_short', null],
			[{ actor: 'USR_0123456789abcdef' }, 'USR_0123456789abcdef', null],
			[{ actor: 'usr_0123-456789abcdef' }, 'usr_0123-456789abcdef', null],
			[{ actor: null }, '', null],
			[{}, '', null]
		];
		for (const [run, who, whole] of cases) {
			const row = activity.rowOf(run);
			expect([row.who, row.whoWhole], JSON.stringify(run)).toEqual([who, whole]);
		}
	});
});

describe('what the templates drew of kb-api’s answers (Jinja’s own, part by part, where it did not raise)', () => {
	it('draws a run\u2019s row as _runs.html did', () => {
		const cases: [unknown, Record<string, unknown>][] = [
			[
				{
					id: ['x'],
					status: '',
					title: "<b>x</b>worda & bit's",
					actor: '',
					agent: { a: 1 },
					project: [],
					doc_id: null,
					error: '12',
					input_tokens: ['x'],
					output_tokens: { a: 1 },
					duration_ms: { a: 1 },
					cost_usd: 0.03125,
					currency: 0
				},
				{
					started: '',
					kind: '',
					level: false,
					title: "<b>x</b>worda & bit's",
					steps: '',
					cost: '0.0312 USD',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'reading_test',
					status: { a: 1 },
					level: '12',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '',
					actor: null,
					agent: {},
					project: false,
					doc_id: ' sp word',
					error: { a: 1 },
					steps: 3,
					input_tokens: 120,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 123.456789,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'Test reading',
					level: true,
					title: "x'y(z)*!",
					who: '',
					steps: '3',
					tokens: '120',
					time: '0 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: false,
					kind: true,
					status: true,
					level: 1,
					started_at: '',
					title: { a: 1 },
					actor: null,
					agent: 1,
					project: {},
					error: "x'y(z)*!",
					input_tokens: 120,
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: ['x'],
					currency: '12'
				},
				{
					href: '/activity/runs/False',
					started: '',
					kind: 'True',
					level: true,
					who: '1',
					steps: '',
					tokens: '120',
					time: '120 ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: true,
					kind: '__proto__',
					status: 'running',
					level: true,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '',
					actor: '\u0422\u0435\u0441\u0442',
					agent: true,
					project: { a: 1 },
					doc_id: ' sp ',
					error: ['x'],
					steps: 120,
					input_tokens: '\u00e9t\u00e9',
					output_tokens: 120,
					duration_ms: 'a & b',
					cost_usd: 0.0078125,
					currency: ''
				},
				{
					href: '/activity/runs/True',
					started: '                   ',
					kind: '__proto__',
					level: true,
					title: 'True',
					who: 'True',
					steps: '120',
					cost: '0.0078 USD',
					time: 'a & b ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: 0,
					status: true,
					level: ['x'],
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 'short',
					agent: [],
					project: {},
					doc_id: [],
					error: 'word',
					steps: {},
					input_tokens: 1500,
					output_tokens: 3,
					duration_ms: false,
					cost_usd: ['x'],
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/0',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '',
					level: true,
					title: '0',
					who: '',
					tokens: '1503',
					time: 'False ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: false,
					kind: 'constructor',
					status: 'error',
					level: false,
					started_at: 5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: { a: 1 },
					actor: 2.5,
					agent: false,
					project: "7wordx'y(z)*!",
					doc_id: 1,
					error: '12',
					steps: ' sp \u00e9t\u00e9',
					input_tokens: 0,
					cost_usd: 0.002,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/False',
					kind: 'constructor',
					level: false,
					who: '2.5',
					steps: ' sp \u00e9t\u00e9',
					time: ' ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					status: 0,
					level: true,
					started_at: null,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: ' sp ',
					actor: 2.5,
					agent: { a: 1 },
					project: '\ud83d\ude00\ud83d\ude00a/b?c=d&e#f',
					doc_id: [],
					error: { a: 1 },
					steps: 1,
					input_tokens: 1500,
					output_tokens: 120,
					duration_ms: '12',
					cost_usd: 5e-5,
					currency: false
				},
				{
					href: '/activity/runs/2.5',
					started: '',
					kind: '',
					level: true,
					title: ' sp ',
					steps: '1',
					tokens: '1620',
					cost: '0.0001 USD',
					time: '12 ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: '9\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					status: 7,
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 2.5,
					agent: 'word27a & b',
					project: { a: 1 },
					doc_id: null,
					error: true,
					steps: 1,
					input_tokens: 7,
					output_tokens: { a: 1 },
					duration_ms: {},
					cost_usd: 0.00015,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/job_1',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '9\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					level: false,
					title: '2.5',
					who: 'word27a & b',
					steps: '1',
					cost: '0.0001 EUR',
					status: '7',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					kind: 2.5,
					status: 0,
					level: false,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: "it's",
					actor: 'a & b',
					agent: { a: 1 },
					project: [],
					doc_id: false,
					error: false,
					steps: 0,
					input_tokens: 1500,
					output_tokens: '12',
					duration_ms: true,
					cost_usd: 1,
					currency: null
				},
				{
					href: '/activity/runs/12',
					started: '',
					kind: '2.5',
					level: false,
					title: "it's",
					steps: '0',
					cost: '1.0000 USD',
					time: 'True ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a b',
					kind: 'reading_test',
					status: 'ok',
					level: false,
					started_at: null,
					finished_at: 'short',
					title: { a: 1 },
					actor: 2.5,
					agent: false,
					project: null,
					doc_id: '',
					error: ['x'],
					steps: 1500,
					input_tokens: 3,
					output_tokens: {},
					duration_ms: null,
					cost_usd: 1e-7,
					currency: '12'
				},
				{
					href: '/activity/runs/a%20b',
					started: '',
					kind: 'Test reading',
					level: false,
					who: '2.5',
					steps: '1500',
					cost: '0.0000 12',
					time: 'None ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'entry_reading',
					status: [],
					level: 2.5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: {},
					agent: [],
					project: true,
					doc_id: true,
					error: "a & bx'y(z)*!",
					steps: 1500,
					output_tokens: [],
					cost_usd: 2.5e-5,
					currency: ''
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '',
					kind: 'Reading for entries',
					level: true,
					title: "x'y(z)*!",
					who: '',
					steps: '1500',
					cost: '0.0000 USD',
					time: ' ms',
					tone: 'bad'
				}
			],
			[
				{
					id: null,
					kind: "x'y(z)*!x'y(z)*!",
					status: {},
					level: false,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: "x'y(z)*!",
					agent: true,
					doc_id: true,
					error: { a: 1 },
					steps: 3,
					input_tokens: 0,
					output_tokens: '12',
					duration_ms: 120,
					cost_usd: 0
				},
				{
					href: '/activity/runs/None',
					started: '2026-12-14 10:00:07',
					kind: "x'y(z)*!x'y(z)*!",
					level: false,
					title: 'None',
					who: 'True',
					steps: '3',
					cost: null,
					time: '120 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 'worda & b',
					kind: 'ingest',
					status: true,
					level: 1,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '',
					title: [],
					actor: ' sp a & b',
					agent: '12',
					project: false,
					doc_id: '4worda & b',
					error: ['x'],
					steps: 1500,
					input_tokens: 0,
					output_tokens: null,
					duration_ms: 0,
					cost_usd: 0.0078125
				},
				{
					href: '/activity/runs/worda%20%26%20b',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'Ingest',
					level: true,
					title: 'worda & b',
					who: '12',
					steps: '1500',
					cost: '0.0078 USD',
					time: '0 ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: 7,
					kind: '',
					status: '12',
					level: '12',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: true,
					actor: [],
					project: null,
					error: null,
					steps: [],
					input_tokens: 120,
					output_tokens: ['x'],
					duration_ms: '12',
					currency: 'EUR'
				},
				{
					href: '/activity/runs/7',
					started: '                   ',
					kind: '',
					level: true,
					title: 'True',
					who: '',
					cost: null,
					time: '12 ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: [],
					kind: 'entry_reading',
					status: 'error',
					started_at: 5,
					finished_at: '',
					title: null,
					actor: 2.5,
					agent: ['x'],
					project: 0,
					doc_id: 'worda/b?c=d&e#f',
					error: 2.5,
					steps: '',
					input_tokens: 'a & b',
					output_tokens: "\u00e9t\u00e9\u00e9t\u00e9x'y(z)*!",
					duration_ms: 3,
					cost_usd: false,
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					kind: 'Reading for entries',
					level: false,
					steps: '',
					tokens: "a & b\u00e9t\u00e9\u00e9t\u00e9x'y(z)*!",
					cost: null,
					time: '3 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: { a: 1 },
					kind: 'zz_new',
					status: {},
					level: '',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 'short',
					title: 1,
					actor: 1,
					agent: '',
					project: 1,
					steps: 1500,
					input_tokens: 3,
					output_tokens: {},
					duration_ms: null,
					cost_usd: 1e22,
					currency: 0
				},
				{
					href: '/activity/runs/a=1',
					started: '2026-12-14 10:00:00',
					kind: 'zz_new',
					level: false,
					title: '1',
					who: '1',
					steps: '1500',
					cost: '10000000000000000000000.0000 USD',
					time: 'None ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 2.5,
					status: 'error',
					level: '12',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: "\u00e9t\u00e9\u00e9t\u00e9x'y(z)*!it's<b>x</b>",
					actor: 2.5,
					agent: '70a/b?c=d&e#f',
					project: "it's",
					doc_id: 'a & ba & b',
					error: ['x'],
					steps: {},
					input_tokens: ['x'],
					output_tokens: 1500,
					cost_usd: 1e22,
					currency: 'USD'
				},
				{
					href: '/activity/runs/job_1',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '2.5',
					level: true,
					title: "\u00e9t\u00e9\u00e9t\u00e9x'y(z)*!it's<b>x</b>",
					who: '70a/b?c=d&e#f',
					cost: '10000000000000000000000.0000 USD',
					time: ' ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					status: 'running',
					level: { a: 1 },
					title: '',
					actor: true,
					agent: true,
					project: false,
					doc_id: '\u00e9t\u00e9\u00e9t\u00e9',
					steps: 2.5,
					input_tokens: {},
					output_tokens: 120,
					duration_ms: 120,
					currency: null
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '',
					kind: '',
					level: true,
					title: '\ud83d\ude00',
					who: 'True',
					steps: '2.5',
					cost: null,
					time: '120 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: 0,
					kind: 'constructor',
					status: {},
					level: false,
					started_at: '2026-12-14',
					title: 0,
					actor: 2.5,
					agent: '',
					project: '12',
					doc_id: 'a/b?c=d&e#f',
					error: '',
					steps: true,
					input_tokens: '',
					output_tokens: 0,
					duration_ms: 1
				},
				{
					href: '/activity/runs/0',
					started: '2026-12-14',
					kind: 'constructor',
					level: false,
					title: '0',
					who: '2.5',
					steps: 'True',
					cost: null,
					time: '1 ms',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'agent_tool',
					status: ['x'],
					level: ['x'],
					finished_at: '2026-12-14T10:00:02+00:00',
					title: { a: 1 },
					actor: 1,
					agent: '',
					doc_id: 'a & b',
					error: {},
					steps: 1500,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 1,
					cost_usd: 1e22,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: "AI agent's tool call",
					level: true,
					who: '1',
					steps: '1500',
					tokens: '120',
					cost: '10000000000000000000000.0000 EUR',
					time: '1 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: '\u0422\u0435\u0441\u044257',
					status: 'running',
					level: 1,
					started_at: 5,
					finished_at: '',
					title: ['x'],
					actor: 2.5,
					agent: '0',
					project: '<b>x</b>',
					error: ['x'],
					steps: 0,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: { a: 1 },
					cost_usd: false,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/%D0%A2%D0%B5%D1%81%D1%8257',
					kind: '',
					level: true,
					who: '0',
					steps: '0',
					tokens: '120',
					cost: null,
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: 0,
					kind: 'gateway_test',
					status: 'error',
					level: true,
					started_at: null,
					finished_at: 5,
					title: 1,
					actor: {},
					agent: { a: 1 },
					project: '12',
					doc_id: '<b>x</b>',
					error: 7,
					steps: 2.5,
					input_tokens: 3,
					output_tokens: 1500,
					duration_ms: false,
					cost_usd: true,
					currency: false
				},
				{
					href: '/activity/runs/0',
					started: '',
					kind: 'Gateway test',
					level: true,
					title: '1',
					steps: '2.5',
					tokens: '1503',
					cost: '1.0000 USD',
					time: 'False ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: [],
					kind: 'editor_assist',
					status: {},
					level: [],
					started_at: '',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 0,
					actor: 1,
					agent: [],
					doc_id: false,
					error: 7,
					steps: 1,
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: {},
					cost_usd: [],
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: "Editor's assistant",
					level: false,
					who: '1',
					steps: '1',
					tokens: '3',
					cost: null,
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					status: 'problems',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '86<b>x</b>a/b?c=d&e#f',
					actor: '',
					agent: ['x'],
					project: { a: 1 },
					doc_id: [],
					steps: '',
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: ['x'],
					cost_usd: 5e-5,
					currency: false
				},
				{
					href: '/activity/runs/job_1',
					started: '2026-12-14 10:00:00',
					kind: '',
					level: true,
					title: '86<b>x</b>a/b?c=d&e#f',
					steps: '',
					tokens: '0',
					cost: '0.0001 USD',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: true,
					status: 'error',
					level: '',
					started_at: null,
					finished_at: 'short',
					title: "it's\u00e9t\u00e9<b>x</b>wordword sp 67",
					actor: 0,
					agent: '',
					project: { a: 1 },
					doc_id: 0,
					error: '12',
					steps: { a: 1 },
					input_tokens: 2.5,
					output_tokens: '12',
					duration_ms: 1500,
					cost_usd: 2.5,
					currency: 'USD'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '',
					kind: 'True',
					level: false,
					title: "it's\u00e9t\u00e9<b>x</b>wordword sp 67",
					who: '',
					cost: '2.5000 USD',
					time: '1500 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'gateway_test',
					status: '12',
					level: true,
					finished_at: null,
					title: { a: 1 },
					actor: 7,
					agent: "it's sp ",
					project: { a: 1 },
					doc_id: {},
					error: '',
					steps: 2.5,
					input_tokens: [],
					output_tokens: [],
					duration_ms: 120,
					currency: ['x']
				},
				{
					href: '/activity/runs/job_1',
					started: '',
					kind: 'Gateway test',
					level: true,
					who: "it's sp ",
					steps: '2.5',
					cost: null,
					time: '120 ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'search',
					status: 2.5,
					level: true,
					started_at: '',
					finished_at: 5,
					title: 0,
					actor: '',
					agent: '12',
					project: '12',
					doc_id: ' sp ',
					error: '\u00e9t\u00e929',
					input_tokens: 120,
					output_tokens: 1,
					duration_ms: '',
					cost_usd: 123.456789,
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: 'Search',
					level: true,
					title: '',
					who: '12',
					steps: '',
					tokens: '121',
					cost: '123.4568 USD',
					time: ' ms',
					status: '2.5',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'editor_assist',
					status: 'running',
					level: false,
					finished_at: '',
					title: null,
					actor: ['x'],
					agent: 2.5,
					project: '',
					error: 2.5,
					steps: '12',
					input_tokens: [],
					output_tokens: 1,
					duration_ms: '',
					cost_usd: 7,
					currency: true
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: "Editor's assistant",
					level: false,
					title: '',
					who: '2.5',
					steps: '12',
					cost: '7.0000 True',
					time: ' ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: '%41',
					kind: 'ingest',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '12',
					actor: true,
					agent: '',
					project: ['x'],
					doc_id: "it's",
					error: [],
					steps: 0,
					input_tokens: 120,
					output_tokens: ['x'],
					duration_ms: ['x'],
					cost_usd: 123.456789,
					currency: ['x']
				},
				{
					href: '/activity/runs/%2541',
					started: '2026-12-14 10:00:00',
					kind: 'Ingest',
					level: false,
					title: '12',
					who: 'True',
					steps: '0',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					kind: 'constructor',
					level: "x'y(z)*!",
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					actor: 0,
					agent: "it's",
					project: 1,
					doc_id: 0,
					error: 0,
					steps: '12',
					input_tokens: 120,
					output_tokens: 3,
					duration_ms: 0,
					cost_usd: 2.5e-5,
					currency: 2.5
				},
				{
					href: '/activity/runs/12',
					started: '2026-12-14 10:00:00',
					kind: 'constructor',
					level: true,
					title: '12',
					who: "it's",
					steps: '12',
					tokens: '123',
					cost: '0.0000 2.5',
					time: '0 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					status: '',
					level: 2.5,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 5,
					title: 'worda & ba & ba & b',
					actor: false,
					agent: [],
					project: {},
					doc_id: '',
					error: '',
					steps: 120,
					input_tokens: ['x'],
					duration_ms: '\u00e9t\u00e9a & b',
					cost_usd: 0.00015,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/%2541',
					started: '2026-12-14 10:00:00',
					kind: '',
					level: true,
					title: 'worda & ba & ba & b',
					who: '',
					steps: '120',
					time: '\u00e9t\u00e9a & b ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: ['x'],
					kind: '\ud83d\ude00 sp \u00e9t\u00e9',
					status: '12',
					level: [],
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 'short',
					title: 7,
					actor: [],
					agent: 7,
					project: null,
					error: null,
					steps: 0,
					input_tokens: 0,
					output_tokens: '12',
					duration_ms: 0,
					cost_usd: 123.456789,
					currency: '<b>x</b>'
				},
				{
					started: '2026-12-14 10:00:00',
					kind: '\ud83d\ude00 sp \u00e9t\u00e9',
					level: false,
					title: '7',
					who: '7',
					steps: '0',
					cost: '123.4568 <b>x</b>',
					time: '0 ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: 0,
					kind: 2.5,
					status: 'error',
					level: 0,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: false,
					actor: 1,
					project: " sp x'y(z)*!",
					doc_id: '',
					error: '28',
					steps: 0,
					output_tokens: 120,
					duration_ms: 1500
				},
				{
					href: '/activity/runs/0',
					started: '',
					kind: '2.5',
					level: false,
					title: '0',
					who: '1',
					steps: '0',
					cost: null,
					time: '1500 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'job',
					status: 'running',
					level: 0,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: null,
					title: "x'y(z)*!a/b?c=d&e#f",
					actor: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					agent: '',
					project: { a: 1 },
					doc_id: 'a & b\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					error: '',
					steps: 0,
					input_tokens: 1,
					output_tokens: '<b>x</b>',
					duration_ms: 120,
					cost_usd: 0.0078125,
					currency: {}
				},
				{
					href: '/activity/runs/job_1',
					started: '                   ',
					kind: 'Job',
					level: false,
					title: "x'y(z)*!a/b?c=d&e#f",
					who: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					steps: '0',
					cost: '0.0078 USD',
					time: '120 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: ['x'],
					kind: 'entry_reading',
					status: 'ok',
					level: 1,
					started_at: 5,
					title: "\u0422\u0435\u0441\u0442it's64\ud83d\ude00 sp \ud83d\ude00<b>x</b>x'y(z)*!",
					actor: 'a/b?c=d&e#f',
					agent: [],
					project: {},
					doc_id: null,
					error: true,
					steps: false,
					input_tokens: 120,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: 0.002,
					currency: ''
				},
				{
					kind: 'Reading for entries',
					level: true,
					title: "\u0422\u0435\u0441\u0442it's64\ud83d\ude00 sp \ud83d\ude00<b>x</b>x'y(z)*!",
					who: 'a/b?c=d&e#f',
					steps: 'False',
					tokens: '120',
					cost: '0.0020 USD',
					time: '3 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: '12',
					kind: 'gateway_test',
					level: true,
					started_at: null,
					finished_at: 'short',
					actor: '\u00e9t\u00e9996 sp ',
					agent: false,
					project: false,
					doc_id: 7,
					error: false,
					steps: 0,
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: '12',
					currency: 'EUR'
				},
				{
					href: '/activity/runs/12',
					started: '',
					kind: 'Gateway test',
					level: true,
					title: '12',
					who: '\u00e9t\u00e9996 sp ',
					steps: '0',
					tokens: '1500',
					time: '3 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a b',
					level: 2.5,
					started_at: null,
					finished_at: 5,
					title: ['x'],
					actor: 1,
					agent: 2.5,
					project: '12',
					doc_id: 0,
					error: 'a/b?c=d&e#f',
					steps: 3,
					input_tokens: 0,
					output_tokens: true,
					duration_ms: null,
					cost_usd: "\u00e9t\u00e9it's",
					currency: 'USD'
				},
				{
					href: '/activity/runs/a%20b',
					started: '',
					kind: '',
					level: true,
					who: '2.5',
					steps: '3',
					tokens: '1',
					time: 'None ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 7,
					kind: 'search',
					status: false,
					level: { a: 1 },
					started_at: 5,
					finished_at: null,
					title: "x'y(z)*!a/b?c=d&e#f",
					actor: { a: 1 },
					agent: {},
					project: true,
					doc_id: 0,
					error: true,
					input_tokens: [],
					duration_ms: 2.5,
					cost_usd: { a: 1 },
					currency: 'USD'
				},
				{
					href: '/activity/runs/7',
					kind: 'Search',
					level: true,
					title: "x'y(z)*!a/b?c=d&e#f",
					steps: '',
					time: '2.5 ms',
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: '',
					kind: 'agent_tool',
					level: 7,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: 'word\ud83d\ude00\u00e9t\u00e9<b>x</b>\u00e9t\u00e919',
					actor: 2.5,
					agent: 2.5,
					project: '12',
					error: ['x'],
					steps: 120,
					input_tokens: { a: 1 },
					output_tokens: 0,
					duration_ms: 1500,
					cost_usd: 2.5e-5,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14',
					kind: "AI agent's tool call",
					level: true,
					title: 'word\ud83d\ude00\u00e9t\u00e9<b>x</b>\u00e9t\u00e919',
					who: '2.5',
					steps: '120',
					time: '1500 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'agent_tool',
					status: 'error',
					level: 7,
					title: false,
					actor: "it's\u0422\u0435\u0441\u0442",
					agent: '12',
					project: '\u0422\u0435\u0441\u0442a & b',
					doc_id: ['x'],
					error: 'word',
					steps: 0,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: 2.5e-5,
					currency: false
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '',
					kind: "AI agent's tool call",
					level: true,
					title: 'a/b?c=d&e#f',
					who: '12',
					steps: '0',
					tokens: '120',
					cost: '0.0000 USD',
					time: '3 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'gateway_test',
					status: 'running',
					level: true,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: { a: 1 },
					actor: ['x'],
					agent: "x'y(z)*!",
					project: '12',
					doc_id: false,
					steps: 3,
					output_tokens: 0,
					cost_usd: 'worda/b?c=d&e#f',
					currency: 0
				},
				{
					href: '/activity/runs/job_1',
					started: '2026-12-14',
					kind: 'Gateway test',
					level: true,
					who: "x'y(z)*!",
					steps: '3',
					time: ' ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'reading_test',
					status: 0,
					level: null,
					started_at: null,
					finished_at: 5,
					title: 1,
					actor: false,
					agent: {},
					project: true,
					input_tokens: { a: 1 },
					output_tokens: {},
					cost_usd: 7,
					currency: {}
				},
				{
					href: '/activity/runs/job_1',
					started: '',
					kind: 'Test reading',
					level: false,
					title: '1',
					who: '',
					steps: '',
					cost: '7.0000 USD',
					time: ' ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					id: { a: 1 },
					kind: 'agent_tool',
					status: null,
					level: null,
					started_at: '',
					finished_at: '',
					title: {},
					actor: "x'y(z)*!",
					agent: 2.5,
					project: '\u00e9t\u00e9word',
					doc_id: ['x'],
					error: 2.5,
					steps: 0,
					input_tokens: ['x'],
					output_tokens: 1,
					duration_ms: 7,
					cost_usd: 7,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/a=1',
					started: '',
					kind: "AI agent's tool call",
					level: false,
					who: '2.5',
					steps: '0',
					time: '7 ms',
					status: 'None',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					kind: 'constructor',
					status: 'ok',
					started_at: 5,
					finished_at: 5,
					title: 0,
					agent: '12',
					doc_id: 2.5,
					steps: 7,
					output_tokens: 120,
					duration_ms: false,
					cost_usd: 5e-5,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/12',
					kind: 'constructor',
					level: false,
					title: '12',
					who: '12',
					steps: '7',
					cost: '0.0001 EUR',
					time: 'False ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'search',
					status: true,
					level: null,
					started_at: '2026-12-14',
					finished_at: null,
					title: false,
					actor: 'a/b?c=d&e#f',
					agent: '12',
					project: true,
					doc_id: ['x'],
					error: { a: 1 },
					steps: {},
					input_tokens: '\ud83d\ude00 sp a/b?c=d&e#f',
					output_tokens: false,
					duration_ms: 120,
					cost_usd: false,
					currency: 'USD'
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14',
					kind: 'Search',
					level: false,
					title: "x'y(z)*!",
					who: '12',
					cost: null,
					time: '120 ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: '',
					status: 2.5,
					level: 7,
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:02+00:00',
					actor: false,
					agent: 1,
					project: '\u0422\u0435\u0441\u0442',
					doc_id: 7,
					error: ['x'],
					steps: 7,
					input_tokens: true,
					duration_ms: 0,
					cost_usd: '12',
					currency: 'EUR'
				},
				{
					href: '/activity/runs/%2541',
					started: '2026-12-14',
					kind: '',
					level: true,
					title: '%41',
					who: '1',
					steps: '7',
					time: '0 ms',
					status: '2.5',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: '12',
					status: 'ok',
					level: false,
					started_at: null,
					finished_at: null,
					title: false,
					actor: "it's",
					project: {},
					doc_id: 2.5,
					error: '12',
					steps: 3,
					input_tokens: 7,
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: 2.5e-5,
					currency: 7
				},
				{
					href: '/activity/runs/job_1',
					started: '',
					kind: '12',
					level: false,
					title: 'job_1',
					who: "it's",
					steps: '3',
					tokens: '10',
					cost: '0.0000 7',
					time: '120 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					kind: 'zz_new',
					status: 'problems',
					level: false,
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 2.5,
					actor: 1,
					agent: ' sp \u0422\u0435\u0441\u0442',
					project: [],
					doc_id: '\u00e9t\u00e9a & b',
					error: "x'y(z)*!x'y(z)*!",
					input_tokens: "it's\u00e9t\u00e9",
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: [],
					currency: []
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: 'zz_new',
					level: false,
					title: '2.5',
					who: ' sp \u0422\u0435\u0441\u0442',
					steps: '',
					cost: null,
					time: '120 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a b',
					kind: 'ingest',
					status: {},
					started_at: '2026-12-14T10:00:00Z',
					finished_at: null,
					title: '12',
					actor: 'a/b?c=d&e#f',
					project: 1,
					doc_id: 1,
					error: {},
					steps: 0,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 0,
					cost_usd: ['x'],
					currency: 'EUR'
				},
				{
					href: '/activity/runs/a%20b',
					started: '2026-12-14 10:00:00',
					kind: 'Ingest',
					level: false,
					title: '12',
					who: 'a/b?c=d&e#f',
					steps: '0',
					tokens: '120',
					time: '0 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					status: {},
					level: false,
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: false,
					agent: null,
					project: 1,
					doc_id: 0,
					error: true,
					steps: 1,
					input_tokens: 1500,
					output_tokens: 3,
					duration_ms: '12',
					cost_usd: 0.002,
					currency: 'USD'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					kind: '',
					level: false,
					title: 'a/b?c=d&e#f',
					who: '',
					steps: '1',
					tokens: '1503',
					cost: '0.0020 USD',
					time: '12 ms',
					tone: 'bad'
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = activity.rowOf(given);
			for (const [key, value] of Object.entries(parts))
				expect(
					key.endsWith('?')
						? (made as any)[key.slice(0, -1)] !== null
						: key.split('.').reduce((o: any, k) => o[k], made),
					`${key} of ${JSON.stringify(given)}`
				).toEqual(value);
		}
	});
	it('draws a run\u2019s facts as run.html did', () => {
		const cases: [unknown, Record<string, unknown>][] = [
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'search',
					status: 1,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: "x'y(z)*!\u00e9t\u00e9it'sword82\u0422\u0435\u0441\u0442",
					actor: true,
					agent: 0,
					project: {},
					doc_id: '1word',
					error: 'word',
					steps: 3,
					input_tokens: 1500,
					output_tokens: 1,
					duration_ms: 2.5,
					cost_usd: 0.00015,
					currency: 7
				},
				{
					title: "x'y(z)*!\u00e9t\u00e9it'sword82\u0422\u0435\u0441\u0442",
					status: '1',
					tone: 'bad',
					kind: 'Search',
					level: false,
					id: 'a/b?c=d&e#f',
					started: '                   , done 10:00:02',
					steps: '3',
					tokens: 'in 1500 \u00b7 out 1',
					cost: '0.000150 7',
					time: '2.5 ms',
					actor: 'True',
					agent: null,
					project: null,
					doc: '1word',
					error: 'word'
				}
			],
			[
				{
					id: [],
					kind: '__proto__',
					level: false,
					started_at: 5,
					finished_at: '',
					title: '',
					agent: '',
					project: "it'sa & b",
					doc_id: 1,
					input_tokens: true,
					output_tokens: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					duration_ms: {},
					cost_usd: 0.0078125
				},
				{
					status: '',
					tone: 'bad',
					kind: '__proto__',
					level: false,
					steps: '',
					tokens: 'in True \u00b7 out \u0422\u0435\u0441\u0442a/b?c=d&e#f',
					cost: '0.007812 USD',
					actor: null,
					agent: null,
					project: "it'sa & b",
					doc: '1',
					error: null
				}
			],
			[
				{
					id: '%41',
					kind: 2.5,
					status: { a: 1 },
					level: '',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					title: {},
					actor: true,
					agent: "it's",
					project: false,
					doc_id: false,
					error: 'word',
					steps: ['x'],
					input_tokens: {},
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: 7
				},
				{
					title: '%41',
					tone: 'bad',
					kind: '2.5',
					level: false,
					id: '%41',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					cost: '7.000000 USD',
					time: '3 ms',
					actor: 'True',
					agent: "it's",
					project: null,
					doc: null,
					error: 'word'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'constructor',
					status: null,
					level: 0,
					started_at: '2026-12-14',
					finished_at: 5,
					title: {},
					actor: 'a/b?c=d&e#f',
					agent: '<b>x</b>',
					project: '\u0422\u0435\u0441\u0442a & b\ud83d\ude00',
					doc_id: [],
					error: true,
					steps: ['x'],
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: 1e22,
					currency: false
				},
				{
					title: 'job_1',
					status: 'None',
					tone: 'bad',
					kind: 'constructor',
					level: false,
					id: 'job_1',
					tokens: 'in 1500 \u00b7 out 0',
					cost: '10000000000000000000000.000000 USD',
					time: '120 ms',
					actor: 'a/b?c=d&e#f',
					agent: '<b>x</b>',
					project: '\u0422\u0435\u0441\u0442a & b\ud83d\ude00',
					doc: null,
					error: 'True'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'ingest',
					status: true,
					level: false,
					started_at: null,
					finished_at: 'short',
					title: {},
					actor: 0,
					agent: 1,
					project: true,
					doc_id: ['x'],
					error: 0,
					steps: 3,
					input_tokens: [],
					output_tokens: 3,
					duration_ms: 3,
					cost_usd: 1e-7,
					currency: 'USD'
				},
				{
					title: "x'y(z)*!",
					status: 'True',
					tone: 'bad',
					kind: 'Ingest',
					level: false,
					id: "x'y(z)*!",
					started: ', done ',
					steps: '3',
					cost: '0.000000 USD',
					time: '3 ms',
					actor: null,
					agent: '1',
					project: 'True',
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'agent_tool',
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: false,
					actor: 2.5,
					agent: true,
					doc_id: true,
					error: { a: 1 },
					steps: [],
					input_tokens: 2.5,
					output_tokens: {},
					duration_ms: ['x'],
					cost_usd: 1e22,
					currency: 2.5
				},
				{
					title: "x'y(z)*!",
					status: '',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: false,
					id: "x'y(z)*!",
					started: '2026-12-14, done 10:00:0\ud83d\ude00',
					cost: '10000000000000000000000.000000 2.5',
					actor: '2.5',
					agent: 'True',
					project: null,
					doc: 'True'
				}
			],
			[
				{
					id: '%41',
					kind: [],
					status: false,
					level: 7,
					finished_at: '',
					title: [],
					project: 7,
					doc_id: true,
					error: ['x'],
					steps: null,
					input_tokens: '12',
					output_tokens: 7,
					duration_ms: [],
					cost_usd: 0.00015,
					currency: 'USD'
				},
				{
					title: '%41',
					status: 'False',
					tone: 'bad',
					level: true,
					id: '%41',
					started: '',
					steps: 'None',
					tokens: 'in 12 \u00b7 out 7',
					cost: '0.000150 USD',
					actor: null,
					agent: null,
					project: '7',
					doc: 'True'
				}
			],
			[
				{
					kind: 'gateway_test',
					status: ['x'],
					level: true,
					started_at: null,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: ['x'],
					actor: '\ud83d\ude00word',
					project: false,
					doc_id: null,
					error: {},
					input_tokens: true,
					output_tokens: [],
					duration_ms: null,
					currency: 'USD'
				},
				{
					tone: 'bad',
					kind: 'Gateway test',
					level: true,
					id: '',
					started: ', done 10:00:02',
					steps: '',
					cost: 'none recorded',
					time: 'None ms',
					actor: '\ud83d\ude00word',
					agent: null,
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'job',
					status: 'error',
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					title: false,
					agent: 7,
					project: 7,
					doc_id: '12',
					error: { a: 1 },
					steps: true,
					input_tokens: false,
					output_tokens: 3,
					duration_ms: { a: 1 },
					cost_usd: 0.03125,
					currency: true
				},
				{
					title: "x'y(z)*!",
					status: 'error',
					tone: 'bad',
					kind: 'Job',
					level: true,
					id: "x'y(z)*!",
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					steps: 'True',
					tokens: 'in False \u00b7 out 3',
					cost: '0.031250 True',
					actor: null,
					agent: '7',
					project: '7',
					doc: '12'
				}
			],
			[
				{
					id: 'a b',
					kind: 'agent_tool',
					status: 'running',
					level: 0,
					started_at: '2026-12-14',
					finished_at: 5,
					title: [],
					actor: null,
					agent: 0,
					project: ' sp \u00e9t\u00e9\ud83d\ude00',
					error: 2.5,
					steps: {},
					input_tokens: {},
					output_tokens: 1500,
					duration_ms: 0,
					cost_usd: 1e-7
				},
				{
					title: 'a b',
					status: 'running',
					tone: 'warn',
					kind: "AI agent's tool call",
					level: false,
					id: 'a b',
					cost: '0.000000 USD',
					time: '0 ms',
					actor: null,
					agent: null,
					project: ' sp \u00e9t\u00e9\ud83d\ude00',
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: '12',
					kind: 2.5,
					status: 'error',
					level: ' sp ',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 7,
					actor: 7,
					agent: 1,
					project: 'a/b?c=d&e#f',
					doc_id: '1888 sp \u00e9t\u00e9',
					error: [],
					steps: '\u0422\u0435\u0441\u0442\ud83d\ude00a & b',
					input_tokens: null,
					output_tokens: 'a/b?c=d&e#f',
					duration_ms: 0,
					cost_usd: 1e-7,
					currency: {}
				},
				{
					title: '7',
					status: 'error',
					tone: 'bad',
					kind: '2.5',
					level: true,
					id: '12',
					started: ', done 10:00:0\ud83d\ude00',
					steps: '\u0422\u0435\u0441\u0442\ud83d\ude00a & b',
					tokens: 'in None \u00b7 out a/b?c=d&e#f',
					cost: '0.000000 USD',
					time: '0 ms',
					actor: '7',
					agent: '1',
					project: 'a/b?c=d&e#f',
					doc: '1888 sp \u00e9t\u00e9',
					error: null
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'agent_tool',
					status: ['x'],
					level: ['x'],
					started_at: 5,
					finished_at: null,
					title: '\u00e9t\u00e9a & b',
					actor: [],
					agent: true,
					project: { a: 1 },
					doc_id: '\u0422\u0435\u0441\u0442',
					error: ['x'],
					steps: '',
					input_tokens: 0,
					output_tokens: false,
					duration_ms: 0,
					cost_usd: 1e-7,
					currency: 7
				},
				{
					title: '\u00e9t\u00e9a & b',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: true,
					id: 'a/b?c=d&e#f',
					steps: '',
					tokens: 'in 0 \u00b7 out False',
					cost: '0.000000 7',
					time: '0 ms',
					actor: null,
					agent: 'True',
					doc: '\u0422\u0435\u0441\u0442'
				}
			],
			[
				{
					kind: 'reading_test',
					status: 'ok',
					level: [],
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '12',
					actor: 1,
					agent: [],
					project: {},
					doc_id: '12',
					error: 2.5,
					steps: 1500,
					input_tokens: ['x'],
					output_tokens: ['x'],
					duration_ms: 1500,
					currency: 'EUR'
				},
				{
					title: '12',
					status: 'ok',
					tone: 'good',
					kind: 'Test reading',
					level: false,
					id: '',
					started: '2026-12-14 10:00:07, done 10:00:02',
					steps: '1500',
					cost: 'none recorded',
					time: '1500 ms',
					actor: '1',
					agent: null,
					project: null,
					doc: '12',
					error: '2.5'
				}
			],
			[
				{
					id: 7,
					kind: 7,
					level: true,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 2.5,
					actor: ['x'],
					agent: '12',
					project: false,
					doc_id: '',
					error: 7,
					input_tokens: null,
					output_tokens: 120,
					duration_ms: 0,
					cost_usd: 0.002,
					currency: 'EUR'
				},
				{
					title: '2.5',
					status: '',
					tone: 'bad',
					kind: '7',
					level: true,
					id: '7',
					started: ', done 10:00:02',
					steps: '',
					tokens: 'in None \u00b7 out 120',
					cost: '0.002000 EUR',
					time: '0 ms',
					agent: '12',
					project: null,
					doc: null,
					error: '7'
				}
			],
			[
				{
					id: 'a b',
					kind: ['x'],
					level: true,
					started_at: null,
					title: 2.5,
					actor: false,
					agent: ['x'],
					project: true,
					doc_id: [],
					error: 2.5,
					steps: ['x'],
					input_tokens: 3,
					output_tokens: 1,
					duration_ms: { a: 1 },
					cost_usd: true,
					currency: {}
				},
				{
					title: '2.5',
					status: '',
					tone: 'bad',
					level: true,
					id: 'a b',
					started: '',
					tokens: 'in 3 \u00b7 out 1',
					cost: '1.000000 USD',
					actor: null,
					project: 'True',
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: 1,
					kind: { a: 1 },
					status: 2.5,
					level: 2.5,
					finished_at: 5,
					title: 1,
					actor: 1,
					agent: 'a & b',
					project: false,
					doc_id: '12',
					error: 'a/b?c=d&e#f',
					steps: 1500,
					input_tokens: { a: 1 },
					output_tokens: null,
					duration_ms: 120,
					cost_usd: true,
					currency: { a: 1 }
				},
				{
					title: '1',
					status: '2.5',
					tone: 'bad',
					level: true,
					id: '1',
					steps: '1500',
					time: '120 ms',
					actor: '1',
					agent: 'a & b',
					project: null,
					doc: '12',
					error: 'a/b?c=d&e#f'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					status: 'ok',
					level: { a: 1 },
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: null,
					title: 2.5,
					actor: true,
					agent: null,
					project: 1,
					doc_id: '\u0422\u0435\u0441\u0442',
					error: ['x'],
					steps: '12',
					input_tokens: 1500,
					output_tokens: '',
					duration_ms: false,
					cost_usd: 0,
					currency: true
				},
				{
					title: '2.5',
					status: 'ok',
					tone: 'good',
					kind: '',
					level: true,
					id: 'a/b?c=d&e#f',
					started: '                   ',
					steps: '12',
					tokens: 'in 1500 \u00b7 out ',
					cost: 'none recorded',
					time: 'False ms',
					actor: 'True',
					agent: null,
					project: '1',
					doc: '\u0422\u0435\u0441\u0442'
				}
			],
			[
				{
					id: ['x'],
					kind: 'zz_new',
					status: 2.5,
					level: true,
					finished_at: '',
					title: "a/b?c=d&e#fit's\u00e9t\u00e9<b>x</b>",
					actor: '\u0422\u0435\u0441\u0442',
					agent: '\u00e9t\u00e9',
					project: '12',
					doc_id: 7,
					error: 2.5,
					steps: 120,
					input_tokens: 1500,
					output_tokens: 1500,
					duration_ms: '',
					cost_usd: true,
					currency: ['x']
				},
				{
					title: "a/b?c=d&e#fit's\u00e9t\u00e9<b>x</b>",
					status: '2.5',
					tone: 'bad',
					kind: 'zz_new',
					level: true,
					started: '',
					steps: '120',
					tokens: 'in 1500 \u00b7 out 1500',
					time: ' ms',
					actor: '\u0422\u0435\u0441\u0442',
					agent: '\u00e9t\u00e9',
					project: '12',
					doc: '7',
					error: '2.5'
				}
			],
			[
				{
					id: 0,
					kind: 'zz_new',
					status: {},
					level: true,
					started_at: '2026-12-14',
					finished_at: '',
					title: false,
					actor: 0,
					agent: "49it's",
					project: 1,
					doc_id: '',
					error: false,
					steps: 120,
					input_tokens: 0,
					output_tokens: { a: 1 },
					duration_ms: true,
					cost_usd: 0.0078125,
					currency: 'USD'
				},
				{
					title: '0',
					tone: 'bad',
					kind: 'zz_new',
					level: true,
					id: '0',
					started: '2026-12-14',
					steps: '120',
					cost: '0.007812 USD',
					time: 'True ms',
					actor: null,
					agent: "49it's",
					project: '1',
					doc: null,
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: {},
					status: 'ok',
					level: '',
					started_at: '2026-12-14',
					finished_at: '',
					title: '<b>x</b>',
					actor: "x'y(z)*!word",
					agent: ' sp ',
					project: ['x'],
					doc_id: {},
					error: 2.5,
					steps: 2.5,
					input_tokens: 120,
					output_tokens: 1,
					duration_ms: 1,
					cost_usd: 2.5,
					currency: 'USD'
				},
				{
					title: '<b>x</b>',
					status: 'ok',
					tone: 'good',
					level: false,
					id: "x'y(z)*!",
					started: '2026-12-14',
					steps: '2.5',
					tokens: 'in 120 \u00b7 out 1',
					cost: '2.500000 USD',
					time: '1 ms',
					actor: "x'y(z)*!word",
					agent: ' sp ',
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: 'a b',
					kind: '__proto__',
					status: 'problems',
					level: 2.5,
					started_at: 5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: [],
					actor: 1,
					agent: 2.5,
					project: '<b>x</b>63',
					doc_id: '12',
					error: ['x'],
					steps: 120,
					input_tokens: 0,
					duration_ms: { a: 1 },
					cost_usd: true,
					currency: 'EUR'
				},
				{
					title: 'a b',
					status: 'problems',
					tone: 'bad',
					kind: '__proto__',
					level: true,
					id: 'a b',
					steps: '120',
					tokens: 'in 0 \u00b7 out ',
					cost: '1.000000 EUR',
					actor: '1',
					agent: '2.5',
					project: '<b>x</b>63',
					doc: '12'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'zz_new',
					status: 'running',
					level: {},
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:02+00:00',
					actor: '\ud83d\ude0071',
					agent: ['x'],
					project: 2.5,
					doc_id: 1,
					error: '<b>x</b>',
					steps: 3,
					input_tokens: true,
					output_tokens: [],
					duration_ms: 1500,
					cost_usd: 1e-7,
					currency: ''
				},
				{
					title: 'a/b?c=d&e#f',
					status: 'running',
					tone: 'warn',
					kind: 'zz_new',
					level: false,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14 10:00:07, done 10:00:02',
					steps: '3',
					cost: '0.000000 USD',
					time: '1500 ms',
					actor: '\ud83d\ude0071',
					project: '2.5',
					doc: '1',
					error: '<b>x</b>'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'agent_tool',
					status: {},
					level: '<b>x</b>',
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: null,
					title: 0,
					actor: '12',
					agent: 1,
					project: '12',
					doc_id: '12',
					error: "80a & bit's",
					steps: 3,
					input_tokens: 7,
					output_tokens: 0,
					duration_ms: 7,
					cost_usd: '',
					currency: null
				},
				{
					title: 'a/b?c=d&e#f',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: true,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14 10:00:07',
					steps: '3',
					tokens: 'in 7 \u00b7 out 0',
					cost: 'none recorded',
					time: '7 ms',
					actor: '12',
					agent: '1',
					project: '12',
					doc: '12',
					error: "80a & bit's"
				}
			],
			[
				{
					id: 'job_1',
					kind: '__proto__',
					level: 2.5,
					started_at: 5,
					finished_at: 'short',
					title: true,
					actor: 2.5,
					agent: false,
					project: 2.5,
					doc_id: ['x'],
					steps: 1500,
					input_tokens: '12',
					output_tokens: '12',
					duration_ms: 7,
					cost_usd: null,
					currency: 'EUR'
				},
				{
					title: 'True',
					status: '',
					tone: 'bad',
					kind: '__proto__',
					level: true,
					id: 'job_1',
					steps: '1500',
					tokens: 'in 12 \u00b7 out 12',
					cost: 'none recorded',
					time: '7 ms',
					actor: '2.5',
					agent: null,
					project: '2.5',
					error: null
				}
			],
			[
				{
					id: null,
					kind: 'ingest',
					status: 'error',
					level: true,
					started_at: '2026-12-14',
					finished_at: null,
					title: [],
					actor: true,
					agent: 0,
					project: ['x'],
					input_tokens: [],
					output_tokens: ['x'],
					cost_usd: 0.0078125
				},
				{
					title: 'None',
					status: 'error',
					tone: 'bad',
					kind: 'Ingest',
					level: true,
					id: 'None',
					started: '2026-12-14',
					steps: '',
					cost: '0.007812 USD',
					time: ' ms',
					actor: 'True',
					agent: null,
					doc: null,
					error: null
				}
			],
			[
				{
					kind: 'gateway_test',
					status: { a: 1 },
					level: 1,
					started_at: 5,
					finished_at: 5,
					title: { a: 1 },
					actor: true,
					agent: null,
					project: '<b>x</b>',
					doc_id: 7,
					error: 'a & b',
					steps: 0,
					input_tokens: 1500,
					output_tokens: '31<b>x</b>',
					duration_ms: 1500,
					cost_usd: 0.0078125,
					currency: 0
				},
				{
					tone: 'bad',
					kind: 'Gateway test',
					level: true,
					id: '',
					steps: '0',
					tokens: 'in 1500 \u00b7 out 31<b>x</b>',
					cost: '0.007812 USD',
					time: '1500 ms',
					actor: 'True',
					agent: null,
					project: '<b>x</b>',
					doc: '7',
					error: 'a & b'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'ingest',
					status: 'ok',
					level: '',
					finished_at: 'short',
					title: [],
					actor: '12',
					agent: false,
					project: ['x'],
					doc_id: '12',
					error: {},
					steps: 120,
					input_tokens: '12',
					output_tokens: [],
					duration_ms: 120,
					cost_usd: 0.03125,
					currency: true
				},
				{
					title: '\ud83d\ude00',
					status: 'ok',
					tone: 'good',
					kind: 'Ingest',
					level: false,
					id: '\ud83d\ude00',
					started: ', done ',
					steps: '120',
					cost: '0.031250 True',
					time: '120 ms',
					actor: '12',
					agent: null,
					doc: '12',
					error: null
				}
			],
			[
				{
					id: 7,
					status: '',
					level: false,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: false,
					actor: ['x'],
					agent: '',
					project: false,
					doc_id: "\ud83d\ude00x'y(z)*!",
					error: [],
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: 0.0078125,
					currency: []
				},
				{
					title: '7',
					status: '',
					tone: 'bad',
					kind: '',
					level: false,
					id: '7',
					started: ', done 10:00:0\ud83d\ude00',
					steps: '',
					tokens: 'in 1500 \u00b7 out 0',
					cost: '0.007812 USD',
					time: '120 ms',
					agent: null,
					project: null,
					doc: "\ud83d\ude00x'y(z)*!",
					error: null
				}
			],
			[
				{
					kind: 'gateway_test',
					status: null,
					level: null,
					started_at: '2026-12-14',
					finished_at: '',
					title: "it's43it's",
					actor: '',
					agent: true,
					project: 0,
					doc_id: 'a/b?c=d&e#f',
					error: 0,
					steps: 1500,
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: '60a & b',
					cost_usd: 0.03125,
					currency: 0
				},
				{
					title: "it's43it's",
					status: 'None',
					tone: 'bad',
					kind: 'Gateway test',
					level: false,
					id: '',
					started: '2026-12-14',
					steps: '1500',
					tokens: 'in 0 \u00b7 out 3',
					cost: '0.031250 USD',
					time: '60a & b ms',
					actor: null,
					agent: 'True',
					project: null,
					doc: 'a/b?c=d&e#f',
					error: null
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: '12',
					status: null,
					level: 7,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 5,
					title: null,
					actor: '',
					project: 'a & b',
					error: {},
					steps: "78\ud83d\ude00\ud83d\ude00x'y(z)*!",
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: {},
					cost_usd: '',
					currency: 1
				},
				{
					title: '\ud83d\ude00',
					status: 'None',
					tone: 'bad',
					kind: '12',
					level: true,
					id: '\ud83d\ude00',
					steps: "78\ud83d\ude00\ud83d\ude00x'y(z)*!",
					tokens: 'in 3 \u00b7 out 0',
					cost: 'none recorded',
					actor: null,
					agent: null,
					project: 'a & b',
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'job_1',
					status: 'ok',
					level: null,
					started_at: 5,
					finished_at: 'short',
					title: null,
					actor: '12',
					agent: "x'y(z)*!",
					project: { a: 1 },
					doc_id: { a: 1 },
					steps: ' sp ',
					input_tokens: {},
					output_tokens: 1500,
					duration_ms: 1500,
					cost_usd: {},
					currency: 'USD'
				},
				{
					title: 'job_1',
					status: 'ok',
					tone: 'good',
					kind: '',
					level: false,
					id: 'job_1',
					steps: ' sp ',
					cost: 'none recorded',
					time: '1500 ms',
					actor: '12',
					agent: "x'y(z)*!",
					error: null
				}
			],
			[
				{
					id: '12',
					kind: 2.5,
					status: 'ok',
					level: 7,
					started_at: null,
					finished_at: 5,
					actor: '\u0422\u0435\u0441\u0442',
					agent: '',
					project: "x'y(z)*!",
					error: '\ud83d\ude00\u00e9t\u00e9',
					steps: 3,
					output_tokens: false,
					duration_ms: '12',
					cost_usd: ['x'],
					currency: 7
				},
				{
					title: '12',
					status: 'ok',
					tone: 'good',
					kind: '2.5',
					level: true,
					id: '12',
					steps: '3',
					tokens: 'in  \u00b7 out False',
					time: '12 ms',
					actor: '\u0422\u0435\u0441\u0442',
					agent: null,
					project: "x'y(z)*!",
					doc: null,
					error: '\ud83d\ude00\u00e9t\u00e9'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					level: 0,
					started_at: '2026-12-14',
					finished_at: 5,
					title: ['x'],
					actor: true,
					agent: 'word',
					project: { a: 1 },
					doc_id: '12',
					error: 7,
					steps: 1500,
					input_tokens: 120,
					duration_ms: 1,
					cost_usd: 0.0078125,
					currency: "wordit's"
				},
				{
					status: '',
					tone: 'bad',
					kind: '',
					level: false,
					id: 'a/b?c=d&e#f',
					steps: '1500',
					tokens: 'in 120 \u00b7 out ',
					cost: "0.007812 wordit's",
					time: '1 ms',
					actor: 'True',
					agent: 'word',
					doc: '12',
					error: '7'
				}
			],
			[
				{
					id: '%41',
					kind: 'search',
					status: 'error',
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 5,
					title: ['x'],
					actor: '<b>x</b>',
					project: '',
					doc_id: 2.5,
					error: ['x'],
					steps: { a: 1 },
					input_tokens: ['x'],
					output_tokens: 1500,
					duration_ms: null,
					cost_usd: 0.03125,
					currency: 7
				},
				{
					status: 'error',
					tone: 'bad',
					kind: 'Search',
					level: false,
					id: '%41',
					cost: '0.031250 7',
					time: 'None ms',
					actor: '<b>x</b>',
					agent: null,
					project: null,
					doc: '2.5'
				}
			],
			[
				{
					id: 'a b',
					kind: 'reading_test',
					status: '12',
					level: 0,
					started_at: '',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: {},
					actor: ['x'],
					agent: false,
					project: [],
					doc_id: 1,
					error: ['x'],
					steps: null,
					input_tokens: 1,
					output_tokens: 1500,
					duration_ms: [],
					cost_usd: 0.0078125,
					currency: 'EUR'
				},
				{
					title: 'a b',
					status: '12',
					tone: 'bad',
					kind: 'Test reading',
					level: false,
					id: 'a b',
					started: ', done 10:00:0\ud83d\ude00',
					steps: 'None',
					tokens: 'in 1 \u00b7 out 1500',
					cost: '0.007812 EUR',
					agent: null,
					project: null,
					doc: '1'
				}
			],
			[
				{
					kind: 'search',
					status: 0,
					level: ['x'],
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					actor: '11<b>x</b>',
					agent: '',
					project: [],
					doc_id: 'word<b>x</b>',
					error: {},
					steps: 0,
					input_tokens: 0,
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: true,
					currency: 0
				},
				{
					title: '',
					status: '0',
					tone: 'bad',
					kind: 'Search',
					level: true,
					id: '',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					steps: '0',
					tokens: 'in 0 \u00b7 out 1500',
					cost: '1.000000 USD',
					time: '3 ms',
					actor: '11<b>x</b>',
					agent: null,
					project: null,
					doc: 'word<b>x</b>',
					error: null
				}
			],
			[
				{
					id: {},
					status: 'problems',
					level: 2.5,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '',
					actor: 2.5,
					agent: '12',
					project: true,
					doc_id: '',
					steps: 120,
					input_tokens: {},
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: 0.0078125
				},
				{
					status: 'problems',
					tone: 'bad',
					kind: '',
					level: true,
					started: '2026-12-14 10:00:07',
					steps: '120',
					cost: '0.007812 USD',
					time: '3 ms',
					actor: '2.5',
					agent: '12',
					project: 'True',
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: 'search',
					status: 'ok',
					level: '',
					started_at: '2026-12-14',
					finished_at: null,
					actor: '\ud83d\ude00 sp <b>x</b>',
					agent: { a: 1 },
					project: 7,
					doc_id: 2.5,
					error: '',
					steps: 3,
					input_tokens: true,
					output_tokens: '',
					duration_ms: 1500,
					cost_usd: 123.456789,
					currency: false
				},
				{
					title: 'a b',
					status: 'ok',
					tone: 'good',
					kind: 'Search',
					level: false,
					id: 'a b',
					started: '2026-12-14',
					steps: '3',
					tokens: 'in True \u00b7 out ',
					cost: '123.456789 USD',
					time: '1500 ms',
					actor: '\ud83d\ude00 sp <b>x</b>',
					project: '7',
					doc: '2.5',
					error: null
				}
			],
			[
				{
					status: null,
					level: '\ud83d\ude00\u0422\u0435\u0441\u0442',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 2.5,
					actor: 7,
					agent: '',
					project: '\ud83d\ude00',
					error: 'a & b\u00e9t\u00e9',
					input_tokens: 1,
					output_tokens: 3,
					duration_ms: true,
					cost_usd: 1e22,
					currency: 'EUR'
				},
				{
					title: '2.5',
					status: 'None',
					tone: 'bad',
					kind: '',
					level: true,
					id: '',
					started: ', done 10:00:0\ud83d\ude00',
					steps: '',
					tokens: 'in 1 \u00b7 out 3',
					cost: '10000000000000000000000.000000 EUR',
					time: 'True ms',
					actor: '7',
					agent: null,
					project: '\ud83d\ude00',
					doc: null,
					error: 'a & b\u00e9t\u00e9'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'search',
					status: 'running',
					level: '12',
					started_at: null,
					finished_at: 5,
					title: null,
					actor: "\u00e9t\u00e9it's",
					agent: ['x'],
					project: 'a & b',
					doc_id: "it'sa/b?c=d&e#f",
					error: 'a/b?c=d&e#f',
					steps: '12',
					input_tokens: ['x'],
					output_tokens: 7,
					cost_usd: null,
					currency: 'USD'
				},
				{
					title: 'a/b?c=d&e#f',
					status: 'running',
					tone: 'warn',
					kind: 'Search',
					level: true,
					id: 'a/b?c=d&e#f',
					steps: '12',
					cost: 'none recorded',
					time: ' ms',
					actor: "\u00e9t\u00e9it's",
					project: 'a & b',
					doc: "it'sa/b?c=d&e#f",
					error: 'a/b?c=d&e#f'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: false,
					status: 'problems',
					level: ['x'],
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					title: 7,
					actor: false,
					agent: 2.5,
					project: 1,
					doc_id: { a: 1 },
					error: 7,
					steps: 0,
					input_tokens: 120,
					duration_ms: 0,
					cost_usd: 2.5e-5,
					currency: 'USD'
				},
				{
					title: '7',
					status: 'problems',
					tone: 'bad',
					kind: 'False',
					level: true,
					id: '\ud83d\ude00',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					steps: '0',
					tokens: 'in 120 \u00b7 out ',
					cost: '0.000025 USD',
					time: '0 ms',
					actor: null,
					agent: '2.5',
					project: '1',
					error: '7'
				}
			],
			[
				{
					id: false,
					kind: 'zz_new',
					status: 0,
					level: {},
					started_at: 5,
					finished_at: 'short',
					title: 'a/b?c=d&e#f\u0422\u0435\u0441\u0442',
					actor: '12',
					agent: true,
					doc_id: 2.5,
					error: 1,
					steps: 120,
					input_tokens: [],
					output_tokens: true,
					duration_ms: 3,
					cost_usd: 1e22,
					currency: 2.5
				},
				{
					title: 'a/b?c=d&e#f\u0422\u0435\u0441\u0442',
					status: '0',
					tone: 'bad',
					kind: 'zz_new',
					level: false,
					id: 'False',
					steps: '120',
					cost: '10000000000000000000000.000000 2.5',
					time: '3 ms',
					actor: '12',
					agent: 'True',
					project: null,
					doc: '2.5',
					error: '1'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'ingest',
					status: 0,
					level: false,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: null,
					title: null,
					actor: '12',
					project: { a: 1 },
					doc_id: 7,
					error: false,
					steps: ['x'],
					input_tokens: '12',
					duration_ms: 2.5,
					cost_usd: {},
					currency: '26a/b?c=d&e#f'
				},
				{
					title: 'a/b?c=d&e#f',
					status: '0',
					tone: 'bad',
					kind: 'Ingest',
					level: false,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14 10:00:07',
					tokens: 'in 12 \u00b7 out ',
					cost: 'none recorded',
					time: '2.5 ms',
					actor: '12',
					agent: null,
					doc: '7',
					error: null
				}
			],
			[
				{
					id: 2.5,
					kind: { a: 1 },
					status: 7,
					level: [],
					started_at: '2026-12-14T10:00:07.5+00:00',
					title: '\ud83d\ude00word',
					actor: 0,
					agent: 2.5,
					project: ['x'],
					doc_id: ['x'],
					error: 0,
					steps: '12',
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 1,
					currency: ''
				},
				{
					title: '\ud83d\ude00word',
					status: '7',
					tone: 'bad',
					level: false,
					id: '2.5',
					started: '2026-12-14 10:00:07',
					steps: '12',
					tokens: 'in 0 \u00b7 out 120',
					cost: 'none recorded',
					time: '1 ms',
					actor: null,
					agent: '2.5',
					error: null
				}
			],
			[
				{
					id: '%41',
					kind: '12',
					status: {},
					level: "a & bit's",
					finished_at: 5,
					title: ['x'],
					actor: ['x'],
					agent: "x'y(z)*!",
					project: 2.5,
					doc_id: { a: 1 },
					error: ['x'],
					steps: 7,
					input_tokens: { a: 1 },
					output_tokens: '12',
					duration_ms: 2.5,
					cost_usd: ['x'],
					currency: 1
				},
				{
					tone: 'bad',
					kind: '12',
					level: true,
					id: '%41',
					steps: '7',
					time: '2.5 ms',
					agent: "x'y(z)*!",
					project: '2.5'
				}
			],
			[
				{
					id: '%41',
					kind: {},
					status: 'ok',
					level: true,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '',
					actor: 7,
					agent: { a: 1 },
					project: [],
					doc_id: false,
					error: 0,
					steps: '',
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: "it's",
					cost_usd: 1e-7,
					currency: ['x']
				},
				{
					title: '%41',
					status: 'ok',
					tone: 'good',
					level: true,
					id: '%41',
					started: '                   , done 10:00:0\ud83d\ude00',
					steps: '',
					tokens: 'in 0 \u00b7 out 3',
					time: "it's ms",
					actor: '7',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'job_1',
					status: '12',
					level: null,
					title: [],
					actor: false,
					agent: true,
					project: true,
					doc_id: true,
					error: 0,
					input_tokens: 2.5,
					output_tokens: true,
					duration_ms: { a: 1 },
					currency: '12'
				},
				{
					title: 'job_1',
					status: '12',
					tone: 'bad',
					kind: '',
					level: false,
					id: 'job_1',
					started: '',
					steps: '',
					tokens: 'in 2.5 \u00b7 out True',
					cost: 'none recorded',
					actor: null,
					agent: 'True',
					project: 'True',
					doc: 'True',
					error: null
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'search',
					status: 'error',
					level: '12',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: { a: 1 },
					actor: 7,
					agent: '',
					project: [],
					error: 1,
					steps: true,
					input_tokens: 1,
					output_tokens: '12',
					duration_ms: 3,
					cost_usd: 'word',
					currency: 7
				},
				{
					status: 'error',
					tone: 'bad',
					kind: 'Search',
					level: true,
					id: '\ud83d\ude00',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:02',
					steps: 'True',
					tokens: 'in 1 \u00b7 out 12',
					time: '3 ms',
					actor: '7',
					agent: null,
					project: null,
					doc: null,
					error: '1'
				}
			],
			[
				{
					id: {},
					kind: 'reading_test',
					status: 'running',
					level: true,
					finished_at: 'short',
					title: "it's\ud83d\ude00<b>x</b>worda & bword",
					actor: 0,
					agent: 7,
					project: {},
					doc_id: [],
					error: false,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 120,
					currency: { a: 1 }
				},
				{
					title: "it's\ud83d\ude00<b>x</b>worda & bword",
					status: 'running',
					tone: 'warn',
					kind: 'Test reading',
					level: true,
					started: ', done ',
					steps: '',
					tokens: 'in 0 \u00b7 out 120',
					cost: 'none recorded',
					time: '120 ms',
					actor: null,
					agent: '7',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'gateway_test',
					status: '\u00e9t\u00e9a & b sp ',
					level: { a: 1 },
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: '<b>x</b>',
					actor: {},
					agent: 2.5,
					doc_id: ['x'],
					error: '',
					steps: '12',
					input_tokens: { a: 1 },
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: 123.456789,
					currency: '\u00e9t\u00e9\ud83d\ude00<b>x</b>'
				},
				{
					title: '<b>x</b>',
					status: '\u00e9t\u00e9a & b sp ',
					tone: 'bad',
					kind: 'Gateway test',
					level: true,
					id: 'a/b?c=d&e#f',
					steps: '12',
					cost: '123.456789 \u00e9t\u00e9\ud83d\ude00<b>x</b>',
					time: '120 ms',
					actor: null,
					agent: '2.5',
					project: null,
					error: null
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = activity.factsOf(given);
			for (const [key, value] of Object.entries(parts))
				expect(
					key.endsWith('?')
						? (made as any)[key.slice(0, -1)] !== null
						: key.split('.').reduce((o: any, k) => o[k], made),
					`${key} of ${JSON.stringify(given)}`
				).toEqual(value);
		}
	});
	it('draws a step as run.html did', () => {
		const cases: [unknown, Record<string, unknown>][] = [
			[
				{
					id: 1,
					seq: 2,
					kind: 'rag',
					name: 'a & b',
					status: true,
					model: true,
					output_tokens: null,
					duration_ms: 3,
					cost_usd: 0.002,
					erased: true
				},
				{
					id: '1',
					seq: '2',
					kind: 'Search',
					name: 'a & b',
					model: 'True',
					tokens: null,
					cost: '0.0020',
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: 'True',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: [],
					seq: 100,
					kind: 'llm',
					name: true,
					status: 7,
					model: "x'y(z)*!",
					input_tokens: true,
					output_tokens: '12',
					duration_ms: 120,
					cost_usd: 0.00015,
					erased: false,
					request_preview: '12',
					response_preview: 7
				},
				{
					seq: '100',
					kind: 'AI',
					name: 'True',
					model: "x'y(z)*!",
					cost: '0.0001',
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: '7',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					seq: 1,
					kind: 2.5,
					name: true,
					status: 'error',
					model: {},
					input_tokens: "it's89\u0422\u0435\u0441\u0442",
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 1e22,
					erased: '12',
					request_preview: ['x'],
					response_preview: 7
				},
				{
					id: '',
					seq: '1',
					kind: '2.5',
					name: 'True',
					model: null,
					cost: '10000000000000000000000.0000',
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: 'error',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 2,
					seq: 100,
					kind: ['x'],
					name: true,
					model: {},
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: '',
					cost_usd: 1e-7,
					erased: true,
					request_preview: {},
					response_preview: 0
				},
				{
					id: '2',
					seq: '100',
					name: 'True',
					model: null,
					tokens: '123 tok',
					cost: '0.0000',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 1,
					kind: 'decision',
					name: '\u00e9t\u00e9a & ba/b?c=d&e#f',
					status: 'ok',
					model: 'a/model',
					input_tokens: 7,
					output_tokens: ['x'],
					duration_ms: false,
					cost_usd: 1,
					request_preview: 0,
					response_preview: '12'
				},
				{
					id: '1',
					seq: '',
					kind: 'Decision',
					name: '\u00e9t\u00e9a & ba/b?c=d&e#f',
					model: 'a/model',
					cost: '1.0000',
					time: 'False ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: '12'
				}
			],
			[
				{
					id: null,
					seq: 2.5,
					kind: 'other',
					name: { a: 1 },
					model: 'a/model',
					input_tokens: 120,
					output_tokens: {},
					erased: 0,
					request_preview: {},
					response_preview: "x'y(z)*!a & bit's"
				},
				{
					id: 'None',
					seq: '2.5',
					kind: 'other',
					model: 'a/model',
					cost: null,
					time: ' ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: "x'y(z)*!a & bit's"
				}
			],
			[
				{
					id: 2,
					seq: 1,
					kind: 'other',
					name: { a: 1 },
					status: 'problems',
					model: 2.5,
					output_tokens: 0,
					duration_ms: { a: 1 },
					erased: null,
					request_preview: 1,
					response_preview: '12'
				},
				{
					id: '2',
					seq: '1',
					kind: 'other',
					model: '2.5',
					tokens: null,
					cost: null,
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: '12'
				}
			],
			[
				{
					id: '',
					seq: 100,
					name: "\u0422\u0435\u0441\u0442x'y(z)*!",
					status: {},
					model: 0,
					input_tokens: 1,
					output_tokens: '12',
					duration_ms: 2.5,
					cost_usd: 0.00015,
					erased: 7,
					request_preview: null
				},
				{
					id: '',
					seq: '100',
					kind: '',
					name: "\u0422\u0435\u0441\u0442x'y(z)*!",
					model: null,
					cost: '0.0001',
					time: '2.5 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: '',
					seq: 'a & b',
					kind: [],
					name: null,
					status: 'problems',
					input_tokens: 1,
					output_tokens: 0,
					cost_usd: 1e-7,
					erased: 2.5,
					request_preview: ['x'],
					response_preview: 0
				},
				{
					id: '',
					seq: 'a & b',
					name: 'None',
					model: null,
					tokens: '1 tok',
					cost: '0.0000',
					time: ' ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn'
				}
			],
			[
				{
					id: 100,
					seq: { a: 1 },
					kind: '10',
					status: 'ok',
					model: 'a/model',
					output_tokens: 120,
					duration_ms: 'a/b?c=d&e#f',
					cost_usd: ['x'],
					erased: ['x'],
					response_preview: ['x']
				},
				{
					id: '100',
					kind: '10',
					name: '',
					model: 'a/model',
					time: 'a/b?c=d&e#f ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 2.5,
					seq: 1,
					kind: 'other',
					name: [],
					status: 'problems',
					model: 2.5,
					input_tokens: 1,
					output_tokens: [],
					duration_ms: ['x'],
					cost_usd: 1e-7,
					erased: false,
					request_preview: 'a/b?c=d&e#f',
					response_preview: true
				},
				{
					id: '2.5',
					seq: '1',
					kind: 'other',
					model: '2.5',
					cost: '0.0000',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: 'True'
				}
			],
			[
				{
					seq: 2,
					kind: 'other',
					name: ' sp ',
					status: 'ok',
					model: [],
					input_tokens: false,
					output_tokens: 2.5,
					duration_ms: false,
					cost_usd: 0.00015,
					erased: true,
					request_preview: true,
					response_preview: ''
				},
				{
					id: '',
					seq: '2',
					kind: 'other',
					name: ' sp ',
					model: null,
					tokens: '2.5 tok',
					cost: '0.0001',
					time: 'False ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: 'True'
				}
			],
			[
				{
					seq: 2,
					kind: '\u00e9t\u00e9',
					name: ['x'],
					model: [],
					input_tokens: true,
					output_tokens: 0,
					duration_ms: '',
					cost_usd: 0.00015,
					erased: true,
					request_preview: 7,
					response_preview: " sp \ud83d\ude00\u00e9t\u00e9x'y(z)*!word"
				},
				{
					id: '',
					seq: '2',
					kind: '\u00e9t\u00e9',
					model: null,
					tokens: '1 tok',
					cost: '0.0001',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: " sp \ud83d\ude00\u00e9t\u00e9x'y(z)*!word"
				}
			],
			[
				{
					id: 1,
					seq: 7,
					kind: 'check',
					name: 'worda/b?c=d&e#f',
					status: ['x'],
					model: { a: 1 },
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: true,
					cost_usd: 1e-7,
					erased: 2.5,
					request_preview: 1,
					response_preview: false
				},
				{
					id: '1',
					seq: '7',
					kind: 'Check',
					name: 'worda/b?c=d&e#f',
					tokens: '123 tok',
					cost: '0.0000',
					time: 'True ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: false,
					seq: false,
					kind: 'check',
					name: 7,
					status: '',
					input_tokens: [],
					duration_ms: 120,
					cost_usd: 7,
					erased: '82\u0422\u0435\u0441\u0442',
					request_preview: 'a & b\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442worda/b?c=d&e#f'
				},
				{
					id: 'False',
					seq: 'False',
					kind: 'Check',
					name: '7',
					model: null,
					tokens: null,
					cost: '7.0000',
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: 'a & b\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442worda/b?c=d&e#f'
				}
			],
			[
				{
					id: 100,
					seq: '',
					kind: 'rag',
					name: 2.5,
					status: { a: 1 },
					model: '12',
					input_tokens: ['x'],
					output_tokens: false,
					duration_ms: 1,
					cost_usd: 0,
					erased: '',
					response_preview: 'word\u00e9t\u00e9 sp <b>x</b>'
				},
				{
					id: '100',
					seq: '',
					kind: 'Search',
					name: '2.5',
					model: '12',
					cost: null,
					time: '1 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: 'word\u00e9t\u00e9 sp <b>x</b>'
				}
			],
			[
				{
					id: 1,
					seq: 1,
					kind: null,
					name: '12',
					status: 'ok',
					model: ['x'],
					input_tokens: 0,
					output_tokens: false,
					duration_ms: 1,
					erased: 0,
					request_preview: null,
					response_preview: 1
				},
				{
					id: '1',
					seq: '1',
					kind: 'None',
					name: '12',
					tokens: null,
					cost: null,
					time: '1 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: '1'
				}
			],
			[
				{
					id: 1,
					seq: '',
					kind: {},
					name: '\u0422\u0435\u0441\u0442\u00e9t\u00e970',
					status: '12',
					model: 'a/model',
					input_tokens: {},
					output_tokens: '45\u00e9t\u00e9',
					duration_ms: 3,
					cost_usd: 0.00015,
					erased: false,
					request_preview: null,
					response_preview: {}
				},
				{
					id: '1',
					seq: '',
					name: '\u0422\u0435\u0441\u0442\u00e9t\u00e970',
					model: 'a/model',
					cost: '0.0001',
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: '12',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 1,
					seq: 2,
					kind: 'other',
					status: 'problems',
					model: 1,
					input_tokens: 0,
					output_tokens: '',
					duration_ms: 120,
					cost_usd: 0.03125,
					erased: true,
					request_preview: [],
					response_preview: "x'y(z)*!"
				},
				{
					id: '1',
					seq: '2',
					kind: 'other',
					name: '',
					model: '1',
					tokens: null,
					cost: '0.0312',
					time: '120 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: "x'y(z)*!"
				}
			],
			[
				{
					id: {},
					seq: true,
					name: '',
					status: 2.5,
					model: '',
					input_tokens: 2.5,
					output_tokens: 7,
					cost_usd: [],
					erased: '12',
					response_preview: []
				},
				{
					seq: 'True',
					kind: '',
					name: '',
					model: null,
					tokens: '9.5 tok',
					cost: null,
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 1,
					seq: 0,
					kind: {},
					name: '',
					status: '',
					model: 'a/model',
					input_tokens: 1,
					output_tokens: 3,
					duration_ms: {},
					erased: true,
					request_preview: true,
					response_preview: '12'
				},
				{
					id: '1',
					seq: '0',
					name: '',
					model: 'a/model',
					tokens: '4 tok',
					cost: null,
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: 1,
					kind: '',
					name: 2.5,
					status: true,
					model: null,
					input_tokens: 3,
					duration_ms: 1,
					cost_usd: 1e22,
					erased: null,
					request_preview: 'word',
					response_preview: '\u0422\u0435\u0441\u0442a/b?c=d&e#f'
				},
				{
					id: '1',
					seq: '',
					kind: '',
					name: '2.5',
					model: null,
					cost: '10000000000000000000000.0000',
					time: '1 ms',
					meter: 'bad',
					erased: false,
					status: 'True',
					tone: 'bad',
					preview: '\u0422\u0435\u0441\u0442a/b?c=d&e#f'
				}
			],
			[
				{
					id: null,
					seq: 1,
					kind: [],
					name: 7,
					status: ['x'],
					model: ' sp ',
					input_tokens: 3,
					output_tokens: 2.5,
					duration_ms: { a: 1 },
					cost_usd: 2.5,
					erased: 0,
					request_preview: '<b>x</b>',
					response_preview: "x'y(z)*!"
				},
				{
					id: 'None',
					seq: '1',
					name: '7',
					model: ' sp ',
					tokens: '5.5 tok',
					cost: '2.5000',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: "x'y(z)*!"
				}
			],
			[
				{
					id: 0,
					seq: 100,
					kind: 'check',
					name: 1,
					status: ['x'],
					model: null,
					input_tokens: '',
					output_tokens: ['x'],
					duration_ms: { a: 1 },
					cost_usd: 0.03125,
					erased: 7,
					request_preview: '12'
				},
				{
					id: '0',
					seq: '100',
					kind: 'Check',
					name: '1',
					model: null,
					cost: '0.0312',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: 7,
					seq: 1,
					kind: 'other',
					name: [],
					status: 'running',
					output_tokens: 2.5,
					duration_ms: 3,
					cost_usd: false,
					erased: true,
					request_preview: 0
				},
				{
					id: '7',
					seq: '1',
					kind: 'other',
					model: null,
					cost: null,
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 2,
					seq: 0,
					kind: {},
					name: ['x'],
					status: 'problems',
					model: null,
					output_tokens: '12',
					duration_ms: 0,
					cost_usd: 1e-7,
					erased: '\u00e9t\u00e9a & ba & b',
					request_preview: 2.5,
					response_preview: 0
				},
				{
					id: '2',
					seq: '0',
					model: null,
					cost: '0.0000',
					time: '0 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: '2.5'
				}
			],
			[
				{
					id: 1,
					seq: 100,
					kind: {},
					name: 1,
					status: 'ok',
					model: '',
					input_tokens: 120,
					output_tokens: null,
					duration_ms: null,
					cost_usd: 1e-7,
					erased: 7,
					request_preview: 'word<b>x</b>',
					response_preview: ''
				},
				{
					id: '1',
					seq: '100',
					name: '1',
					model: null,
					cost: '0.0000',
					time: 'None ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: 'word<b>x</b>'
				}
			],
			[
				{
					id: 0,
					seq: 7,
					kind: ['x'],
					name: '<b>x</b>',
					status: 'problems',
					model: 'a & b',
					output_tokens: 2.5,
					duration_ms: true,
					cost_usd: 0.03125,
					request_preview: "x'y(z)*! sp "
				},
				{
					id: '0',
					seq: '7',
					name: '<b>x</b>',
					model: 'a & b',
					cost: '0.0312',
					time: 'True ms',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: "x'y(z)*! sp "
				}
			],
			[
				{
					id: 2.5,
					seq: { a: 1 },
					kind: 'check',
					name: 7,
					status: null,
					model: '12',
					input_tokens: 2.5,
					duration_ms: 1,
					cost_usd: 0.002,
					erased: true,
					request_preview: 0,
					response_preview: '1911<b>x</b>'
				},
				{
					id: '2.5',
					kind: 'Check',
					name: '7',
					model: '12',
					cost: '0.0020',
					time: '1 ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad',
					preview: '1911<b>x</b>'
				}
			],
			[
				{
					id: 1,
					seq: 1,
					kind: 'tool',
					name: 1,
					status: 'error',
					model: '',
					input_tokens: false,
					duration_ms: 0,
					erased: 2.5,
					request_preview: 1
				},
				{
					id: '1',
					seq: '1',
					kind: 'Tool',
					name: '1',
					model: null,
					tokens: null,
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: 'error',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: '89\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					seq: 1,
					kind: true,
					name: 7,
					status: 1,
					model: { a: 1 },
					input_tokens: [],
					output_tokens: 3,
					duration_ms: 0,
					cost_usd: 1,
					request_preview: true,
					response_preview: 7
				},
				{
					id: '89\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					seq: '1',
					kind: 'True',
					name: '7',
					cost: '1.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: '1',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: '\u00e9t\u00e977\u0422\u0435\u0441\u0442',
					seq: 1,
					kind: 'constructor',
					status: '12',
					model: 1,
					input_tokens: { a: 1 },
					output_tokens: false,
					duration_ms: 0,
					cost_usd: 0.002,
					erased: '',
					request_preview: 0,
					response_preview: '62a/b?c=d&e#f'
				},
				{
					id: '\u00e9t\u00e977\u0422\u0435\u0441\u0442',
					seq: '1',
					kind: 'constructor',
					name: '',
					model: '1',
					cost: '0.0020',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: '12',
					tone: 'bad',
					preview: '62a/b?c=d&e#f'
				}
			],
			[
				{
					seq: [],
					kind: { a: 1 },
					name: [],
					status: 'ok',
					model: null,
					input_tokens: '',
					output_tokens: 3,
					duration_ms: [],
					cost_usd: 2.5,
					erased: 7,
					request_preview: '74',
					response_preview: '12'
				},
				{
					id: '',
					model: null,
					cost: '2.5000',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: '12'
				}
			],
			[
				{
					id: 100,
					seq: 100,
					kind: 'tool',
					name: '12',
					status: '12',
					model: null,
					input_tokens: [],
					output_tokens: "it's<b>x</b>",
					duration_ms: 0,
					cost_usd: [],
					erased: '12',
					request_preview: 7
				},
				{
					id: '100',
					seq: '100',
					kind: 'Tool',
					name: '12',
					model: null,
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: '12',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 1,
					seq: ['x'],
					kind: 'wordword',
					status: 7,
					model: false,
					input_tokens: 120,
					output_tokens: 7,
					duration_ms: false,
					erased: true,
					response_preview: 1
				},
				{
					id: '1',
					kind: 'wordword',
					name: '',
					model: null,
					tokens: '127 tok',
					cost: null,
					time: 'False ms',
					meter: 'bad',
					erased: true,
					status: '7',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: 'word',
					kind: 2.5,
					name: null,
					input_tokens: 3,
					output_tokens: { a: 1 },
					duration_ms: '12',
					cost_usd: 1e-7,
					erased: { a: 1 },
					request_preview: 7,
					response_preview: {}
				},
				{
					id: 'word',
					seq: '',
					kind: '2.5',
					name: 'None',
					model: null,
					cost: '0.0000',
					time: '12 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 2.5,
					seq: 'a & bword',
					kind: 'check',
					name: [],
					status: 0,
					model: 1,
					output_tokens: '',
					duration_ms: ['x'],
					cost_usd: 0.00015,
					erased: false,
					request_preview: false,
					response_preview: false
				},
				{
					id: '2.5',
					seq: 'a & bword',
					kind: 'Check',
					model: '1',
					tokens: null,
					cost: '0.0001',
					meter: 'bad',
					erased: false,
					status: '0',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 0,
					seq: 1,
					name: 2.5,
					status: 0,
					model: 2.5,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 0,
					cost_usd: true,
					erased: false,
					request_preview: 1,
					response_preview: null
				},
				{
					id: '0',
					seq: '1',
					kind: '',
					name: '2.5',
					model: '2.5',
					tokens: '120 tok',
					cost: '1.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: '0',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: '12',
					kind: 'constructor',
					name: 7,
					status: 1,
					model: {},
					input_tokens: 3,
					output_tokens: 3,
					cost_usd: { a: 1 },
					erased: 7,
					request_preview: true,
					response_preview: ['x']
				},
				{
					id: '12',
					seq: '',
					kind: 'constructor',
					name: '7',
					model: null,
					tokens: '6 tok',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					id: '',
					seq: 2,
					kind: 7,
					name: 2.5,
					status: 'problems',
					model: ' sp 5274a & b',
					input_tokens: 3,
					duration_ms: 3,
					cost_usd: 0,
					erased: false,
					request_preview: { a: 1 },
					response_preview: 0
				},
				{
					id: '',
					seq: '2',
					kind: '7',
					name: '2.5',
					model: ' sp 5274a & b',
					cost: null,
					time: '3 ms',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn'
				}
			],
			[
				{
					id: '12',
					seq: 100,
					kind: 7,
					name: '\u00e9t\u00e9',
					status: 2.5,
					model: [],
					input_tokens: 3,
					output_tokens: 1,
					duration_ms: 120,
					cost_usd: { a: 1 },
					erased: { a: 1 },
					request_preview: ['x'],
					response_preview: true
				},
				{
					id: '12',
					seq: '100',
					kind: '7',
					name: '\u00e9t\u00e9',
					model: null,
					tokens: '4 tok',
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: 2,
					seq: false,
					kind: 'llm',
					name: ['x'],
					status: false,
					model: 'a/model',
					input_tokens: false,
					output_tokens: 120,
					duration_ms: ['x'],
					cost_usd: 0.03125,
					erased: '',
					request_preview: ['x'],
					response_preview: {}
				},
				{
					id: '2',
					seq: 'False',
					kind: 'AI',
					model: 'a/model',
					tokens: '120 tok',
					cost: '0.0312',
					meter: 'bad',
					erased: false,
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					seq: 100,
					kind: 'llm',
					name: 7,
					status: {},
					model: 7,
					output_tokens: 3,
					duration_ms: 'a & b',
					cost_usd: ['x'],
					request_preview: null,
					response_preview: null
				},
				{
					id: '1',
					seq: '100',
					kind: 'AI',
					name: '7',
					model: '7',
					time: 'a & b ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					seq: false,
					kind: null,
					name: 'a/b?c=d&e#f',
					status: [],
					input_tokens: 0,
					output_tokens: [],
					duration_ms: '12',
					cost_usd: '12',
					erased: 0,
					request_preview: 7,
					response_preview: 0
				},
				{
					id: '',
					seq: 'False',
					kind: 'None',
					name: 'a/b?c=d&e#f',
					model: null,
					tokens: null,
					time: '12 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: [],
					seq: 1,
					kind: 'other',
					name: 1,
					status: 0,
					model: '12',
					input_tokens: 1,
					output_tokens: 0,
					duration_ms: false,
					cost_usd: 1,
					response_preview: '12'
				},
				{
					seq: '1',
					kind: 'other',
					name: '1',
					model: '12',
					tokens: '1 tok',
					cost: '1.0000',
					time: 'False ms',
					meter: 'bad',
					erased: false,
					status: '0',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: 2,
					seq: 1,
					kind: 'tool',
					name: true,
					status: 'ok',
					model: 1,
					input_tokens: false,
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: false,
					erased: false,
					request_preview: {},
					response_preview: {}
				},
				{
					id: '2',
					seq: '1',
					kind: 'Tool',
					name: 'True',
					model: '1',
					tokens: null,
					cost: null,
					time: '120 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: null
				}
			],
			[
				{
					id: false,
					seq: "x'y(z)*!",
					kind: 0,
					name: "13\u00e9t\u00e9it's58\ud83d\ude00\u0422\u0435\u0441\u0442",
					status: 'problems',
					model: false,
					input_tokens: '12',
					output_tokens: 7,
					duration_ms: '',
					cost_usd: 0.03125,
					erased: true,
					request_preview: null,
					response_preview: '12'
				},
				{
					id: 'False',
					seq: "x'y(z)*!",
					kind: '0',
					name: "13\u00e9t\u00e9it's58\ud83d\ude00\u0422\u0435\u0441\u0442",
					model: null,
					cost: '0.0312',
					time: ' ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: '12'
				}
			],
			[
				{
					seq: {},
					kind: 1,
					name: 7,
					model: { a: 1 },
					output_tokens: false,
					duration_ms: '',
					cost_usd: 1,
					erased: '92a/b?c=d&e#f',
					response_preview: false
				},
				{
					id: '',
					kind: '1',
					name: '7',
					tokens: null,
					cost: '1.0000',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: [],
					seq: 'a & b\ud83d\ude00',
					kind: 2.5,
					status: 'ok',
					model: true,
					input_tokens: 2.5,
					output_tokens: '',
					duration_ms: ['x'],
					cost_usd: 1e22,
					erased: false,
					request_preview: {},
					response_preview: 1
				},
				{
					seq: 'a & b\ud83d\ude00',
					kind: '2.5',
					name: '',
					model: 'True',
					cost: '10000000000000000000000.0000',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: '1'
				}
			],
			[
				{
					seq: 2,
					kind: {},
					name: null,
					status: null,
					input_tokens: {},
					output_tokens: 2.5,
					duration_ms: 0,
					cost_usd: 1e-7,
					erased: '12',
					response_preview: ['x']
				},
				{
					id: '',
					seq: '2',
					name: 'None',
					model: null,
					cost: '0.0000',
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad'
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = activity.stepLineOf(given, { left: '0.0', width: '1.0' });
			for (const [key, value] of Object.entries(parts))
				expect(
					key.endsWith('?')
						? (made as any)[key.slice(0, -1)] !== null
						: key.split('.').reduce((o: any, k) => o[k], made),
					`${key} of ${JSON.stringify(given)}`
				).toEqual(value);
		}
	});
	it('draws a step\u2019s texts as _step.html did', () => {
		const cases: [unknown, Record<string, unknown>][] = [
			[
				{ erased: 1, error: true, request: 1, response: 1, interaction: '12' },
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: '1',
					answered: '1',
					none: false
				}
			],
			[
				{
					erased: true,
					error: "x'y(z)*!7596word45 sp ",
					request: true,
					response: "it's",
					interaction: {
						id: 'a/b?c=d&e#f',
						purpose: 7,
						model: 0,
						model_served: '\u0422\u0435\u0441\u0442',
						request_system: [],
						request_user: 7,
						response_text: 1,
						error: 7
					}
				},
				{
					erased: true,
					error: "x'y(z)*!7596word45 sp ",
					'ai?': true,
					'ai.id': 'a/b?c=d&e#f',
					'ai.purpose': '7',
					'ai.model': '\u0422\u0435\u0441\u0442',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': '7',
					'ai.response': '1',
					'ai.error': null,
					given: 'True',
					answered: "it's",
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: [],
					response: 7,
					interaction: {
						id: false,
						purpose: ['x'],
						model: 7,
						model_served: true,
						request_system: 2.5,
						request_user: '12',
						response_text: 7,
						error: '12'
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': 'False',
					'ai.model': 'True',
					'ai.finish': null,
					'ai.system': '2.5',
					'ai.request': '12',
					'ai.response': '7',
					'ai.error': '12',
					given: null,
					answered: '7',
					none: false
				}
			],
			[
				{ erased: {}, error: '12', request: 'a & b', response: null, interaction: ['x'] },
				{
					erased: false,
					error: '12',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'a & b',
					answered: null,
					none: false
				}
			],
			[
				{
					response: "\ud83d\ude00x'y(z)*!<b>x</b>x'y(z)*!",
					interaction: {
						id: 2.5,
						purpose: '12',
						model: [],
						model_served: 0,
						finish_reason: null,
						request_system: '12',
						request_user: '\ud83d\ude00\ud83d\ude00',
						response_text: 7,
						error: 7
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '2.5',
					'ai.purpose': '12',
					'ai.finish': null,
					'ai.system': '12',
					'ai.request': '\ud83d\ude00\ud83d\ude00',
					'ai.response': '7',
					'ai.error': '7',
					given: null,
					answered: "\ud83d\ude00x'y(z)*!<b>x</b>x'y(z)*!",
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					response: 7,
					interaction: { a: 1 }
				},
				{
					erased: true,
					error: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: '7',
					none: false
				}
			],
			[
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					request: {},
					response: {},
					interaction: {
						id: null,
						purpose: 1,
						model: 7,
						model_served: { a: 1 },
						finish_reason: { a: 1 },
						request_system: 2.5,
						request_user: "it's",
						response_text: 7,
						error: 1
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '1',
					'ai.system': '2.5',
					'ai.request': "it's",
					'ai.response': '7',
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: null,
					error: 'line 1\n  line 2\n',
					request: false,
					response: '12',
					interaction: {
						id: '',
						purpose: { a: 1 },
						model: 0,
						model_served: 0,
						finish_reason: true,
						request_system: [],
						request_user: '\u0422\u0435\u0441\u0442',
						response_text: [],
						error: {}
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '',
					'ai.model': '0',
					'ai.finish': 'True',
					'ai.system': null,
					'ai.request': '\u0422\u0435\u0441\u0442',
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: '12',
					none: false
				}
			],
			[
				{
					erased: "\ud83d\ude00 sp <b>x</b>x'y(z)*!",
					error: ['x'],
					request: 0,
					response: ' sp a & b',
					interaction: {
						purpose: 1,
						model: 7,
						finish_reason: { a: 1 },
						response_text: "it'sword",
						error: ['x']
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '1',
					'ai.model': '7',
					'ai.system': null,
					'ai.request': null,
					'ai.response': "it'sword",
					'ai.error': null,
					given: null,
					answered: ' sp a & b',
					none: false
				}
			],
			[
				{
					erased: ['x'],
					request: 'line 1\n  line 2\n',
					response: 1,
					interaction: {
						id: 1,
						purpose: 7,
						model: 7,
						model_served: {},
						finish_reason: 7,
						request_system: null,
						request_user: true,
						error: 7
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '1',
					'ai.purpose': '7',
					'ai.model': '7',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': 'True',
					'ai.response': null,
					'ai.error': '7',
					given: 'line 1\n  line 2\n',
					answered: '1',
					none: false
				}
			],
			[
				{
					erased: { a: 1 },
					request: 1,
					response: ['x'],
					interaction: {
						id: {},
						model: 7,
						model_served: 7,
						finish_reason: 2.5,
						request_system: '',
						request_user: 7,
						response_text: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
						error: '\ud83d\ude0094<b>x</b>'
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.purpose': '',
					'ai.model': '7',
					'ai.finish': '2.5',
					'ai.system': null,
					'ai.request': '7',
					'ai.response': '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					'ai.error': '\ud83d\ude0094<b>x</b>',
					given: '1',
					none: false
				}
			],
			[
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					request: 7,
					response: 'line 1\n  line 2\n',
					interaction: ['x']
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: '7',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: "word38it's\u0422\u0435\u0441\u0442 sp ",
					error: "\u0422\u0435\u0441\u0442x'y(z)*!<b>x</b>",
					request: '12',
					interaction: {
						id: 7,
						purpose: '',
						model: false,
						request_system: {},
						request_user: '83\ud83d\ude00<b>x</b>',
						response_text: { a: 1 },
						error: true
					}
				},
				{
					erased: true,
					error: "\u0422\u0435\u0441\u0442x'y(z)*!<b>x</b>",
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '',
					'ai.model': 'False',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': '83\ud83d\ude00<b>x</b>',
					'ai.error': null,
					given: '12',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 7,
					error: '12',
					request: 'line 1\n  line 2\n',
					response: 'line 1\n  line 2\n',
					interaction: {
						id: 1,
						purpose: null,
						model: 'a/b?c=d&e#f',
						model_served: 'a/b?c=d&e#f',
						finish_reason: ' sp \u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
						request_system: 7,
						request_user: 'word<b>x</b>',
						response_text: '12'
					}
				},
				{
					erased: true,
					error: '12',
					'ai?': true,
					'ai.id': '1',
					'ai.purpose': 'None',
					'ai.model': 'a/b?c=d&e#f',
					'ai.finish': ' sp \u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					'ai.system': '7',
					'ai.request': 'word<b>x</b>',
					'ai.response': '12',
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					error: ['x'],
					request: '',
					response: null,
					interaction: {
						id: { a: 1 },
						purpose: [],
						model: "x'y(z)*!",
						model_served: 7,
						finish_reason: true,
						request_system: 7,
						request_user: '',
						response_text: '12',
						error: ['x']
					}
				},
				{
					erased: false,
					'ai?': true,
					'ai.model': '7',
					'ai.finish': 'True',
					'ai.system': '7',
					'ai.request': null,
					'ai.response': '12',
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					error: null,
					request: null,
					response: "<b>x</b>it's\u00e9t\u00e9\ud83d\ude00word",
					interaction: {
						id: 7,
						purpose: 0,
						model: 'word',
						model_served: null,
						finish_reason: 7,
						request_system: {},
						request_user: "x'y(z)*!",
						response_text: 1,
						error: 2.5
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '0',
					'ai.model': 'word',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': "x'y(z)*!",
					'ai.response': '1',
					'ai.error': '2.5',
					given: null,
					answered: "<b>x</b>it's\u00e9t\u00e9\ud83d\ude00word",
					none: false
				}
			],
			[
				{
					erased: "x'y(z)*!",
					error: false,
					request: 'word',
					response: 'a/b?c=d&e#f',
					interaction: {
						id: '12',
						purpose: 2.5,
						model: '<b>x</b>',
						model_served: ['x'],
						finish_reason: ['x'],
						request_system: '\u00e9t\u00e9 sp ',
						request_user: true,
						response_text: 7,
						error: '12'
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '12',
					'ai.purpose': '2.5',
					'ai.system': '\u00e9t\u00e9 sp ',
					'ai.request': 'True',
					'ai.response': '7',
					'ai.error': '12',
					given: 'word',
					answered: 'a/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: 7,
					error: { a: 1 },
					request: true,
					response: '',
					interaction: {
						id: 7,
						purpose: 7,
						model: "it's",
						model_served: 0,
						finish_reason: 7,
						request_system: 0,
						request_user: 7,
						response_text: 'word\u00e9t\u00e9',
						error: 7
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '7',
					'ai.model': "it's",
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': '7',
					'ai.response': 'word\u00e9t\u00e9',
					'ai.error': null,
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{ erased: null, error: true, request: { a: 1 }, response: 1, interaction: false },
				{ erased: false, error: 'True', 'ai?': false, answered: '1', none: false }
			],
			[
				{
					erased: '12',
					request: {},
					response: "x'y(z)*!x'y(z)*!",
					interaction: "\ud83d\ude00x'y(z)*!"
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: "x'y(z)*!x'y(z)*!",
					none: false
				}
			],
			[
				{
					erased: [],
					error: [],
					request: 2.5,
					response: '<b>x</b>\u0422\u0435\u0441\u044294\u0422\u0435\u0441\u0442',
					interaction: {
						id: false,
						purpose: 1,
						model: 7,
						finish_reason: '',
						request_system: "it's\u0422\u0435\u0441\u0442",
						request_user: 7,
						response_text: "\u0422\u0435\u0441\u0442x'y(z)*!",
						error: 7
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': '1',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': "it's\u0422\u0435\u0441\u0442",
					'ai.request': '7',
					'ai.response': "\u0422\u0435\u0441\u0442x'y(z)*!",
					'ai.error': '7',
					given: '2.5',
					answered: '<b>x</b>\u0422\u0435\u0441\u044294\u0422\u0435\u0441\u0442',
					none: false
				}
			],
			[
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					request: { a: 1 },
					response: 7,
					interaction: {
						id: null,
						purpose: { a: 1 },
						model: true,
						model_served: 'a/b?c=d&e#f',
						finish_reason: [],
						request_system: "\u0422\u0435\u0441\u0442x'y(z)*!",
						response_text: {},
						error: 1
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': 'None',
					'ai.model': 'a/b?c=d&e#f',
					'ai.finish': null,
					'ai.system': "\u0422\u0435\u0441\u0442x'y(z)*!",
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					answered: '7',
					none: false
				}
			],
			[
				{
					erased: 'a/b?c=d&e#f',
					error: 'line 1\n  line 2\n',
					response: 'line 1\n  line 2\n',
					interaction: {
						id: true,
						model: 7,
						model_served: "x'y(z)*!a & b",
						finish_reason: "x'y(z)*!",
						request_user: 7,
						response_text: 2.5,
						error: null
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': 'True',
					'ai.purpose': '',
					'ai.model': "x'y(z)*!a & b",
					'ai.finish': "x'y(z)*!",
					'ai.system': null,
					'ai.request': '7',
					'ai.response': '2.5',
					'ai.error': null,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: ' sp \u0422\u0435\u0441\u0442',
					error: ['x'],
					request: 'line 1\n  line 2\n',
					response: null
				},
				{ erased: true, 'ai?': false, given: 'line 1\n  line 2\n', answered: null, none: false }
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: '28\u00e9t\u00e9',
					request: [],
					interaction: {
						id: true,
						purpose: 7,
						model: false,
						model_served: 0,
						finish_reason: '',
						request_system: 7,
						request_user: {},
						response_text: '\u0422\u0435\u0441\u0442word',
						error: ' sp <b>x</b>'
					}
				},
				{
					erased: true,
					error: '28\u00e9t\u00e9',
					'ai?': true,
					'ai.id': 'True',
					'ai.purpose': '7',
					'ai.model': 'False',
					'ai.finish': null,
					'ai.system': '7',
					'ai.request': null,
					'ai.response': '\u0422\u0435\u0441\u0442word',
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 2.5,
					error: { a: 1 },
					request: 'word\ud83d\ude00',
					response: '',
					interaction: {
						id: '12',
						purpose: "it'swordit's",
						model: ['x'],
						model_served: true,
						finish_reason: '12',
						request_system: false,
						request_user: ' sp \u00e9t\u00e9<b>x</b>',
						response_text: true,
						error: {}
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': '12',
					'ai.purpose': "it'swordit's",
					'ai.model': 'True',
					'ai.finish': '12',
					'ai.system': null,
					'ai.request': ' sp \u00e9t\u00e9<b>x</b>',
					'ai.response': 'True',
					'ai.error': null,
					given: 'word\ud83d\ude00',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 1,
					error: null,
					request: 1,
					response: 0,
					interaction: {
						id: 1,
						purpose: ['x'],
						model: 1,
						model_served: 7,
						finish_reason: [],
						request_system: [],
						response_text: "x'y(z)*!5x'y(z)*!"
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '1',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': "x'y(z)*!5x'y(z)*!",
					'ai.error': null,
					given: '1',
					answered: null,
					none: false
				}
			],
			[
				{
					error: false,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: null,
						purpose: ['x'],
						model: '12',
						model_served: 7,
						finish_reason: 7,
						request_system: 7,
						request_user: "x'y(z)*!",
						response_text: '12',
						error: '30'
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': 'None',
					'ai.model': '7',
					'ai.finish': '7',
					'ai.system': '7',
					'ai.request': "x'y(z)*!",
					'ai.response': '12',
					'ai.error': '30',
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					error: 0,
					request: '12',
					response: '<b>x</b>',
					interaction: {
						id: [],
						purpose: '12',
						model: false,
						model_served: 0,
						finish_reason: 7,
						request_user: '',
						response_text: 1
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.purpose': '12',
					'ai.model': 'False',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': null,
					'ai.response': '1',
					'ai.error': null,
					given: '12',
					answered: '<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: [],
					error: 'line 1\n  line 2\n',
					request: { a: 1 },
					response: 'line 1\n  line 2\n',
					interaction: {
						id: 'a/b?c=d&e#f',
						purpose: "x'y(z)*!",
						model: 7,
						model_served: null,
						finish_reason: { a: 1 },
						response_text: null,
						error: 7
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': 'a/b?c=d&e#f',
					'ai.purpose': "x'y(z)*!",
					'ai.model': '7',
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: '',
					error: '12',
					response: 'line 1\n  line 2\n',
					interaction: {
						id: false,
						model: 7,
						model_served: { a: 1 },
						finish_reason: "x'y(z)*!",
						request_system: true,
						request_user: null,
						response_text: 2.5,
						error: 7
					}
				},
				{
					erased: false,
					error: '12',
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': '',
					'ai.finish': "x'y(z)*!",
					'ai.system': 'True',
					'ai.request': null,
					'ai.response': '2.5',
					'ai.error': null,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{ erased: { a: 1 }, error: 7, request: ['x'], response: "it's sp ", interaction: 'x' },
				{
					erased: true,
					error: '7',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					answered: "it's sp ",
					none: false
				}
			],
			[
				{
					error: false,
					response: 1,
					interaction: {
						id: { a: 1 },
						purpose: 0,
						model: false,
						model_served: '12',
						finish_reason: 7,
						request_system: '12',
						response_text: '\u00e9t\u00e9word\ud83d\ude00 sp '
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.purpose': '0',
					'ai.model': '12',
					'ai.finish': '7',
					'ai.system': '12',
					'ai.request': null,
					'ai.response': '\u00e9t\u00e9word\ud83d\ude00 sp ',
					'ai.error': null,
					given: null,
					answered: '1',
					none: false
				}
			],
			[
				{ erased: [], error: false, request: [], response: false, interaction: 2.5 },
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: null,
					none: true
				}
			],
			[
				{
					erased: '12',
					error: {},
					request: { a: 1 },
					response: 2.5,
					interaction: {
						purpose: '',
						model: '\ud83d\ude00\u00e9t\u00e9\u0422\u0435\u0441\u0442',
						model_served: [],
						finish_reason: 2.5,
						request_system: 7,
						request_user: '12',
						response_text: true,
						error: true
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '\ud83d\ude00\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					'ai.finish': '2.5',
					'ai.system': '7',
					'ai.request': '12',
					'ai.response': 'True',
					'ai.error': 'True',
					answered: '2.5',
					none: false
				}
			],
			[
				{
					erased: {},
					error: '\ud83d\ude00\u0422\u0435\u0441\u0442a & b\u0422\u0435\u0441\u0442a & ba & b',
					request: [],
					response: 0,
					interaction: 'x'
				},
				{
					erased: false,
					error: '\ud83d\ude00\u0422\u0435\u0441\u0442a & b\u0422\u0435\u0441\u0442a & ba & b',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: null,
					none: true
				}
			],
			[
				{
					erased: false,
					error: true,
					request: '\u0422\u0435\u0441\u0442',
					response: 'line 1\n  line 2\n'
				},
				{
					erased: false,
					error: 'True',
					'ai?': false,
					given: '\u0422\u0435\u0441\u0442',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{ error: [], request: 7, response: true, interaction: '12' },
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: '7',
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: "\ud83d\ude00it'sword",
					error: 'line 1\n  line 2\n',
					request: {},
					interaction: {
						id: { a: 1 },
						purpose: 7,
						model: '\ud83d\ude00\u0422\u0435\u0441\u0442',
						model_served: true,
						finish_reason: 'a & b',
						request_system: { a: 1 },
						request_user: true,
						response_text: 2.5,
						error: "x'y(z)*!\u00e9t\u00e9"
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.purpose': '7',
					'ai.model': 'True',
					'ai.finish': 'a & b',
					'ai.request': 'True',
					'ai.response': '2.5',
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: "a & bx'y(z)*!",
					error: 1,
					request: '12',
					response: true,
					interaction: {
						id: "x'y(z)*!a & b",
						purpose: 7,
						model: ['x'],
						model_served: '12',
						finish_reason: 'a & b',
						request_system: ['x'],
						request_user: ['x'],
						response_text: true,
						error: 7
					}
				},
				{
					erased: true,
					error: '1',
					'ai?': true,
					'ai.id': "x'y(z)*!a & b",
					'ai.purpose': '7',
					'ai.model': '12',
					'ai.finish': 'a & b',
					'ai.response': 'True',
					'ai.error': null,
					given: '12',
					answered: 'True',
					none: false
				}
			],
			[
				{ erased: { a: 1 }, error: {}, request: {}, response: "it's" },
				{ erased: true, error: null, 'ai?': false, given: null, answered: "it's", none: false }
			],
			[
				{
					erased: "it's\u00e9t\u00e9wordx'y(z)*!",
					error: 1,
					request: '',
					response: '',
					interaction: 'x'
				},
				{
					erased: true,
					error: '1',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: '<b>x</b>',
					error: '\ud83d\ude00\ud83d\ude00<b>x</b>',
					request: null,
					response: { a: 1 },
					interaction: {
						purpose: '\u0422\u0435\u0441\u0442',
						model: '65',
						model_served: 7,
						finish_reason: true,
						request_system: 7,
						request_user: null,
						response_text: 7,
						error: "93\ud83d\ude00it's"
					}
				},
				{
					erased: true,
					error: '\ud83d\ude00\ud83d\ude00<b>x</b>',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '\u0422\u0435\u0441\u0442',
					'ai.model': '7',
					'ai.finish': 'True',
					'ai.system': '7',
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: null,
					none: false
				}
			],
			[
				{
					erased: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442<b>x</b>',
					request: 2.5,
					response: "\u0422\u0435\u0441\u0442a & bit's",
					interaction: 0
				},
				{
					erased: true,
					error: null,
					'ai?': false,
					given: '2.5',
					answered: "\u0422\u0435\u0441\u0442a & bit's",
					none: false
				}
			],
			[
				{
					erased: ' sp 95<b>x</b>',
					error: "it'sword9",
					request: ['x'],
					response: { a: 1 },
					interaction: {
						id: { a: 1 },
						purpose: true,
						model_served: 7,
						finish_reason: "x'y(z)*!",
						request_system: 'a/b?c=d&e#f',
						request_user: ['x'],
						response_text: []
					}
				},
				{
					erased: true,
					error: "it'sword9",
					'ai?': true,
					'ai.purpose': 'True',
					'ai.model': '7',
					'ai.finish': "x'y(z)*!",
					'ai.system': 'a/b?c=d&e#f',
					'ai.response': null,
					'ai.error': null,
					none: false
				}
			],
			[
				{ erased: {}, error: 7, request: false, response: { a: 1 }, interaction: {} },
				{ erased: false, error: '7', 'ai?': false, given: null, none: false }
			],
			[
				{ erased: 0, error: null, request: {}, response: 'a/b?c=d&e#f', interaction: {} },
				{
					erased: false,
					error: null,
					'ai?': false,
					given: null,
					answered: 'a/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: { a: 1 },
					error: ['x'],
					request: true,
					response: '\u0422\u0435\u0441\u0442a/b?c=d&e#fa/b?c=d&e#f',
					interaction: {
						id: 7,
						purpose: 2.5,
						model: '12',
						model_served: {},
						finish_reason: [],
						request_system: 7,
						request_user: 1,
						response_text: 7,
						error: 1
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '2.5',
					'ai.model': '12',
					'ai.finish': null,
					'ai.system': '7',
					'ai.request': '1',
					'ai.response': '7',
					'ai.error': null,
					given: 'True',
					answered: '\u0422\u0435\u0441\u0442a/b?c=d&e#fa/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: '',
					error: '12',
					request: 'line 1\n  line 2\n',
					response: true,
					interaction: {
						id: false,
						purpose: {},
						model: 2.5,
						model_served: 7,
						finish_reason: 7,
						request_system: 1,
						request_user: 7,
						response_text: {},
						error: { a: 1 }
					}
				},
				{
					erased: false,
					error: '12',
					'ai?': true,
					'ai.id': 'False',
					'ai.model': '7',
					'ai.finish': '7',
					'ai.system': '1',
					'ai.request': '7',
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: '12',
					error: '12',
					request: 7,
					interaction: {
						id: null,
						purpose: '\ud83d\ude00\u00e9t\u00e9',
						model: 'a & b',
						model_served: [],
						finish_reason: ['x'],
						request_system: true,
						request_user: "x'y(z)*!",
						response_text: 1,
						error: 7
					}
				},
				{
					erased: true,
					error: '12',
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '\ud83d\ude00\u00e9t\u00e9',
					'ai.model': 'a & b',
					'ai.system': 'True',
					'ai.request': "x'y(z)*!",
					'ai.response': '1',
					'ai.error': null,
					given: '7',
					answered: null,
					none: false
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = activity.stepTextsOf(given);
			for (const [key, value] of Object.entries(parts))
				expect(
					key.endsWith('?')
						? (made as any)[key.slice(0, -1)] !== null
						: key.split('.').reduce((o: any, k) => o[k], made),
					`${key} of ${JSON.stringify(given)}`
				).toEqual(value);
		}
	});
	it('says how long the log is kept as _retention.html did, nothing where {% if retention %} was false', () => {
		const cases: [unknown, Record<string, unknown> | null][] = [
			[
				{ retention_days: true, source: 'deployment' },
				{ days: 'True', deployment: true, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: [], deployment_days: '12', source: 'deployment' },
				{ deployment: true, console: false, deploymentDays: '12' }
			],
			[
				{ retention_days: '', deployment_days: 90, source: 'deployment' },
				{ days: '', deployment: true, console: false, deploymentDays: '90' }
			],
			[[], null],
			[
				{ retention_days: {}, source: 'other' },
				{ deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: false, deployment_days: [], source: '' },
				{ days: 'False', deployment: false, console: false }
			],
			[
				{ retention_days: 2.5, source: "\u00e9t\u00e9it's" },
				{ days: '2.5', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: {}, deployment_days: 90, source: 'other' },
				{ deployment: false, console: false, deploymentDays: '90' }
			],
			[
				{ retention_days: ' sp ', deployment_days: 2.5, source: '' },
				{ days: ' sp ', deployment: false, console: false, deploymentDays: '2.5' }
			],
			[
				{ retention_days: {}, deployment_days: [], source: 'other' },
				{ deployment: false, console: false }
			],
			[
				{ retention_days: null, deployment_days: null },
				{ days: 'None', deployment: false, console: false, deploymentDays: 'None' }
			],
			[
				{ deployment_days: 1, source: '12' },
				{ days: '', deployment: false, console: false, deploymentDays: '1' }
			],
			[
				{ retention_days: 7, deployment_days: '12', source: [] },
				{ days: '7', deployment: false, console: false, deploymentDays: '12' }
			],
			[
				{ retention_days: [], deployment_days: 1, source: {} },
				{ deployment: false, console: false, deploymentDays: '1' }
			],
			[
				{ retention_days: 30, deployment_days: '', source: ['x'] },
				{ days: '30', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: 90, deployment_days: false },
				{ days: '90', deployment: false, console: false, deploymentDays: 'False' }
			],
			['x', { days: '', deployment: false, console: false, deploymentDays: '' }],
			[
				{ retention_days: 7, source: 'console' },
				{ days: '7', deployment: false, console: true, deploymentDays: '' }
			],
			[
				{ retention_days: 90, deployment_days: 90, source: 'console' },
				{ days: '90', deployment: false, console: true, deploymentDays: '90' }
			],
			[
				{ retention_days: 90, deployment_days: true, source: 'other' },
				{ days: '90', deployment: false, console: false, deploymentDays: 'True' }
			],
			[0, null],
			[
				{ retention_days: 2.5 },
				{ days: '2.5', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: 1, deployment_days: '', source: 'word\u0422\u0435\u0441\u0442' },
				{ days: '1', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: 0, source: 'other' },
				{ days: '0', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: 30, deployment_days: { a: 1 }, source: 'other' },
				{ days: '30', deployment: false, console: false }
			],
			[
				{ retention_days: { a: 1 }, deployment_days: 'a/b?c=d&e#f' },
				{ deployment: false, console: false, deploymentDays: 'a/b?c=d&e#f' }
			],
			[
				{ retention_days: '12', source: 'deployment' },
				{ days: '12', deployment: true, console: false, deploymentDays: '' }
			],
			[false, null],
			[
				{ retention_days: [], deployment_days: 0, source: 2.5 },
				{ deployment: false, console: false, deploymentDays: '0' }
			],
			[
				{ retention_days: 30, deployment_days: null, source: '12' },
				{ days: '30', deployment: false, console: false, deploymentDays: 'None' }
			],
			[
				{ retention_days: 2.5, deployment_days: false, source: '12' },
				{ days: '2.5', deployment: false, console: false, deploymentDays: 'False' }
			],
			[
				{ retention_days: 30 },
				{ days: '30', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: [], deployment_days: null, source: 'deployment' },
				{ deployment: true, console: false, deploymentDays: 'None' }
			],
			[
				{ deployment_days: false, source: 7 },
				{ days: '', deployment: false, console: false, deploymentDays: 'False' }
			],
			[
				{ retention_days: '12', source: {} },
				{ days: '12', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: null, deployment_days: ['x'], source: [] },
				{ days: 'None', deployment: false, console: false }
			],
			[
				{ retention_days: 30, deployment_days: true, source: 'other' },
				{ days: '30', deployment: false, console: false, deploymentDays: 'True' }
			],
			[
				{ retention_days: '12', deployment_days: 90, source: 'deployment' },
				{ days: '12', deployment: true, console: false, deploymentDays: '90' }
			],
			[1, { days: '', deployment: false, console: false, deploymentDays: '' }],
			[
				{ retention_days: 0, deployment_days: '12', source: { a: 1 } },
				{ days: '0', deployment: false, console: false, deploymentDays: '12' }
			],
			[
				{ retention_days: "it's", deployment_days: 90, source: 'other' },
				{ days: "it's", deployment: false, console: false, deploymentDays: '90' }
			],
			[
				{ retention_days: 2.5, deployment_days: 7, source: 'deployment' },
				{ days: '2.5', deployment: true, console: false, deploymentDays: '7' }
			],
			[
				{ retention_days: true, deployment_days: 90, source: 0 },
				{ days: 'True', deployment: false, console: false, deploymentDays: '90' }
			],
			[[], null],
			[
				{ retention_days: [], deployment_days: true, source: 1 },
				{ deployment: false, console: false, deploymentDays: 'True' }
			],
			[{ retention_days: {} }, { deployment: false, console: false, deploymentDays: '' }],
			['x', { days: '', deployment: false, console: false, deploymentDays: '' }],
			[
				{ retention_days: false, source: 'deployment' },
				{ days: 'False', deployment: true, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: '', deployment_days: '12', source: 'console' },
				{ days: '', deployment: false, console: true, deploymentDays: '12' }
			],
			[
				{ retention_days: 90, deployment_days: false, source: ['x'] },
				{ days: '90', deployment: false, console: false, deploymentDays: 'False' }
			],
			[
				{ retention_days: 2.5, deployment_days: 0, source: 'deployment' },
				{ days: '2.5', deployment: true, console: false, deploymentDays: '0' }
			],
			[
				{ retention_days: [], deployment_days: { a: 1 }, source: 'deployment' },
				{ deployment: true, console: false }
			],
			[{ retention_days: [] }, { deployment: false, console: false, deploymentDays: '' }],
			[
				{ retention_days: 90, deployment_days: {}, source: null },
				{ days: '90', deployment: false, console: false }
			],
			[
				{ retention_days: '12', deployment_days: {}, source: 'other' },
				{ days: '12', deployment: false, console: false }
			],
			[
				{ retention_days: 90, source: 'console' },
				{ days: '90', deployment: false, console: true, deploymentDays: '' }
			],
			[
				{ retention_days: 30, deployment_days: 2.5, source: ['x'] },
				{ days: '30', deployment: false, console: false, deploymentDays: '2.5' }
			],
			[
				{ retention_days: [], deployment_days: [], source: 7 },
				{ deployment: false, console: false }
			],
			[
				{ retention_days: 'a & b', deployment_days: null, source: 'other' },
				{ days: 'a & b', deployment: false, console: false, deploymentDays: 'None' }
			],
			[
				{ retention_days: '', deployment_days: 1 },
				{ days: '', deployment: false, console: false, deploymentDays: '1' }
			],
			[
				{ deployment_days: null, source: { a: 1 } },
				{ days: '', deployment: false, console: false, deploymentDays: 'None' }
			],
			[
				{ retention_days: 90, deployment_days: 'a/b?c=d&e#f', source: 'other' },
				{ days: '90', deployment: false, console: false, deploymentDays: 'a/b?c=d&e#f' }
			],
			[
				{ retention_days: 30, deployment_days: 1, source: 0 },
				{ days: '30', deployment: false, console: false, deploymentDays: '1' }
			],
			[
				{ retention_days: 90, deployment_days: 90, source: {} },
				{ days: '90', deployment: false, console: false, deploymentDays: '90' }
			],
			[
				{ retention_days: 1, deployment_days: 90, source: true },
				{ days: '1', deployment: false, console: false, deploymentDays: '90' }
			],
			[
				{ retention_days: null, deployment_days: '12', source: ['x'] },
				{ days: 'None', deployment: false, console: false, deploymentDays: '12' }
			],
			[{ retention_days: '' }, { days: '', deployment: false, console: false, deploymentDays: '' }],
			[
				{ retention_days: 90, deployment_days: null, source: 'other' },
				{ days: '90', deployment: false, console: false, deploymentDays: 'None' }
			],
			[
				{ retention_days: 30, deployment_days: [], source: 'deployment' },
				{ days: '30', deployment: true, console: false }
			],
			[
				{ retention_days: 30, deployment_days: 90, source: 'deployment' },
				{ days: '30', deployment: true, console: false, deploymentDays: '90' }
			],
			[
				{ retention_days: '96\ud83d\ude00\u00e9t\u00e9word', deployment_days: 0, source: 0 },
				{
					days: '96\ud83d\ude00\u00e9t\u00e9word',
					deployment: false,
					console: false,
					deploymentDays: '0'
				}
			],
			[
				{ retention_days: null, deployment_days: [], source: 'deployment' },
				{ days: 'None', deployment: true, console: false }
			],
			[['x'], { days: '', deployment: false, console: false, deploymentDays: '' }],
			[
				{ retention_days: 90, deployment_days: 1, source: '' },
				{ days: '90', deployment: false, console: false, deploymentDays: '1' }
			],
			[
				{ retention_days: 7, deployment_days: { a: 1 }, source: 1 },
				{ days: '7', deployment: false, console: false }
			],
			[
				{ retention_days: null, deployment_days: 90 },
				{ days: 'None', deployment: false, console: false, deploymentDays: '90' }
			],
			[
				{ deployment_days: 0, source: { a: 1 } },
				{ days: '', deployment: false, console: false, deploymentDays: '0' }
			],
			[
				{ deployment_days: 2.5, source: false },
				{ days: '', deployment: false, console: false, deploymentDays: '2.5' }
			],
			[
				{ retention_days: 30, deployment_days: 2.5, source: 2.5 },
				{ days: '30', deployment: false, console: false, deploymentDays: '2.5' }
			],
			[{ retention_days: [] }, { deployment: false, console: false, deploymentDays: '' }]
		];
		for (const [given, parts] of cases) {
			const made = activity.retentionOf(given);
			if (parts === null) expect(made, JSON.stringify(given)).toBeNull();
			else
				for (const [key, value] of Object.entries(parts))
					expect((made as any)?.[key], `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('pages as _runs.html did: what is shown of how many, Newer and Older none at either end', () => {
		const cases: [activity.Filters, bigint, number, unknown, (string | null)[]][] = [
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: '',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 7n
				},
				100n,
				7,
				1,
				[
					'Showing 101\u2013107 of 1',
					'/activity?kind=ingest&status=ok&interaction_id=7&offset=50',
					null
				]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				100n,
				50,
				1,
				['Showing 101\u2013150 of 1', '/activity?status=ok&words=a%20b%26c&offset=50', null]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: '',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 0n
				},
				50n,
				0,
				0,
				['Showing 0\u201350 of 0', '/activity?kind=ingest&interaction_id=0&offset=0', null]
			],
			[
				{
					kind: '',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				150n,
				1,
				51,
				['Showing 151\u2013151 of 51', '/activity?words=a%20b%26c&agent=x&offset=100', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 7n
				},
				50n,
				0,
				50,
				[
					'Showing 0\u201350 of 50',
					'/activity?status=ok&words=a%20b%26c&interaction_id=7&offset=0',
					null
				]
			],
			[
				{
					kind: '',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				0n,
				50,
				150,
				['Showing 1\u201350 of 150', null, '/activity?words=a%20b%26c&agent=x&offset=50']
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: '',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 0n
				},
				100n,
				1,
				200,
				[
					'Showing 101\u2013101 of 200',
					'/activity?kind=ingest&interaction_id=0&offset=50',
					'/activity?kind=ingest&interaction_id=0&offset=150'
				]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				150n,
				50,
				0,
				[
					'Showing 151\u2013200 of 0',
					'/activity?status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=100',
					null
				]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				0n,
				7,
				true,
				['Showing 1\u20137 of True', null, null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 7n
				},
				0n,
				0,
				1,
				['Showing 0\u20130 of 1', null, null]
			],
			[
				{
					kind: '',
					status: '',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				100n,
				1,
				200,
				[
					'Showing 101\u2013101 of 200',
					'/activity?agent=x&offset=50',
					'/activity?agent=x&offset=150'
				]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: '',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				0n,
				1,
				true,
				['Showing 1\u20131 of True', null, null]
			],
			[
				{
					kind: '',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				0n,
				7,
				100,
				['Showing 1\u20137 of 100', null, '/activity?words=a%20b%26c&offset=50']
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				50n,
				7,
				true,
				[
					'Showing 51\u201357 of True',
					'/activity?kind=ingest&words=a%20b%26c&agent=x&offset=0',
					null
				]
			],
			[
				{ kind: '', status: 'ok', words: '', actor: '', agent: '', doc_id: '', interaction_id: 0n },
				0n,
				0,
				false,
				['Showing 0\u20130 of False', null, null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 0n
				},
				0n,
				50,
				200,
				[
					'Showing 1\u201350 of 200',
					null,
					'/activity?status=ok&words=a%20b%26c&interaction_id=0&offset=50'
				]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 7n
				},
				150n,
				50,
				120.5,
				[
					'Showing 151\u2013200 of 120.5',
					'/activity?status=ok&words=a%20b%26c&agent=x&interaction_id=7&offset=100',
					null
				]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: '',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 7n
				},
				49n,
				0,
				150,
				[
					'Showing 0\u201349 of 150',
					'/activity?kind=ingest&status=ok&interaction_id=7&offset=0',
					'/activity?kind=ingest&status=ok&interaction_id=7&offset=99'
				]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				50n,
				7,
				51,
				[
					'Showing 51\u201357 of 51',
					'/activity?status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=0',
					null
				]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				150n,
				1,
				200,
				['Showing 151\u2013151 of 200', '/activity?status=ok&agent=x&offset=100', null]
			],
			[
				{ kind: '', status: 'ok', words: '', actor: '', agent: '', doc_id: '', interaction_id: 7n },
				51n,
				7,
				true,
				['Showing 52\u201358 of True', '/activity?status=ok&interaction_id=7&offset=1', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				1n,
				0,
				true,
				['Showing 0\u20131 of True', '/activity?status=ok&agent=x&offset=0', null]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: 0n },
				100n,
				7,
				true,
				['Showing 101\u2013107 of True', '/activity?interaction_id=0&offset=50', null]
			],
			[
				{
					kind: '',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 7n
				},
				1n,
				0,
				false,
				[
					'Showing 0\u20131 of False',
					'/activity?words=a%20b%26c&agent=x&interaction_id=7&offset=0',
					null
				]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				150n,
				50,
				1,
				[
					'Showing 151\u2013200 of 1',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=100',
					null
				]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				0n,
				0,
				0,
				['Showing 0\u20130 of 0', null, null]
			],
			[
				{
					kind: '',
					status: '',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				50n,
				7,
				150,
				['Showing 51\u201357 of 150', '/activity?agent=x&offset=0', '/activity?agent=x&offset=100']
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				100n,
				0,
				101,
				[
					'Showing 0\u2013100 of 101',
					'/activity?kind=ingest&words=a%20b%26c&agent=x&offset=50',
					null
				]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: null },
				100n,
				50,
				200,
				['Showing 101\u2013150 of 200', '/activity?offset=50', '/activity?offset=150']
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 7n
				},
				50n,
				0,
				120.5,
				[
					'Showing 0\u201350 of 120.5',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&interaction_id=7&offset=0',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&interaction_id=7&offset=100'
				]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				1n,
				0,
				1,
				['Showing 0\u20131 of 1', '/activity?kind=ingest&status=ok&words=a%20b%26c&offset=0', null]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				51n,
				7,
				200,
				[
					'Showing 52\u201358 of 200',
					'/activity?kind=ingest&agent=x&interaction_id=0&offset=1',
					'/activity?kind=ingest&agent=x&interaction_id=0&offset=101'
				]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				51n,
				50,
				51,
				[
					'Showing 52\u2013101 of 51',
					'/activity?kind=ingest&status=ok&agent=x&interaction_id=0&offset=1',
					null
				]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: '',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				0n,
				50,
				50,
				['Showing 1\u201350 of 50', null, null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 0n
				},
				51n,
				50,
				100,
				[
					'Showing 52\u2013101 of 100',
					'/activity?status=ok&words=a%20b%26c&interaction_id=0&offset=1',
					null
				]
			],
			[
				{
					kind: '',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 7n
				},
				0n,
				0,
				150,
				['Showing 0\u20130 of 150', null, '/activity?words=a%20b%26c&interaction_id=7&offset=50']
			],
			[
				{
					kind: '',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				50n,
				1,
				50,
				['Showing 51\u201351 of 50', '/activity?status=ok&agent=x&offset=0', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				0n,
				50,
				1,
				['Showing 1\u201350 of 1', null, null]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 7n
				},
				0n,
				50,
				100,
				[
					'Showing 1\u201350 of 100',
					null,
					'/activity?kind=ingest&words=a%20b%26c&agent=x&interaction_id=7&offset=50'
				]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: 0n },
				100n,
				1,
				0,
				['Showing 101\u2013101 of 0', '/activity?interaction_id=0&offset=50', null]
			],
			[
				{
					kind: '',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 7n
				},
				0n,
				0,
				50,
				['Showing 0\u20130 of 50', null, null]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 7n
				},
				0n,
				7,
				100,
				[
					'Showing 1\u20137 of 100',
					null,
					'/activity?kind=ingest&words=a%20b%26c&interaction_id=7&offset=50'
				]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				49n,
				1,
				150,
				[
					'Showing 50\u201350 of 150',
					'/activity?status=ok&words=a%20b%26c&offset=0',
					'/activity?status=ok&words=a%20b%26c&offset=99'
				]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				0n,
				50,
				100,
				['Showing 1\u201350 of 100', null, '/activity?kind=ingest&status=ok&agent=x&offset=50']
			],
			[
				{
					kind: '',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				150n,
				7,
				150,
				['Showing 151\u2013157 of 150', '/activity?status=ok&agent=x&offset=100', null]
			],
			[
				{
					kind: '',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 0n
				},
				0n,
				0,
				150,
				['Showing 0\u20130 of 150', null, '/activity?words=a%20b%26c&interaction_id=0&offset=50']
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				0n,
				0,
				51,
				['Showing 0\u20130 of 51', null, '/activity?status=ok&words=a%20b%26c&offset=50']
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				0n,
				50,
				1,
				['Showing 1\u201350 of 1', null, null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				100n,
				1,
				true,
				['Showing 101\u2013101 of True', '/activity?status=ok&words=a%20b%26c&offset=50', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				50n,
				0,
				false,
				['Showing 0\u201350 of False', '/activity?status=ok&agent=x&offset=0', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				51n,
				7,
				120.5,
				[
					'Showing 52\u201358 of 120.5',
					'/activity?status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=1',
					'/activity?status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=101'
				]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: '',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 7n
				},
				150n,
				7,
				51,
				['Showing 151\u2013157 of 51', '/activity?kind=ingest&interaction_id=7&offset=100', null]
			]
		];
		for (const [filters, offset, count, total, [shown, newer, older]] of cases)
			expect(
				activity.pagingOf(filters, offset, count, total),
				JSON.stringify([String(offset), count, total])
			).toEqual({ shown, newer, older });
	});
});
