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
			],
			[
				{ started_at: '2026-12-14T22:30:27.667392+12:30', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:07.994729+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:20.836647+00:00', duration_ms: '' },
					{ started_at: '2026-12-13T22:45:29.223449-11:15', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:03.264482Z', duration_ms: false },
					{ started_at: '2026-12-14T15:29:58.873811+05:30', duration_ms: '1500' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['60.9', '39.1'],
					['0.0', '1.0'],
					['0.0', '58.7']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:01.834867+00:00', duration_ms: 1500 },
				[
					{ started_at: '2026-12-14T10:00:21.434665Z', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:07.639881+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:09.086529+00:00', duration_ms: '' },
					{ duration_ms: 3 },
					{ started_at: '2100-02-29T00:00:00', duration_ms: 999999999 }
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
				{ started_at: '2026-12-14T10:00:02.500107+00:00', duration_ms: 2.9 },
				[
					{ started_at: '2026-12-14T10:00:17.300641', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:04.545308+00:00', duration_ms: 3 }
				],
				[
					['93.7', '6.3'],
					['12.9', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:00.241343+00:00', duration_ms: '1_000' }, [], []],
			[
				{ started_at: '2026-12-14T10:00:02.419309+00:00', duration_ms: ' 42 ' },
				[
					{ started_at: '2026-12-14T10:00:01.350627', duration_ms: false },
					{ started_at: '2026-12-14T10:00:17.524977+00:00', duration_ms: false }
				],
				[
					['0.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T24:00:00', duration_ms: true },
				[
					{ started_at: '2026-12-14T10:00:18.265879+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:06.945933+00:00', duration_ms: 0 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:17.791700Z', duration_ms: 2.9 },
				[{ started_at: '2026-12-14T11:00:09.779501+01:00', duration_ms: 0 }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:21.170872+00:00', duration_ms: true },
				[{ started_at: '2026-12-14T10:00:20.294688+00:00', duration_ms: 1 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:02.184542+00:00', duration_ms: 1000.0 },
				[{ started_at: '2026-12-14T10:00:28.891673', duration_ms: null }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:04.408770+00:00', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T10:00:25.104457+00:00', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:18.218107+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:20.697274+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:00.619238+00:00', duration_ms: false },
					{ duration_ms: false }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: null, duration_ms: 1 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:13.896449', duration_ms: 0 },
				[{ duration_ms: 3 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-02-30T10:00:00', duration_ms: 2.9 },
				[{ started_at: '2026-12-14T10:00:29.406415+00:00', duration_ms: 12000 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:03.931567+00:00', duration_ms: false },
				[
					{ started_at: null, duration_ms: 29999 },
					{ started_at: '2026-12-14T09:59:58.500656+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:10.891712+00:00', duration_ms: 1 }
				],
				[
					['0.0', '100.0'],
					['0.0', '5.0'],
					['23.2', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:06.815714+00:00', duration_ms: true },
				[
					{ started_at: '2026-12-14T10:00:23.601177+00:00', duration_ms: 12000 },
					{ started_at: null, duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:24.844858+00:00', duration_ms: ' 42 ' },
					{ duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:26.459479+00:00', duration_ms: 2.9 }
				],
				[
					['56.0', '40.0'],
					['0.0', '3.3'],
					['60.1', '1.0'],
					['0.0', '100.0'],
					['65.5', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:03.895501+00:00', duration_ms: null },
				[{ started_at: '2026-12-14T10:00:12.393075+00:00', duration_ms: 1 }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:17.551663Z', duration_ms: false },
				[
					{ started_at: '2026-12-14T12:45:27.006156+02:45', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:00.667206+00:00', duration_ms: false },
					{ started_at: '2026-12-13T23:00:12.307071-11:00', duration_ms: null },
					{ started_at: '2026-12-14T10:00:16.731884+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:22.994431+00:00', duration_ms: null }
				],
				[
					['31.5', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['18.1', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:25.963032Z', duration_ms: 29999 },
				[
					{ started_at: '2026-12-14T10:00:19.237877+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:06.218928Z', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:10.349783+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T17:00:09.806006+07:00', duration_ms: 29999 },
					{ started_at: null, duration_ms: 1 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '40.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00.178060Z', duration_ms: '1_000' },
				[
					{ duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:15.120195+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:06.004133+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:11.648718+00:00', duration_ms: '1_000' }
				],
				[
					['0.0', '10.0'],
					['100.0', '1.0'],
					['39.0', '1.0'],
					['76.8', '6.7']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:16.857101+00:00', duration_ms: 999999999 },
				[{ started_at: '2026-12-14T10:00:03.985165+00:00', duration_ms: ' 42 ' }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:11.886752+00:00', duration_ms: 250 },
				[
					{ started_at: '2026-12-14T04:44:58.043660-05:15', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:18.652925Z', duration_ms: 250 }
				],
				[
					['0.0', '1.0'],
					['96.4', '3.6']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:26.272204+00:00', duration_ms: ' 42 ' },
				[
					{ started_at: '2026-12-14T20:30:16.133920+10:30', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:14.759995+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:02.963489+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T19:45:05.807008+09:45', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:11.272440+00:00', duration_ms: 12000 }
				],
				[
					['0.0', '1.3'],
					['0.0', '100.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '40.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:24.895612+00:00', duration_ms: 29999 },
				[
					{ started_at: '2026-12-14T10:00:00.369425+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:26.842950', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:11.145642+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:27.980378+00:00', duration_ms: 1 }
				],
				[
					['0.0', '40.0'],
					['6.5', '1.0'],
					['0.0', '1.0'],
					['10.3', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:16.246688', duration_ms: 250 },
				[
					{ started_at: '2026-12-14T16:30:06.903561+06:30', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:24.213668+00:00', duration_ms: 7 },
					{ started_at: null, duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:09.274262+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T14:00:08.251979+04:00', duration_ms: 999999999 }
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
				{ started_at: '2026-12-14T24:00:00', duration_ms: '1_000' },
				[
					{ started_at: '2026-12-14T09:59:59.303673+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:12.217164', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:09.485748+00:00', duration_ms: '' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 7 },
				[
					{ started_at: '', duration_ms: 1500 },
					{ started_at: '', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:16.008511+00:00', duration_ms: null }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:25.185250Z', duration_ms: 3 },
				[
					{ started_at: '2026-12-14T10:00:15.031799+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:04.750786', duration_ms: true },
					{ started_at: '2026-12-14T10:00:22.636609+00:00', duration_ms: 1500 }
				],
				[
					['0.0', '26.7'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:27.770529+00:00', duration_ms: false },
				[
					{ started_at: '2026-12-14T10:00:06.119097+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:21.305819+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:22.350888Z', duration_ms: 7 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:08.912240+00:00' },
				[
					{ duration_ms: ' 42 ' },
					{ started_at: '2026-12-13T23:00:07.034168-11:00', duration_ms: 1 },
					{ started_at: '2026-12-14T03:00:14.460663-07:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:11.579930+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:09.906939+00:00', duration_ms: '1500' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['93.3', '6.7'],
					['44.8', '1.0'],
					['16.7', '25.2']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:24.260835+00:00', duration_ms: 0 },
				[{ started_at: '2026-12-14T10:00:00.429398+00:00', duration_ms: '1_000' }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:21.134103+00:00', duration_ms: '1500' },
				[
					{ started_at: '2026-12-14T10:00:13.542795', duration_ms: 999999999 },
					{ started_at: null, duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:16.755433+00:00', duration_ms: true }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:23.537649+00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:13.810383+00:00', duration_ms: 0 },
					{ duration_ms: 0 },
					{ started_at: '2026-12-14T09:59:59.855055+00:00', duration_ms: 7 },
					{ duration_ms: 999999999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:21.856569Z', duration_ms: '1500' },
				[
					{ started_at: '2026-12-14T10:00:01.958301', duration_ms: null },
					{ started_at: '2026-12-14T10:00:04.570965+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T20:30:18.784629+10:30', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:18.195774Z', duration_ms: 29999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '3.3'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:04.465323+00:00', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:10.347761+00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:21.158570Z', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:27.831457+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T09:59:59.487303+00:00', duration_ms: '' }
				],
				[
					['25.2', '4.3'],
					['71.4', '6.4'],
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:08.474172+00:00', duration_ms: 250 },
				[
					{ started_at: '2026-12-14T10:00:08.629464+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:17.944060', duration_ms: true },
					{ started_at: '2026-12-14T10:00:16.596563Z', duration_ms: '' },
					{ duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:22.019779Z', duration_ms: 1 }
				],
				[
					['1.1', '1.0'],
					['69.9', '1.0'],
					['60.0', '1.0'],
					['0.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T13:00:27.090366+03:00', duration_ms: 1000.0 },
				[
					{ started_at: '2026-12-14T10:00:13.896529+00:00', duration_ms: 1000.0 },
					{ duration_ms: 3 },
					{ started_at: null, duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:02.183585+00:00', duration_ms: 400 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '40.0']
				]
			],
			[
				{ started_at: '2026-12-14T15:30:04.523751+05:30', duration_ms: 1500 },
				[
					{ started_at: '2026-12-14T10:00:29.778882', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:00.002626+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:12.418825+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T02:00:22.446987-08:00', duration_ms: false }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:01.867039+00:00', duration_ms: 0 }, [], []],
			[
				{ started_at: '2026-12-14T21:30:25.533475+11:30', duration_ms: 3 },
				[
					{ started_at: '2026-12-14T10:00:27.041021+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:14.065975+00:00', duration_ms: 7 }
				],
				[
					['97.3', '2.7'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:08.237538+00:00', duration_ms: 250 }, [], []],
			[{ started_at: '2026-12-14T10:00:04.079135+00:00', duration_ms: 29999 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:28.238959+00:00', duration_ms: ' 42 ' },
				[
					{ started_at: null, duration_ms: '' },
					{ started_at: '1900-02-29T00:00:00', duration_ms: 1 },
					{ started_at: null, duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:24.385645+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:05.612581Z', duration_ms: '1500' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '16.7'],
					['0.0', '100.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:29.712110+00:00', duration_ms: 1 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:02.461507+00:00', duration_ms: 1500 },
				[
					{ started_at: '2026-12-14T10:00:04.994589', duration_ms: 29999 },
					{ started_at: null, duration_ms: 2.9 },
					{ started_at: '2026-12-14T15:00:18.028268+05:00', duration_ms: 250 }
				],
				[
					['7.8', '92.2'],
					['0.0', '1.0'],
					['47.9', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:19.540098+00:00', duration_ms: 7 },
				[{ started_at: '2026-12-14T06:00:06.027852-04:00', duration_ms: true }],
				[['0.0', '14.3']]
			],
			[{ started_at: '2026-12-14T10:00:15.733482Z', duration_ms: 400 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:24.364904+00:00' },
				[
					{ started_at: '2026-12-14T10:00:18.083115+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T00:30:11.391919-09:30', duration_ms: true }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:01.519935Z', duration_ms: true },
				[
					{ started_at: '2026-12-14T10:00:16.861777Z', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:26.578896+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:27.452183Z', duration_ms: false },
					{ started_at: '2026-12-14T10:00:06.235536+00:00', duration_ms: 3 }
				],
				[
					['59.2', '3.9'],
					['96.6', '1.0'],
					['100.0', '1.0'],
					['18.2', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:06.812373', duration_ms: false },
				[
					{ started_at: '2026-12-14T10:00:10.346296Z', duration_ms: 1 },
					{ started_at: '2026-12-14T01:29:59.748531-08:30', duration_ms: 1500 },
					{ started_at: null, duration_ms: '1500' }
				],
				[
					['100.0', '1.0'],
					['0.0', '42.4'],
					['0.0', '42.4']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:13.028145+00:00', duration_ms: 2.9 },
				[{ started_at: '2026-12-14T10:00:06.117954+00:00', duration_ms: true }],
				[['0.0', '50.0']]
			],
			[{ started_at: '2026-12-14T10:00:26.155521+00:00', duration_ms: '1500' }, [], []],
			[{ started_at: '2026-12-14T10:00:02.950305+00:00', duration_ms: 250 }, [], []],
			[{ started_at: '2026-12-14T10:00:21.900236+00:00', duration_ms: 0 }, [], []],
			[{ started_at: '2026-12-14T10:00:02.092565+00:00', duration_ms: null }, [], []],
			[
				{ started_at: '2026-12-14T10:00:09.323048+00:00', duration_ms: '1500' },
				[
					{ started_at: '2026-12-14T10:00:16.833140+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:21.599577+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:16.717775+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:16.398950+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T09:59:58.471424+00:00', duration_ms: 0 }
				],
				[
					['61.2', '1.0'],
					['100.0', '1.0'],
					['60.2', '1.0'],
					['57.6', '3.3'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:01.561869', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T10:00:23.811970+00:00', duration_ms: 1 },
					{ started_at: '1616-04-07T01:30:00-08:30', duration_ms: false },
					{ started_at: '2026-12-14T10:00:22.497514+00:00', duration_ms: '1_000' }
				],
				[
					['100.0', '1.0'],
					['0.0', '1.0'],
					['94.1', '4.5']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:16.611673' },
				[
					{ started_at: '2026-12-14T10:00:14.923687Z', duration_ms: 250 },
					{ started_at: null, duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:29.637896+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:23.371502+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:18.713664Z', duration_ms: '' }
				],
				[
					['0.0', '1.9'],
					['0.0', '7.7'],
					['100.0', '1.0'],
					['51.9', '3.1'],
					['16.1', '1.0']
				]
			],
			[
				{ started_at: '2026-12-13T22:30:16.995626-11:30', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:29.488953+00:00', duration_ms: 0 },
					{ started_at: null, duration_ms: true }
				],
				[
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:29.464281', duration_ms: false },
				[
					{ started_at: '2026-12-14T10:00:11.293864+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:15.918167+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:22.803502+00:00', duration_ms: 29999 },
					{ duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:06.424633+00:00', duration_ms: 400 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-13T23:45:08.057115-10:15', duration_ms: 999999999 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:20.563303Z', duration_ms: 1500 },
				[
					{ started_at: '2026-12-14T10:00:20.069977Z', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:26.557619+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:22.436467+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T09:59:58.504832+00:00', duration_ms: '' },
					{ duration_ms: 29999 }
				],
				[
					['0.0', '1.0'],
					['20.0', '1.0'],
					['6.2', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: null, duration_ms: '1_000' },
				[
					{ started_at: '2026-12-14T12:30:24.133201+02:30', duration_ms: ' 42 ' },
					{ started_at: null, duration_ms: false },
					{ started_at: '2026-12-14T10:00:00z', duration_ms: 1000.0 }
				],
				[
					['0.0', '4.2'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:09.757533Z', duration_ms: '' },
				[
					{ started_at: '2026-12-14T06:00:27.461529-04:00', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:25.599568+00:00', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:22.773232Z', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:03.475731+00:00', duration_ms: null },
					{ started_at: null, duration_ms: 999999999 }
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
				{ started_at: null, duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:08.581427+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:15.283498Z', duration_ms: '1_000' },
					{ duration_ms: '1500' }
				],
				[
					['0.0', '26.7'],
					['0.0', '66.7'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:08.306238', duration_ms: '1_000' },
				[
					{ started_at: '2026-12-14T15:45:27.160584+05:45', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:01.819574+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T09:59:58.571741', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:24.151418+00:00', duration_ms: 400 }
				],
				[
					['95.0', '5.0'],
					['0.0', '1.0'],
					['0.0', '60.4'],
					['79.8', '2.0']
				]
			],
			[
				{ started_at: null, duration_ms: 1 },
				[
					{ started_at: '2026-12-14T09:59:59.417972+00:00', duration_ms: null },
					{ started_at: '2026-12-14T10:00:23.167474+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:18.237567+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:00.546893+00:00', duration_ms: true }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:20.857602+00:00', duration_ms: false },
				[
					{ started_at: '2026-12-14T20:30:14.984949+10:30', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:22.219650Z', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:26.728074+00:00', duration_ms: '1500' }
				],
				[
					['0.0', '1.0'],
					['18.5', '1.0'],
					['79.6', '20.4']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:08.184697+00:00' },
				[
					{ started_at: null, duration_ms: null },
					{ started_at: '2026-12-14T10:00:00.123393+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:24.163447+00:00', duration_ms: 999999999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-13T22:30:19.088720-11:30', duration_ms: 250 },
				[
					{ started_at: '2026-12-14T10:00:16.316828', duration_ms: 3 },
					{ started_at: '2026-12-14T06:00:22.801185-04:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:06.060517+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:04.840173+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:11.272340Z', duration_ms: true }
				],
				[
					['0.0', '1.0'],
					['100.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.1'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '0000-01-01T00:00:00', duration_ms: 1000.0 },
				[
					{ started_at: '2026-12-14T10:00:18.395452+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:00z', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:05.824990+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:26.095397+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:18.185925', duration_ms: true }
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
				{ started_at: '2026-12-14T10:00:03.995354+00:00', duration_ms: 12000 },
				[
					{ duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:20.810116+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:15.842160+00:00', duration_ms: '1_000' },
					{ duration_ms: 999999999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T15:00:25.235009+05:00', duration_ms: 250 },
				[
					{ started_at: '2026-12-15T10:00:00+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:20.582687Z', duration_ms: null }
				],
				[
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T14:30:19.423439+04:30', duration_ms: 0 },
				[
					{ started_at: null, duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:24.419960Z', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:00.', duration_ms: '1_000' }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:20.106771+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:04.268838+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:14.432404+00:00', duration_ms: 0 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:12.323547+00:00', duration_ms: 0 },
				[
					{ started_at: null, duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T05:45:13.123859-04:15', duration_ms: true }
				],
				[
					['0.0', '5.2'],
					['99.9', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:03.929873+00:00', duration_ms: 250 },
				[
					{ started_at: '2026-12-14T10:00:14.766642+00:00', duration_ms: 1 },
					{ duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:17.640643+00:00', duration_ms: 1 }
				],
				[
					['36.1', '1.0'],
					['0.0', '100.0'],
					['45.7', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:24.728573+00:00', duration_ms: 12000 }, [], []],
			[
				{ started_at: null, duration_ms: false },
				[
					{ started_at: '2026-12-14T09:59:59.575823+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:26.093087+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:14.827333+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:03.676721+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:05.997586+00:00', duration_ms: 250 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '16.7']
				]
			],
			[
				{ started_at: '2026-12-14T24:00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:05.085521+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:18.245855+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:00.677258+00:00', duration_ms: '' },
					{ started_at: null, duration_ms: 0 },
					{ started_at: null, duration_ms: 250 }
				],
				[
					['0.0', '16.8'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:11.920855Z', duration_ms: 2.9 },
				[
					{ started_at: '2026-12-14T10:00:12.761567+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T09:59:59.014974+00:00', duration_ms: '1_000' }
				],
				[
					['84.1', '1.0'],
					['0.0', '100.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:07.899650+00:00', duration_ms: 999999999 }, [], []],
			[
				{ started_at: '2026-12-14T10:60:00' },
				[
					{ started_at: '2026-12-14T10:00:03.864759+00:00', duration_ms: 1500 },
					{ duration_ms: true },
					{ started_at: '2026-12-14T10:00:12.626363+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:26.347539Z', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:03.755705+00:00', duration_ms: 3 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:16.076237Z', duration_ms: ' 42 ' }, [], []],
			[
				{ started_at: '2026-12-14T09:59:59.221222+00:00', duration_ms: '1500' },
				[
					{ duration_ms: '' },
					{ duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:24.388608+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T09:59:58.225534+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:17.186355+00:00', duration_ms: '1_000' }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00z', duration_ms: '' },
				[
					{ duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:19.532928+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:02.295855', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:01.299225', duration_ms: null },
					{ started_at: '2026-12-14T10:00:28.829061+00:00', duration_ms: ' 42 ' }
				],
				[
					['0.0', '40.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '4.2']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:08.623947+00:00' },
				[
					{ started_at: '2026-12-14T10:00:17.337215+00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:03.729806+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:25.208797+00:00', duration_ms: 250 },
					{ started_at: null, duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:12.323171', duration_ms: '1_000' }
				],
				[
					['51.8', '5.9'],
					['0.0', '1.0'],
					['98.5', '1.5'],
					['0.0', '5.9'],
					['22.0', '5.9']
				]
			],
			[
				{ started_at: '2026-12-14T15:44:58.234496+05:45', duration_ms: true },
				[
					{ started_at: '2026-12-14T13:00:12.681942+03:00', duration_ms: 250 },
					{ duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:08.471244', duration_ms: 0 }
				],
				[
					['98.3', '1.7'],
					['0.0', '1.0'],
					['69.6', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00.787061Z', duration_ms: 2.9 },
				[
					{ duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:27.374815+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:18.070330+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T20:45:01.077058+10:45', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:22.632772+00:00', duration_ms: 1 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:27.222917+00:00', duration_ms: 2.9 }, [], []],
			[{ started_at: '2026-12-14T10:00:01.804339Z', duration_ms: 29999 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:00.077873+00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:10.313729+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:14.878107+00:00', duration_ms: '1500' }
				],
				[
					['62.8', '1.0'],
					['90.8', '9.2']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:20.125544Z', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T09:59:58.028526+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:06.596114+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:15.237825+00:00', duration_ms: 29999 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:21.010304+00:00' },
				[
					{ started_at: '2026-12-14T10:00:09.561430+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:07.242357+00:00', duration_ms: 29999 }
				],
				[
					['0.0', '1.3'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:01.486690+00:00', duration_ms: 1 },
				[{ started_at: '2026-12-14T10:00:13.694159+00:00', duration_ms: 1 }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:29.477464Z', duration_ms: 12000 },
				[
					{ started_at: '2026-12-14T10:00:08.269796+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:28.757796+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T08:45:21.608547-01:15', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:20.441615+00:00', duration_ms: ' 42 ' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '3.3'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:06.966297+00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-13T22:00:02.793556-12:00', duration_ms: '' },
					{ duration_ms: 1500 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-13T11:00:00+01:00', duration_ms: ' 42 ' },
				[
					{ started_at: '2026-12-14T10:00:27.763531+00:00', duration_ms: null },
					{ started_at: '2026-12-14T10:00:22.447624', duration_ms: 250 }
				],
				[
					['100.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:23.846180+00:00', duration_ms: '1500' },
				[
					{ started_at: null, duration_ms: true },
					{ started_at: '2026-12-14T10:00:09.806029+00:00', duration_ms: ' 42 ' }
				],
				[
					['0.0', '1.0'],
					['0.0', '2.8']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:17.918681+00:00', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:28.558882Z', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:00+24:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:22.029777+00:00', duration_ms: 250 }
				],
				[
					['96.4', '3.6'],
					['0.0', '1.0'],
					['37.2', '2.3']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:17.555320', duration_ms: 12000 },
				[
					{ started_at: '2026-12-14T10:00:12.654009Z', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:21.672993+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:12.896826+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:09.033533+00:00', duration_ms: false }
				],
				[
					['0.0', '1.0'],
					['34.3', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:27.716546+00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:00.370916+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:14.531156+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:17.154568+00:00', duration_ms: true }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: ' 42 ' },
				[
					{ started_at: '2026-12-14T09:59:58.224321Z', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:22.813841', duration_ms: false },
					{ started_at: '2026-12-14T10:00:22.862986+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:23.388624+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T18:00:17.062893+08:00', duration_ms: 2.9 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-13T22:45:13.480865-11:15', duration_ms: 400 }, [], []],
			[
				{ started_at: '2026-12-13T23:00:07.984022-11:00', duration_ms: 29999 },
				[
					{ started_at: '2026-12-14T07:45:27.413198-02:15', duration_ms: ' 42 ' },
					{ started_at: '9966-11-19T09:30:00-00:30', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:01.758362', duration_ms: '1_000' }
				],
				[
					['0.0', '1.0'],
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:24.358245+00:00', duration_ms: 12000 },
				[
					{ started_at: '2026-12-14T10:00:18.407724Z', duration_ms: '1500' },
					{ started_at: '2026-12-14T16:45:05.880778+06:45', duration_ms: false },
					{ started_at: '2026-12-14T10:00:24.420586+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:07.583701Z', duration_ms: ' 42 ' }
				],
				[
					['0.0', '12.5'],
					['0.0', '1.0'],
					['0.5', '12.5'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:04.959911+00:00', duration_ms: true },
				[
					{ started_at: '2026-12-13T22:00:18.157990-12:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:23.038084+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:02.483388+00:00', duration_ms: 3 }
				],
				[
					['73.0', '1.0'],
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:25.399193+00:00', duration_ms: 2.9 },
				[
					{ started_at: '2026-12-14T10:00:26.146409+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:11.521845+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:28.116545+00:00', duration_ms: 29999 }
				],
				[
					['2.3', '1.0'],
					['0.0', '1.0'],
					['8.3', '91.7']
				]
			],
			[{ started_at: '9966-11-19T10:00:00', duration_ms: 1 }, [], []],
			[
				{ started_at: '2026-12-14T07:30:15.676624-02:30', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:01.371480', duration_ms: null },
					{ started_at: '2026-12-14T10:00:04.843415+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:15.394100+00:00', duration_ms: 0 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00z', duration_ms: 999999999 },
				[
					{ started_at: '2026-12-14T10:00:26.687260+00:00', duration_ms: true },
					{ started_at: '2026-12-13T10:00:00+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:23.395811+00:00', duration_ms: null }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:15.736380Z' },
				[
					{ duration_ms: 0 },
					{ started_at: '2026-12-14T21:30:16.179756+11:30', duration_ms: 1000.0 },
					{ duration_ms: ' 42 ' }
				],
				[
					['0.0', '1.0'],
					['30.7', '69.3'],
					['0.0', '2.9']
				]
			],
			[{ started_at: null, duration_ms: 400 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:24.833031Z', duration_ms: 250 },
				[
					{ started_at: '2026-12-14T10:00:28.588355+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:08.102241+00:00', duration_ms: 250 },
					{ started_at: null, duration_ms: 0 },
					{ started_at: '2026-12-14T11:30:00.696976+01:30', duration_ms: true },
					{ started_at: '2026-12-14T10:00:25.387037+00:00', duration_ms: true }
				],
				[
					['99.9', '1.0'],
					['0.0', '6.7'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['14.7', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:09.371224+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:24.324858+00:00', duration_ms: '1500' },
					{ duration_ms: 12000 },
					{ duration_ms: true }
				],
				[
					['0.0', '1.0'],
					['0.0', '12.5'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-15T10:00:00Z' },
				[
					{ duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:12.123578+00:00', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:19.648953', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:01.973197+00:00', duration_ms: 1 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T09:59:59.409064+00:00', duration_ms: '' }, [], []],
			[
				{ started_at: '2026-12-14T10:00:12.448190', duration_ms: null },
				[
					{ started_at: '2100-02-29T00:00:00', duration_ms: 1000.0 },
					{ duration_ms: 2.9 },
					{ duration_ms: true },
					{ started_at: '2026-12-14T10:00:17.919071+00:00', duration_ms: 250 },
					{ duration_ms: 1000.0 }
				],
				[
					['0.0', '17.5'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['95.6', '4.4'],
					['0.0', '17.5']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:02.662058+00:00', duration_ms: null },
				[{ started_at: '2026-12-14T10:00:21.889680Z', duration_ms: 0 }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T03:45:09.458195-06:15', duration_ms: ' 42 ' },
				[{ started_at: '2026-12-14T18:30:14.114556+08:30', duration_ms: 0 }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:09.120147+00:00', duration_ms: 1500 },
				[
					{ started_at: '2026-12-14T00:30:23.490997-09:30', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:06.778490Z', duration_ms: 7 }
				],
				[
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:04.777112Z', duration_ms: ' 42 ' },
				[
					{ started_at: '2026-12-14T10:00:23.468887+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T08:00:27.560336-02:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:02.056151+00:00', duration_ms: null }
				],
				[
					['82.0', '6.6'],
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:04.918439+00:00', duration_ms: '' },
				[
					{ started_at: '2026-12-13T10:00:00+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:15.962213+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:22.778444+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:24.312340+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:09.783939+00:00', duration_ms: 999999999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: null, duration_ms: true },
				[
					{ started_at: '2026-12-14T09:59:59.013672+00:00', duration_ms: null },
					{ started_at: '2026-12-14T10:00:07.798191+00:00', duration_ms: 1 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: null, duration_ms: 1000.0 },
				[
					{ started_at: '2026-12-14T10:00:12.504279+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:05.406542+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:18.676734+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:23.500627+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:03.651484Z', duration_ms: 29999 }
				],
				[
					['0.0', '5.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-13T23:00:15.106394-11:00' },
				[
					{ started_at: '2026-12-14T10:00:08.456149+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:22.881549Z', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:23.910915+00:00', duration_ms: ' 42 ' }
				],
				[
					['0.0', '4.5'],
					['87.9', '11.3'],
					['99.5', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:03.547963+00:00', duration_ms: 12000 },
				[
					{ started_at: null, duration_ms: null },
					{ started_at: '2026-12-14T15:00:01.814656+05:00', duration_ms: null },
					{ started_at: '2026-12-14T15:45:17.956361+05:45', duration_ms: 7 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:08.774312Z', duration_ms: 29999 }, [], []],
			[
				{ started_at: '2026-12-14T03:00:11.911896-07:00', duration_ms: 1500 },
				[{ started_at: null, duration_ms: 12000 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:17.604047+00:00', duration_ms: 999999999 },
				[{ started_at: '2028-01-18T10:00:00+00:00', duration_ms: true }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:22.406047+00:00', duration_ms: 3 },
				[
					{ started_at: '2026-12-14T10:00:14.177254+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:23.297421+00:00', duration_ms: 3 },
					{ started_at: null, duration_ms: 400 }
				],
				[
					['0.0', '1.0'],
					['99.7', '1.0'],
					['0.0', '44.7']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:10.306355+00:00', duration_ms: 12000 },
				[{ started_at: '2026-12-14T10:00:06.854315+00:00', duration_ms: 1 }],
				[['0.0', '1.0']]
			],
			[{ started_at: '2026-12-14T14:30:15.689783+04:30', duration_ms: null }, [], []],
			[
				{ started_at: '2026-12-14T10:00:05.876814Z', duration_ms: 12000 },
				[
					{ started_at: '2026-12-14T10:00:01.056890+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T09:59:59.656562Z', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:00.299703+00:00', duration_ms: 0 },
					{ started_at: 'x', duration_ms: false },
					{ started_at: '2026-12-14T10:00:06.006612+00:00', duration_ms: true }
				],
				[
					['0.0', '12.5'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['1.1', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:19.505185+00:00', duration_ms: false }, [], []],
			[{ started_at: '2026-12-14T01:30:17.627045-08:30', duration_ms: 2.9 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:05.158414+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:01.188023+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:05.636382+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:06.323898', duration_ms: 1 },
					{ duration_ms: '' },
					{ started_at: '2026-12-14T10:00:19.801072', duration_ms: ' 42 ' }
				],
				[
					['0.0', '1.0'],
					['3.3', '1.0'],
					['7.9', '1.0'],
					['0.0', '1.0'],
					['99.7', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:26.373532', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:07.644696+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T09:59:59.120752+00:00', duration_ms: '1_000' },
					{ started_at: '2026-12-13T23:00:13.268937-11:00', duration_ms: 400 },
					{ started_at: '2026-12-14T09:59:58.855854+00:00', duration_ms: 7 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '40.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T17:30:15.095640+07:30', duration_ms: 250 },
				[
					{ started_at: '2026-12-14T21:00:13.533522+11:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:21.158973+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:16.446729+00:00', duration_ms: 29999 }
				],
				[
					['0.0', '1.0'],
					['19.3', '4.8'],
					['4.3', '95.7']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:26.545730', duration_ms: '1500' },
				[
					{ started_at: '2026-12-14T10:00:21.039391Z', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:22.198552Z', duration_ms: 3 }
				],
				[
					['0.0', '66.7'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T05:00:16.711866-05:00', duration_ms: null }, [], []],
			[
				{ started_at: '2026-12-14T05:30:20.665648-04:30', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:11.783912+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:08.868527+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:18.376580+00:00', duration_ms: '1500' },
					{ started_at: '0000-01-01T00:00:00', duration_ms: '' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-13T23:00:20.040395-11:00' },
				[
					{ started_at: '2026-12-14T10:00:00.', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:28.570090', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:09.300324Z', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:24.014617+00:00', duration_ms: false },
					{ started_at: null, duration_ms: 0 }
				],
				[
					['0.0', '7.3'],
					['41.5', '58.5'],
					['0.0', '1.0'],
					['19.4', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:10.186701+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:29.959482+00:00', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:04.153143+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:25.844431+00:00', duration_ms: '1_000' }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:03.970567+00:00', duration_ms: 29999 },
				[
					{ started_at: '2026-12-14T10:00:01.542607+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:05.427569+00:00', duration_ms: 1 }
				],
				[
					['0.0', '1.0'],
					['4.9', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:28.988643+00:00', duration_ms: 400 },
					{ started_at: null, duration_ms: 1 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:16.220618+00:00', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T10:00:29.103803+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T04:00:10.005300-06:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T09:00:10.196222-01:00', duration_ms: '1_000' }
				],
				[
					['99.7', '1.0'],
					['0.0', '1.0'],
					['0.0', '7.7']
				]
			],
			[{ started_at: '2026-12-14T10:00:25.918891+00:00', duration_ms: 250 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:21.278347+00:00', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T10:00:15.906785+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:18.330279Z', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:27.243004+00:00', duration_ms: 2.9 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 1 },
				[
					{ started_at: '2026-12-14T09:59:59.707780Z', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:26.229843+00:00', duration_ms: 2.9 }
				],
				[
					['0.0', '100.0'],
					['0.0', '28.6']
				]
			],
			[{ started_at: '2026-12-14T09:00:20.683606-01:00', duration_ms: 250 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:00+24:00', duration_ms: true },
				[{ started_at: '2026-12-14T04:00:18.636466-06:00', duration_ms: false }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '2026-12-13T23:45:22.085888-10:15', duration_ms: '1_000' },
				[
					{ started_at: '2026-12-14T14:30:10.962505+04:30', duration_ms: 12000 },
					{ started_at: '2026-12-13T22:45:12.897282-11:15', duration_ms: 1000.0 },
					{ duration_ms: 1 }
				],
				[
					['0.0', '100.0'],
					['0.0', '8.3'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:18.568135+00:00', duration_ms: 3 },
				[{ started_at: '2026-12-14T10:00:09.218979Z', duration_ms: 1 }],
				[['0.0', '33.3']]
			],
			[
				{ started_at: '2026-12-14T10:00:13.591188', duration_ms: 999999999 },
				[
					{ started_at: '2026-12-14T09:59:59.364085+00:00', duration_ms: true },
					{ started_at: '2026-12-14T17:45:18.232490+07:45', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:19.960730Z', duration_ms: 3 },
					{ duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:28.941629', duration_ms: 0 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:28.849948Z', duration_ms: '1_000' },
				[
					{ started_at: '2026-12-14T10:00:22.699514+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T09:59:58.812929+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:11.934597+00:00', duration_ms: null }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:14.306452+00:00', duration_ms: 1 },
				[
					{ started_at: null, duration_ms: null },
					{ started_at: '2026-12-14T10:00:26.908973+00:00', duration_ms: 7 }
				],
				[
					['0.0', '1.0'],
					['99.9', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T22:00:10.121633+12:00', duration_ms: 400 },
				[{ started_at: '+2026-12-14T10:00:00', duration_ms: null }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '2026-12-15T10:00:00+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:09.380510+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:01.505628Z', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:18.288490', duration_ms: 29999 },
					{ started_at: null, duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:17.707857+00:00', duration_ms: 1000.0 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '5.0'],
					['0.0', '3.3']
				]
			],
			[{ started_at: '2026-12-14T10:00:00.438943+00:00', duration_ms: 3 }, [], []],
			[{ started_at: '2026-12-14T10:00:03.150958Z', duration_ms: '1_000' }, [], []],
			[
				{ started_at: '2026-02-30T10:00:00', duration_ms: 400 },
				[
					{ started_at: '2026-12-14T10:00:27.928487+00:00', duration_ms: 400 },
					{ duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:01.135150+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:13.165258+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:05.429691+00:00', duration_ms: 999999999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:19.415473+00:00', duration_ms: 400 },
				[
					{ started_at: '2026-12-14T10:00:09.666905+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:08.388323+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:18.126153', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:15.935725+00:00', duration_ms: '1_000' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: null, duration_ms: 1 },
				[{ started_at: '9966-11-19T10:00:00+00:00', duration_ms: '1_000' }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:16.648127Z', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:17.552768+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:07.492063+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:25.989145', duration_ms: true }
				],
				[
					['7.5', '2.1'],
					['0.0', '100.0'],
					['77.8', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:10.253362+00:00', duration_ms: 1 }, [], []],
			[
				{ started_at: '2026-12-14T22:00:15.172267+12:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:12.002084Z', duration_ms: 0 },
					{ duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:06.398856+00:00', duration_ms: '1_000' }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '66.7']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:05.159163', duration_ms: true },
				[
					{ started_at: '2026-12-14T10:00:27.103577+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:01.901323Z', duration_ms: false }
				],
				[
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:11.784290' },
				[
					{ started_at: '2026-12-14T10:00:13.692687+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:21.332456', duration_ms: 999999999 },
					{ duration_ms: 7 },
					{ started_at: '2026-12-14T09:59:59.675345+00:00', duration_ms: '1500' },
					{ duration_ms: null }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: '1_000' },
				[
					{ started_at: '2026-12-14T10:00:20.162776+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:24.050349Z', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:04.077092+00:00', duration_ms: 400 }
				],
				[
					['0.0', '40.0'],
					['0.0', '100.0'],
					['0.0', '1.3']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:05.549623+00:00', duration_ms: 3 },
				[
					{ started_at: '2026-12-14T13:45:14.933448+03:45', duration_ms: '1500' },
					{ duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:01.313285+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:03.204505+00:00', duration_ms: null }
				],
				[
					['31.3', '5.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '', duration_ms: 12000 },
				[
					{ started_at: '2026-12-14T01:00:26.104154-09:00', duration_ms: null },
					{ started_at: '2026-12-14T10:00:09.274619+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:24.686312+00:00', duration_ms: 1500 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '12.5']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:10.910778', duration_ms: false },
				[
					{ duration_ms: '' },
					{ started_at: null, duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:08.951674+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:16.087062+00:00', duration_ms: '1500' }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '12.5'],
					['43.1', '12.5']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:19.176835Z', duration_ms: '1500' },
				[
					{ started_at: '2026-12-14T10:00:23.580008+00:00', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:07.662787Z', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:07.351274+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:15.957334+00:00', duration_ms: null }
				],
				[
					['81.5', '18.5'],
					['0.0', '18.5'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T09:59:58.501030+00:00', duration_ms: 999999999 },
				[
					{ started_at: '2026-12-14T10:00:26.996651+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T09:45:10.789365-00:15', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:04.350627Z', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:25.088967+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:04.414123+00:00', duration_ms: 1000.0 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:16.028126Z', duration_ms: 400 },
				[
					{ started_at: '2026-12-14T10:00:20.355904', duration_ms: false },
					{ started_at: '2026-12-14T09:59:58.128644+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T12:00:16.825304+02:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T06:00:27.949150-04:00', duration_ms: 0 }
				],
				[
					['33.8', '1.0'],
					['0.0', '1.0'],
					['6.2', '93.8'],
					['93.2', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:13.776478+00:00', duration_ms: 1000.0 },
				[{ started_at: '2026-12-14T10:00:04.394233+00:00', duration_ms: 1 }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:10.701761+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T15:29:58.724099+05:30', duration_ms: 7 },
					{ started_at: '', duration_ms: true },
					{ started_at: '2026-12-14T09:59:59.418508', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:09.270755+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T19:30:26.812649+09:30', duration_ms: 1 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:24.428517', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:20.472764+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:23.158359+00:00', duration_ms: true }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[{ started_at: null, duration_ms: 7 }, [], []],
			[
				{ started_at: '2026-12-14T20:30:26.901960+10:30', duration_ms: 7 },
				[{ duration_ms: 3 }],
				[['0.0', '42.9']]
			],
			[
				{ started_at: '2028-01-18T10:00:00+00:00', duration_ms: 1500 },
				[
					{ started_at: '2026-12-14T10:00:14.409605+00:00', duration_ms: null },
					{ started_at: '2026-12-14T10:00:12.021021+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:28.915864+00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:24.976077+00:00', duration_ms: 1500 }
				],
				[
					['0.0', '1.0'],
					['0.0', '16.7'],
					['0.0', '66.7'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:17.196505+00:00' },
				[
					{ started_at: '2026-12-14T01:30:09.950345-08:30', duration_ms: 3 },
					{ started_at: '2100-02-29T00:00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T14:45:21.764481+04:45', duration_ms: 1500 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['15.2', '5.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:21.019556+00:00', duration_ms: '' },
				[{ started_at: '2026-12-14T10:00:29.842411+00:00', duration_ms: 400 }],
				[['95.7', '4.3']]
			],
			[
				{ started_at: '2026-12-14T10:00:09.362269+00:00', duration_ms: 1 },
				[{ started_at: null, duration_ms: '1500' }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:21.486276+00:00', duration_ms: true },
				[
					{ started_at: '2026-12-14T10:00:17.562687', duration_ms: false },
					{ started_at: '2026-12-14T10:00:28.504892+00:00', duration_ms: 29999 }
				],
				[
					['0.0', '1.0'],
					['19.0', '81.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:22.840717+00:00', duration_ms: false },
				[
					{ started_at: '2026-12-14T10:00:29.227636Z', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:09.500775+00:00', duration_ms: 0 },
					{ started_at: null, duration_ms: 1 },
					{ started_at: null, duration_ms: ' 42 ' }
				],
				[
					['99.9', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:13.201957+00:00', duration_ms: 2.9 },
				[
					{ started_at: '2026-12-14T10:00:28.263378+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:19.469147+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:13.874551+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:00.146355+00:00', duration_ms: 7 },
					{ duration_ms: 999999999 }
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
				{ started_at: '2026-12-14T10:00:16.380051Z', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:26.345754Z', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:13.111783+00:00', duration_ms: 0 },
					{ started_at: null, duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:04.854664', duration_ms: 1500 },
					{ duration_ms: 29999 }
				],
				[
					['33.2', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '5.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:05.486782+00:00', duration_ms: 29999 },
				[
					{ started_at: '2026-12-14T09:00:15.174482-01:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:21.236258+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:10.263389+00:00', duration_ms: ' 42 ' }
				],
				[
					['32.3', '1.0'],
					['52.5', '1.0'],
					['15.9', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:03.784119+00:00', duration_ms: 12000 },
				[
					{ started_at: '2026-12-14T09:59:59.647317Z', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:08.815408+00:00', duration_ms: 3 }
				],
				[
					['0.0', '2.1'],
					['41.9', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:17.057035+00:00', duration_ms: 0 },
				[
					{ started_at: '2100-02-29T00:00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:27.418901+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:10.492289', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:07.843909', duration_ms: 0 },
					{ duration_ms: true }
				],
				[
					['0.0', '9.6'],
					['100.0', '1.0'],
					['0.0', '14.5'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:18.795628Z', duration_ms: 2.9 },
				[
					{ started_at: '2026-12-14T09:59:59.722221Z', duration_ms: null },
					{ started_at: '2026-12-14T10:00:20.489260+00:00', duration_ms: 1 }
				],
				[
					['0.0', '1.0'],
					['99.9', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:02.077271Z', duration_ms: false },
				[
					{ started_at: '2026-12-14T10:00:04.963377+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T09:59:58.821462+00:00', duration_ms: 1500 }
				],
				[
					['99.8', '1.0'],
					['0.0', '51.8']
				]
			],
			[{ started_at: '2026-12-14T08:30:22.568536-01:30', duration_ms: 1 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:06.077749Z', duration_ms: 29999 },
				[
					{ started_at: '2026-12-14T09:45:10.714132-00:15', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:20.181814+00:00', duration_ms: 29999 }
				],
				[
					['10.5', '27.2'],
					['32.0', '68.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00.616979+00:00', duration_ms: 999999999 },
				[
					{ started_at: null, duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:19.187116+00:00', duration_ms: 29999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 400 },
				[
					{ started_at: '2026-12-14T10:00:28.789032', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:05.190275+00:00', duration_ms: false },
					{ started_at: '2026-12-14T06:00:12.576699-04:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:09.077603', duration_ms: 29999 },
					{ started_at: '2026-12-13T10:00:00Z', duration_ms: false }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '5.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 250 },
				[
					{ started_at: '2026-12-14T12:45:26.478268+02:45', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:18.640863+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:13.622895Z', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:18.125399+00:00', duration_ms: 1000.0 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.3'],
					['0.0', '3.3']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:14.863054+00:00', duration_ms: 12000 },
				[
					{ duration_ms: null },
					{ started_at: '2026-12-14T03:45:04.370895-06:15', duration_ms: 29999 },
					{ started_at: null, duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:23.799959+00:00', duration_ms: '' }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['29.8', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:20.245941+00:00', duration_ms: true }, [], []],
			[
				{ started_at: '2026-12-14T10:00:09.702753+00:00', duration_ms: 1000.0 },
				[
					{ started_at: '2026-12-14T10:00:20.837117Z', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:01.570893+00:00', duration_ms: 12000 }
				],
				[
					['92.8', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:03.162555', duration_ms: 999999999 },
				[
					{ started_at: '2026-12-14T09:59:58.999667+00:00', duration_ms: false },
					{ started_at: '2026-12-14T21:30:15.060181+11:30', duration_ms: 0 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:11.912493+00:00', duration_ms: 400 },
				[
					{ started_at: '2023-02-29T00:00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:21.642962+00:00', duration_ms: true }
				],
				[
					['0.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:05.549649+00:00', duration_ms: 0 },
				[{ started_at: '2026-12-14T10:00:22.487207', duration_ms: 1500 }],
				[['91.9', '8.1']]
			],
			[
				{ started_at: '2026-12-14T10:00:14.019584', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:12.850917+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:04.582784+00:00', duration_ms: 400 }
				],
				[
					['0.0', '100.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T07:45:11.419701-02:15', duration_ms: 999999999 },
				[
					{ started_at: '2026-12-14T10:00:07.209916Z', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:24.896811', duration_ms: 400 },
					{ started_at: '2026-12-14T05:44:59.924854-04:15', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:18.848431Z', duration_ms: ' 42 ' },
					{ duration_ms: 7 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:28.072866+00:00', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:13.149639+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T05:30:21.001429-04:30', duration_ms: 1 },
					{ started_at: '2026-12-14T21:30:05.816032+11:30', duration_ms: null },
					{ started_at: '2026-12-14T10:00:00.494893+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:12.421704Z', duration_ms: 3 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:26.208870+00:00', duration_ms: 1500 },
				[{ started_at: '2026-12-14T10:00:29.769320+00:00', duration_ms: 3 }],
				[['99.9', '1.0']]
			],
			[
				{ started_at: '0000-01-01T00:00:00', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T10:00:25.112805+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:25.073919+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:00.723826+00:00', duration_ms: 999999999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:24.068378+00:00', duration_ms: true }, [], []],
			[
				{ started_at: '2026-12-14T10:00:00.886304+00:00', duration_ms: 999999999 },
				[
					{ duration_ms: 1500 },
					{ started_at: null, duration_ms: '1_000' },
					{ started_at: '2026-12-14T11:59:59.909812+02:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:19.658756Z', duration_ms: 29999 },
					{ duration_ms: 3 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:03.400837', duration_ms: 1 },
				[{ started_at: '2026-12-14T10:00:18.170898+00:00', duration_ms: '1500' }],
				[['90.8', '9.2']]
			],
			[
				{ started_at: '2026-12-14T10:00:11.253784', duration_ms: 12000 },
				[{ started_at: '2026-12-14T10:00:29.395709Z', duration_ms: ' 42 ' }],
				[['99.8', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:16.211215', duration_ms: ' 42 ' },
				[{ started_at: '2026-12-13T22:00:29.482863-12:00', duration_ms: false }],
				[['100.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:60:00', duration_ms: 7 },
				[{ started_at: null, duration_ms: 1 }],
				[['0.0', '14.3']]
			],
			[
				{ started_at: '2026-12-14T10:00:27.248809', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T00:45:02.460642-09:15', duration_ms: false },
					{ started_at: '2026-12-14T10:00:06.461693+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:27.212749+00:00', duration_ms: 1 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '2.4']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:28.278795+00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:06.603078+00:00', duration_ms: null },
					{ started_at: '2026-12-14T10:00:08.277581+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:25.056507+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T09:59:58.658097', duration_ms: 29999 },
					{ duration_ms: 0 }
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
				{ started_at: null, duration_ms: 29999 },
				[
					{ started_at: '2026-12-14T17:30:17.182755+07:30', duration_ms: 250 },
					{ started_at: null, duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:27.914012+00:00', duration_ms: true }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:23.406348Z', duration_ms: 1000.0 },
				[
					{ started_at: '2026-12-14T10:00:15.511200Z', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T21:59:58.677498+12:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:08.882061Z', duration_ms: 999999999 },
					{ started_at: null, duration_ms: 29999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T11:30:06.806147+01:30', duration_ms: 250 },
				[
					{ started_at: '2026-12-14T10:00:17.103123+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:22.561234+00:00', duration_ms: null },
					{ started_at: '2026-12-14T03:30:18.458643-06:30', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:26.021289+00:00', duration_ms: 0 },
					{ started_at: '2023-02-29T00:00:00', duration_ms: 1000.0 }
				],
				[
					['53.6', '7.8'],
					['82.0', '1.0'],
					['60.6', '1.0'],
					['100.0', '1.0'],
					['0.0', '5.2']
				]
			],
			[
				{ started_at: '2026-12-14T11:45:26.817570+01:45', duration_ms: 999999999 },
				[
					{ started_at: '2026-12-14T09:59:59.445170', duration_ms: 3 },
					{ started_at: '1616-04-07T10:00:00+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:28.705528+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T20:45:26.868767+10:45', duration_ms: 999999999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00.858431+00:00', duration_ms: 400 },
				[
					{ started_at: '2026-12-14T10:00:06.335017', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:25.873593', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:17.516993+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:22.223259+00:00', duration_ms: 2.9 }
				],
				[
					['10.0', '1.0'],
					['45.5', '54.5'],
					['30.3', '1.0'],
					['38.8', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:22.362432+00:00', duration_ms: 2.9 },
				[
					{ started_at: null, duration_ms: false },
					{ started_at: null, duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:10.753560+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:00+24:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:25.707129Z', duration_ms: '' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T15:00:23.890681+05:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:16.255326+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:28.223096+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:15.589711+00:00', duration_ms: 999999999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:28.132956+00:00', duration_ms: 7 },
				[
					{ duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:21.641134+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:17.777410+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:22.828471+00:00', duration_ms: '1_000' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:18.672841+00:00', duration_ms: 400 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:09.934242+00:00', duration_ms: '' },
				[
					{ started_at: '2026-12-14T10:00:22.260438+00:00', duration_ms: false },
					{ duration_ms: 7 },
					{ started_at: null, duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:14.250505+00:00', duration_ms: true }
				],
				[
					['100.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['35.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 3 },
				[
					{ started_at: '2026-12-14T10:00:06.256826+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:04.252950+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:15.216007+00:00', duration_ms: 12000 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:03.030223Z', duration_ms: 1000.0 },
				[{ duration_ms: 0 }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '1900-02-29T00:00:00', duration_ms: 12000 },
				[
					{ started_at: '2026-12-14T14:00:04.543179+04:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:09.650729+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:17.129111+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:09.040851+00:00', duration_ms: 0 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T12:00:09.494165+02:00', duration_ms: 29999 },
				[{ started_at: '2026-12-14T09:59:59.288824+00:00', duration_ms: ' 42 ' }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:27.693416+00:00', duration_ms: true },
				[
					{ started_at: '2026-12-13T23:00:03.415760-11:00', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:10.417022+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:15.122781+00:00', duration_ms: 2.9 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: 3 },
				[{ started_at: '2026-12-14T14:45:02.252325+04:45', duration_ms: 400 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:24.069673+00:00', duration_ms: 400 },
				[
					{ started_at: '2026-12-14T10:00:15.329156Z', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:24.755247+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T09:00:08.099992-01:00', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:15.121478+00:00', duration_ms: 400 }
				],
				[
					['0.0', '40.0'],
					['68.6', '1.0'],
					['0.0', '100.0'],
					['0.0', '40.0']
				]
			],
			[
				{ started_at: null, duration_ms: 12000 },
				[
					{ started_at: '2026-12-14T10:00:22.281488+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:13.718176', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:16.028674Z', duration_ms: 29999 },
					{ started_at: '2026-12-14T09:59:58.078605+00:00', duration_ms: ' 42 ' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:28.683173', duration_ms: 2.9 },
					{ started_at: '2026-12-14T20:30:09.703981+10:30', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:11.631317+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:08.165992+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:00.445918+00:00', duration_ms: 1 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '16.7'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T07:45:09.863839-02:15', duration_ms: ' 42 ' },
				[
					{ started_at: '2026-12-14T13:00:29.596614+03:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:11.261110+00:00', duration_ms: 999999999 },
					{ started_at: '2026-12-14T10:00:17.165900Z', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:15.317274+00:00', duration_ms: 29999 },
					{ started_at: '2023-02-29T00:00:00', duration_ms: null }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:10.543185+00:00', duration_ms: '1_000' },
				[
					{ duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:12.860668Z', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:29.264432+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:12.261990+00:00', duration_ms: 250 }
				],
				[
					['0.0', '5.3'],
					['12.2', '1.0'],
					['98.7', '1.3'],
					['9.1', '1.3']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:07.989133+00:00' },
				[{ started_at: '2026-12-14T09:59:59.246297Z', duration_ms: false }],
				[['0.0', '1.0']]
			],
			[{ started_at: '2026-12-14T10:00:05.547904Z', duration_ms: 2.9 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:25.066367+00:00', duration_ms: ' 42 ' },
				[{ started_at: '2026-12-14T10:00:14.205811+00:00', duration_ms: true }],
				[['0.0', '2.4']]
			],
			[
				{ started_at: null },
				[{ started_at: '2026-12-14T10:00:04.737990Z', duration_ms: '' }],
				[['0.0', '1.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:13.845206+00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:04.414688', duration_ms: 0 },
					{ started_at: null, duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:20.411428', duration_ms: 1 },
					{ started_at: '1616-04-07T10:00:00Z', duration_ms: 2.9 },
					{ started_at: '2026-12-14T09:59:58.638168Z', duration_ms: 1 }
				],
				[
					['0.0', '1.0'],
					['0.0', '22.8'],
					['100.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:21.173088Z', duration_ms: 0 },
				[
					{ started_at: null, duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:00.180524Z', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:12.362040', duration_ms: 1 },
					{ started_at: '9966-11-19T10:00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:25.556571+00:00', duration_ms: 1000.0 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T04:30:24.268034-05:30' },
				[
					{ duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:29.280418+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:00.269314+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:06.044659+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:23.731245+00:00', duration_ms: '1_000' }
				],
				[
					['0.0', '100.0'],
					['16.7', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.3'],
					['0.0', '3.3']
				]
			],
			[{ started_at: null, duration_ms: 12000 }, [{ duration_ms: ' 42 ' }], [['0.0', '1.0']]],
			[
				{ started_at: '2026-12-14T10:00:02.346590+00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:05.543113+00:00', duration_ms: '1_000' },
					{ duration_ms: true },
					{ started_at: '2026-12-14T02:29:58.860533-07:30', duration_ms: '1_000' }
				],
				[
					['76.2', '23.8'],
					['0.0', '1.0'],
					['0.0', '23.8']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:27.052990', duration_ms: '' },
				[
					{ duration_ms: 1000.0 },
					{ started_at: null, duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:12.656806+00:00', duration_ms: 7 },
					{ duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:12.737699Z', duration_ms: '1500' }
				],
				[
					['0.0', '66.7'],
					['0.0', '66.7'],
					['0.0', '1.0'],
					['0.0', '66.7'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: null },
				[
					{ started_at: '2026-12-14T10:00:25.301557+00:00', duration_ms: false },
					{ started_at: '2026-12-14T09:59:59.984826+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:22.491527+00:00', duration_ms: 0 },
					{ started_at: '2026-02-30T10:00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:25.398855+00:00', duration_ms: 3 }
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
				{ started_at: '2026-12-14T10:00:20.453983+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T09:59:59.510749+00:00', duration_ms: '' },
					{ started_at: '2026-12-14T10:00:05.960003Z', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:24.041345Z', duration_ms: true },
					{ started_at: '2026-12-14T10:00:00.821087Z', duration_ms: '' }
				],
				[
					['0.0', '1.0'],
					['0.0', '11.1'],
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:14.892618+00:00', duration_ms: 999999999 },
				[
					{ started_at: '1616-04-07T10:00:00+00:00', duration_ms: true },
					{ started_at: '2026-12-14T10:00:19.895933+00:00', duration_ms: 999999999 },
					{ duration_ms: false },
					{ started_at: '2026-12-14T10:00:11.683293+00:00', duration_ms: 1 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T13:00:08.800406+03:00', duration_ms: 29999 }, [], []],
			[
				{ started_at: '2026-12-14T09:59:58.463714+00:00', duration_ms: 1 },
				[{ started_at: '2026-12-14T10:00:13.935380Z', duration_ms: 29999 }],
				[['34.0', '66.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:25.659264+00:00', duration_ms: ' 42 ' },
				[
					{ started_at: '2026-12-14T17:00:27.092847+07:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:19.895706+00:00', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:07.876672+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:11.053437+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T09:59:59.892959+00:00', duration_ms: 12000 }
				],
				[
					['11.9', '8.3'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '12.5'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:29.912672+00:00', duration_ms: '1_000' },
				[
					{ started_at: '2026-12-14T10:00:16.813055+00:00', duration_ms: '1_000' },
					{ started_at: '2026-12-14T10:00:17.180300+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:04.292162+00:00', duration_ms: '1500' },
					{ started_at: '2026-12-14T10:00:17.070939Z', duration_ms: 29999 }
				],
				[
					['0.0', '3.3'],
					['0.0', '40.0'],
					['0.0', '5.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:02.946693+00:00', duration_ms: ' 42 ' },
				[
					{ started_at: null, duration_ms: 250 },
					{ started_at: null, duration_ms: 0 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T18:30:14.605212+08:30', duration_ms: 1500 },
				[
					{ started_at: '2026-12-14T10:00:26.809352+00:00', duration_ms: 999999999 },
					{ started_at: '1900-02-29T00:00:00', duration_ms: 3 }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T10:00:13.635770+00:00', duration_ms: 1500 }, [], []],
			[
				{ started_at: null },
				[
					{ started_at: '2026-12-14T24:00:00', duration_ms: 250 },
					{ started_at: null, duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:12.451146', duration_ms: 1000.0 },
					{ duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:03.597429+00:00', duration_ms: true }
				],
				[
					['0.0', '25.0'],
					['0.0', '4.2'],
					['0.0', '100.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:08.166427+00:00', duration_ms: '' },
				[{ started_at: '2023-02-29T00:00:00', duration_ms: 7 }, { duration_ms: 0 }],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: null, duration_ms: true },
				[
					{ started_at: '2026-12-14T10:00:06.467832+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T09:59:58.936215+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:18.853611+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:09.929506+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:24.986408+00:00', duration_ms: 0 }
				],
				[
					['0.0', '100.0'],
					['0.0', '100.0'],
					['0.0', '16.7'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T02:45:29.658138-07:15', duration_ms: 1000.0 },
				[
					{ started_at: '2026-12-14T10:00:23.367484+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:16.740276Z', duration_ms: null }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T17:00:14.342829+07:00', duration_ms: 2.9 },
				[
					{ started_at: '2026-12-14T10:00:23.673257+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:23.885735Z', duration_ms: 2.9 },
					{ duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:09.639347+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:00.005208+00:00', duration_ms: 0 }
				],
				[
					['77.8', '1.0'],
					['79.5', '1.0'],
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:17.775858+00:00', duration_ms: '1500' },
				[
					{ started_at: '2026-12-14T10:00:14.759753+00:00', duration_ms: 0 },
					{ duration_ms: 0 },
					{ started_at: '2026-12-14T22:44:59.552075+12:45', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:18.940014', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:20.976043', duration_ms: 3 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['36.3', '46.8'],
					['99.9', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:18.164289+00:00', duration_ms: 2.9 },
				[
					{ started_at: '2026-12-14T10:00:03.830358+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:00.905752Z', duration_ms: 29999 },
					{ duration_ms: 7 }
				],
				[
					['0.0', '40.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T09:59:59.765286Z', duration_ms: '1500' }, [], []],
			[
				{ started_at: '2026-12-14T10:00:18.214153+00:00', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:19.730188+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:13.606571+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:04.738969+00:00', duration_ms: 29999 },
					{ duration_ms: '1_000' }
				],
				[
					['5.1', '1.0'],
					['0.0', '5.0'],
					['0.0', '100.0'],
					['0.0', '3.3']
				]
			],
			[
				{ started_at: '2026-12-13T22:00:13.354550-12:00' },
				[
					{ started_at: '2026-12-14T10:00:17.492651+00:00', duration_ms: null },
					{ duration_ms: 1000.0 }
				],
				[
					['100.0', '1.0'],
					['0.0', '24.2']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:29.545949', duration_ms: 400 },
				[
					{ started_at: '2026-12-14T10:00:00.436331+00:00', duration_ms: null },
					{ started_at: '2026-12-14T10:00:29.288862Z', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:24.428555+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:10.569212+00:00', duration_ms: 400 }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '100.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:21.564658+00:00', duration_ms: '' },
				[{ started_at: '2026-12-14T10:00:25.186473Z', duration_ms: 250 }, { duration_ms: ' 42 ' }],
				[
					['93.5', '6.5'],
					['0.0', '1.1']
				]
			],
			[{ started_at: '2026-12-14T10:00:25.397723+00:00', duration_ms: 2.9 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:25.820927Z', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:17.503858+00:00', duration_ms: ' 42 ' },
					{ started_at: '2026-12-14T10:00:14.502312', duration_ms: '1500' }
				],
				[
					['0.0', '2.8'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:15.862753+00:00', duration_ms: 1000.0 },
				[{ duration_ms: 29999 }],
				[['0.0', '100.0']]
			],
			[{ started_at: '2026-12-14T10:00:02.206825+00:00', duration_ms: 1 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:21.417764Z', duration_ms: 250 },
				[
					{ started_at: '2026-12-14T10:00:03.930588', duration_ms: 1500 },
					{ started_at: '2026-12-14T20:45:25.040244+10:45', duration_ms: false },
					{ started_at: '2026-12-14T10:00:22.869204+00:00', duration_ms: 0 },
					{ started_at: '2026-12-13T23:45:17.727424-10:15', duration_ms: 7 }
				],
				[
					['0.0', '41.4'],
					['100.0', '1.0'],
					['40.1', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00.394642+00:00', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T18:30:10.069179+08:30', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:27.214532+00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:09.249093+00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:15.780228Z', duration_ms: 2.9 }
				],
				[
					['34.8', '1.0'],
					['96.4', '3.6'],
					['31.8', '1.0'],
					['55.3', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:25.740492', duration_ms: null },
				[
					{ started_at: '2026-12-14T10:00:06.639727', duration_ms: 1000.0 },
					{ started_at: null, duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:17.700321+00:00', duration_ms: false },
					{ duration_ms: '' },
					{ started_at: '2026-12-14T10:00:17.315560+00:00', duration_ms: false }
				],
				[
					['0.0', '100.0'],
					['0.0', '40.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:24.215445', duration_ms: 3 },
				[
					{ duration_ms: 12000 },
					{ started_at: '2026-12-14T18:00:24.022767+08:00', duration_ms: true }
				],
				[
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:00.', duration_ms: 0 },
				[
					{ started_at: '2026-12-14T10:00:27.307551+00:00', duration_ms: 250 },
					{ duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:07.039343+00:00', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:08.343220+00:00', duration_ms: 29999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '40.0'],
					['0.0', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:26.107372+00:00', duration_ms: '' },
				[
					{ started_at: '2026-12-14T10:00:27.884094Z', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:02.177653Z', duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:07.247476', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:03.194007+00:00', duration_ms: '1_000' },
					{ started_at: '1616-04-07T10:00:00', duration_ms: ' 42 ' }
				],
				[
					['14.8', '1.0'],
					['0.0', '2.1'],
					['0.0', '100.0'],
					['0.0', '8.3'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:03.616975+00:00', duration_ms: 7 },
				[
					{ started_at: '2026-12-14T10:00:00.036360+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T09:59:58.114928+00:00', duration_ms: 2.9 },
					{ started_at: '2026-12-14T10:00:03.067148+00:00', duration_ms: 400 },
					{ started_at: '2026-12-14T16:30:12.631817+06:30', duration_ms: ' 42 ' }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '4.4'],
					['99.5', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:20.842008Z', duration_ms: 29999 },
				[
					{ started_at: '2026-12-14T12:30:06.049273+02:30', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:22.696106+00:00', duration_ms: 12000 },
					{ started_at: '2026-12-14T10:00:06.535222+00:00', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:23.309253', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:18.449005+00:00', duration_ms: 29999 }
				],
				[
					['0.0', '40.0'],
					['6.2', '40.0'],
					['0.0', '5.0'],
					['8.2', '1.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: null, duration_ms: 250 },
				[
					{ started_at: '2026-12-14T10:00:00.755354+00:00', duration_ms: null },
					{ started_at: '2026-12-14T10:00:21.545442+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:29.460016Z', duration_ms: null }
				],
				[
					['0.0', '1.0'],
					['0.0', '100.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:24.164329+00:00', duration_ms: 29999 },
				[
					{ started_at: '2026-12-14T10:00:02.686115+00:00', duration_ms: 1500 },
					{ started_at: null, duration_ms: false },
					{ started_at: '2026-12-14T10:00:08.548189+00:00', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:09.390851+00:00', duration_ms: 0 },
					{ duration_ms: 0 }
				],
				[
					['0.0', '5.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:08.673837+00:00', duration_ms: 7 },
				[{ started_at: '2026-12-14T08:00:15.992137-02:00', duration_ms: 999999999 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:04.613314Z', duration_ms: 1 },
				[
					{ started_at: '2026-12-14T10:00:29.528238', duration_ms: 1 },
					{ started_at: '2026-12-14T10:00:26.829558', duration_ms: 1500 },
					{ started_at: '2026-12-14T10:00:29.979837+00:00', duration_ms: false },
					{ started_at: '2026-12-14T10:00:10.366866+00:00', duration_ms: '1500' }
				],
				[
					['98.2', '1.0'],
					['87.6', '5.9'],
					['100.0', '1.0'],
					['22.7', '5.9']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:13.914496Z', duration_ms: false },
				[{ duration_ms: 400 }, { duration_ms: '1_000' }],
				[
					['0.0', '40.0'],
					['0.0', '100.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:24.798793+00:00', duration_ms: 12000 },
				[{ started_at: '2026-12-14T10:00:00.408616+00:00', duration_ms: 29999 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: null, duration_ms: 1000.0 },
				[
					{ started_at: '2100-02-29T00:00:00', duration_ms: 3 },
					{ started_at: '2026-12-14T10:00:02.550408Z', duration_ms: 400 },
					{ started_at: '2026-12-14T10:00:05.194848+00:00', duration_ms: false }
				],
				[
					['0.0', '1.0'],
					['0.0', '40.0'],
					['0.0', '1.0']
				]
			],
			[{ started_at: '2026-12-14T02:45:19.330170-07:15', duration_ms: 1000.0 }, [], []],
			[
				{ started_at: '2026-12-14T10:00:16.189924', duration_ms: 1000.0 },
				[
					{ started_at: '2026-12-14T10:00:03.073155+00:00', duration_ms: 1 },
					{ started_at: '9966-11-19T10:00:00Z', duration_ms: null },
					{ started_at: '2026-12-14T10:00:05.673569+00:00', duration_ms: 999999999 },
					{ started_at: '9966-11-19T10:00:00+00:00', duration_ms: 250 }
				],
				[
					['0.0', '1.0'],
					['100.0', '1.0'],
					['0.0', '1.0'],
					['100.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:03.741547+00:00', duration_ms: 3 },
				[
					{ started_at: '2026-12-14T10:00:05.029283+00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T10:00:27.806821Z', duration_ms: null },
					{ started_at: '2026-12-14T10:00:23.513153+00:00', duration_ms: false },
					{ started_at: '9966-11-19T10:00:00Z', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:04.894685+00:00', duration_ms: 29999 }
				],
				[
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['100.0', '1.0'],
					['0.0', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:20.487718', duration_ms: 400 },
				[
					{ started_at: '2026-12-14T10:00:20.965983+00:00', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:07.218671+00:00', duration_ms: '1_000' }
				],
				[
					['1.6', '98.4'],
					['0.0', '3.3']
				]
			],
			[{ started_at: '2026-12-14T10:00:04.839955+00:00', duration_ms: true }, [], []],
			[
				{ started_at: '2026-12-14T20:44:59.020897+10:45', duration_ms: '1500' },
				[
					{ started_at: '2026-12-14T10:00:25.795419', duration_ms: 29999 },
					{ started_at: '2026-12-14T10:00:07.011783', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:04.552196+00:00', duration_ms: false }
				],
				[
					['47.2', '52.8'],
					['14.1', '1.0'],
					['9.7', '1.0']
				]
			],
			[
				{ started_at: '2026-12-14T10:00:27.131314+00:00', duration_ms: 12000 },
				[{ started_at: null, duration_ms: 29999 }],
				[['0.0', '100.0']]
			],
			[
				{ started_at: '2026-12-14T10:00:26.011794+00:00', duration_ms: '' },
				[
					{ duration_ms: 250 },
					{ started_at: '2026-12-14T10:00:26.944501+00:00', duration_ms: 1000.0 },
					{ started_at: '2026-12-14T07:30:01.236921-02:30', duration_ms: 7 },
					{ started_at: '2026-12-14T10:00:08.681703+00:00', duration_ms: 0 },
					{ started_at: '2026-12-14T10:00:13.081541+00:00', duration_ms: '1500' }
				],
				[
					['0.0', '12.9'],
					['48.3', '51.7'],
					['0.0', '1.0'],
					['0.0', '1.0'],
					['0.0', '77.6']
				]
			],
			[{ started_at: '2026-12-14T10:00:27.882246+00:00' }, [], []],
			[
				{ started_at: '2026-12-14T10:00:11.270429+00:00', duration_ms: 1000.0 },
				[{ started_at: '2026-12-14T10:00:29.182398+00:00', duration_ms: 999999999 }],
				[['0.0', '100.0']]
			],
			[{ started_at: '2026-12-14T01:45:05.923927-08:15', duration_ms: 3 }, [], []]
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
});

describe('what the templates drew of kb-api’s answers (Jinja’s own, part by part, where it did not raise)', () => {
	it('draws a run\u2019s row as _runs.html did', () => {
		const cases: [unknown, Record<string, unknown>][] = [
			[
				{
					id: '\ud83d\ude00',
					status: 'problems',
					level: [],
					started_at: 5,
					finished_at: 'short',
					title: 'word',
					agent: ['x'],
					project: { a: 1 },
					doc_id: [],
					error: 0,
					steps: 1,
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: 2.5,
					cost_usd: 1e22,
					currency: null
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					kind: '',
					level: false,
					title: 'word',
					steps: '1',
					tokens: '123',
					cost: '10000000000000000000000.0000 USD',
					time: '2.5 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: '',
					kind: 'ingest',
					status: 'error',
					level: false,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: false,
					actor: 'word<b>x</b>',
					agent: 2.5,
					doc_id: [],
					error: 2.5,
					steps: 1,
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: ['x'],
					currency: 7
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14 10:00:00',
					kind: 'Ingest',
					level: false,
					title: '',
					who: '2.5',
					steps: '1',
					tokens: '3',
					time: '3 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: '__proto__',
					status: 'error',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 5,
					title: 7,
					actor: { a: 1 },
					agent: {},
					project: 'a/b?c=d&e#f',
					doc_id: ['x'],
					error: '12',
					steps: '',
					input_tokens: {},
					output_tokens: 3,
					duration_ms: 1,
					cost_usd: 0,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14 10:00:00',
					kind: '__proto__',
					level: true,
					title: '7',
					steps: '',
					cost: null,
					time: '1 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'entry_reading',
					level: '12',
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '12',
					actor: [],
					agent: 2.5,
					project: true,
					doc_id: false,
					error: {},
					steps: ['x'],
					input_tokens: true,
					output_tokens: 1500,
					duration_ms: 1,
					cost_usd: 1e22,
					currency: '12'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14 10:00:07',
					kind: 'Reading for entries',
					level: true,
					title: '12',
					who: '2.5',
					tokens: '1501',
					cost: '10000000000000000000000.0000 12',
					time: '1 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: true,
					status: false,
					level: 0,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: true,
					actor: ['x'],
					agent: 7,
					project: null,
					doc_id: 0,
					error: { a: 1 },
					steps: 3,
					input_tokens: 1500,
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: 1e-7,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/2.5',
					started: '                   ',
					kind: 'True',
					level: false,
					title: 'True',
					who: '7',
					steps: '3',
					tokens: '3000',
					time: '3 ms',
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a b',
					kind: 'search',
					status: 'problems',
					level: ['x'],
					started_at: 5,
					title: "x'y(z)*!\u0422\u0435\u0441\u0442",
					agent: 'a & b<b>x</b>',
					project: "it's",
					doc_id: ['x'],
					error: 7,
					steps: 120,
					input_tokens: 3,
					output_tokens: '',
					duration_ms: 0,
					cost_usd: 1,
					currency: ''
				},
				{
					href: '/activity/runs/a%20b',
					kind: 'Search',
					level: true,
					title: "x'y(z)*!\u0422\u0435\u0441\u0442",
					who: 'a & b<b>x</b>',
					steps: '120',
					cost: '1.0000 USD',
					time: '0 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					kind: 'search',
					status: 'problems',
					level: '12',
					finished_at: '2026-12-14T10:00:02+00:00',
					actor: {},
					agent: "it'sx'y(z)*!",
					project: 2.5,
					doc_id: 0,
					error: '12',
					input_tokens: 0,
					output_tokens: ['x'],
					duration_ms: 3,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/1',
					started: '',
					kind: 'Search',
					level: true,
					title: '1',
					who: "it'sx'y(z)*!",
					steps: '',
					cost: null,
					time: '3 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: null,
					kind: 'ingest',
					status: {},
					level: 2.5,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 5,
					title: ['x'],
					agent: '',
					project: '\ud83d\ude00 sp \u00e9t\u00e9',
					doc_id: 7,
					error: 1,
					steps: '',
					input_tokens: 3,
					output_tokens: '12',
					duration_ms: '',
					cost_usd: "wordx'y(z)*!",
					currency: null
				},
				{
					href: '/activity/runs/None',
					started: '2026-12-14 10:00:07',
					kind: 'Ingest',
					level: true,
					who: '',
					steps: '',
					time: ' ms',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'entry_reading',
					status: 'problems',
					level: false,
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: [],
					actor: '12',
					agent: 2.5,
					project: ['x'],
					doc_id: 0,
					error: null,
					steps: 0,
					input_tokens: ['x'],
					output_tokens: { a: 1 },
					duration_ms: ['x'],
					cost_usd: '',
					currency: 'EUR'
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: 'Reading for entries',
					level: false,
					title: '',
					who: '2.5',
					steps: '0',
					cost: null,
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					kind: 'search',
					status: 7,
					level: '91',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: ['x'],
					actor: '12',
					project: ['x'],
					doc_id: false,
					error: {},
					steps: 2.5,
					input_tokens: 0,
					output_tokens: 2.5,
					duration_ms: 1500,
					cost_usd: 123.456789,
					currency: 'USD'
				},
				{
					href: '/activity/runs/12',
					started: '2026-12-14 10:00:00',
					kind: 'Search',
					level: true,
					who: '12',
					steps: '2.5',
					tokens: '2.5',
					cost: '123.4568 USD',
					time: '1500 ms',
					status: '7',
					tone: 'bad'
				}
			],
			[
				{
					id: 0,
					kind: 'ingest',
					status: 'ok',
					level: null,
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 2.5,
					actor: 0,
					agent: 2.5,
					project: 2.5,
					doc_id: '14',
					error: null,
					steps: 0,
					input_tokens: 120,
					output_tokens: 7,
					duration_ms: 1500,
					cost_usd: 7,
					currency: []
				},
				{
					href: '/activity/runs/0',
					started: '2026-12-14',
					kind: 'Ingest',
					level: false,
					title: '2.5',
					who: '2.5',
					steps: '0',
					tokens: '127',
					cost: '7.0000 USD',
					time: '1500 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 2.5,
					kind: '__proto__',
					status: 'problems',
					level: true,
					started_at: 5,
					title: 'word<b>x</b>a & b\u0422\u0435\u0441\u0442',
					actor: {},
					agent: 'a/b?c=d&e#f',
					project: 7,
					doc_id: true,
					error: null,
					steps: {},
					output_tokens: [],
					duration_ms: 0,
					cost_usd: null,
					currency: 0
				},
				{
					href: '/activity/runs/2.5',
					kind: '__proto__',
					level: true,
					title: 'word<b>x</b>a & b\u0422\u0435\u0441\u0442',
					who: 'a/b?c=d&e#f',
					cost: null,
					time: '0 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: null,
					kind: 1,
					status: true,
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: { a: 1 },
					actor: 'a/b?c=d&e#f',
					agent: "wordit'sa & b",
					project: {},
					doc_id: "x'y(z)*!",
					error: ['x'],
					steps: [],
					input_tokens: null,
					output_tokens: "x'y(z)*!",
					cost_usd: '\u0422\u0435\u0441\u0442',
					currency: 7
				},
				{
					href: '/activity/runs/None',
					started: '',
					kind: '1',
					level: false,
					who: "wordit'sa & b",
					time: ' ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'search',
					level: 7,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '12',
					actor: ['x'],
					agent: false,
					doc_id: '\u00e9t\u00e9<b>x</b>',
					error: true,
					steps: '',
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: 2.5,
					cost_usd: 0.00015,
					currency: ['x']
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14 10:00:07',
					kind: 'Search',
					level: true,
					title: '12',
					steps: '',
					tokens: '123',
					time: '2.5 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: {},
					kind: 'zz_new',
					status: 'running',
					level: 1,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: "x'y(z)*!<b>x</b>",
					actor: 1,
					agent: '<b>x</b>',
					project: '12',
					doc_id: "wordx'y(z)*!",
					error: null,
					steps: {},
					input_tokens: 0,
					output_tokens: "x'y(z)*!72",
					duration_ms: 0,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'zz_new',
					level: true,
					title: "x'y(z)*!<b>x</b>",
					who: '<b>x</b>',
					cost: '0.0312 USD',
					time: '0 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: '',
					kind: 'zz_new',
					status: 'running',
					level: true,
					started_at: 5,
					finished_at: null,
					title: '12',
					actor: '12',
					agent: "80a & bit's",
					project: '12',
					doc_id: null,
					error: [],
					steps: 3,
					input_tokens: 120,
					output_tokens: null,
					cost_usd: 1e-7,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/',
					kind: 'zz_new',
					level: true,
					title: '12',
					who: "80a & bit's",
					steps: '3',
					cost: '0.0000 EUR',
					time: ' ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: '%41',
					kind: 'constructor',
					status: [],
					level: null,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: null,
					actor: '\u00e9t\u00e9',
					agent: 1,
					project: {},
					doc_id: {},
					error: {},
					steps: 3,
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: 0.00015,
					currency: '\u00e9t\u00e9a/b?c=d&e#f'
				},
				{
					href: '/activity/runs/%2541',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'constructor',
					level: false,
					title: '%41',
					who: '1',
					steps: '3',
					tokens: '123',
					cost: '0.0001 \u00e9t\u00e9a/b?c=d&e#f',
					time: '3 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: 'editor_assist',
					status: 'problems',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 5,
					title: 'word',
					actor: 2.5,
					project: 0,
					doc_id: {},
					error: '',
					input_tokens: 1500,
					output_tokens: { a: 1 },
					duration_ms: 0,
					currency: ['x']
				},
				{
					href: '/activity/runs/2.5',
					started: '2026-12-14 10:00:00',
					kind: "Editor's assistant",
					level: true,
					title: 'word',
					who: '2.5',
					steps: '',
					cost: null,
					time: '0 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'search',
					status: 'running',
					level: { a: 1 },
					started_at: 5,
					finished_at: 5,
					title: 0,
					actor: true,
					project: null,
					doc_id: 2.5,
					error: [],
					steps: false,
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: {},
					cost_usd: 0.00015,
					currency: 0
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					kind: 'Search',
					level: true,
					title: '\ud83d\ude00',
					who: 'True',
					steps: 'False',
					tokens: '3',
					cost: '0.0001 USD',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					kind: 0,
					status: 'error',
					level: "7939it's",
					started_at: '2026-12-14',
					finished_at: 'short',
					title: 1,
					actor: {},
					agent: true,
					doc_id: '12',
					error: [],
					steps: '',
					input_tokens: 1500,
					output_tokens: 2.5,
					duration_ms: 1500,
					cost_usd: 1e-7,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14',
					kind: '0',
					level: true,
					title: '1',
					who: 'True',
					steps: '',
					tokens: '1502.5',
					time: '1500 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: [],
					kind: 'gateway_test',
					status: 'error',
					level: 7,
					started_at: '2026-12-14',
					title: '',
					actor: { a: 1 },
					agent: '\ud83d\ude00 sp 20',
					project: '\u00e9t\u00e9',
					error: [],
					steps: null,
					input_tokens: 120,
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: 0.002,
					currency: 0
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14',
					kind: 'Gateway test',
					level: true,
					who: '\ud83d\ude00 sp 20',
					steps: 'None',
					tokens: '120',
					cost: '0.0020 USD',
					time: '120 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: ['x'],
					kind: 'editor_assist',
					status: 'error',
					started_at: 5,
					title: [],
					actor: true,
					agent: 1,
					project: '12',
					doc_id: '12',
					error: '55\ud83d\ude00',
					steps: 1500,
					input_tokens: [],
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: 0.0078125,
					currency: { a: 1 }
				},
				{
					kind: "Editor's assistant",
					level: false,
					who: '1',
					steps: '1500',
					time: '3 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'search',
					status: 'error',
					started_at: '',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '',
					actor: '12',
					agent: 0,
					project: true,
					doc_id: null,
					error: '12',
					steps: 120,
					input_tokens: 1,
					output_tokens: 1500,
					duration_ms: 120,
					cost_usd: 0.0078125,
					currency: ''
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '',
					kind: 'Search',
					level: false,
					title: 'a/b?c=d&e#f',
					who: '12',
					steps: '120',
					tokens: '1501',
					cost: '0.0078 USD',
					time: '120 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: null,
					kind: 'ingest',
					status: false,
					level: "it'sx'y(z)*!",
					finished_at: '',
					title: 7,
					actor: 2.5,
					agent: '<b>x</b>',
					project: false,
					doc_id: true,
					error: '',
					steps: 120,
					input_tokens: { a: 1 },
					output_tokens: 120,
					duration_ms: '',
					cost_usd: 1e22
				},
				{
					href: '/activity/runs/None',
					started: '',
					kind: 'Ingest',
					level: true,
					title: '7',
					who: '<b>x</b>',
					steps: '120',
					cost: '10000000000000000000000.0000 USD',
					time: ' ms',
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 7,
					status: 'error',
					started_at: '2026-12-14',
					finished_at: 5,
					title: { a: 1 },
					actor: null,
					agent: '',
					project: 7,
					error: '12',
					steps: '12',
					input_tokens: {},
					output_tokens: '',
					duration_ms: '',
					cost_usd: 1e-7,
					currency: 2.5
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '2026-12-14',
					kind: '7',
					level: false,
					who: '',
					steps: '12',
					cost: '0.0000 2.5',
					time: ' ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: '__proto__',
					status: 'error',
					level: null,
					started_at: null,
					finished_at: null,
					title: ['x'],
					actor: null,
					agent: true,
					project: "x'y(z)*!",
					doc_id: null,
					error: {},
					steps: 120,
					input_tokens: 3,
					output_tokens: '',
					duration_ms: 120
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '',
					kind: '__proto__',
					level: false,
					who: 'True',
					steps: '120',
					cost: null,
					time: '120 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: ['x'],
					kind: 'constructor',
					status: ['x'],
					level: false,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 'short',
					title: true,
					actor: null,
					agent: 2.5,
					project: "a & bx'y(z)*!",
					doc_id: {},
					error: ['x'],
					steps: ['x'],
					input_tokens: 3,
					output_tokens: 3,
					duration_ms: { a: 1 },
					cost_usd: ['x'],
					currency: 0
				},
				{
					started: '2026-12-14 10:00:07',
					kind: 'constructor',
					level: false,
					title: 'True',
					who: '2.5',
					tokens: '6',
					tone: 'bad'
				}
			],
			[
				{
					id: {},
					kind: 'search',
					status: 1,
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					title: ['x'],
					actor: 0,
					agent: false,
					project: 1,
					error: '11<b>x</b>',
					steps: 120,
					input_tokens: false,
					output_tokens: 0,
					duration_ms: {},
					currency: ''
				},
				{
					href: '/activity/runs/',
					started: '                   ',
					kind: 'Search',
					level: false,
					who: '',
					steps: '120',
					tokens: '0',
					cost: null,
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					id: 7,
					kind: true,
					status: ['x'],
					level: '',
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: null,
					title: "a & bit's\u0422\u0435\u0441\u0442\u00e9t\u00e9",
					actor: ['x'],
					agent: null,
					project: 7,
					error: '',
					steps: '\u00e9t\u00e9',
					input_tokens: false,
					output_tokens: null,
					duration_ms: '12',
					cost_usd: ['x'],
					currency: 2.5
				},
				{
					href: '/activity/runs/7',
					started: '2026-12-14 10:00:07',
					kind: 'True',
					level: false,
					title: "a & bit's\u0422\u0435\u0441\u0442\u00e9t\u00e9",
					steps: '\u00e9t\u00e9',
					time: '12 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 7,
					kind: 'gateway_test',
					status: 'running',
					level: true,
					started_at: '',
					title: 0,
					actor: {},
					project: [],
					doc_id: 'word sp ',
					error: ['x'],
					input_tokens: ['x'],
					output_tokens: true,
					duration_ms: 3,
					cost_usd: 5e-5,
					currency: '12'
				},
				{
					href: '/activity/runs/7',
					started: '',
					kind: 'Gateway test',
					level: true,
					title: '7',
					who: '',
					steps: '',
					cost: '0.0001 12',
					time: '3 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					status: true,
					level: ['x'],
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '\u0422\u0435\u0441\u0442a & ba & ba/b?c=d&e#f',
					actor: false,
					agent: [],
					project: '',
					doc_id: 2.5,
					error: 7,
					steps: 1,
					input_tokens: 'a & b',
					output_tokens: 1,
					duration_ms: ['x'],
					cost_usd: 0.0078125,
					currency: {}
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '                   ',
					kind: '',
					level: true,
					title: '\u0422\u0435\u0441\u0442a & ba & ba/b?c=d&e#f',
					who: '',
					steps: '1',
					cost: '0.0078 USD',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'ingest',
					level: '12',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 7,
					actor: 1,
					agent: {},
					project: ['x'],
					doc_id: 7,
					error: 'a/b?c=d&e#f',
					steps: 120,
					input_tokens: 1500,
					output_tokens: 1,
					duration_ms: { a: 1 },
					cost_usd: 0.03125,
					currency: {}
				},
				{
					href: '/activity/runs/%2541',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'Ingest',
					level: true,
					title: '7',
					who: '1',
					steps: '120',
					tokens: '1501',
					cost: '0.0312 USD',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 7,
					status: 'ok',
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '',
					title: [],
					actor: '12',
					agent: 2.5,
					project: 2.5,
					doc_id: 'a & b',
					error: '',
					steps: null,
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: []
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '7',
					level: false,
					title: "x'y(z)*!",
					who: '2.5',
					steps: 'None',
					cost: null,
					time: '3 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'reading_test',
					level: false,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 'short',
					title: 2.5,
					actor: '22word',
					agent: 'word60\u0422\u0435\u0441\u0442',
					project: '',
					doc_id: "16it's",
					error: 'a & b',
					steps: 0,
					input_tokens: 0,
					output_tokens: [],
					duration_ms: { a: 1 },
					cost_usd: 0.0078125,
					currency: 'USD'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '2026-12-14 10:00:07',
					kind: 'Test reading',
					level: false,
					title: '2.5',
					who: 'word60\u0422\u0435\u0441\u0442',
					steps: '0',
					cost: '0.0078 USD',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'gateway_test',
					status: '12',
					level: false,
					started_at: '',
					finished_at: null,
					actor: 1,
					agent: '',
					project: {},
					doc_id: 'word',
					error: {},
					steps: 120,
					input_tokens: 120,
					output_tokens: 1,
					cost_usd: 0.0078125,
					currency: []
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: 'Gateway test',
					level: false,
					title: '',
					who: '1',
					steps: '120',
					tokens: '121',
					cost: '0.0078 USD',
					time: ' ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: ['x'],
					status: 'problems',
					level: {},
					started_at: '',
					finished_at: 5,
					title: { a: 1 },
					agent: 'word',
					error: '<b>x</b>',
					steps: 0,
					input_tokens: 1,
					output_tokens: { a: 1 },
					duration_ms: 1,
					cost_usd: 1e22,
					currency: 'USD'
				},
				{
					started: '',
					kind: '',
					level: false,
					who: 'word',
					steps: '0',
					cost: '10000000000000000000000.0000 USD',
					time: '1 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: ['x'],
					kind: 'reading_test',
					status: 'running',
					level: true,
					started_at: 5,
					finished_at: '',
					title: 0,
					actor: ['x'],
					agent: 1,
					project: ['x'],
					doc_id: 0,
					error: [],
					steps: 1,
					input_tokens: false,
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: 0.00015,
					currency: true
				},
				{
					kind: 'Test reading',
					level: true,
					who: '1',
					steps: '1',
					tokens: '0',
					cost: '0.0001 True',
					time: '120 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: '%41',
					kind: 'gateway_test',
					status: 7,
					level: ['x'],
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: true,
					actor: null,
					agent: "it's",
					project: '12',
					doc_id: null,
					error: [],
					steps: 0,
					input_tokens: 3,
					output_tokens: 7,
					duration_ms: 3,
					cost_usd: 0.002,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/%2541',
					started: '                   ',
					kind: 'Gateway test',
					level: true,
					title: 'True',
					who: "it's",
					steps: '0',
					tokens: '10',
					cost: '0.0020 EUR',
					time: '3 ms',
					status: '7',
					tone: 'bad'
				}
			],
			[
				{
					id: null,
					kind: [],
					status: 'ok',
					level: false,
					started_at: '',
					finished_at: '',
					title: { a: 1 },
					actor: {},
					agent: '\u0422\u0435\u0441\u0442',
					project: 1,
					doc_id: "it's57<b>x</b>",
					error: ['x'],
					steps: 0,
					input_tokens: {},
					output_tokens: 7,
					duration_ms: 0,
					cost_usd: 0.0078125,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/None',
					started: '',
					level: false,
					who: '\u0422\u0435\u0441\u0442',
					steps: '0',
					cost: '0.0078 EUR',
					time: '0 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'gateway_test',
					status: { a: 1 },
					started_at: '2026-12-14',
					title: "x'y(z)*!",
					actor: " sp \ud83d\ude00x'y(z)*!",
					agent: {},
					project: true,
					error: [],
					steps: 120,
					input_tokens: 3,
					output_tokens: 3,
					duration_ms: true,
					cost_usd: 0
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '2026-12-14',
					kind: 'Gateway test',
					level: false,
					title: "x'y(z)*!",
					who: " sp \ud83d\ude00x'y(z)*!",
					steps: '120',
					tokens: '6',
					cost: null,
					time: 'True ms',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'ingest',
					status: "it's sp ",
					level: true,
					started_at: null,
					finished_at: 5,
					title: 0,
					actor: 7,
					agent: {},
					project: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					doc_id: { a: 1 },
					error: {},
					steps: 120,
					input_tokens: 3,
					duration_ms: 0,
					cost_usd: 123.456789,
					currency: 'USD'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '',
					kind: 'Ingest',
					level: true,
					title: '\ud83d\ude00',
					who: '7',
					steps: '120',
					cost: '123.4568 USD',
					time: '0 ms',
					status: "it's sp ",
					tone: 'bad'
				}
			],
			[
				{
					kind: 7,
					status: 'error',
					level: '12',
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: null,
					title: 7,
					actor: '12',
					project: 2.5,
					doc_id: 7,
					error: 0,
					steps: 0,
					input_tokens: true,
					output_tokens: '',
					duration_ms: { a: 1 },
					cost_usd: 1e22,
					currency: null
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14 10:00:07',
					kind: '7',
					level: true,
					title: '7',
					who: '12',
					steps: '0',
					cost: '10000000000000000000000.0000 USD',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: true,
					status: 'ok',
					level: 0,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					title: null,
					agent: 2.5,
					project: 1,
					doc_id: false,
					error: { a: 1 },
					steps: 0,
					input_tokens: 1500,
					output_tokens: 1,
					duration_ms: 120,
					cost_usd: 0.03125,
					currency: []
				},
				{
					href: '/activity/runs/job_1',
					started: '                   ',
					kind: 'True',
					level: false,
					title: 'job_1',
					who: '2.5',
					steps: '0',
					tokens: '1501',
					cost: '0.0312 USD',
					time: '120 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: '%41',
					kind: 'zz_new',
					status: false,
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: {},
					actor: ' sp ',
					agent: null,
					project: '12',
					doc_id: '7\ud83d\ude00\u00e9t\u00e9 sp ',
					error: null,
					input_tokens: ['x'],
					output_tokens: 1500,
					cost_usd: 1e22,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/%2541',
					started: '2026-12-14 10:00:07',
					kind: 'zz_new',
					level: true,
					title: '%41',
					who: ' sp ',
					steps: '',
					cost: '10000000000000000000000.0000 EUR',
					time: ' ms',
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					kind: { a: 1 },
					status: 'ok',
					level: 2.5,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: 1,
					agent: 1,
					project: 2.5,
					doc_id: "x'y(z)*!",
					error: ['x'],
					steps: { a: 1 },
					input_tokens: [],
					duration_ms: 'word',
					cost_usd: 0.00015,
					currency: 1
				},
				{
					href: '/activity/runs/12',
					started: '2026-12-14',
					level: true,
					title: '1',
					who: '1',
					cost: '0.0001 1',
					time: 'word ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 0,
					kind: 'reading_test',
					status: 'ok',
					level: [],
					started_at: '',
					finished_at: 5,
					title: '',
					actor: "x'y(z)*!",
					agent: 'a & b\u0422\u0435\u0441\u0442',
					project: true,
					doc_id: 7,
					error: 2.5,
					steps: null,
					input_tokens: '12',
					output_tokens: 7,
					duration_ms: true,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/0',
					started: '',
					kind: 'Test reading',
					level: false,
					title: '0',
					who: 'a & b\u0422\u0435\u0441\u0442',
					steps: 'None',
					cost: null,
					time: 'True ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'search',
					status: false,
					level: { a: 1 },
					started_at: '2026-12-14',
					finished_at: null,
					title: '',
					agent: "it'sa & b",
					doc_id: 2.5,
					error: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442<b>x</b>',
					steps: 120,
					input_tokens: '<b>x</b>',
					output_tokens: { a: 1 },
					duration_ms: null,
					cost_usd: 1e-7,
					currency: ['x']
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14',
					kind: 'Search',
					level: true,
					title: "x'y(z)*!",
					who: "it'sa & b",
					steps: '120',
					time: 'None ms',
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'constructor',
					level: '12',
					finished_at: '',
					title: ['x'],
					actor: 1,
					agent: 7,
					project: '12',
					input_tokens: {},
					output_tokens: {},
					duration_ms: ['x'],
					cost_usd: 1e22,
					currency: 'USD'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '',
					kind: 'constructor',
					level: true,
					who: '7',
					steps: '',
					cost: '10000000000000000000000.0000 USD',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'job',
					status: 'a/b?c=d&e#f',
					level: true,
					started_at: 5,
					title: null,
					actor: { a: 1 },
					agent: null,
					doc_id: '',
					error: false,
					steps: false,
					input_tokens: 120,
					output_tokens: [],
					duration_ms: 1,
					cost_usd: 1e22,
					currency: ['x']
				},
				{
					href: '/activity/runs/',
					kind: 'Job',
					level: true,
					title: '',
					steps: 'False',
					time: '1 ms',
					status: 'a/b?c=d&e#f',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					kind: 0,
					status: 1,
					level: ['x'],
					started_at: 5,
					finished_at: '',
					title: "it'sit's",
					actor: "x'y(z)*!a & b",
					agent: "x'y(z)*!",
					project: '12',
					doc_id: false,
					error: " sp it'sit's",
					input_tokens: '12',
					output_tokens: 1500,
					duration_ms: null,
					cost_usd: 2.5,
					currency: true
				},
				{
					href: '/activity/runs/1',
					kind: '0',
					level: true,
					title: "it'sit's",
					who: "x'y(z)*!",
					steps: '',
					cost: '2.5000 True',
					time: 'None ms',
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					kind: { a: 1 },
					status: '',
					level: 1,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '',
					actor: 2.5,
					agent: ' sp a & b',
					project: '<b>x</b>',
					doc_id: 'a/b?c=d&e#f',
					error: { a: 1 },
					steps: 7,
					input_tokens: 1500,
					output_tokens: '12',
					duration_ms: [],
					cost_usd: 1e22,
					currency: []
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14 10:00:07',
					level: true,
					title: '',
					who: ' sp a & b',
					steps: '7',
					cost: '10000000000000000000000.0000 USD',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					status: 'ok',
					level: ['x'],
					started_at: null,
					title: ['x'],
					actor: 7,
					agent: false,
					project: [],
					doc_id: 0,
					error: "30it's<b>x</b>",
					steps: {},
					input_tokens: 120,
					duration_ms: {},
					cost_usd: '',
					currency: 'EUR'
				},
				{
					href: '/activity/runs/1',
					started: '',
					kind: '',
					level: true,
					who: '7',
					cost: null,
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: true,
					kind: 1,
					status: ['x'],
					level: [],
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: true,
					actor: '<b>x</b>',
					agent: '',
					project: '',
					doc_id: '',
					error: { a: 1 },
					input_tokens: true,
					output_tokens: 0,
					duration_ms: 1500,
					cost_usd: 0.00015,
					currency: 'USD'
				},
				{
					href: '/activity/runs/True',
					kind: '1',
					level: false,
					title: 'True',
					who: '<b>x</b>',
					steps: '',
					tokens: '1',
					cost: '0.0001 USD',
					time: '1500 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'agent_tool',
					status: false,
					level: '82\u0422\u0435\u0441\u0442',
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 1,
					actor: true,
					agent: ['x'],
					project: {},
					doc_id: false,
					error: 0,
					steps: '<b>x</b>',
					input_tokens: 3,
					output_tokens: 120,
					cost_usd: 1e22,
					currency: {}
				},
				{
					href: '/activity/runs/job_1',
					started: '2026-12-14',
					kind: "AI agent's tool call",
					level: true,
					title: '1',
					steps: '<b>x</b>',
					tokens: '123',
					cost: '10000000000000000000000.0000 USD',
					time: ' ms',
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: [],
					status: 'ok',
					level: false,
					title: "x'y(z)*!\u0422\u0435\u0441\u0442",
					actor: "x'y(z)*!",
					agent: { a: 1 },
					project: '',
					doc_id: '12',
					error: [],
					input_tokens: 1500,
					output_tokens: 120,
					duration_ms: 1500,
					cost_usd: '73a & b',
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: '',
					level: false,
					title: "x'y(z)*!\u0422\u0435\u0441\u0442",
					steps: '',
					tokens: '1620',
					time: '1500 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: '__proto__',
					status: 'running',
					level: false,
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 0,
					actor: 'worda/b?c=d&e#f',
					agent: 1,
					project: null,
					doc_id: true,
					error: {},
					steps: 0,
					input_tokens: 1500,
					output_tokens: 120,
					duration_ms: 1500,
					cost_usd: 5e-5
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '',
					kind: '__proto__',
					level: false,
					title: "x'y(z)*!",
					who: '1',
					steps: '0',
					tokens: '1620',
					cost: '0.0001 USD',
					time: '1500 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: ['x'],
					kind: 'editor_assist',
					status: { a: 1 },
					level: 2.5,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: 2.5,
					project: [],
					doc_id: ['x'],
					error: "x'y(z)*!\u00e9t\u00e9",
					steps: 7,
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: null,
					cost_usd: 0.03125
				},
				{
					started: '                   ',
					kind: "Editor's assistant",
					level: true,
					who: '2.5',
					steps: '7',
					tokens: '3',
					cost: '0.0312 USD',
					time: 'None ms',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 1,
					status: 'problems',
					level: false,
					title: '\u00e9t\u00e9<b>x</b>worda & b',
					actor: ['x'],
					agent: '\u0422\u0435\u0441\u0442',
					project: { a: 1 },
					doc_id: '',
					error: null,
					steps: 1500,
					input_tokens: 1,
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: 2.5e-5,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '',
					kind: '1',
					level: false,
					title: '\u00e9t\u00e9<b>x</b>worda & b',
					who: '\u0422\u0435\u0441\u0442',
					steps: '1500',
					tokens: '4',
					cost: '0.0000 EUR',
					time: '120 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 0,
					status: { a: 1 },
					level: false,
					started_at: 5,
					finished_at: 'short',
					title: null,
					actor: 1,
					agent: 0,
					project: '51a & b',
					doc_id: true,
					error: 'word\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					steps: 3,
					input_tokens: 0,
					output_tokens: 7,
					duration_ms: {},
					cost_usd: { a: 1 }
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					kind: '0',
					level: false,
					title: 'a/b?c=d&e#f',
					who: '1',
					steps: '3',
					tokens: '7',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: null,
					status: 0,
					level: 'a/b?c=d&e#f',
					started_at: '',
					finished_at: '',
					title: 'a & bworda/b?c=d&e#f',
					actor: "x'y(z)*!",
					agent: true,
					project: 7,
					doc_id: 1,
					error: 7,
					steps: 120,
					input_tokens: 120,
					output_tokens: 0,
					cost_usd: 0.0078125,
					currency: 7
				},
				{
					href: '/activity/runs/2.5',
					started: '',
					kind: 'None',
					level: true,
					title: 'a & bworda/b?c=d&e#f',
					who: 'True',
					steps: '120',
					tokens: '120',
					cost: '0.0078 7',
					time: ' ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'reading_test',
					status: 'error',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '47a/b?c=d&e#f',
					actor: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					project: true,
					error: ['x'],
					steps: 1500,
					input_tokens: 1500,
					output_tokens: 3,
					duration_ms: ['x'],
					cost_usd: 0.002,
					currency: true
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'Test reading',
					level: false,
					title: '47a/b?c=d&e#f',
					who: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					steps: '1500',
					tokens: '1503',
					cost: '0.0020 True',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: true,
					kind: 'constructor',
					level: 0,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 'short',
					title: true,
					actor: 1,
					agent: 2.5,
					doc_id: 0,
					error: "x'y(z)*!",
					steps: '',
					input_tokens: '',
					output_tokens: {},
					duration_ms: 1500,
					cost_usd: 0.00015,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/True',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'constructor',
					level: false,
					title: 'True',
					who: '2.5',
					steps: '',
					cost: '0.0001 EUR',
					time: '1500 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'constructor',
					status: 'ok',
					level: 7,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					title: {},
					actor: false,
					agent: 2.5,
					project: false,
					doc_id: [],
					error: true,
					steps: 3,
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: {},
					cost_usd: '12',
					currency: 2.5
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '                   ',
					kind: 'constructor',
					level: true,
					title: "x'y(z)*!",
					who: '2.5',
					steps: '3',
					tokens: '123',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: '%41',
					kind: 'entry_reading',
					status: null,
					level: {},
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 5,
					title: {},
					actor: '<b>x</b>',
					agent: 7,
					project: '12',
					error: '',
					steps: 1500,
					input_tokens: 0,
					output_tokens: 2.5,
					duration_ms: 0,
					cost_usd: 5e-5,
					currency: 'USD'
				},
				{
					href: '/activity/runs/%2541',
					started: '                   ',
					kind: 'Reading for entries',
					level: false,
					title: '%41',
					who: '7',
					steps: '1500',
					tokens: '2.5',
					cost: '0.0001 USD',
					time: '0 ms',
					status: 'None',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: 'entry_reading',
					status: 'error',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					title: 0,
					actor: 1,
					agent: {},
					project: '',
					doc_id: '',
					error: false,
					steps: 3,
					input_tokens: true,
					output_tokens: 0,
					duration_ms: 1500,
					cost_usd: 0.03125,
					currency: ''
				},
				{
					href: '/activity/runs/2.5',
					started: '2026-12-14 10:00:00',
					kind: 'Reading for entries',
					level: true,
					title: '2.5',
					who: '1',
					steps: '3',
					tokens: '1',
					cost: '0.0312 USD',
					time: '1500 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'zz_new',
					status: 'word',
					level: '12',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: null,
					title: 0,
					project: 0,
					doc_id: '12',
					steps: {},
					input_tokens: [],
					output_tokens: 2.5,
					duration_ms: 0,
					cost_usd: 1e-7,
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14 10:00:00',
					kind: 'zz_new',
					level: true,
					title: '',
					who: '',
					cost: '0.0000 USD',
					time: '0 ms',
					status: 'word',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: '',
					status: 'error',
					level: '\u0422\u0435\u0441\u0442a & b',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 'short',
					title: 'a/b?c=d&e#f',
					actor: 2.5,
					agent: ['x'],
					project: false,
					doc_id: {},
					error: { a: 1 },
					steps: {},
					input_tokens: [],
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: 2.5e-5
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '                   ',
					kind: '',
					level: true,
					title: 'a/b?c=d&e#f',
					cost: '0.0000 USD',
					time: '120 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					status: 'problems',
					level: true,
					started_at: 5,
					finished_at: null,
					title: { a: 1 },
					actor: [],
					agent: { a: 1 },
					project: '<b>x</b>',
					doc_id: "\u00e9t\u00e9it'sword",
					error: true,
					input_tokens: 120,
					output_tokens: '12',
					cost_usd: 0.03125
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					kind: '',
					level: true,
					steps: '',
					cost: '0.0312 USD',
					time: ' ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: { a: 1 },
					kind: 1,
					status: 'error',
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: "x'y(z)*!",
					actor: 2.5,
					agent: 'a & b',
					project: { a: 1 },
					doc_id: 'a & b',
					error: 2.5,
					steps: ['x'],
					input_tokens: {},
					output_tokens: '94<b>x</b>',
					duration_ms: '',
					currency: 2.5
				},
				{
					href: '/activity/runs/a=1',
					started: '                   ',
					kind: '1',
					level: false,
					title: "x'y(z)*!",
					who: 'a & b',
					cost: null,
					time: ' ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a b',
					kind: 'zz_new',
					status: true,
					level: true,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: false,
					actor: 2.5,
					agent: '12',
					project: '',
					doc_id: 0,
					error: ['x'],
					steps: 1500,
					input_tokens: 2.5,
					output_tokens: 120,
					duration_ms: 1500,
					cost_usd: {},
					currency: 7
				},
				{
					href: '/activity/runs/a%20b',
					started: '',
					kind: 'zz_new',
					level: true,
					title: 'a b',
					who: '12',
					steps: '1500',
					tokens: '122.5',
					cost: null,
					time: '1500 ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'reading_test',
					status: 'error',
					level: 2.5,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 'short',
					actor: '\ud83d\ude00<b>x</b>',
					agent: 0,
					project: {},
					doc_id: 7,
					error: ' sp ',
					steps: true,
					input_tokens: 1500,
					output_tokens: { a: 1 },
					duration_ms: '12'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14 10:00:00',
					kind: 'Test reading',
					level: true,
					title: 'a/b?c=d&e#f',
					who: '\ud83d\ude00<b>x</b>',
					steps: 'True',
					cost: null,
					time: '12 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'entry_reading',
					status: true,
					level: [],
					started_at: 5,
					finished_at: '',
					title: '',
					actor: "it's sp word",
					agent: { a: 1 },
					project: ['x'],
					doc_id: null,
					error: 2.5,
					steps: '12',
					output_tokens: 0,
					duration_ms: 7,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					kind: 'Reading for entries',
					level: false,
					title: '',
					steps: '12',
					cost: '0.0312 USD',
					time: '7 ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'zz_new',
					level: true,
					started_at: '',
					finished_at: 'short',
					title: true,
					actor: null,
					agent: 1,
					project: ['x'],
					steps: ['x'],
					input_tokens: 2.5,
					output_tokens: null,
					duration_ms: 0,
					cost_usd: 0.00015,
					currency: 'USD'
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '',
					kind: 'zz_new',
					level: true,
					title: 'True',
					who: '1',
					cost: '0.0001 USD',
					time: '0 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'agent_tool',
					level: 0,
					started_at: null,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: true,
					actor: null,
					agent: [],
					project: {},
					doc_id: '<b>x</b>a/b?c=d&e#f',
					error: [],
					steps: 0,
					input_tokens: ' sp ',
					output_tokens: 120,
					duration_ms: 1,
					cost_usd: ['x'],
					currency: 1
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '',
					kind: "AI agent's tool call",
					level: false,
					title: 'True',
					who: '',
					steps: '0',
					time: '1 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'job',
					status: 7,
					level: '\u00e9t\u00e9\u00e9t\u00e9',
					started_at: null,
					finished_at: null,
					title: '25',
					actor: 0,
					agent: 2.5,
					project: '',
					doc_id: 1,
					error: 'a/b?c=d&e#f',
					steps: 1500,
					output_tokens: 3,
					duration_ms: 1500,
					cost_usd: 5e-5,
					currency: null
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					kind: 'Job',
					level: true,
					title: '25',
					who: '2.5',
					steps: '1500',
					cost: '0.0001 USD',
					time: '1500 ms',
					status: '7',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: '__proto__',
					status: ['x'],
					level: true,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: 7,
					agent: 1,
					project: 2.5,
					doc_id: { a: 1 },
					error: 1,
					steps: 0,
					input_tokens: 1500,
					output_tokens: 1500,
					duration_ms: 120,
					cost_usd: 2.5,
					currency: ['x']
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14',
					kind: '__proto__',
					level: true,
					title: '7',
					who: '1',
					steps: '0',
					tokens: '3000',
					time: '120 ms',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'editor_assist',
					level: { a: 1 },
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					title: true,
					actor: 0,
					agent: ' sp ',
					project: true,
					doc_id: '<b>x</b>',
					error: '',
					input_tokens: false,
					output_tokens: false,
					duration_ms: ['x'],
					cost_usd: 0.002,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/',
					started: '                   ',
					kind: "Editor's assistant",
					level: true,
					title: 'True',
					who: ' sp ',
					steps: '',
					tokens: '0',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					kind: 'constructor',
					status: {},
					level: true,
					started_at: '',
					finished_at: '',
					title: '58\ud83d\ude00\u0422\u0435\u0441\u0442',
					actor: '<b>x</b>',
					agent: [],
					project: {},
					doc_id: {},
					error: {},
					input_tokens: null,
					duration_ms: '',
					cost_usd: 0.00015,
					currency: 7
				},
				{
					href: '/activity/runs/12',
					started: '',
					kind: 'constructor',
					level: true,
					title: '58\ud83d\ude00\u0422\u0435\u0441\u0442',
					who: '<b>x</b>',
					steps: '',
					cost: '0.0001 7',
					time: ' ms',
					tone: 'bad'
				}
			],
			[
				{
					status: '',
					level: false,
					finished_at: 'short',
					title: 'a/b?c=d&e#f',
					actor: { a: 1 },
					agent: '12',
					project: true,
					doc_id: 7,
					error: {},
					steps: null,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: null,
					currency: {}
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: '',
					level: false,
					title: 'a/b?c=d&e#f',
					who: '12',
					steps: 'None',
					cost: null,
					time: '0 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: null,
					kind: 1,
					status: 'error',
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 'short',
					title: false,
					agent: 2.5,
					project: true,
					doc_id: '',
					error: 2.5,
					steps: 7,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 1500,
					cost_usd: 1,
					currency: ['x']
				},
				{
					href: '/activity/runs/None',
					started: '                   ',
					kind: '1',
					level: false,
					title: 'None',
					who: '2.5',
					steps: '7',
					tokens: '120',
					time: '1500 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					kind: '',
					status: 1,
					level: { a: 1 },
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: ['x'],
					actor: 2.5,
					project: 7,
					doc_id: "wordx'y(z)*!",
					steps: [],
					input_tokens: 120,
					output_tokens: { a: 1 },
					currency: ''
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14 10:00:07',
					kind: '',
					level: true,
					who: '2.5',
					cost: null,
					time: ' ms',
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					id: [],
					kind: 'job',
					status: 'running',
					level: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					started_at: '2026-12-14',
					finished_at: '',
					title: ' sp <b>x</b>34 sp a/b?c=d&e#f',
					actor: 'a & ba/b?c=d&e#f',
					agent: ['x'],
					project: 1,
					doc_id: 7,
					steps: {},
					input_tokens: '12',
					output_tokens: "it's",
					duration_ms: 120,
					cost_usd: 1,
					currency: null
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14',
					kind: 'Job',
					level: true,
					title: ' sp <b>x</b>34 sp a/b?c=d&e#f',
					tokens: "12it's",
					cost: '1.0000 USD',
					time: '120 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: ['x'],
					kind: false,
					status: 'problems',
					level: {},
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 0,
					actor: 7,
					agent: 2.5,
					project: ['x'],
					doc_id: {},
					steps: [],
					input_tokens: null,
					output_tokens: 1500,
					duration_ms: false,
					cost_usd: 0.0078125,
					currency: 'EUR'
				},
				{
					started: '2026-12-14 10:00:00',
					kind: 'False',
					level: false,
					who: '2.5',
					cost: '0.0078 EUR',
					time: 'False ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					status: 2.5,
					level: 0,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					title: ['x'],
					actor: { a: 1 },
					agent: 0,
					project: "x'y(z)*!",
					doc_id: 2.5,
					steps: 7,
					input_tokens: 120,
					output_tokens: 0,
					duration_ms: true,
					cost_usd: 2.5e-5,
					currency: 0
				},
				{
					href: '/activity/runs/2.5',
					started: '                   ',
					kind: '',
					level: false,
					steps: '7',
					tokens: '120',
					cost: '0.0000 USD',
					time: 'True ms',
					status: '2.5',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'reading_test',
					status: { a: 1 },
					started_at: null,
					finished_at: null,
					title: true,
					actor: 'a/b?c=d&e#f',
					agent: null,
					project: 1,
					doc_id: [],
					error: { a: 1 },
					input_tokens: 7,
					duration_ms: null,
					cost_usd: 123.456789,
					currency: 0
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					kind: 'Test reading',
					level: false,
					title: 'True',
					who: 'a/b?c=d&e#f',
					steps: '',
					cost: '123.4568 USD',
					time: 'None ms',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'search',
					status: 'ok',
					level: 'a/b?c=d&e#f',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: '',
					actor: 1,
					agent: null,
					project: 0,
					doc_id: { a: 1 },
					error: true,
					steps: 120,
					input_tokens: 3,
					output_tokens: 3,
					cost_usd: [],
					currency: []
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'Search',
					level: true,
					title: "x'y(z)*!",
					who: '1',
					steps: '120',
					tokens: '6',
					cost: null,
					time: ' ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'reading_test',
					status: 'error',
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '12',
					actor: { a: 1 },
					agent: '\u0422\u0435\u0441\u0442',
					project: { a: 1 },
					doc_id: "\u00e9t\u00e9x'y(z)*!",
					error: '\ud83d\ude00\u00e9t\u00e9a/b?c=d&e#f',
					input_tokens: '12',
					output_tokens: 1500,
					duration_ms: 120,
					cost_usd: 0.03125,
					currency: 0
				},
				{
					href: '/activity/runs/job_1',
					started: '2026-12-14 10:00:07',
					kind: 'Test reading',
					level: true,
					title: '12',
					who: '\u0422\u0435\u0441\u0442',
					steps: '',
					cost: '0.0312 USD',
					time: '120 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: 'editor_assist',
					status: 'ok',
					level: null,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: null,
					title: true,
					actor: false,
					doc_id: "it'sword",
					error: true,
					steps: '',
					input_tokens: 0,
					output_tokens: 3,
					cost_usd: 1e22
				},
				{
					href: '/activity/runs/2.5',
					started: '                   ',
					kind: "Editor's assistant",
					level: false,
					title: 'True',
					who: '',
					steps: '',
					tokens: '3',
					cost: '10000000000000000000000.0000 USD',
					time: ' ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 'a b',
					kind: 'zz_new',
					status: null,
					level: 7,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 'short',
					title: 1,
					actor: 2.5,
					agent: 7,
					project: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					doc_id: 'word',
					error: false,
					steps: {},
					duration_ms: 0,
					cost_usd: 123.456789,
					currency: []
				},
				{
					href: '/activity/runs/a%20b',
					started: '                   ',
					kind: 'zz_new',
					level: true,
					title: '1',
					who: '7',
					cost: '123.4568 USD',
					time: '0 ms',
					status: 'None',
					tone: 'bad'
				}
			],
			[
				{
					id: '',
					kind: 1,
					status: '33',
					level: 1,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: [],
					actor: 1,
					agent: 1,
					project: '',
					doc_id: {},
					error: false,
					steps: 1,
					input_tokens: ['x'],
					duration_ms: true,
					cost_usd: [],
					currency: 1
				},
				{
					href: '/activity/runs/',
					started: '                   ',
					kind: '1',
					level: true,
					title: '',
					who: '1',
					steps: '1',
					cost: null,
					time: 'True ms',
					status: '33',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'job',
					status: 'problems',
					level: 2.5,
					started_at: null,
					finished_at: '2026-12-14T10:00:02+00:00',
					actor: 0,
					agent: "\u0422\u0435\u0441\u0442x'y(z)*!",
					project: '12',
					doc_id: 0,
					error: [],
					steps: 0,
					input_tokens: '',
					output_tokens: 3,
					duration_ms: 0,
					cost_usd: 1e22,
					currency: 'USD'
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					kind: 'Job',
					level: true,
					title: '%41',
					who: "\u0422\u0435\u0441\u0442x'y(z)*!",
					steps: '0',
					cost: '10000000000000000000000.0000 USD',
					time: '0 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: '',
					kind: 1,
					status: {},
					level: 7,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: "a & bit's",
					actor: {},
					agent: '',
					doc_id: ['x'],
					error: false,
					steps: 1500,
					input_tokens: 1,
					output_tokens: true,
					duration_ms: 3,
					cost_usd: 2.5e-5,
					currency: 1
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14 10:00:07',
					kind: '1',
					level: true,
					title: "a & bit's",
					who: '',
					steps: '1500',
					tokens: '2',
					cost: '0.0000 1',
					time: '3 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'constructor',
					status: 2.5,
					level: 7,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 5,
					agent: { a: 1 },
					doc_id: '12',
					error: '12',
					input_tokens: 2.5,
					output_tokens: false,
					duration_ms: '12',
					cost_usd: 0.002,
					currency: 'USD'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14 10:00:00',
					kind: 'constructor',
					level: true,
					title: 'a/b?c=d&e#f',
					steps: '',
					tokens: '2.5',
					cost: '0.0020 USD',
					time: '12 ms',
					status: '2.5',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'agent_tool',
					status: ['x'],
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '',
					title: "\u0422\u0435\u0441\u0442word51x'y(z)*!<b>x</b>",
					agent: null,
					project: [],
					doc_id: '',
					error: '12',
					steps: 0,
					input_tokens: '',
					output_tokens: 120,
					duration_ms: { a: 1 },
					cost_usd: false,
					currency: 'USD'
				},
				{
					href: '/activity/runs/%2541',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: "AI agent's tool call",
					level: false,
					title: "\u0422\u0435\u0441\u0442word51x'y(z)*!<b>x</b>",
					who: '',
					steps: '0',
					cost: null,
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'constructor',
					status: 'problems',
					level: 0,
					started_at: null,
					finished_at: 5,
					title: { a: 1 },
					actor: '\u00e9t\u00e9\u00e9t\u00e9 sp ',
					agent: 2.5,
					project: '',
					doc_id: true,
					error: '',
					steps: 'a/b?c=d&e#f',
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: 1,
					currency: false
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					kind: 'constructor',
					level: false,
					who: '2.5',
					steps: 'a/b?c=d&e#f',
					tokens: '1500',
					cost: '1.0000 USD',
					time: '3 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: [],
					status: 2.5,
					level: '',
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:02+00:00',
					actor: "it's\u00e9t\u00e914",
					agent: 'a/b?c=d&e#f',
					project: 1,
					doc_id: {},
					steps: 0,
					output_tokens: 3,
					duration_ms: null,
					cost_usd: 2.5,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14',
					level: false,
					title: "x'y(z)*!",
					who: 'a/b?c=d&e#f',
					steps: '0',
					cost: '2.5000 EUR',
					time: 'None ms',
					status: '2.5',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a b',
					kind: 'job',
					status: true,
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: true,
					actor: "\ud83d\ude00\u00e9t\u00e9x'y(z)*!",
					project: '\u0422\u0435\u0441\u0442 sp  sp ',
					doc_id: 'word',
					error: ['x'],
					steps: 7,
					input_tokens: 1500,
					output_tokens: 3,
					duration_ms: 3,
					cost_usd: false
				},
				{
					href: '/activity/runs/a%20b',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'Job',
					level: true,
					title: 'True',
					who: "\ud83d\ude00\u00e9t\u00e9x'y(z)*!",
					steps: '7',
					tokens: '1503',
					cost: null,
					time: '3 ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a b',
					kind: '__proto__',
					status: 'ok',
					level: 7,
					started_at: '',
					finished_at: 5,
					title: { a: 1 },
					actor: 2.5,
					agent: " sp it'sx'y(z)*!",
					project: false,
					doc_id: '',
					error: '12',
					steps: 3,
					input_tokens: {},
					output_tokens: 3,
					duration_ms: null,
					cost_usd: 5e-5
				},
				{
					href: '/activity/runs/a%20b',
					started: '',
					kind: '__proto__',
					level: true,
					who: " sp it'sx'y(z)*!",
					steps: '3',
					cost: '0.0001 USD',
					time: 'None ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'zz_new',
					status: 'problems',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: null,
					title: ['x'],
					actor: ['x'],
					agent: {},
					error: '',
					steps: null,
					input_tokens: '12',
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: 0.00015,
					currency: {}
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14 10:00:00',
					kind: 'zz_new',
					level: false,
					steps: 'None',
					cost: '0.0001 USD',
					time: '3 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: false,
					kind: 1,
					status: 'running',
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '',
					title: 2.5,
					actor: { a: 1 },
					doc_id: '12',
					error: null,
					steps: 0,
					input_tokens: 0,
					output_tokens: 1,
					duration_ms: [],
					cost_usd: 5e-5,
					currency: ''
				},
				{
					href: '/activity/runs/False',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '1',
					level: false,
					title: '2.5',
					steps: '0',
					tokens: '1',
					cost: '0.0001 USD',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					kind: '__proto__',
					status: 0,
					level: { a: 1 },
					finished_at: null,
					title: null,
					actor: ['x'],
					project: 1,
					doc_id: {},
					error: ['x'],
					steps: 120,
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: 1,
					currency: []
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: '__proto__',
					level: true,
					title: '',
					steps: '120',
					tokens: '3',
					cost: '1.0000 USD',
					time: '120 ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'job',
					status: ['x'],
					level: true,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: 0,
					actor: '',
					agent: '',
					project: 'a & b\ud83d\ude00\u0422\u0435\u0441\u0442',
					doc_id: {},
					error: 0,
					steps: 0,
					input_tokens: '\ud83d\ude0074<b>x</b>',
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: []
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '2026-12-14',
					kind: 'Job',
					level: true,
					title: '\ud83d\ude00',
					who: '',
					steps: '0',
					cost: null,
					time: '0 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 1,
					status: 0,
					level: false,
					started_at: '',
					finished_at: null,
					title: {},
					actor: '',
					project: 7,
					doc_id: { a: 1 },
					error: "it'swordit's",
					steps: 0,
					input_tokens: true,
					output_tokens: true,
					cost_usd: 1e-7,
					currency: '12'
				},
				{
					href: '/activity/runs/job_1',
					started: '',
					kind: '1',
					level: false,
					title: 'job_1',
					who: '',
					steps: '0',
					tokens: '2',
					cost: '0.0000 12',
					time: ' ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'editor_assist',
					status: 'problems',
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 5,
					title: 1,
					actor: 'a/b?c=d&e#f',
					agent: { a: 1 },
					project: [],
					error: 1,
					steps: 120,
					input_tokens: [],
					output_tokens: 0,
					duration_ms: null,
					currency: 1
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14 10:00:07',
					kind: "Editor's assistant",
					level: true,
					title: '1',
					steps: '120',
					cost: null,
					time: 'None ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'zz_new',
					status: '12',
					level: 2.5,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: [],
					actor: '\u0422\u0435\u0441\u0442word',
					agent: { a: 1 },
					project: '\ud83d\ude00\ud83d\ude0058',
					doc_id: 2.5,
					steps: 2.5,
					input_tokens: '',
					duration_ms: 1500,
					cost_usd: 0.00015,
					currency: null
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14 10:00:00',
					kind: 'zz_new',
					level: true,
					title: 'a/b?c=d&e#f',
					steps: '2.5',
					cost: '0.0001 USD',
					time: '1500 ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'editor_assist',
					status: '12',
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					title: "67a/b?c=d&e#fit'sworda & b\u00e9t\u00e9",
					actor: "\u00e9t\u00e9it's",
					agent: 1,
					project: "x'y(z)*!",
					doc_id: ['x'],
					error: '30',
					steps: { a: 1 },
					output_tokens: '',
					duration_ms: 120,
					cost_usd: 0.002,
					currency: ['x']
				},
				{
					href: '/activity/runs/job_1',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: "Editor's assistant",
					level: true,
					title: "67a/b?c=d&e#fit'sworda & b\u00e9t\u00e9",
					who: '1',
					time: '120 ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'job',
					status: false,
					level: true,
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 2.5,
					actor: 2.5,
					agent: '12',
					project: 7,
					doc_id: '12',
					error: '12',
					steps: ['x'],
					output_tokens: '12',
					duration_ms: 0,
					cost_usd: 0.03125,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14',
					kind: 'Job',
					level: true,
					title: '2.5',
					who: '12',
					cost: '0.0312 EUR',
					time: '0 ms',
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: '',
					kind: 'search',
					status: '12',
					level: 2.5,
					started_at: null,
					finished_at: '',
					title: "x'y(z)*!a & b\ud83d\ude00x'y(z)*!",
					actor: '\ud83d\ude00<b>x</b>',
					agent: 7,
					project: true,
					doc_id: false,
					steps: {},
					input_tokens: { a: 1 },
					duration_ms: '',
					cost_usd: true,
					currency: 1
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: 'Search',
					level: true,
					title: "x'y(z)*!a & b\ud83d\ude00x'y(z)*!",
					who: '7',
					cost: '1.0000 1',
					time: ' ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: '__proto__',
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					title: '\ud83d\ude00\u00e9t\u00e91678',
					agent: 1,
					doc_id: false,
					error: '',
					steps: null,
					input_tokens: 120,
					output_tokens: [],
					duration_ms: 1,
					cost_usd: 2.5e-5,
					currency: 7
				},
				{
					href: '/activity/runs/job_1',
					started: '2026-12-14 10:00:07',
					kind: '__proto__',
					level: true,
					title: '\ud83d\ude00\u00e9t\u00e91678',
					who: '1',
					steps: 'None',
					cost: '0.0000 7',
					time: '1 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: {},
					kind: '12',
					status: { a: 1 },
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '',
					title: 1,
					actor: '12',
					agent: ['x'],
					project: '',
					doc_id: null,
					error: true,
					steps: false,
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: null,
					cost_usd: 0.03125,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14 10:00:07',
					kind: '12',
					level: true,
					title: '1',
					steps: 'False',
					tokens: '3',
					cost: '0.0312 EUR',
					time: 'None ms',
					tone: 'bad'
				}
			],
			[
				{
					id: [],
					status: null,
					level: false,
					finished_at: 5,
					agent: '\u0422\u0435\u0441\u0442',
					doc_id: 'a & b',
					error: 2.5,
					steps: 3,
					input_tokens: true,
					output_tokens: true,
					duration_ms: false,
					cost_usd: "x'y(z)*!",
					currency: 0
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: '',
					level: false,
					who: '\u0422\u0435\u0441\u0442',
					steps: '3',
					tokens: '2',
					time: 'False ms',
					status: 'None',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'constructor',
					status: 0,
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					title: 2.5,
					actor: { a: 1 },
					agent: false,
					project: '',
					doc_id: false,
					error: ['x'],
					steps: { a: 1 },
					input_tokens: 0,
					output_tokens: [],
					duration_ms: 1500,
					cost_usd: 1e-7,
					currency: '\u0422\u0435\u0441\u0442'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '                   ',
					kind: 'constructor',
					level: false,
					title: '2.5',
					cost: '0.0000 \u0422\u0435\u0441\u0442',
					time: '1500 ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'job',
					status: 'problems',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					title: '',
					actor: [],
					agent: {},
					project: 2.5,
					doc_id: [],
					steps: 0,
					input_tokens: '\u00e9t\u00e9',
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: 0.0078125,
					currency: []
				},
				{
					href: '/activity/runs/%2541',
					started: '2026-12-14 10:00:00',
					kind: 'Job',
					level: true,
					title: '%41',
					who: '',
					steps: '0',
					cost: '0.0078 USD',
					time: '120 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 7,
					kind: 'job',
					status: true,
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 'short',
					title: 2.5,
					actor: true,
					agent: { a: 1 },
					project: ' sp ',
					doc_id: '',
					error: null,
					steps: 3,
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: 5e-5,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/7',
					started: '2026-12-14 10:00:07',
					kind: 'Job',
					level: true,
					title: '2.5',
					steps: '3',
					time: '3 ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'entry_reading',
					status: '',
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '',
					title: false,
					actor: null,
					agent: null,
					project: null,
					error: 1,
					steps: '\u00e9t\u00e9\u0422\u0435\u0441\u0442<b>x</b>',
					input_tokens: true,
					duration_ms: 1,
					cost_usd: 7,
					currency: '\ud83d\ude00a/b?c=d&e#f'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'Reading for entries',
					level: false,
					title: '\ud83d\ude00',
					who: '',
					steps: '\u00e9t\u00e9\u0422\u0435\u0441\u0442<b>x</b>',
					cost: '7.0000 \ud83d\ude00a/b?c=d&e#f',
					time: '1 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: false,
					kind: 'entry_reading',
					status: true,
					level: ['x'],
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '\u00e9t\u00e9',
					actor: 7,
					project: 2.5,
					doc_id: null,
					error: { a: 1 },
					steps: {},
					input_tokens: 2.5,
					output_tokens: 3,
					duration_ms: '12',
					cost_usd: 0.00015,
					currency: true
				},
				{
					href: '/activity/runs/False',
					started: '2026-12-14 10:00:00',
					kind: 'Reading for entries',
					level: true,
					title: '\u00e9t\u00e9',
					who: '7',
					tokens: '5.5',
					cost: '0.0001 True',
					time: '12 ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'ingest',
					status: ['x'],
					level: '',
					started_at: null,
					finished_at: null,
					title: true,
					actor: false,
					project: { a: 1 },
					doc_id: null,
					error: 'a & ba/b?c=d&e#f',
					steps: 1500,
					input_tokens: 0,
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: 5e-5,
					currency: 7
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '',
					kind: 'Ingest',
					level: false,
					title: 'True',
					who: '',
					steps: '1500',
					tokens: '1500',
					cost: '0.0001 7',
					time: '3 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: '__proto__',
					status: 'error',
					level: true,
					started_at: '2026-12-14',
					finished_at: null,
					title: "<b>x</b>\u00e9t\u00e9a & bx'y(z)*!x'y(z)*!",
					actor: {},
					doc_id: 2.5,
					error: '\ud83d\ude00 sp ',
					steps: {},
					input_tokens: '12',
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: 2.5e-5,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/%2541',
					started: '2026-12-14',
					kind: '__proto__',
					level: true,
					title: "<b>x</b>\u00e9t\u00e9a & bx'y(z)*!x'y(z)*!",
					who: '',
					time: '3 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'constructor',
					status: 1,
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: 0,
					actor: { a: 1 },
					agent: { a: 1 },
					doc_id: '',
					error: null,
					steps: null,
					input_tokens: null,
					output_tokens: { a: 1 },
					duration_ms: 1,
					cost_usd: 1,
					currency: {}
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14 10:00:00',
					kind: 'constructor',
					level: true,
					title: 'a/b?c=d&e#f',
					steps: 'None',
					cost: '1.0000 USD',
					time: '1 ms',
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: '',
					status: null,
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 0,
					actor: null,
					agent: "it's",
					project: true,
					doc_id: '',
					error: '12',
					steps: 1500,
					input_tokens: 1500,
					output_tokens: { a: 1 },
					duration_ms: {},
					cost_usd: []
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14 10:00:00',
					kind: '',
					level: true,
					title: "x'y(z)*!",
					who: "it's",
					steps: '1500',
					cost: null,
					status: 'None',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'zz_new',
					status: [],
					started_at: 5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '12',
					actor: '<b>x</b>',
					agent: '12',
					project: [],
					doc_id: null,
					error: 1,
					steps: 0,
					output_tokens: {},
					duration_ms: null,
					cost_usd: 0.03125,
					currency: '12'
				},
				{
					href: '/activity/runs/%2541',
					kind: 'zz_new',
					level: false,
					title: '12',
					who: '12',
					steps: '0',
					cost: '0.0312 12',
					time: 'None ms',
					tone: 'bad'
				}
			],
			[
				{
					id: [],
					kind: 'gateway_test',
					status: 'error',
					level: true,
					actor: 'a/b?c=d&e#f',
					agent: 2.5,
					project: 2.5,
					doc_id: true,
					error: 'a & b',
					input_tokens: { a: 1 },
					duration_ms: 1500,
					cost_usd: 123.456789,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: 'Gateway test',
					level: true,
					who: '2.5',
					steps: '',
					time: '1500 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'constructor',
					status: 7,
					level: 'word',
					started_at: null,
					title: true,
					actor: 2.5,
					agent: 0,
					project: 'a/b?c=d&e#f',
					doc_id: 1,
					error: 'a/b?c=d&e#f',
					steps: { a: 1 },
					input_tokens: 7,
					output_tokens: {},
					duration_ms: 2.5,
					cost_usd: 0.03125,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '',
					kind: 'constructor',
					level: true,
					title: 'True',
					who: '2.5',
					cost: '0.0312 EUR',
					time: '2.5 ms',
					status: '7',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'agent_tool',
					started_at: null,
					finished_at: null,
					title: {},
					project: " sp x'y(z)*!",
					doc_id: "\ud83d\ude00\ud83d\ude00x'y(z)*!",
					error: '\u0422\u0435\u0441\u0442',
					steps: true,
					input_tokens: '12',
					output_tokens: 3,
					duration_ms: 3,
					cost_usd: 1e-7,
					currency: {}
				},
				{
					href: '/activity/runs/job_1',
					started: '',
					kind: "AI agent's tool call",
					level: false,
					title: 'job_1',
					who: '',
					steps: 'True',
					cost: '0.0000 USD',
					time: '3 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: false,
					kind: 'gateway_test',
					status: ['x'],
					level: [],
					finished_at: 5,
					title: 1,
					agent: '12',
					project: {},
					doc_id: false,
					error: null,
					steps: 120,
					input_tokens: '12',
					output_tokens: 120,
					duration_ms: 3,
					currency: 7
				},
				{
					href: '/activity/runs/False',
					started: '',
					kind: 'Gateway test',
					level: false,
					title: '1',
					who: '12',
					steps: '120',
					cost: null,
					time: '3 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 0,
					status: 'problems',
					level: true,
					started_at: '',
					finished_at: null,
					title: 0,
					actor: 1,
					agent: '',
					project: true,
					doc_id: 2.5,
					error: { a: 1 },
					steps: 1500,
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: true
				},
				{
					href: '/activity/runs/0',
					started: '',
					kind: '',
					level: true,
					title: '0',
					who: '1',
					steps: '1500',
					cost: '1.0000 USD',
					time: '120 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'constructor',
					status: 0,
					level: {},
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 'short',
					title: null,
					actor: '\u0422\u0435\u0441\u0442',
					agent: { a: 1 },
					project: 7,
					doc_id: ['x'],
					error: '\u0422\u0435\u0441\u0442 sp  sp ',
					steps: 120,
					input_tokens: 3,
					cost_usd: 7,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/job_1',
					started: '2026-12-14 10:00:00',
					kind: 'constructor',
					level: false,
					title: 'job_1',
					steps: '120',
					cost: '7.0000 EUR',
					time: ' ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 0,
					status: 0,
					level: 7,
					started_at: '2026-12-14',
					finished_at: '',
					title: '\u00e9t\u00e92\u00e9t\u00e9a/b?c=d&e#f',
					actor: 'a/b?c=d&e#f',
					agent: '',
					project: 1,
					doc_id: 1,
					error: ' sp \ud83d\ude00a/b?c=d&e#f',
					steps: 3,
					input_tokens: 120,
					output_tokens: 120,
					duration_ms: 1500,
					currency: 'USD'
				},
				{
					href: '/activity/runs/job_1',
					started: '2026-12-14',
					kind: '0',
					level: true,
					title: '\u00e9t\u00e92\u00e9t\u00e9a/b?c=d&e#f',
					who: 'a/b?c=d&e#f',
					steps: '3',
					tokens: '240',
					cost: null,
					time: '1500 ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'agent_tool',
					status: 'error',
					level: false,
					started_at: '',
					finished_at: null,
					title: ['x'],
					actor: '',
					agent: 7,
					project: true,
					doc_id: 'a & b\u0422\u0435\u0441\u0442',
					error: 7,
					steps: 1500,
					output_tokens: null,
					cost_usd: 0.002,
					currency: '12'
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: "AI agent's tool call",
					level: false,
					who: '7',
					steps: '1500',
					cost: '0.0020 12',
					time: ' ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: 'ingest',
					status: 7,
					level: false,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 'short',
					title: "\ud83d\ude0023it's<b>x</b>word\u0422\u0435\u0441\u0442a/b?c=d&e#f",
					actor: [],
					project: '<b>x</b>',
					doc_id: "\ud83d\ude00it's",
					error: 7,
					steps: 1500,
					input_tokens: 120,
					output_tokens: 2.5,
					duration_ms: 0,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					href: '/activity/runs/2.5',
					started: '2026-12-14 10:00:00',
					kind: 'Ingest',
					level: false,
					title: "\ud83d\ude0023it's<b>x</b>word\u0422\u0435\u0441\u0442a/b?c=d&e#f",
					who: '',
					steps: '1500',
					tokens: '122.5',
					cost: '0.0312 USD',
					time: '0 ms',
					status: '7',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: {},
					status: 'running',
					level: false,
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 7,
					actor: { a: 1 },
					project: '\ud83d\ude00a & b',
					doc_id: 1,
					error: 'a/b?c=d&e#f',
					steps: 120,
					input_tokens: false,
					output_tokens: [],
					duration_ms: 1500,
					currency: 1
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					level: false,
					title: '7',
					steps: '120',
					cost: null,
					time: '1500 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'job',
					level: [],
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '25\ud83d\ude00word<b>x</b><b>x</b>',
					actor: true,
					agent: ['x'],
					project: ['x'],
					doc_id: 7,
					error: ' sp \u00e9t\u00e9',
					steps: 3,
					input_tokens: 0,
					output_tokens: 2.5,
					duration_ms: 0,
					cost_usd: 2.5e-5,
					currency: false
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14 10:00:07',
					kind: 'Job',
					level: false,
					title: '25\ud83d\ude00word<b>x</b><b>x</b>',
					steps: '3',
					tokens: '2.5',
					cost: '0.0000 USD',
					time: '0 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a b',
					kind: 'gateway_test',
					status: 'error',
					level: null,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					title: "79 sp a/b?c=d&e#f sp \u00e9t\u00e918it's",
					actor: 7,
					agent: null,
					project: 'word sp ',
					doc_id: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					error: { a: 1 },
					steps: 1500,
					input_tokens: 1500,
					output_tokens: 120,
					duration_ms: ['x'],
					cost_usd: 2.5,
					currency: 1
				},
				{
					href: '/activity/runs/a%20b',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'Gateway test',
					level: false,
					title: "79 sp a/b?c=d&e#f sp \u00e9t\u00e918it's",
					who: '7',
					steps: '1500',
					tokens: '1620',
					cost: '2.5000 1',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'editor_assist',
					status: { a: 1 },
					level: false,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: "\u00e9t\u00e9it's",
					project: ['x'],
					doc_id: '12',
					error: 1,
					steps: 0,
					input_tokens: 0,
					output_tokens: 1,
					duration_ms: 0,
					cost_usd: 1e-7
				},
				{
					href: '/activity/runs/job_1',
					started: '2026-12-14',
					kind: "Editor's assistant",
					level: false,
					title: "\u00e9t\u00e9it's",
					who: '',
					steps: '0',
					tokens: '1',
					cost: '0.0000 USD',
					time: '0 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'gateway_test',
					status: 'error',
					level: 1,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					actor: 7,
					project: '<b>x</b>',
					doc_id: 'worda/b?c=d&e#f',
					error: false,
					input_tokens: '<b>x</b>',
					output_tokens: 3,
					duration_ms: 7,
					cost_usd: 0.00015,
					currency: 1
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14 10:00:00',
					kind: 'Gateway test',
					level: true,
					title: "x'y(z)*!",
					who: '7',
					steps: '',
					cost: '0.0001 1',
					time: '7 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'zz_new',
					status: true,
					level: "47it's\u00e9t\u00e9<b>x</b>",
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '',
					title:
						"\u0422\u0435\u0441\u044279it's\u00e9t\u00e9\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442<b>x</b>",
					agent: 'a/b?c=d&e#f',
					project: '59\u00e9t\u00e9word',
					doc_id: [],
					error: [],
					steps: { a: 1 },
					input_tokens: '',
					output_tokens: '',
					duration_ms: ['x'],
					cost_usd: 0.002,
					currency: 2.5
				},
				{
					href: '/activity/runs/%2541',
					started: '2026-12-14 10:00:07',
					kind: 'zz_new',
					level: true,
					title:
						"\u0422\u0435\u0441\u044279it's\u00e9t\u00e9\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442<b>x</b>",
					who: 'a/b?c=d&e#f',
					tokens: '',
					cost: '0.0020 2.5',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: { a: 1 },
					status: 'error',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 1,
					agent: { a: 1 },
					project: {},
					doc_id: '\u00e9t\u00e9',
					error: '12',
					steps: 0,
					input_tokens: 0,
					output_tokens: ['x'],
					duration_ms: 3,
					cost_usd: ['x'],
					currency: 7
				},
				{
					href: '/activity/runs/2.5',
					started: '2026-12-14 10:00:00',
					level: false,
					title: '1',
					steps: '0',
					time: '3 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: true,
					kind: true,
					status: 'running',
					level: '',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: ' sp \ud83d\ude00 sp a & b',
					actor: '12',
					agent: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					project: "x'y(z)*!",
					doc_id: 'a/b?c=d&e#f',
					error: ['x'],
					steps: {},
					input_tokens: true,
					output_tokens: 0,
					duration_ms: ['x']
				},
				{
					href: '/activity/runs/True',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'True',
					level: false,
					title: ' sp \ud83d\ude00 sp a & b',
					who: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					tokens: '1',
					cost: null,
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: '12',
					kind: 1,
					status: 'running',
					level: false,
					started_at: '2026-12-14',
					finished_at: 5,
					title: true,
					actor: ' sp ',
					agent: '',
					project: true,
					doc_id: false,
					error: "it'sa/b?c=d&e#f",
					steps: 0,
					input_tokens: 3,
					output_tokens: '12',
					cost_usd: '12',
					currency: []
				},
				{
					href: '/activity/runs/12',
					started: '2026-12-14',
					kind: '1',
					level: false,
					title: 'True',
					who: ' sp ',
					steps: '0',
					time: ' ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: '%41',
					kind: 'ingest',
					status: 'error',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 2.5,
					actor: null,
					agent: 0,
					project: '',
					doc_id: { a: 1 },
					steps: 120,
					input_tokens: true,
					output_tokens: 120,
					duration_ms: [],
					cost_usd: 0.0078125,
					currency: false
				},
				{
					href: '/activity/runs/%2541',
					started: '2026-12-14 10:00:00',
					kind: 'Ingest',
					level: true,
					title: '2.5',
					who: '',
					steps: '120',
					tokens: '121',
					cost: '0.0078 USD',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'reading_test',
					status: 'error',
					level: true,
					started_at: null,
					finished_at: 'short',
					title: 2.5,
					actor: ['x'],
					agent: null,
					project: {},
					doc_id: "x'y(z)*!it's",
					error: {},
					steps: 0,
					input_tokens: false,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: 0.002,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '',
					kind: 'Test reading',
					level: true,
					title: '2.5',
					steps: '0',
					tokens: '0',
					cost: '0.0020 EUR',
					time: '3 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: '',
					kind: 2.5,
					status: 'error',
					level: '12',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					title: [],
					actor: {},
					project: {},
					doc_id: false,
					error: {},
					steps: [],
					input_tokens: 7,
					output_tokens: 0,
					duration_ms: { a: 1 },
					cost_usd: 1e-7,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '2.5',
					level: true,
					title: '',
					who: '',
					tokens: '7',
					cost: '0.0000 EUR',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: false,
					status: 'ok',
					level: '12',
					started_at: 5,
					finished_at: null,
					title: '12',
					agent: 0,
					project: ['x'],
					doc_id: "it's",
					error: 0,
					steps: 3,
					input_tokens: 1500,
					output_tokens: 7,
					duration_ms: true,
					cost_usd: 0.0078125,
					currency: '12'
				},
				{
					href: '/activity/runs/job_1',
					kind: 'False',
					level: true,
					title: '12',
					who: '',
					steps: '3',
					tokens: '1507',
					cost: '0.0078 12',
					time: 'True ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: '%41',
					kind: 'gateway_test',
					status: { a: 1 },
					level: true,
					started_at: '',
					finished_at: 5,
					title: 2.5,
					actor: 7,
					agent: 'a & bword',
					project: 2.5,
					doc_id: {},
					error: null,
					steps: 1500,
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: 0,
					currency: 2.5
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					kind: 'Gateway test',
					level: true,
					title: '2.5',
					who: 'a & bword',
					steps: '1500',
					tokens: '3',
					cost: null,
					time: '0 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: false,
					level: false,
					started_at: null,
					finished_at: null,
					title: "\u00e9t\u00e9a & bit's\u0422\u0435\u0441\u0442",
					actor: null,
					agent: '',
					project: '',
					doc_id: 7,
					error: null,
					steps: 0,
					input_tokens: 120,
					output_tokens: 1500,
					duration_ms: '',
					cost_usd: 2.5e-5,
					currency: true
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '',
					kind: 'False',
					level: false,
					title: "\u00e9t\u00e9a & bit's\u0422\u0435\u0441\u0442",
					who: '',
					steps: '0',
					tokens: '1620',
					cost: '0.0000 True',
					time: ' ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'job',
					status: 'ok',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 'short',
					title: 0,
					actor: '\ud83d\ude00 sp a & b',
					agent: ['x'],
					doc_id: '\u00e9t\u00e9\ud83d\ude00 sp ',
					error: "x'y(z)*!",
					steps: '',
					input_tokens: 1500,
					output_tokens: 7,
					duration_ms: 0,
					currency: 7
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14 10:00:00',
					kind: 'Job',
					level: false,
					title: 'a/b?c=d&e#f',
					steps: '',
					tokens: '1507',
					cost: null,
					time: '0 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'search',
					status: [],
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 5,
					title: null,
					actor: '\u0422\u0435\u0441\u0442',
					agent: 'a & b',
					project: '71 sp ',
					doc_id: '\u00e9t\u00e9',
					error: ['x'],
					steps: 0,
					input_tokens: '12',
					output_tokens: 1500,
					duration_ms: 0,
					cost_usd: 5e-5,
					currency: []
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '                   ',
					kind: 'Search',
					level: false,
					title: 'a/b?c=d&e#f',
					who: 'a & b',
					steps: '0',
					cost: '0.0001 USD',
					time: '0 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a b',
					kind: '__proto__',
					status: {},
					level: {},
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 5,
					title: true,
					actor: null,
					agent: true,
					doc_id: [],
					steps: null,
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: true,
					currency: 1
				},
				{
					href: '/activity/runs/a%20b',
					started: '2026-12-14 10:00:00',
					kind: '__proto__',
					level: false,
					title: 'True',
					who: 'True',
					steps: 'None',
					tokens: '3',
					cost: '1.0000 1',
					time: '0 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: true,
					kind: ['x'],
					status: [],
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: true,
					actor: "\u0422\u0435\u0441\u0442x'y(z)*!",
					agent: '12',
					doc_id: { a: 1 },
					error: '12',
					steps: 0,
					input_tokens: ['x'],
					output_tokens: 1500,
					duration_ms: 120,
					cost_usd: 1e22
				},
				{
					href: '/activity/runs/True',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					level: false,
					title: 'True',
					who: '12',
					steps: '0',
					cost: '10000000000000000000000.0000 USD',
					time: '120 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'search',
					status: '12',
					started_at: '2026-12-14',
					finished_at: null,
					title: null,
					agent: "it's\u00e9t\u00e9",
					project: { a: 1 },
					doc_id: 1,
					error: null,
					steps: null,
					input_tokens: 1,
					duration_ms: null,
					cost_usd: 0.002,
					currency: true
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '2026-12-14',
					kind: 'Search',
					level: false,
					title: '\ud83d\ude00',
					who: "it's\u00e9t\u00e9",
					steps: 'None',
					cost: '0.0020 True',
					time: 'None ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'job',
					status: 'ok',
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: null,
					actor: null,
					agent: '12',
					project: 'a & b sp \u00e9t\u00e9',
					doc_id: 'word',
					error: 2.5,
					steps: 120,
					input_tokens: 3,
					output_tokens: 3,
					cost_usd: "it's34",
					currency: 2.5
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '                   ',
					kind: 'Job',
					level: false,
					title: '\ud83d\ude00',
					who: '12',
					steps: '120',
					tokens: '6',
					time: ' ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'entry_reading',
					status: '12',
					level: [],
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: 0,
					actor: '12',
					agent: 'a & b<b>x</b>',
					project: 'a & b sp ',
					doc_id: '<b>x</b>',
					steps: 3,
					input_tokens: ['x'],
					output_tokens: 1500,
					duration_ms: null,
					cost_usd: 0.0078125,
					currency: true
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14 10:00:00',
					kind: 'Reading for entries',
					level: false,
					title: "x'y(z)*!",
					who: 'a & b<b>x</b>',
					steps: '3',
					cost: '0.0078 True',
					time: 'None ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					status: 1,
					level: '\u0422\u0435\u0441\u04425\u00e9t\u00e9',
					started_at: '2026-12-14',
					finished_at: '',
					title: {},
					agent: 0,
					project: null,
					doc_id: null,
					error: 2.5,
					steps: ['x'],
					input_tokens: ['x'],
					output_tokens: ['x'],
					duration_ms: [],
					cost_usd: 123.456789,
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14',
					kind: '',
					level: true,
					title: '',
					who: '',
					cost: '123.4568 USD',
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a b',
					status: 'problems',
					level: {},
					started_at: '2026-12-14T10:00:07.5+00:00',
					title: ['x'],
					actor: 'a & b',
					project: { a: 1 },
					doc_id: 'a & b',
					error: '12',
					steps: { a: 1 },
					input_tokens: { a: 1 },
					output_tokens: '12',
					duration_ms: 2.5,
					cost_usd: 0.0078125,
					currency: 7
				},
				{
					href: '/activity/runs/a%20b',
					started: '2026-12-14 10:00:07',
					kind: '',
					level: false,
					who: 'a & b',
					cost: '0.0078 7',
					time: '2.5 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'agent_tool',
					status: 'error',
					level: [],
					started_at: 5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: { a: 1 },
					actor: '\u00e9t\u00e9word',
					agent: 2.5,
					doc_id: '12',
					error: { a: 1 },
					steps: ['x'],
					input_tokens: 0,
					output_tokens: 1500,
					cost_usd: 7,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/',
					kind: "AI agent's tool call",
					level: false,
					who: '2.5',
					tokens: '1500',
					cost: '7.0000 EUR',
					time: ' ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'editor_assist',
					level: null,
					finished_at: 'short',
					title: 0,
					actor: 2.5,
					agent: 2.5,
					project: false,
					doc_id: [],
					error: ' sp ',
					steps: "1698x'y(z)*!",
					input_tokens: 3,
					output_tokens: 1500,
					duration_ms: false,
					cost_usd: 2.5e-5,
					currency: 0
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: "Editor's assistant",
					level: false,
					title: '',
					who: '2.5',
					steps: "1698x'y(z)*!",
					tokens: '1503',
					cost: '0.0000 USD',
					time: 'False ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: null,
					kind: null,
					status: 'error',
					level: { a: 1 },
					started_at: '',
					finished_at: null,
					title: '12',
					agent: false,
					project: ['x'],
					doc_id: false,
					error: false,
					steps: 120,
					input_tokens: 'a/b?c=d&e#f',
					output_tokens: 1500,
					cost_usd: 1e-7,
					currency: ['x']
				},
				{
					href: '/activity/runs/None',
					started: '',
					kind: 'None',
					level: true,
					title: '12',
					who: '',
					steps: '120',
					time: ' ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'entry_reading',
					status: 'running',
					level: false,
					started_at: '2026-12-14',
					actor: 'word',
					agent: 0,
					project: '',
					doc_id: 1,
					output_tokens: 1,
					duration_ms: 0,
					cost_usd: 0.03125
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14',
					kind: 'Reading for entries',
					level: false,
					title: "x'y(z)*!",
					who: 'word',
					steps: '',
					cost: '0.0312 USD',
					time: '0 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					kind: {},
					status: null,
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 'short',
					title: '12',
					actor: 'word',
					agent: '73a/b?c=d&e#f',
					project: null,
					doc_id: '\u00e9t\u00e9',
					error: 1,
					steps: 0,
					input_tokens: { a: 1 },
					output_tokens: { a: 1 },
					duration_ms: 0,
					cost_usd: 1e-7
				},
				{
					href: '/activity/runs/',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					level: false,
					title: '12',
					who: '73a/b?c=d&e#f',
					steps: '0',
					cost: '0.0000 USD',
					time: '0 ms',
					status: 'None',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					status: '\u00e9t\u00e9a & b',
					level: true,
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: " sp word57it'sit's",
					actor: '\ud83d\ude00 sp \u0422\u0435\u0441\u0442',
					agent: [],
					project: {},
					doc_id: { a: 1 },
					error: true,
					steps: 120,
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: [],
					currency: 2.5
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14',
					kind: '',
					level: true,
					title: " sp word57it'sit's",
					who: '\ud83d\ude00 sp \u0422\u0435\u0441\u0442',
					steps: '120',
					cost: null,
					time: '3 ms',
					status: '\u00e9t\u00e9a & b',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					kind: 'agent_tool',
					status: ['x'],
					level: false,
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '',
					actor: { a: 1 },
					agent: ['x'],
					project: '',
					doc_id: true,
					steps: 1500,
					input_tokens: 120,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: 1e-7
				},
				{
					href: '/activity/runs/1',
					started: '2026-12-14',
					kind: "AI agent's tool call",
					level: false,
					title: '1',
					steps: '1500',
					tokens: '120',
					cost: '0.0000 USD',
					time: '3 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'editor_assist',
					status: { a: 1 },
					level: [],
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: 7,
					actor: [],
					agent: false,
					project: true,
					doc_id: ['x'],
					error: ['x'],
					steps: 3,
					input_tokens: '12',
					output_tokens: 2.5,
					duration_ms: ['x'],
					cost_usd: 2.5e-5,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: "Editor's assistant",
					level: false,
					title: '7',
					who: '',
					steps: '3',
					cost: '0.0000 EUR',
					tone: 'bad'
				}
			],
			[
				{
					id: {},
					kind: [],
					status: 'problems',
					level: false,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: " sp \ud83d\ude00\u0422\u0435\u0441\u0442x'y(z)*!",
					actor: 2.5,
					agent: null,
					project: null,
					doc_id: '\u0422\u0435\u0441\u0442',
					steps: {},
					input_tokens: [],
					output_tokens: [],
					cost_usd: 2.5,
					currency: false
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14',
					level: false,
					title: " sp \ud83d\ude00\u0422\u0435\u0441\u0442x'y(z)*!",
					who: '2.5',
					cost: '2.5000 USD',
					time: ' ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'gateway_test',
					status: 'ok',
					level: false,
					started_at: 5,
					finished_at: null,
					title: false,
					actor: true,
					agent: 7,
					project: '',
					doc_id: '<b>x</b>',
					error: true,
					steps: true,
					input_tokens: 1500,
					output_tokens: {},
					duration_ms: 3,
					cost_usd: 2.5,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					kind: 'Gateway test',
					level: false,
					title: 'a/b?c=d&e#f',
					who: '7',
					steps: 'True',
					cost: '2.5000 EUR',
					time: '3 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: null,
					kind: 'ingest',
					status: 'problems',
					level: {},
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 5,
					title: '71\u0422\u0435\u0441\u0442',
					actor: '<b>x</b>',
					agent: 7,
					project: "\ud83d\ude00it's20\u00e9t\u00e9",
					doc_id: [],
					error: 7,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: 0.0078125,
					currency: []
				},
				{
					href: '/activity/runs/None',
					started: '2026-12-14 10:00:00',
					kind: 'Ingest',
					level: false,
					title: '71\u0422\u0435\u0441\u0442',
					who: '7',
					steps: '',
					tokens: '0',
					cost: '0.0078 USD',
					time: '3 ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: {},
					kind: 'constructor',
					status: 7,
					level: 'a & b',
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 7,
					actor: 2.5,
					agent: 1,
					project: {},
					doc_id: ['x'],
					error: 2.5,
					steps: 120,
					input_tokens: 3,
					cost_usd: 0.00015,
					currency: 0
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: 'constructor',
					level: true,
					title: '7',
					who: '1',
					steps: '120',
					cost: '0.0001 USD',
					time: ' ms',
					status: '7',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					kind: [],
					status: 1,
					level: 0,
					started_at: null,
					finished_at: null,
					title: '12',
					actor: '\u0422\u0435\u0441\u0442a & b',
					agent: null,
					doc_id: [],
					error: false,
					input_tokens: 7,
					output_tokens: 120,
					duration_ms: 0,
					cost_usd: []
				},
				{
					href: '/activity/runs/1',
					started: '',
					level: false,
					title: '12',
					who: '\u0422\u0435\u0441\u0442a & b',
					steps: '',
					tokens: '127',
					cost: null,
					time: '0 ms',
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					id: '<b>x</b>',
					kind: 'constructor',
					status: ['x'],
					level: null,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '<b>x</b>',
					actor: '\ud83d\ude00word',
					agent: false,
					project: {},
					doc_id: false,
					error: false,
					steps: true,
					input_tokens: 0,
					output_tokens: 0,
					cost_usd: 2.5e-5,
					currency: false
				},
				{
					href: '/activity/runs/%3Cb%3Ex%3C/b%3E',
					started: '2026-12-14 10:00:00',
					kind: 'constructor',
					level: false,
					title: '<b>x</b>',
					who: '\ud83d\ude00word',
					steps: 'True',
					tokens: '0',
					cost: '0.0000 USD',
					time: ' ms',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					kind: 'editor_assist',
					status: '12',
					level: 7,
					started_at: '',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '12',
					actor: '',
					agent: false,
					project: 2.5,
					doc_id: {},
					error: 0,
					steps: 120,
					input_tokens: 1500,
					output_tokens: [],
					duration_ms: null,
					currency: 2.5
				},
				{
					href: '/activity/runs/12',
					started: '',
					kind: "Editor's assistant",
					level: true,
					title: '12',
					who: '',
					steps: '120',
					cost: null,
					time: 'None ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					kind: '12',
					status: 'ok',
					level: null,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: { a: 1 },
					agent: 'a & b',
					project: '12',
					doc_id: 'worda/b?c=d&e#f',
					error: [],
					steps: 1500,
					input_tokens: 'a/b?c=d&e#f',
					output_tokens: 2.5,
					duration_ms: 0,
					currency: 1
				},
				{
					href: '/activity/runs/',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '12',
					level: false,
					title: '',
					who: 'a & b',
					steps: '1500',
					cost: null,
					time: '0 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'ingest',
					status: 'error',
					level: 7,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: '',
					actor: false,
					agent: 'a/b?c=d&e#f',
					project: 7,
					doc_id: 2.5,
					error: '<b>x</b>',
					steps: "it'sa/b?c=d&e#f",
					input_tokens: ['x'],
					output_tokens: '',
					duration_ms: 1500,
					cost_usd: 0.002,
					currency: 'USD'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14',
					kind: 'Ingest',
					level: true,
					title: 'a/b?c=d&e#f',
					who: 'a/b?c=d&e#f',
					steps: "it'sa/b?c=d&e#f",
					cost: '0.0020 USD',
					time: '1500 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'job',
					status: {},
					level: 7,
					started_at: null,
					finished_at: '',
					title: false,
					actor: 2.5,
					agent: "63it'sa/b?c=d&e#f",
					project: 'a & b',
					doc_id: 7,
					error: 'a & b',
					steps: 1500,
					output_tokens: ['x'],
					duration_ms: 3,
					cost_usd: 1e22,
					currency: 2.5
				},
				{
					href: '/activity/runs/job_1',
					started: '',
					kind: 'Job',
					level: true,
					title: 'job_1',
					who: "63it'sa/b?c=d&e#f",
					steps: '1500',
					cost: '10000000000000000000000.0000 2.5',
					time: '3 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: false,
					kind: '',
					status: 'ok',
					level: '12',
					started_at: null,
					finished_at: null,
					actor: '15',
					agent: '',
					project: 2.5,
					doc_id: ' sp word',
					error: 'word',
					steps: [],
					input_tokens: {},
					output_tokens: 1500,
					duration_ms: false,
					cost_usd: 5e-5
				},
				{
					href: '/activity/runs/False',
					started: '',
					kind: '',
					level: true,
					title: 'False',
					who: '15',
					cost: '0.0001 USD',
					time: 'False ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: false,
					kind: 'zz_new',
					status: 'error',
					level: false,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: true,
					actor: '\ud83d\ude0021\ud83d\ude00',
					agent: ['x'],
					project: '12',
					doc_id: '\u00e9t\u00e9a & b27',
					error: ['x'],
					steps: '12',
					input_tokens: ['x'],
					output_tokens: 0,
					duration_ms: null,
					cost_usd: 2.5e-5,
					currency: '\u0422\u0435\u0441\u0442'
				},
				{
					href: '/activity/runs/False',
					started: '',
					kind: 'zz_new',
					level: false,
					title: 'True',
					steps: '12',
					cost: '0.0000 \u0422\u0435\u0441\u0442',
					time: 'None ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: 2.5,
					status: ['x'],
					level: '12',
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 2.5,
					actor: 7,
					agent: 2.5,
					project: [],
					doc_id: 'a/b?c=d&e#f',
					error: false,
					steps: 120,
					input_tokens: ['x'],
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: 0.002,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/2.5',
					kind: '2.5',
					level: true,
					title: '2.5',
					who: '2.5',
					steps: '120',
					time: '120 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 7,
					kind: {},
					status: "33it'sa/b?c=d&e#f",
					level: true,
					started_at: 5,
					finished_at: null,
					title: '',
					actor: 7,
					agent: [],
					project: '\u00e9t\u00e9',
					doc_id: ' sp \u0422\u0435\u0441\u0442',
					error: 1,
					steps: '',
					input_tokens: 0,
					output_tokens: '12',
					duration_ms: 1500,
					cost_usd: 0,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/7',
					level: true,
					title: '7',
					who: '7',
					steps: '',
					cost: null,
					time: '1500 ms',
					status: "33it'sa/b?c=d&e#f",
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'agent_tool',
					status: 1,
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: "x'y(z)*! sp \u00e9t\u00e9wordx'y(z)*!a/b?c=d&e#f",
					actor: {},
					agent: '<b>x</b>',
					project: {},
					doc_id: 1,
					error: 0,
					steps: ['x'],
					input_tokens: [],
					output_tokens: 120,
					duration_ms: '',
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14 10:00:07',
					kind: "AI agent's tool call",
					level: true,
					title: "x'y(z)*! sp \u00e9t\u00e9wordx'y(z)*!a/b?c=d&e#f",
					who: '<b>x</b>',
					cost: null,
					time: ' ms',
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'gateway_test',
					status: 2.5,
					level: {},
					started_at: '',
					finished_at: '',
					title: 0,
					agent: 'a & b',
					doc_id: false,
					steps: 120,
					input_tokens: 1,
					output_tokens: { a: 1 },
					duration_ms: { a: 1 },
					cost_usd: 0.03125,
					currency: 2.5
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					kind: 'Gateway test',
					level: false,
					title: '%41',
					who: 'a & b',
					steps: '120',
					cost: '0.0312 2.5',
					status: '2.5',
					tone: 'bad'
				}
			],
			[
				{
					id: false,
					kind: 'zz_new',
					status: 7,
					level: 2.5,
					started_at: 5,
					finished_at: 5,
					title: ' sp \u00e9t\u00e9',
					actor: null,
					agent: 0,
					project: '\u00e9t\u00e953 sp ',
					doc_id: [],
					steps: 0,
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: 3,
					cost_usd: 0.002,
					currency: 'USD'
				},
				{
					href: '/activity/runs/False',
					kind: 'zz_new',
					level: true,
					title: ' sp \u00e9t\u00e9',
					who: '',
					steps: '0',
					tokens: '3',
					cost: '0.0020 USD',
					time: '3 ms',
					status: '7',
					tone: 'bad'
				}
			],
			[
				{
					id: true,
					kind: '12',
					status: true,
					level: 1,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					title: { a: 1 },
					agent: 0,
					project: "x'y(z)*!",
					doc_id: '',
					error: {},
					steps: { a: 1 },
					input_tokens: 7,
					output_tokens: true,
					duration_ms: {},
					cost_usd: 0.0078125,
					currency: 7
				},
				{
					href: '/activity/runs/True',
					started: '                   ',
					kind: '12',
					level: true,
					who: '',
					tokens: '8',
					cost: '0.0078 7',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					status: 'running',
					level: true,
					finished_at: 'short',
					actor: '19\u00e9t\u00e9',
					agent: '12',
					project: true,
					doc_id: '<b>x</b>',
					error: ' sp 25\ud83d\ude00',
					input_tokens: [],
					output_tokens: [],
					duration_ms: 120,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/2.5',
					started: '',
					kind: '',
					level: true,
					title: '2.5',
					who: '12',
					steps: '',
					cost: null,
					time: '120 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 1,
					status: ' sp \u00e9t\u00e9\u0422\u0435\u0441\u0442',
					level: null,
					finished_at: '',
					title: ['x'],
					agent: false,
					project: 'a/b?c=d&e#f',
					doc_id: "x'y(z)*!11",
					error: 2.5,
					steps: 1,
					input_tokens: 0,
					output_tokens: true,
					duration_ms: '',
					cost_usd: false,
					currency: '12'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '',
					kind: '1',
					level: false,
					who: '',
					steps: '1',
					tokens: '1',
					cost: null,
					time: ' ms',
					status: ' sp \u00e9t\u00e9\u0422\u0435\u0441\u0442',
					tone: 'bad'
				}
			],
			[
				{
					id: { a: 1 },
					kind: 'job',
					status: '',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: null,
					title: 2.5,
					actor: 0,
					agent: 1,
					project: 7,
					doc_id: ' sp ',
					error: 'a & b\u0422\u0435\u0441\u0442',
					steps: '12',
					output_tokens: [],
					cost_usd: 0,
					currency: 'word'
				},
				{
					href: '/activity/runs/a=1',
					started: '2026-12-14 10:00:00',
					kind: 'Job',
					level: true,
					title: '2.5',
					who: '1',
					steps: '12',
					cost: null,
					time: ' ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: false,
					status: false,
					level: ['x'],
					started_at: '',
					finished_at: 5,
					title: {},
					actor: [],
					agent: {},
					project: 1,
					doc_id: null,
					error: true,
					steps: 1,
					input_tokens: 120,
					output_tokens: '',
					cost_usd: 0.00015,
					currency: 7
				},
				{
					href: '/activity/runs/job_1',
					started: '',
					kind: 'False',
					level: true,
					title: 'job_1',
					who: '',
					steps: '1',
					cost: '0.0001 7',
					time: ' ms',
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'gateway_test',
					status: true,
					level: '',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 'short',
					title: false,
					actor: [],
					agent: true,
					project: 7,
					doc_id: '',
					error: '',
					input_tokens: {},
					output_tokens: 1500,
					duration_ms: 'a & b',
					cost_usd: {},
					currency: 'EUR'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '                   ',
					kind: 'Gateway test',
					level: false,
					title: 'a/b?c=d&e#f',
					who: 'True',
					steps: '',
					cost: null,
					time: 'a & b ms',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					status: [],
					level: 2.5,
					finished_at: 'short',
					title: 2.5,
					actor: { a: 1 },
					project: [],
					doc_id: { a: 1 },
					error: ['x'],
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: '28',
					currency: 2.5
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: '',
					level: true,
					title: '2.5',
					steps: '',
					tokens: '3',
					time: '0 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'ingest',
					status: 'ok',
					level: [],
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 'short',
					title: '',
					actor: 7,
					agent: '',
					project: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					doc_id: [],
					error: null,
					input_tokens: 1500,
					output_tokens: 'a/b?c=d&e#f',
					duration_ms: 3,
					cost_usd: 0.03125,
					currency: 1
				},
				{
					href: '/activity/runs/%2541',
					started: '                   ',
					kind: 'Ingest',
					level: false,
					title: '%41',
					who: '7',
					steps: '',
					cost: '0.0312 1',
					time: '3 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: null,
					kind: 'gateway_test',
					status: 'ok',
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 2.5,
					actor: null,
					agent: '12',
					project: '\u0422\u0435\u0441\u0442\u00e9t\u00e9',
					doc_id: ' sp a & b sp ',
					error: '12',
					steps: 0,
					input_tokens: { a: 1 },
					output_tokens: 0,
					duration_ms: 120,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/None',
					started: '                   ',
					kind: 'Gateway test',
					level: false,
					title: '2.5',
					who: '12',
					steps: '0',
					cost: null,
					time: '120 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					status: '',
					level: true,
					started_at: 5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 1,
					actor: null,
					agent: '12',
					project: null,
					doc_id: 'a & b\u00e9t\u00e9',
					error: 0,
					steps: 3,
					input_tokens: 0,
					output_tokens: ['x'],
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					kind: '',
					level: true,
					title: '1',
					who: '12',
					steps: '3',
					cost: null,
					time: ' ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'job',
					status: 'running',
					level: {},
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: null,
					title: {},
					project: null,
					doc_id: false,
					error: "25x'y(z)*!",
					steps: 1500,
					input_tokens: { a: 1 },
					output_tokens: '12',
					duration_ms: '',
					cost_usd: 0.0078125,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '                   ',
					kind: 'Job',
					level: false,
					title: 'a/b?c=d&e#f',
					who: '',
					steps: '1500',
					cost: '0.0078 EUR',
					time: ' ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'job',
					status: '',
					level: '12',
					started_at: '2026-12-14',
					finished_at: '',
					title: 1,
					agent: '',
					project: [],
					doc_id: '12',
					error: "\u00e9t\u00e9it's",
					input_tokens: 3,
					output_tokens: [],
					duration_ms: 3,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14',
					kind: 'Job',
					level: true,
					title: '1',
					who: '',
					steps: '',
					cost: null,
					time: '3 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 7,
					kind: 'search',
					status: '12',
					level: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					finished_at: 'short',
					title: '12',
					agent: true,
					project: null,
					doc_id: 2.5,
					error: false,
					steps: 0,
					output_tokens: 0,
					duration_ms: { a: 1 },
					cost_usd: ['x'],
					currency: 2.5
				},
				{
					href: '/activity/runs/7',
					started: '',
					kind: 'Search',
					level: true,
					title: '12',
					who: 'True',
					steps: '0',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: { a: 1 },
					status: 'ok',
					level: true,
					finished_at: '',
					title: '',
					actor: 2.5,
					agent: '\u0422\u0435\u0441\u0442\u00e9t\u00e931',
					project: null,
					doc_id: false,
					error: '<b>x</b>',
					input_tokens: 1500,
					output_tokens: 2.5,
					duration_ms: 0,
					cost_usd: { a: 1 },
					currency: 'EUR'
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					level: true,
					title: '%41',
					who: '\u0422\u0435\u0441\u0442\u00e9t\u00e931',
					steps: '',
					tokens: '1502.5',
					time: '0 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: true,
					kind: 'job',
					status: 0,
					level: 1,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '',
					title: "it's\u00e9t\u00e9a & b<b>x</b>",
					actor: 'a & b<b>x</b>',
					doc_id: true,
					error: {},
					steps: ['x'],
					input_tokens: 1,
					output_tokens: 'a/b?c=d&e#f',
					duration_ms: 7,
					cost_usd: 1e-7,
					currency: 1
				},
				{
					href: '/activity/runs/True',
					started: '2026-12-14 10:00:07',
					kind: 'Job',
					level: true,
					title: "it's\u00e9t\u00e9a & b<b>x</b>",
					who: 'a & b<b>x</b>',
					cost: '0.0000 1',
					time: '7 ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					kind: '__proto__',
					status: 'problems',
					level: true,
					finished_at: 'short',
					title: ['x'],
					actor: "\u0422\u0435\u0441\u0442x'y(z)*!",
					project: {},
					doc_id: false,
					error: 7,
					steps: 120,
					input_tokens: 120,
					output_tokens: 3,
					currency: 7
				},
				{
					href: '/activity/runs/1',
					started: '',
					kind: '__proto__',
					level: true,
					who: "\u0422\u0435\u0441\u0442x'y(z)*!",
					steps: '120',
					tokens: '123',
					cost: null,
					time: ' ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 7,
					status: 7,
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					title: {},
					actor: true,
					agent: ['x'],
					project: 0,
					doc_id: '',
					error: { a: 1 },
					steps: 1500,
					output_tokens: true,
					duration_ms: 1500,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					href: '/activity/runs/7',
					started: '2026-12-14 10:00:00',
					kind: '',
					level: true,
					title: '7',
					steps: '1500',
					cost: '0.0312 USD',
					time: '1500 ms',
					status: '7',
					tone: 'bad'
				}
			],
			[
				{
					id: [],
					kind: '__proto__',
					status: 'error',
					level: {},
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 1,
					actor: null,
					agent: ' sp a/b?c=d&e#f',
					project: 7,
					doc_id: { a: 1 },
					error: [],
					steps: '12',
					output_tokens: false,
					duration_ms: 3,
					cost_usd: 5e-5,
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '__proto__',
					level: false,
					title: '1',
					who: ' sp a/b?c=d&e#f',
					steps: '12',
					cost: '0.0001 USD',
					time: '3 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: 'gateway_test',
					status: '\ud83d\ude00 sp ',
					level: 2.5,
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 0,
					actor: [],
					agent: 0,
					project: '12',
					error: 1,
					steps: [],
					input_tokens: '',
					output_tokens: 3,
					duration_ms: {},
					cost_usd: 0.00015,
					currency: '12'
				},
				{
					href: '/activity/runs/2.5',
					started: '',
					kind: 'Gateway test',
					level: true,
					title: '2.5',
					who: '',
					cost: '0.0001 12',
					status: '\ud83d\ude00 sp ',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: null,
					status: 'error',
					level: [],
					started_at: 5,
					finished_at: 5,
					title: { a: 1 },
					actor: '12',
					agent: null,
					project: ['x'],
					doc_id: [],
					steps: '',
					input_tokens: 120,
					output_tokens: ['x'],
					duration_ms: false,
					cost_usd: ['x'],
					currency: {}
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					kind: 'None',
					level: false,
					who: '12',
					steps: '',
					time: 'False ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					status: 'problems',
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: "x'y(z)*!",
					actor: 'a/b?c=d&e#f',
					agent: 2.5,
					project: null,
					error: [],
					steps: null,
					input_tokens: 1500,
					output_tokens: {},
					cost_usd: 1e-7,
					currency: 'USD'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '2026-12-14 10:00:07',
					kind: '',
					level: true,
					title: "x'y(z)*!",
					who: '2.5',
					steps: 'None',
					cost: '0.0000 USD',
					time: ' ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					kind: 2.5,
					status: 'error',
					level: false,
					finished_at: 'short',
					title: '',
					actor: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					agent: true,
					project: false,
					doc_id: null,
					error: '<b>x</b>',
					steps: 0,
					input_tokens: 7,
					output_tokens: 0,
					duration_ms: {},
					cost_usd: ['x'],
					currency: 'EUR'
				},
				{
					href: '/activity/runs/1',
					started: '',
					kind: '2.5',
					level: false,
					title: '1',
					who: 'True',
					steps: '0',
					tokens: '7',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: '__proto__',
					status: 'running',
					level: 7,
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: ['x'],
					actor: "it'sit's81",
					agent: 0,
					project: '',
					doc_id: '44wordword',
					error: 2.5,
					steps: 0,
					input_tokens: 120,
					output_tokens: 3,
					duration_ms: [],
					cost_usd: 1e22,
					currency: 7
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14',
					kind: '__proto__',
					level: true,
					who: "it'sit's81",
					steps: '0',
					tokens: '123',
					cost: '10000000000000000000000.0000 7',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: 'a b',
					level: 1,
					started_at: null,
					finished_at: null,
					title: { a: 1 },
					agent: null,
					project: 1,
					doc_id: true,
					steps: 3,
					input_tokens: 7,
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: 2.5,
					currency: ['x']
				},
				{
					href: '/activity/runs/a%20b',
					started: '',
					kind: '',
					level: true,
					who: '',
					steps: '3',
					tokens: '127',
					time: '3 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'constructor',
					status: 'ok',
					started_at: '2026-12-14T10:00:07.5+00:00',
					title: '',
					actor: 'a & b',
					agent: '\ud83d\ude00<b>x</b>',
					project: '\u0422\u0435\u0441\u0442',
					doc_id: "it's29 sp ",
					error: '\u00e9t\u00e9a/b?c=d&e#f',
					steps: 2.5,
					input_tokens: [],
					output_tokens: 0,
					cost_usd: [],
					currency: {}
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '2026-12-14 10:00:07',
					kind: 'constructor',
					level: false,
					title: 'a/b?c=d&e#f',
					who: '\ud83d\ude00<b>x</b>',
					steps: '2.5',
					cost: null,
					time: ' ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'entry_reading',
					status: 'ok',
					level: ['x'],
					started_at: 5,
					finished_at: null,
					title: '',
					actor: [],
					project: 'a/b?c=d&e#f',
					doc_id: { a: 1 },
					error: '<b>x</b>',
					steps: 7,
					input_tokens: 0,
					output_tokens: ['x'],
					duration_ms: 120,
					cost_usd: 2.5e-5
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					kind: 'Reading for entries',
					level: true,
					title: "x'y(z)*!",
					who: '',
					steps: '7',
					cost: '0.0000 USD',
					time: '120 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 2.5,
					status: '',
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					actor: '\ud83d\ude00a/b?c=d&e#f',
					agent: "it'sit's",
					project: "x'y(z)*!",
					doc_id: '',
					error: 1,
					steps: 3,
					input_tokens: 1,
					output_tokens: 1500,
					duration_ms: {},
					cost_usd: false,
					currency: 2.5
				},
				{
					href: '/activity/runs/2.5',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '',
					level: false,
					title: '2.5',
					who: "it'sit's",
					steps: '3',
					tokens: '1501',
					cost: null,
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: ['x'],
					level: true,
					started_at: '2026-12-14',
					title: "it'swordit'sa & ba/b?c=d&e#f",
					actor: null,
					agent: '65',
					project: [],
					doc_id: 'a/b?c=d&e#f',
					steps: 120,
					input_tokens: {},
					output_tokens: 3,
					duration_ms: 0,
					cost_usd: 1e-7,
					currency: 'USD'
				},
				{
					started: '2026-12-14',
					kind: '',
					level: true,
					title: "it'swordit'sa & ba/b?c=d&e#f",
					who: '65',
					steps: '120',
					cost: '0.0000 USD',
					time: '0 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: 'zz_new',
					status: '',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: ' sp ',
					actor: false,
					agent: { a: 1 },
					project: 2.5,
					doc_id: 'a & b',
					error: ['x'],
					steps: 120,
					input_tokens: 7,
					output_tokens: 1500,
					duration_ms: 0,
					cost_usd: 0.00015,
					currency: 'USD'
				},
				{
					href: '/activity/runs/2.5',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'zz_new',
					level: false,
					title: ' sp ',
					steps: '120',
					tokens: '1507',
					cost: '0.0001 USD',
					time: '0 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: "it'sa/b?c=d&e#f",
					kind: 'job',
					status: ['x'],
					level: 7,
					title: "\u00e9t\u00e9a & bit'sa/b?c=d&e#f",
					agent: null,
					project: null,
					error: '',
					steps: 7,
					output_tokens: 2.5,
					duration_ms: 1500,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					href: '/activity/runs/it%27sa/b%3Fc%3Dd%26e%23f',
					started: '',
					kind: 'Job',
					level: true,
					title: "\u00e9t\u00e9a & bit'sa/b?c=d&e#f",
					who: '',
					steps: '7',
					cost: '0.0312 USD',
					time: '1500 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'zz_new',
					status: 'error',
					level: 1,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					title: true,
					actor: 'a & b',
					agent: "\u0422\u0435\u0441\u0442x'y(z)*!",
					project: '',
					doc_id: 2.5,
					error: [],
					steps: [],
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: ['x'],
					currency: '12'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'zz_new',
					level: true,
					title: 'True',
					who: "\u0422\u0435\u0441\u0442x'y(z)*!",
					tokens: '0',
					cost: null,
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: false,
					kind: 'gateway_test',
					status: {},
					level: 1,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '',
					actor: true,
					project: ['x'],
					doc_id: ['x'],
					error: true,
					steps: 0,
					input_tokens: 120,
					duration_ms: 0,
					cost_usd: 123.456789,
					currency: {}
				},
				{
					href: '/activity/runs/False',
					started: '                   ',
					kind: 'Gateway test',
					level: true,
					title: 'False',
					who: 'True',
					steps: '0',
					cost: '123.4568 USD',
					time: '0 ms',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'job',
					status: 'error',
					level: 1,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: "16wordit'sa & b",
					actor: 'a/b?c=d&e#f',
					agent: '<b>x</b>\ud83d\ude00\u0422\u0435\u0441\u0442',
					project: "<b>x</b>x'y(z)*!",
					doc_id: false,
					error: {},
					steps: 7,
					output_tokens: {},
					duration_ms: null,
					currency: 'a & b'
				},
				{
					href: '/activity/runs/',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: 'Job',
					level: true,
					title: "16wordit'sa & b",
					who: '<b>x</b>\ud83d\ude00\u0422\u0435\u0441\u0442',
					steps: '7',
					cost: null,
					time: 'None ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					status: 'running',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 'short',
					title: true,
					actor: 1,
					agent: ['x'],
					project: 0,
					error: 7,
					steps: [],
					input_tokens: ['x'],
					output_tokens: 1500,
					duration_ms: false,
					cost_usd: [],
					currency: null
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '                   ',
					kind: '',
					level: false,
					title: 'True',
					cost: null,
					time: 'False ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: true,
					status: { a: 1 },
					started_at: null,
					finished_at: 'short',
					title: '4855<b>x</b>18 sp a & ba/b?c=d&e#f',
					actor: '',
					agent: " sp x'y(z)*!",
					project: null,
					doc_id: 7,
					error: ['x'],
					steps: 3,
					input_tokens: 1,
					output_tokens: 120,
					duration_ms: true,
					cost_usd: 7,
					currency: ''
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					started: '',
					kind: 'True',
					level: false,
					title: '4855<b>x</b>18 sp a & ba/b?c=d&e#f',
					who: " sp x'y(z)*!",
					steps: '3',
					tokens: '121',
					cost: '7.0000 USD',
					time: 'True ms',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					kind: 'job',
					status: 'error',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: "x'y(z)*! sp \u0422\u0435\u0441\u0442word",
					actor: "x'y(z)*!",
					project: { a: 1 },
					error: "x'y(z)*!",
					steps: 1500,
					output_tokens: 120,
					duration_ms: 120,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/1',
					started: '2026-12-14 10:00:00',
					kind: 'Job',
					level: true,
					title: "x'y(z)*! sp \u0422\u0435\u0441\u0442word",
					who: "x'y(z)*!",
					steps: '1500',
					cost: null,
					time: '120 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					kind: 'constructor',
					status: 0,
					level: { a: 1 },
					started_at: '2026-12-14T10:00:07.5+00:00',
					title: {},
					actor: "\u0422\u0435\u0441\u0442it's",
					agent: 0,
					project: '',
					doc_id: { a: 1 },
					error: [],
					input_tokens: "\ud83d\ude00x'y(z)*!",
					output_tokens: "it's\ud83d\ude00",
					duration_ms: '12',
					cost_usd: 5e-5,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/1',
					started: '2026-12-14 10:00:07',
					kind: 'constructor',
					level: true,
					title: '1',
					who: "\u0422\u0435\u0441\u0442it's",
					steps: '',
					tokens: "\ud83d\ude00x'y(z)*!it's\ud83d\ude00",
					cost: '0.0001 EUR',
					time: '12 ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'editor_assist',
					status: 2.5,
					level: 7,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 'short',
					actor: 2.5,
					agent: 'a & b',
					error: '12',
					steps: 7,
					input_tokens: [],
					duration_ms: '',
					cost_usd: 0.0078125,
					currency: {}
				},
				{
					href: '/activity/runs/',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: "Editor's assistant",
					level: true,
					title: '',
					who: 'a & b',
					steps: '7',
					cost: '0.0078 USD',
					time: ' ms',
					status: '2.5',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					kind: 'entry_reading',
					status: '',
					level: 7,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: true,
					actor: ['x'],
					agent: null,
					project: '',
					doc_id: false,
					error: ['x'],
					steps: { a: 1 },
					input_tokens: 0,
					output_tokens: 1500,
					duration_ms: [],
					cost_usd: 5e-5
				},
				{
					href: '/activity/runs/12',
					started: '2026-12-14 10:00:07',
					kind: 'Reading for entries',
					level: true,
					title: 'True',
					tokens: '1500',
					cost: '0.0001 USD',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'search',
					status: ['x'],
					level: false,
					started_at: '',
					finished_at: 5,
					title: 2.5,
					actor: [],
					agent: ['x'],
					project: '',
					doc_id: { a: 1 },
					error: '',
					steps: ['x'],
					input_tokens: {},
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: false,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: 'Search',
					level: false,
					title: '2.5',
					cost: null,
					time: '3 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: {},
					status: '',
					level: 2.5,
					started_at: '2026-12-14',
					title: '12',
					actor: "x'y(z)*!",
					agent: 2.5,
					project: [],
					doc_id: { a: 1 },
					error: ['x'],
					steps: 0,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 5e-5,
					currency: 'USD'
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14',
					kind: '',
					level: true,
					title: '12',
					who: '2.5',
					steps: '0',
					tokens: '0',
					cost: '0.0001 USD',
					time: '0 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'reading_test',
					status: 'problems',
					level: false,
					started_at: null,
					finished_at: null,
					title: '29\u0422\u0435\u0441\u0442word',
					actor: true,
					agent: '',
					project: true,
					doc_id: {},
					error: { a: 1 },
					steps: 0,
					input_tokens: 120,
					output_tokens: 120,
					cost_usd: 1e22,
					currency: true
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: 'Test reading',
					level: false,
					title: '29\u0422\u0435\u0441\u0442word',
					who: 'True',
					steps: '0',
					tokens: '240',
					cost: '10000000000000000000000.0000 True',
					time: ' ms',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					status: 'running',
					level: true,
					finished_at: 'short',
					agent: 7,
					project: ['x'],
					doc_id: '63\u0422\u0435\u0441\u0442\ud83d\ude00 sp ',
					steps: 3,
					input_tokens: ['x'],
					output_tokens: 7,
					duration_ms: 2.5,
					cost_usd: null,
					currency: 'USD'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '',
					kind: '',
					level: true,
					title: '\ud83d\ude00',
					who: '7',
					steps: '3',
					cost: null,
					time: '2.5 ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: {},
					kind: 'search',
					level: '<b>x</b>',
					finished_at: 'short',
					title: true,
					actor: 0,
					agent: 2.5,
					project: 1,
					doc_id: null,
					error: false,
					steps: ['x'],
					input_tokens: 'a/b?c=d&e#f',
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: 2.5e-5,
					currency: ''
				},
				{
					href: '/activity/runs/',
					started: '',
					kind: 'Search',
					level: true,
					title: 'True',
					who: '2.5',
					cost: '0.0000 USD',
					time: '3 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'agent_tool',
					status: 'ok',
					level: {},
					started_at: '',
					finished_at: 5,
					title: true,
					actor: '',
					agent: ['x'],
					project: { a: 1 },
					steps: 3,
					input_tokens: 0,
					duration_ms: '',
					cost_usd: 0.00015,
					currency: false
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '',
					kind: "AI agent's tool call",
					level: false,
					title: 'True',
					steps: '3',
					cost: '0.0001 USD',
					time: ' ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: '',
					kind: 'agent_tool',
					status: 1,
					level: false,
					started_at: '2026-12-14',
					finished_at: '',
					title: 7,
					actor: '',
					project: true,
					doc_id: { a: 1 },
					error: 2.5,
					steps: null,
					input_tokens: 3,
					output_tokens: ['x'],
					cost_usd: 0.00015,
					currency: " sp it's<b>x</b>"
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14',
					kind: "AI agent's tool call",
					level: false,
					title: '7',
					who: '',
					steps: 'None',
					cost: "0.0001  sp it's<b>x</b>",
					time: ' ms',
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 7,
					status: '12',
					level: 7,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '',
					title: 1,
					agent: '16a/b?c=d&e#f',
					project: '<b>x</b>a & b',
					doc_id: " sp x'y(z)*!",
					error: 2.5,
					steps: 3,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: false,
					currency: {}
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '7',
					level: true,
					title: '1',
					who: '16a/b?c=d&e#f',
					steps: '3',
					tokens: '120',
					cost: null,
					time: 'False ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: 'job_1',
					kind: '__proto__',
					status: { a: 1 },
					level: false,
					started_at: '',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '12',
					actor: '\u00e9t\u00e9a & b\ud83d\ude00',
					agent: ['x'],
					project: '\ud83d\ude0047',
					doc_id: 7,
					error: { a: 1 },
					steps: true,
					input_tokens: 3,
					output_tokens: 0,
					cost_usd: 1e22,
					currency: ''
				},
				{
					href: '/activity/runs/job_1',
					started: '',
					kind: '__proto__',
					level: false,
					title: '12',
					steps: 'True',
					tokens: '3',
					cost: '10000000000000000000000.0000 USD',
					time: ' ms',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'zz_new',
					status: 'error',
					level: 7,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: null,
					actor: 2.5,
					agent: 2.5,
					project: '<b>x</b>',
					doc_id: 2.5,
					error: '',
					steps: "it's",
					output_tokens: 120,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14 10:00:00',
					kind: 'zz_new',
					level: true,
					title: "x'y(z)*!",
					who: '2.5',
					steps: "it's",
					cost: '0.0312 USD',
					time: ' ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					kind: 1,
					status: 'running',
					level: 7,
					started_at: '2026-12-14',
					finished_at: '',
					title: { a: 1 },
					actor: null,
					agent: null,
					project: [],
					doc_id: {},
					error: [],
					steps: false,
					input_tokens: 120,
					output_tokens: false,
					duration_ms: null,
					cost_usd: 5e-5,
					currency: ''
				},
				{
					href: '/activity/runs/12',
					started: '2026-12-14',
					kind: '1',
					level: true,
					who: '',
					steps: 'False',
					tokens: '120',
					cost: '0.0001 USD',
					time: 'None ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					kind: 'reading_test',
					status: 2.5,
					level: 1,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 'short',
					title: 0,
					actor: {},
					agent: 2.5,
					project: '\u00e9t\u00e9<b>x</b>',
					doc_id: 2.5,
					error: '12',
					steps: ['x'],
					input_tokens: '12',
					output_tokens: 120,
					currency: 1
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14 10:00:07',
					kind: 'Test reading',
					level: true,
					title: '',
					who: '2.5',
					cost: null,
					time: ' ms',
					status: '2.5',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'editor_assist',
					status: {},
					level: '',
					started_at: 5,
					finished_at: 'short',
					title: "\u00e9t\u00e9 sp \ud83d\ude00\ud83d\ude00 sp x'y(z)*!",
					actor: '\u00e9t\u00e9a/b?c=d&e#f',
					agent: {},
					project: { a: 1 },
					doc_id: '<b>x</b>',
					error: 7,
					steps: 120,
					input_tokens: 3,
					output_tokens: false,
					duration_ms: 1500,
					cost_usd: 1e22,
					currency: '<b>x</b>'
				},
				{
					href: '/activity/runs/a/b%3Fc%3Dd%26e%23f',
					kind: "Editor's assistant",
					level: false,
					title: "\u00e9t\u00e9 sp \ud83d\ude00\ud83d\ude00 sp x'y(z)*!",
					who: '\u00e9t\u00e9a/b?c=d&e#f',
					steps: '120',
					tokens: '3',
					cost: '10000000000000000000000.0000 <b>x</b>',
					time: '1500 ms',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'ingest',
					status: 'error',
					level: 0,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: null,
					title: 7,
					actor: 7,
					agent: '',
					project: 7,
					doc_id: null,
					error: '93\u0422\u0435\u0441\u0442',
					steps: 1,
					input_tokens: '<b>x</b>',
					duration_ms: 2.5,
					cost_usd: 1e-7
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '2026-12-14 10:00:07',
					kind: 'Ingest',
					level: false,
					title: '7',
					who: '7',
					steps: '1',
					cost: '0.0000 USD',
					time: '2.5 ms',
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'agent_tool',
					status: 0,
					level: '12',
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: {},
					actor: 1,
					agent: { a: 1 },
					project: { a: 1 },
					doc_id: 1,
					error: { a: 1 },
					steps: 120,
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: 2.5,
					cost_usd: 2.5e-5,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '2026-12-14',
					kind: "AI agent's tool call",
					level: true,
					title: '\ud83d\ude00',
					steps: '120',
					tokens: '1500',
					cost: '0.0000 EUR',
					time: '2.5 ms',
					status: '0',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'agent_tool',
					level: 1,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '',
					agent: "\u0422\u0435\u0441\u0442it's\u00e9t\u00e9",
					project: 0,
					doc_id: ['x'],
					steps: 2.5,
					input_tokens: 2.5,
					duration_ms: 0,
					cost_usd: 0.0078125
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					kind: "AI agent's tool call",
					level: true,
					title: '%41',
					who: "\u0422\u0435\u0441\u0442it's\u00e9t\u00e9",
					steps: '2.5',
					cost: '0.0078 USD',
					time: '0 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: '60a/b?c=d&e#f',
					level: true,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: true,
					actor: ['x'],
					agent: ' sp <b>x</b>',
					project: null,
					error: ['x'],
					steps: [],
					input_tokens: 3,
					output_tokens: 1500,
					duration_ms: 0,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '                   ',
					kind: '60a/b?c=d&e#f',
					level: true,
					title: 'True',
					who: ' sp <b>x</b>',
					tokens: '1503',
					cost: '0.0312 USD',
					time: '0 ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: ['x'],
					kind: 'reading_test',
					status: '',
					level: 1,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: null,
					actor: '12',
					agent: false,
					project: '12',
					doc_id: '12',
					error: 0,
					steps: 3,
					input_tokens: '',
					output_tokens: 120,
					cost_usd: 0.0078125,
					currency: '\u0422\u0435\u0441\u0442'
				},
				{
					started: '2026-12-14 10:00:00',
					kind: 'Test reading',
					level: true,
					who: '12',
					steps: '3',
					cost: '0.0078 \u0422\u0435\u0441\u0442',
					time: ' ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					kind: 'reading_test',
					status: 'ok',
					level: { a: 1 },
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 'worda & b',
					actor: [],
					agent: null,
					project: '12',
					doc_id: null,
					error: '<b>x</b>',
					steps: 7,
					input_tokens: 2.5,
					output_tokens: {},
					duration_ms: 2.5,
					cost_usd: 0.0078125,
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/',
					started: '2026-12-14 10:00:07',
					kind: 'Test reading',
					level: true,
					title: 'worda & b',
					who: '',
					steps: '7',
					time: '2.5 ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: '%41',
					kind: 'agent_tool',
					status: 2.5,
					level: false,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '12',
					actor: [],
					doc_id: false,
					error: ['x'],
					steps: 120,
					input_tokens: 120,
					output_tokens: 1500,
					cost_usd: 0.0078125,
					currency: {}
				},
				{
					href: '/activity/runs/%2541',
					started: '2026-12-14 10:00:00',
					kind: "AI agent's tool call",
					level: false,
					title: '12',
					who: '',
					steps: '120',
					tokens: '1620',
					cost: '0.0078 USD',
					time: ' ms',
					status: '2.5',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'zz_new',
					level: '',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: true,
					agent: 'a & b',
					doc_id: ['x'],
					error: '12',
					steps: 0,
					input_tokens: 3,
					output_tokens: 3,
					cost_usd: 0.002,
					currency: ['x']
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '                   ',
					kind: 'zz_new',
					level: false,
					title: "x'y(z)*!",
					who: 'a & b',
					steps: '0',
					tokens: '6',
					time: ' ms',
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'constructor',
					status: {},
					level: ['x'],
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: null,
					agent: false,
					project: "wordx'y(z)*!",
					doc_id: true,
					error: '\u0422\u0435\u0441\u0442',
					steps: {},
					output_tokens: 7,
					duration_ms: false,
					cost_usd: {},
					currency: { a: 1 }
				},
				{
					href: '/activity/runs/x%27y%28z%29%2A%21',
					started: '2026-12-14 10:00:07',
					kind: 'constructor',
					level: true,
					title: "x'y(z)*!",
					who: '',
					cost: null,
					time: 'False ms',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: '__proto__',
					status: 'running',
					level: false,
					finished_at: null,
					title:
						"word\ud83d\ude00\u0422\u0435\u0441\u0442<b>x</b>\u0422\u0435\u0441\u0442it's\ud83d\ude00\u0422\u0435\u0441\u0442",
					actor: true,
					agent: null,
					project: '12',
					doc_id: '12',
					error: 7,
					steps: 1,
					input_tokens: true,
					output_tokens: '',
					duration_ms: false,
					cost_usd: 2.5e-5,
					currency: null
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '',
					kind: '__proto__',
					level: false,
					title:
						"word\ud83d\ude00\u0422\u0435\u0441\u0442<b>x</b>\u0422\u0435\u0441\u0442it's\ud83d\ude00\u0422\u0435\u0441\u0442",
					who: 'True',
					steps: '1',
					cost: '0.0000 USD',
					time: 'False ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: {},
					kind: 'job',
					status: '12',
					level: { a: 1 },
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 0,
					actor: 2.5,
					agent: '12',
					project: 1,
					doc_id: "57it's",
					error: '12',
					steps: 0,
					input_tokens: 120,
					output_tokens: false,
					duration_ms: 3,
					cost_usd: 0.03125,
					currency: {}
				},
				{
					href: '/activity/runs/',
					started: '                   ',
					kind: 'Job',
					level: true,
					who: '12',
					steps: '0',
					tokens: '120',
					cost: '0.0312 USD',
					time: '3 ms',
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'agent_tool',
					status: 'running',
					level: 0,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: null,
					title: [],
					actor: 'a/b?c=d&e#f',
					agent: 'word9365<b>x</b>',
					project: 7,
					doc_id: ['x'],
					error: 'word\u0422\u0435\u0441\u0442',
					steps: 3,
					input_tokens: 0,
					output_tokens: false,
					duration_ms: true,
					currency: 2.5
				},
				{
					href: '/activity/runs/%2541',
					started: '                   ',
					kind: "AI agent's tool call",
					level: false,
					title: '%41',
					who: 'word9365<b>x</b>',
					steps: '3',
					tokens: '0',
					cost: null,
					time: 'True ms',
					status: 'running',
					tone: 'warn'
				}
			],
			[
				{
					id: '%41',
					kind: ['x'],
					status: true,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: [],
					actor: " sp x'y(z)*!",
					agent: 2.5,
					project: 2.5,
					doc_id: 0,
					error: false,
					steps: false,
					input_tokens: 120,
					output_tokens: 3,
					duration_ms: {},
					cost_usd: 0.03125
				},
				{
					href: '/activity/runs/%2541',
					started: '                   ',
					level: false,
					title: '%41',
					who: '2.5',
					steps: 'False',
					tokens: '123',
					cost: '0.0312 USD',
					status: 'True',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					status: "64x'y(z)*!",
					level: 1,
					title: " sp <b>x</b>\u0422\u0435\u0441\u0442a/b?c=d&e#fx'y(z)*!",
					actor: 7,
					agent: null,
					project: '',
					doc_id: 2.5,
					error: 'a/b?c=d&e#f',
					steps: 0,
					input_tokens: 1500,
					output_tokens: '12',
					duration_ms: 120,
					currency: ['x']
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					kind: '',
					level: true,
					title: " sp <b>x</b>\u0422\u0435\u0441\u0442a/b?c=d&e#fx'y(z)*!",
					who: '7',
					steps: '0',
					cost: null,
					time: '120 ms',
					status: "64x'y(z)*!",
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					kind: 'agent_tool',
					status: 'problems',
					level: 2.5,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 1,
					actor: '\ud83d\ude00a & b',
					agent: 'a & b',
					project: ['x'],
					doc_id: 1,
					steps: 1500,
					output_tokens: 1500,
					duration_ms: {},
					cost_usd: 0.002,
					currency: ['x']
				},
				{
					href: '/activity/runs/2.5',
					started: '2026-12-14 10:00:00',
					kind: "AI agent's tool call",
					level: true,
					title: '1',
					who: 'a & b',
					steps: '1500',
					status: 'problems',
					tone: 'bad'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: '__proto__',
					status: 'ok',
					level: true,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '12',
					actor: 'a/b?c=d&e#f',
					agent: 0,
					project: 1,
					doc_id: { a: 1 },
					error: ['x'],
					steps: 1500,
					input_tokens: {},
					output_tokens: 0,
					cost_usd: 2.5e-5,
					currency: 'USD'
				},
				{
					href: '/activity/runs/%F0%9F%98%80',
					started: '                   ',
					kind: '__proto__',
					level: true,
					title: '12',
					who: 'a/b?c=d&e#f',
					steps: '1500',
					cost: '0.0000 USD',
					time: ' ms',
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: '%41',
					kind: '__proto__',
					status: '<b>x</b>',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: 2.5,
					agent: '12',
					project: [],
					doc_id: [],
					error: false,
					input_tokens: 120,
					output_tokens: {},
					duration_ms: "x'y(z)*!x'y(z)*!",
					cost_usd: null,
					currency: 'EUR'
				},
				{
					href: '/activity/runs/%2541',
					started: '2026-12-14 10:00:00',
					kind: '__proto__',
					level: false,
					title: '%41',
					who: '12',
					steps: '',
					cost: null,
					time: "x'y(z)*!x'y(z)*! ms",
					status: '<b>x</b>',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'zz_new',
					status: 1,
					level: true,
					started_at: '',
					finished_at: null,
					title: { a: 1 },
					actor: [],
					agent: [],
					project: '12',
					doc_id: '12',
					error: 'a & b',
					steps: 3,
					input_tokens: null,
					output_tokens: 3,
					duration_ms: '12',
					cost_usd: 1e-7,
					currency: {}
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					kind: 'zz_new',
					level: true,
					who: '',
					steps: '3',
					cost: '0.0000 USD',
					time: '12 ms',
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					id: '%41',
					kind: 'editor_assist',
					status: {},
					level: 7,
					started_at: '',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: { a: 1 },
					actor: '10',
					agent: {},
					project: '\u0422\u0435\u0441\u0442',
					doc_id: ' sp \u00e9t\u00e9',
					steps: 1500,
					input_tokens: {},
					output_tokens: 120,
					cost_usd: 123.456789,
					currency: 'USD'
				},
				{
					href: '/activity/runs/%2541',
					started: '',
					kind: "Editor's assistant",
					level: true,
					who: '10',
					steps: '1500',
					cost: '123.4568 USD',
					time: ' ms',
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
					id: {},
					kind: 'job',
					status: 'error',
					level: false,
					started_at: 5,
					finished_at: 5,
					title:
						"\u0422\u0435\u0441\u0442x'y(z)*!\ud83d\ude00\ud83d\ude00word\ud83d\ude00a/b?c=d&e#f",
					actor: null,
					agent: 1,
					project: false,
					doc_id: 2.5,
					error: 0,
					steps: 0,
					input_tokens: null,
					duration_ms: ['x'],
					cost_usd: 0.00015,
					currency: '12'
				},
				{
					title:
						"\u0422\u0435\u0441\u0442x'y(z)*!\ud83d\ude00\ud83d\ude00word\ud83d\ude00a/b?c=d&e#f",
					status: 'error',
					tone: 'bad',
					kind: 'Job',
					level: false,
					steps: '0',
					tokens: 'in None \u00b7 out ',
					cost: '0.000150 12',
					actor: null,
					agent: '1',
					project: null,
					doc: '2.5',
					error: null
				}
			],
			[
				{
					id: 2.5,
					kind: 'search',
					status: 'problems',
					finished_at: 'short',
					title: '12',
					actor: { a: 1 },
					doc_id: ['x'],
					error: 1,
					steps: 3,
					input_tokens: 0,
					output_tokens: '',
					duration_ms: [],
					currency: { a: 1 }
				},
				{
					title: '12',
					status: 'problems',
					tone: 'bad',
					kind: 'Search',
					level: false,
					id: '2.5',
					started: ', done ',
					steps: '3',
					tokens: 'in 0 \u00b7 out ',
					cost: 'none recorded',
					agent: null,
					project: null,
					error: '1'
				}
			],
			[
				{
					id: false,
					kind: 0,
					status: 'problems',
					level: ' sp ',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: null,
					title: 2.5,
					actor: [],
					agent: 1,
					project: [],
					doc_id: { a: 1 },
					error: '12',
					steps: ' sp ',
					input_tokens: '',
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: 1e22,
					currency: 7
				},
				{
					title: '2.5',
					status: 'problems',
					tone: 'bad',
					kind: '0',
					level: true,
					id: 'False',
					started: '2026-12-14 10:00:00',
					steps: ' sp ',
					tokens: 'in  \u00b7 out 0',
					cost: '10000000000000000000000.000000 7',
					time: '3 ms',
					actor: null,
					agent: '1',
					project: null,
					error: '12'
				}
			],
			[
				{
					id: '',
					kind: 'editor_assist',
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:02+00:00',
					title:
						"x'y(z)*!\u0422\u0435\u0441\u0442\ud83d\ude00word\u0422\u0435\u0441\u044241word sp ",
					actor: '\ud83d\ude00\ud83d\ude00a/b?c=d&e#f',
					agent: "x'y(z)*!",
					project: false,
					doc_id: true,
					error: '12',
					steps: { a: 1 },
					input_tokens: 120,
					output_tokens: '',
					cost_usd: 0.03125,
					currency: true
				},
				{
					title:
						"x'y(z)*!\u0422\u0435\u0441\u0442\ud83d\ude00word\u0422\u0435\u0441\u044241word sp ",
					status: '',
					tone: 'bad',
					kind: "Editor's assistant",
					level: false,
					id: '',
					started: '                   , done 10:00:02',
					tokens: 'in 120 \u00b7 out ',
					cost: '0.031250 True',
					time: ' ms',
					actor: '\ud83d\ude00\ud83d\ude00a/b?c=d&e#f',
					agent: "x'y(z)*!",
					project: null,
					doc: 'True',
					error: '12'
				}
			],
			[
				{
					id: '%41',
					kind: 'zz_new',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: "x'y(z)*!\ud83d\ude00x'y(z)*!",
					actor: '\u00e9t\u00e9a & b',
					project: "it's",
					doc_id: true,
					error: 0,
					input_tokens: 0,
					output_tokens: 2.5,
					duration_ms: 1500,
					currency: "it's"
				},
				{
					title: "x'y(z)*!\ud83d\ude00x'y(z)*!",
					status: '',
					tone: 'bad',
					kind: 'zz_new',
					level: false,
					id: '%41',
					steps: '',
					tokens: 'in 0 \u00b7 out 2.5',
					cost: 'none recorded',
					time: '1500 ms',
					actor: '\u00e9t\u00e9a & b',
					agent: null,
					project: "it's",
					doc: 'True',
					error: null
				}
			],
			[
				{
					id: '12',
					kind: '__proto__',
					status: true,
					level: '12',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: false,
					actor: '12',
					agent: false,
					project: 7,
					doc_id: '12',
					error: { a: 1 },
					steps: 0,
					input_tokens: ['x'],
					output_tokens: 120,
					duration_ms: 120,
					cost_usd: true,
					currency: 'USD'
				},
				{
					title: '12',
					status: 'True',
					tone: 'bad',
					kind: '__proto__',
					level: true,
					id: '12',
					started: '2026-12-14 10:00:00',
					steps: '0',
					cost: '1.000000 USD',
					time: '120 ms',
					actor: '12',
					agent: null,
					project: '7',
					doc: '12'
				}
			],
			[
				{
					id: 0,
					kind: 7,
					status: ['x'],
					level: { a: 1 },
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 1,
					actor: '\ud83d\ude00\ud83d\ude0073\u00e9t\u00e9a & b',
					agent: ['x'],
					project: { a: 1 },
					doc_id: 2.5,
					input_tokens: 1500,
					output_tokens: 2.5,
					duration_ms: 1,
					cost_usd: 123.456789,
					currency: '12'
				},
				{
					title: '1',
					tone: 'bad',
					kind: '7',
					level: true,
					id: '0',
					started: ', done 10:00:02',
					steps: '',
					tokens: 'in 1500 \u00b7 out 2.5',
					cost: '123.456789 12',
					time: '1 ms',
					actor: '\ud83d\ude00\ud83d\ude0073\u00e9t\u00e9a & b',
					doc: '2.5',
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: 'zz_new',
					status: 'ok',
					started_at: null,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '\ud83d\ude00\u00e9t\u00e9',
					agent: 2.5,
					project: '12',
					doc_id: {},
					error: '',
					steps: '',
					input_tokens: { a: 1 },
					output_tokens: 120,
					duration_ms: ['x'],
					cost_usd: [],
					currency: "\u00e9t\u00e9x'y(z)*!"
				},
				{
					title: '\ud83d\ude00\u00e9t\u00e9',
					status: 'ok',
					tone: 'good',
					kind: 'zz_new',
					level: false,
					id: 'a b',
					started: ', done 10:00:02',
					steps: '',
					cost: 'none recorded',
					actor: null,
					agent: '2.5',
					project: '12',
					doc: null,
					error: null
				}
			],
			[
				{
					id: '12',
					status: 0,
					level: '12',
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '12',
					actor: '',
					project: { a: 1 },
					doc_id: null,
					error: null,
					steps: 0,
					input_tokens: '12',
					output_tokens: true,
					duration_ms: 3,
					cost_usd: 5e-5,
					currency: 7
				},
				{
					title: '12',
					status: '0',
					tone: 'bad',
					kind: '',
					level: true,
					id: '12',
					steps: '0',
					tokens: 'in 12 \u00b7 out True',
					cost: '0.000050 7',
					time: '3 ms',
					actor: null,
					agent: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'job_1',
					kind: '__proto__',
					status: 'problems',
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 'short',
					actor: 2.5,
					agent: true,
					project: null,
					doc_id: 0,
					error: 7,
					steps: false,
					input_tokens: 0,
					output_tokens: '',
					duration_ms: '12',
					cost_usd: {},
					currency: 2.5
				},
				{
					title: 'job_1',
					status: 'problems',
					tone: 'bad',
					kind: '__proto__',
					level: true,
					id: 'job_1',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done ',
					steps: 'False',
					tokens: 'in 0 \u00b7 out ',
					cost: 'none recorded',
					time: '12 ms',
					actor: '2.5',
					agent: 'True',
					project: null,
					doc: null,
					error: '7'
				}
			],
			[
				{
					id: {},
					kind: 'gateway_test',
					status: 'error',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: 7,
					actor: [],
					agent: {},
					doc_id: ['x'],
					error: 7,
					steps: 1500,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 120,
					cost_usd: 1e-7,
					currency: 'EUR'
				},
				{
					title: '7',
					status: 'error',
					tone: 'bad',
					kind: 'Gateway test',
					level: true,
					started: '2026-12-14 10:00:00',
					steps: '1500',
					tokens: 'in 0 \u00b7 out 120',
					cost: '0.000000 EUR',
					time: '120 ms',
					actor: null,
					agent: null,
					project: null,
					error: '7'
				}
			],
			[
				{
					id: '',
					kind: {},
					level: {},
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 5,
					actor: [],
					agent: 2.5,
					project: true,
					doc_id: 7,
					error: {},
					steps: 3,
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: ['x'],
					currency: 2.5
				},
				{
					title: '',
					status: '',
					tone: 'bad',
					level: false,
					id: '',
					steps: '3',
					tokens: 'in  \u00b7 out 3',
					time: '120 ms',
					actor: null,
					agent: '2.5',
					project: 'True',
					doc: '7',
					error: null
				}
			],
			[
				{
					id: 'job_1',
					kind: 1,
					status: 'problems',
					level: '12',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					title: true,
					actor: '<b>x</b>',
					agent: null,
					project: 1,
					doc_id: true,
					error: '12',
					steps: [],
					input_tokens: 120,
					output_tokens: true,
					duration_ms: 0,
					cost_usd: '',
					currency: 7
				},
				{
					title: 'True',
					status: 'problems',
					tone: 'bad',
					kind: '1',
					level: true,
					id: 'job_1',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					tokens: 'in 120 \u00b7 out True',
					cost: 'none recorded',
					time: '0 ms',
					actor: '<b>x</b>',
					agent: null,
					project: '1',
					doc: 'True',
					error: '12'
				}
			],
			[
				{
					id: 'a b',
					kind: 'entry_reading',
					status: 'running',
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 'short',
					title: "x'y(z)*!word66a & ba & ba & b",
					actor: 0,
					agent: false,
					project: 'a & b',
					doc_id: {},
					error: true,
					steps: 0,
					input_tokens: 7,
					output_tokens: 3,
					duration_ms: false,
					cost_usd: 123.456789,
					currency: { a: 1 }
				},
				{
					title: "x'y(z)*!word66a & ba & ba & b",
					status: 'running',
					tone: 'warn',
					kind: 'Reading for entries',
					level: false,
					id: 'a b',
					started: '                   , done ',
					steps: '0',
					tokens: 'in 7 \u00b7 out 3',
					time: 'False ms',
					actor: null,
					agent: null,
					project: 'a & b',
					doc: null,
					error: 'True'
				}
			],
			[
				{
					id: 1,
					kind: 'editor_assist',
					status: 'error',
					level: 7,
					finished_at: 5,
					title: { a: 1 },
					actor: 2.5,
					agent: 2.5,
					project: [],
					doc_id: 1,
					error: false,
					steps: '12',
					input_tokens: 1500,
					output_tokens: true,
					duration_ms: { a: 1 },
					cost_usd: 0.03125,
					currency: []
				},
				{
					status: 'error',
					tone: 'bad',
					kind: "Editor's assistant",
					level: true,
					id: '1',
					steps: '12',
					tokens: 'in 1500 \u00b7 out True',
					cost: '0.031250 USD',
					actor: '2.5',
					agent: '2.5',
					project: null,
					doc: '1',
					error: null
				}
			],
			[
				{
					id: '\u0422\u0435\u0441\u0442',
					kind: {},
					level: 0,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: null,
					title: '\u00e9t\u00e9\u0422\u0435\u0441\u044287',
					actor: {},
					agent: '',
					project: 1,
					doc_id: false,
					error: '\ud83d\ude00\ud83d\ude00\u0422\u0435\u0441\u0442',
					steps: 120,
					input_tokens: [],
					output_tokens: false,
					cost_usd: 2.5,
					currency: 'EUR'
				},
				{
					title: '\u00e9t\u00e9\u0422\u0435\u0441\u044287',
					status: '',
					tone: 'bad',
					level: false,
					id: '\u0422\u0435\u0441\u0442',
					started: '2026-12-14 10:00:07',
					steps: '120',
					cost: '2.500000 EUR',
					time: ' ms',
					actor: null,
					agent: null,
					project: '1',
					doc: null,
					error: '\ud83d\ude00\ud83d\ude00\u0422\u0435\u0441\u0442'
				}
			],
			[
				{
					id: 7,
					kind: 'editor_assist',
					status: false,
					level: { a: 1 },
					started_at: '',
					finished_at: null,
					title: false,
					actor: 1,
					agent: { a: 1 },
					project: {},
					steps: 1500,
					input_tokens: 120,
					output_tokens: '12',
					duration_ms: '12',
					cost_usd: 0.00015
				},
				{
					title: '7',
					status: 'False',
					tone: 'bad',
					kind: "Editor's assistant",
					level: true,
					id: '7',
					started: '',
					steps: '1500',
					tokens: 'in 120 \u00b7 out 12',
					cost: '0.000150 USD',
					time: '12 ms',
					actor: '1',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'job_1',
					kind: null,
					status: 'problems',
					level: {},
					started_at: null,
					title: true,
					actor: ['x'],
					agent: true,
					project: true,
					doc_id: 'word<b>x</b>',
					error: 0,
					steps: 1500,
					input_tokens: 120,
					output_tokens: false,
					cost_usd: 1e-7,
					currency: { a: 1 }
				},
				{
					title: 'True',
					status: 'problems',
					tone: 'bad',
					kind: 'None',
					level: false,
					id: 'job_1',
					started: '',
					steps: '1500',
					tokens: 'in 120 \u00b7 out False',
					time: ' ms',
					agent: 'True',
					project: 'True',
					doc: 'word<b>x</b>',
					error: null
				}
			],
			[
				{
					id: 1,
					kind: ['x'],
					status: 'running',
					level: '\u0422\u0435\u0441\u0442',
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '',
					title: false,
					actor: "it's",
					agent: {},
					project: '\u0422\u0435\u0441\u0442',
					doc_id: 7,
					error: null,
					steps: 1500,
					input_tokens: false,
					output_tokens: '\ud83d\ude00word',
					duration_ms: 2.5,
					currency: 'USD'
				},
				{
					title: '1',
					status: 'running',
					tone: 'warn',
					level: true,
					id: '1',
					started: '2026-12-14 10:00:07',
					steps: '1500',
					tokens: 'in False \u00b7 out \ud83d\ude00word',
					cost: 'none recorded',
					time: '2.5 ms',
					actor: "it's",
					agent: null,
					project: '\u0422\u0435\u0441\u0442',
					doc: '7',
					error: null
				}
			],
			[
				{
					kind: 'job',
					status: 7,
					level: ['x'],
					finished_at: '',
					title: [],
					actor: true,
					agent: 2.5,
					project: null,
					doc_id: '12',
					error: "it'sa/b?c=d&e#f",
					steps: 1500,
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: true,
					cost_usd: 2.5e-5
				},
				{
					title: '',
					status: '7',
					tone: 'bad',
					kind: 'Job',
					level: true,
					id: '',
					started: '',
					steps: '1500',
					tokens: 'in 3 \u00b7 out 120',
					cost: '0.000025 USD',
					time: 'True ms',
					actor: 'True',
					agent: '2.5',
					project: null,
					doc: '12',
					error: "it'sa/b?c=d&e#f"
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'reading_test',
					status: 'problems',
					level: { a: 1 },
					started_at: 5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: "\u0422\u0435\u0441\u0442it's",
					agent: 7,
					project: 2.5,
					doc_id: true,
					error: '',
					steps: 1,
					input_tokens: 3,
					output_tokens: 7,
					duration_ms: null,
					cost_usd: 2.5e-5,
					currency: 'USD'
				},
				{
					title: "\u0422\u0435\u0441\u0442it's",
					status: 'problems',
					tone: 'bad',
					kind: 'Test reading',
					level: true,
					id: "x'y(z)*!",
					steps: '1',
					tokens: 'in 3 \u00b7 out 7',
					cost: '0.000025 USD',
					time: 'None ms',
					actor: null,
					agent: '7',
					project: '2.5',
					doc: 'True',
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: 0,
					status: { a: 1 },
					level: '',
					started_at: 5,
					finished_at: 'short',
					title: null,
					actor: 0,
					agent: { a: 1 },
					project: ['x'],
					doc_id: 1,
					error: '',
					steps: ' sp ',
					input_tokens: 3,
					output_tokens: {},
					duration_ms: 0,
					cost_usd: 0.00015,
					currency: false
				},
				{
					title: 'a b',
					tone: 'bad',
					kind: '0',
					level: false,
					id: 'a b',
					steps: ' sp ',
					cost: '0.000150 USD',
					time: '0 ms',
					actor: null,
					doc: '1',
					error: null
				}
			],
			[
				{
					id: ['x'],
					kind: 'gateway_test',
					status: 'problems',
					level: false,
					started_at: null,
					finished_at: 5,
					title: 'a & ba/b?c=d&e#f',
					actor: true,
					project: [],
					doc_id: '\u0422\u0435\u0441\u0442',
					steps: 120,
					input_tokens: 0,
					output_tokens: 1500,
					duration_ms: 1500,
					cost_usd: 5e-5,
					currency: 'EUR'
				},
				{
					title: 'a & ba/b?c=d&e#f',
					status: 'problems',
					tone: 'bad',
					kind: 'Gateway test',
					level: false,
					steps: '120',
					tokens: 'in 0 \u00b7 out 1500',
					cost: '0.000050 EUR',
					time: '1500 ms',
					actor: 'True',
					agent: null,
					project: null,
					doc: '\u0422\u0435\u0441\u0442',
					error: null
				}
			],
			[
				{
					id: 'job_1',
					kind: 'reading_test',
					status: ['x'],
					level: ['x'],
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '',
					title: 1,
					actor: 1,
					agent: '',
					project: false,
					doc_id: true,
					error: 2.5,
					steps: 2.5,
					output_tokens: "x'y(z)*!a/b?c=d&e#f",
					duration_ms: 120,
					cost_usd: 0.00015,
					currency: null
				},
				{
					title: '1',
					tone: 'bad',
					kind: 'Test reading',
					level: true,
					id: 'job_1',
					started: '2026-12-14 10:00:07',
					steps: '2.5',
					tokens: "in  \u00b7 out x'y(z)*!a/b?c=d&e#f",
					cost: '0.000150 USD',
					time: '120 ms',
					actor: '1',
					agent: null,
					project: null,
					doc: 'True',
					error: '2.5'
				}
			],
			[
				{
					id: false,
					kind: 'entry_reading',
					status: 'ok',
					level: {},
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: ['x'],
					actor: '',
					project: [],
					doc_id: 2.5,
					error: '',
					steps: 0,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: 120,
					currency: 'USD'
				},
				{
					status: 'ok',
					tone: 'good',
					kind: 'Reading for entries',
					level: false,
					id: 'False',
					started: '2026-12-14 10:00:00, done 10:00:0\ud83d\ude00',
					steps: '0',
					tokens: 'in 0 \u00b7 out 0',
					cost: 'none recorded',
					time: '120 ms',
					actor: null,
					agent: null,
					project: null,
					doc: '2.5',
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: '<b>x</b>',
					status: 7,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 5,
					title: [],
					actor: true,
					agent: '12',
					project: 2.5,
					doc_id: {},
					error: 0,
					steps: 120,
					output_tokens: 1500,
					cost_usd: '12'
				},
				{
					title: "x'y(z)*!",
					status: '7',
					tone: 'bad',
					kind: '<b>x</b>',
					level: false,
					id: "x'y(z)*!",
					steps: '120',
					tokens: 'in  \u00b7 out 1500',
					time: ' ms',
					actor: 'True',
					agent: '12',
					project: '2.5',
					doc: null,
					error: null
				}
			],
			[
				{
					id: '%41',
					kind: {},
					status: 'error',
					level: 2.5,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 7,
					actor: "2it's\u00e9t\u00e9",
					agent: ['x'],
					project: ['x'],
					doc_id: 'a & b',
					error: "it's",
					steps: 1,
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: 1500,
					cost_usd: 0,
					currency: true
				},
				{
					title: '7',
					status: 'error',
					tone: 'bad',
					level: true,
					id: '%41',
					started: '                   , done 10:00:02',
					steps: '1',
					tokens: 'in 3 \u00b7 out 0',
					cost: 'none recorded',
					time: '1500 ms',
					actor: "2it's\u00e9t\u00e9",
					doc: 'a & b',
					error: "it's"
				}
			],
			[
				{
					id: 'a b',
					kind: 'zz_new',
					status: 'running',
					level: '\u0422\u0435\u0441\u0442a & b',
					title: {},
					agent: 'a/b?c=d&e#f',
					project: '12',
					doc_id: {},
					error: [],
					steps: 120,
					input_tokens: '',
					output_tokens: 0,
					duration_ms: 3,
					currency: true
				},
				{
					title: 'a b',
					status: 'running',
					tone: 'warn',
					kind: 'zz_new',
					level: true,
					id: 'a b',
					started: '',
					steps: '120',
					tokens: 'in  \u00b7 out 0',
					cost: 'none recorded',
					time: '3 ms',
					actor: null,
					agent: 'a/b?c=d&e#f',
					project: '12',
					doc: null,
					error: null
				}
			],
			[
				{
					id: '12',
					kind: 'reading_test',
					status: "47x'y(z)*!",
					level: false,
					finished_at: null,
					title: 1,
					actor: 7,
					agent: 1,
					project: 'worda/b?c=d&e#f',
					doc_id: ['x'],
					steps: 7,
					input_tokens: {},
					output_tokens: 0,
					duration_ms: false
				},
				{
					title: '1',
					status: "47x'y(z)*!",
					tone: 'bad',
					kind: 'Test reading',
					level: false,
					id: '12',
					started: '',
					steps: '7',
					cost: 'none recorded',
					time: 'False ms',
					actor: '7',
					agent: '1',
					project: 'worda/b?c=d&e#f',
					error: null
				}
			],
			[
				{
					id: '12',
					kind: 'entry_reading',
					status: 'ok',
					level: false,
					started_at: '2026-12-14',
					finished_at: 5,
					title: "wordword8\u00e9t\u00e9<b>x</b>\u00e9t\u00e913it's",
					actor: {},
					agent: 7,
					project: 0,
					doc_id: 0,
					error: false,
					steps: 3,
					input_tokens: { a: 1 },
					output_tokens: {},
					duration_ms: 0,
					cost_usd: 5e-5,
					currency: 'USD'
				},
				{
					title: "wordword8\u00e9t\u00e9<b>x</b>\u00e9t\u00e913it's",
					status: 'ok',
					tone: 'good',
					kind: 'Reading for entries',
					level: false,
					id: '12',
					steps: '3',
					cost: '0.000050 USD',
					time: '0 ms',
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
					kind: '12',
					status: 0,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					title: '\ud83d\ude00<b>x</b>',
					actor: null,
					agent: 2.5,
					project: [],
					doc_id: {},
					error: 0,
					steps: 120,
					input_tokens: 1,
					output_tokens: 7,
					duration_ms: 7,
					cost_usd: 1e-7
				},
				{
					title: '\ud83d\ude00<b>x</b>',
					status: '0',
					tone: 'bad',
					kind: '12',
					level: false,
					id: 'a/b?c=d&e#f',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					steps: '120',
					tokens: 'in 1 \u00b7 out 7',
					cost: '0.000000 USD',
					time: '7 ms',
					actor: null,
					agent: '2.5',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'job',
					status: 'problems',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					actor: { a: 1 },
					agent: 7,
					project: '12',
					doc_id: 'word',
					error: {},
					steps: 7,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: 1e-7,
					currency: { a: 1 }
				},
				{
					title: 'a/b?c=d&e#f',
					status: 'problems',
					tone: 'bad',
					kind: 'Job',
					level: false,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14 10:00:00, done 10:00:02',
					steps: '7',
					tokens: 'in  \u00b7 out 0',
					time: '3 ms',
					agent: '7',
					project: '12',
					doc: 'word',
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'job',
					status: 1,
					level: true,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					title: '68a & b',
					actor: ['x'],
					agent: 1,
					project: '\ud83d\ude0033 sp a/b?c=d&e#f',
					doc_id: null,
					error: 'a & b',
					steps: 1500,
					input_tokens: 2.5,
					output_tokens: 120,
					duration_ms: 1,
					cost_usd: '\u00e9t\u00e9',
					currency: ''
				},
				{
					title: '68a & b',
					status: '1',
					tone: 'bad',
					kind: 'Job',
					level: true,
					id: "x'y(z)*!",
					started: '                   ',
					steps: '1500',
					tokens: 'in 2.5 \u00b7 out 120',
					time: '1 ms',
					agent: '1',
					project: '\ud83d\ude0033 sp a/b?c=d&e#f',
					doc: null,
					error: 'a & b'
				}
			],
			[
				{
					kind: 'job',
					status: '',
					level: false,
					started_at: null,
					finished_at: null,
					title: '',
					actor: null,
					agent: '61word',
					project: '',
					doc_id: null,
					error: [],
					steps: 0,
					input_tokens: 3,
					duration_ms: 120,
					cost_usd: 0.002,
					currency: 7
				},
				{
					title: '',
					status: '',
					tone: 'bad',
					kind: 'Job',
					level: false,
					id: '',
					started: '',
					steps: '0',
					tokens: 'in 3 \u00b7 out ',
					cost: '0.002000 7',
					time: '120 ms',
					actor: null,
					agent: '61word',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: 0,
					status: true,
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: { a: 1 },
					actor: true,
					agent: false,
					project: false,
					doc_id: '\u00e9t\u00e9<b>x</b>',
					error: {},
					input_tokens: 2.5,
					output_tokens: 1500,
					duration_ms: 2.5,
					cost_usd: {},
					currency: 'USD'
				},
				{
					status: 'True',
					tone: 'bad',
					kind: '0',
					level: false,
					id: 'a b',
					steps: '',
					tokens: 'in 2.5 \u00b7 out 1500',
					cost: 'none recorded',
					time: '2.5 ms',
					actor: 'True',
					agent: null,
					project: null,
					doc: '\u00e9t\u00e9<b>x</b>',
					error: null
				}
			],
			[
				{
					id: 7,
					kind: 'entry_reading',
					status: [],
					level: false,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 'short',
					actor: 'word\u00e9t\u00e9',
					agent: '',
					project: 2.5,
					doc_id: false,
					error: '12',
					steps: 2.5,
					input_tokens: 0,
					output_tokens: 0,
					cost_usd: 1e-7,
					currency: false
				},
				{
					title: '7',
					tone: 'bad',
					kind: 'Reading for entries',
					level: false,
					id: '7',
					started: '2026-12-14 10:00:07, done ',
					steps: '2.5',
					tokens: 'in 0 \u00b7 out 0',
					cost: '0.000000 USD',
					time: ' ms',
					actor: 'word\u00e9t\u00e9',
					agent: null,
					project: '2.5',
					doc: null,
					error: '12'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'search',
					status: {},
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					actor: { a: 1 },
					agent: 1,
					project: null,
					error: '12',
					steps: true,
					input_tokens: null,
					output_tokens: true,
					duration_ms: 3,
					cost_usd: 0.00015
				},
				{
					title: 'a/b?c=d&e#f',
					tone: 'bad',
					kind: 'Search',
					level: false,
					id: 'a/b?c=d&e#f',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					steps: 'True',
					tokens: 'in None \u00b7 out True',
					cost: '0.000150 USD',
					time: '3 ms',
					agent: '1',
					project: null,
					doc: null,
					error: '12'
				}
			],
			[
				{
					id: [],
					kind: 'reading_test',
					status: 1,
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: false,
					actor: 1,
					agent: 'a & ba/b?c=d&e#f',
					project: false,
					doc_id: "it's\u0422\u0435\u0441\u0442",
					error: false,
					steps: 3,
					input_tokens: 1500,
					output_tokens: ['x'],
					duration_ms: { a: 1 },
					cost_usd: true
				},
				{
					status: '1',
					tone: 'bad',
					kind: 'Test reading',
					level: true,
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:02',
					steps: '3',
					cost: '1.000000 USD',
					actor: '1',
					agent: 'a & ba/b?c=d&e#f',
					project: null,
					doc: "it's\u0422\u0435\u0441\u0442",
					error: null
				}
			],
			[
				{
					id: false,
					kind: 'ingest',
					status: { a: 1 },
					level: true,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: '12',
					actor: 1,
					agent: false,
					project: {},
					doc_id: true,
					error: ['x'],
					input_tokens: 1,
					output_tokens: '12',
					duration_ms: '12',
					cost_usd: { a: 1 },
					currency: 'a & b\ud83d\ude00 sp '
				},
				{
					title: '12',
					tone: 'bad',
					kind: 'Ingest',
					level: true,
					id: 'False',
					started: '2026-12-14, done ',
					steps: '',
					tokens: 'in 1 \u00b7 out 12',
					time: '12 ms',
					actor: '1',
					agent: null,
					project: null,
					doc: 'True'
				}
			],
			[
				{
					id: 'job_1',
					kind: true,
					status: 'error',
					level: { a: 1 },
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 1,
					agent: [],
					project: false,
					doc_id: 1,
					error: false,
					input_tokens: null,
					output_tokens: ' sp <b>x</b>',
					duration_ms: 0,
					cost_usd: 1e-7,
					currency: ''
				},
				{
					title: '1',
					status: 'error',
					tone: 'bad',
					kind: 'True',
					level: true,
					id: 'job_1',
					steps: '',
					tokens: 'in None \u00b7 out  sp <b>x</b>',
					cost: '0.000000 USD',
					time: '0 ms',
					actor: null,
					agent: null,
					project: null,
					doc: '1',
					error: null
				}
			],
			[
				{
					id: {},
					kind: '__proto__',
					status: 1,
					level: false,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 5,
					title: true,
					actor: "x'y(z)*!",
					agent: 0,
					project: null,
					doc_id: { a: 1 },
					error: null,
					steps: true,
					input_tokens: '<b>x</b>',
					output_tokens: 0,
					duration_ms: '12',
					cost_usd: 5e-5
				},
				{
					title: 'True',
					status: '1',
					tone: 'bad',
					kind: '__proto__',
					level: false,
					steps: 'True',
					tokens: 'in <b>x</b> \u00b7 out 0',
					cost: '0.000050 USD',
					time: '12 ms',
					actor: "x'y(z)*!",
					agent: null,
					project: null,
					error: null
				}
			],
			[
				{
					id: '%41',
					kind: 'zz_new',
					status: 'running',
					level: true,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: true,
					actor: null,
					agent: 7,
					project: ['x'],
					doc_id: null,
					error: '12',
					steps: '',
					input_tokens: { a: 1 },
					output_tokens: 0,
					duration_ms: 1500,
					cost_usd: 5e-5,
					currency: '12'
				},
				{
					title: 'True',
					status: 'running',
					tone: 'warn',
					kind: 'zz_new',
					level: true,
					id: '%41',
					started: '                   , done 10:00:0\ud83d\ude00',
					steps: '',
					cost: '0.000050 12',
					time: '1500 ms',
					actor: null,
					agent: '7',
					doc: null,
					error: '12'
				}
			],
			[
				{
					id: { a: 1 },
					kind: 'editor_assist',
					status: '12',
					level: { a: 1 },
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					title: { a: 1 },
					actor: '',
					agent: '',
					project: '12',
					doc_id: [],
					steps: 120,
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: {},
					currency: 'word'
				},
				{
					status: '12',
					tone: 'bad',
					kind: "Editor's assistant",
					level: true,
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					steps: '120',
					tokens: 'in 1500 \u00b7 out 0',
					cost: 'none recorded',
					actor: null,
					agent: null,
					project: '12',
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: 1,
					status: 'problems',
					level: ['x'],
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: 1,
					actor: 0,
					agent: ['x'],
					project: false,
					doc_id: [],
					error: 0,
					steps: 0,
					input_tokens: 120,
					output_tokens: '12',
					duration_ms: 0,
					cost_usd: 123.456789
				},
				{
					title: '1',
					status: 'problems',
					tone: 'bad',
					kind: '1',
					level: true,
					id: 'a b',
					started: '2026-12-14 10:00:00',
					steps: '0',
					tokens: 'in 120 \u00b7 out 12',
					cost: '123.456789 USD',
					time: '0 ms',
					actor: null,
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'zz_new',
					status: 'problems',
					level: ['x'],
					started_at: '',
					title: [],
					actor: '',
					agent: 2.5,
					project: '<b>x</b>',
					doc_id: {},
					error: 2.5,
					steps: 2.5,
					input_tokens: '12',
					output_tokens: 1500,
					cost_usd: 0.03125,
					currency: ' sp '
				},
				{
					title: '\ud83d\ude00',
					status: 'problems',
					tone: 'bad',
					kind: 'zz_new',
					level: true,
					id: '\ud83d\ude00',
					started: '',
					steps: '2.5',
					tokens: 'in 12 \u00b7 out 1500',
					cost: '0.031250  sp ',
					time: ' ms',
					actor: null,
					agent: '2.5',
					project: '<b>x</b>',
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					kind: 0,
					status: 'running',
					level: 0,
					started_at: 5,
					finished_at: null,
					actor: [],
					agent: 'worda & b',
					project: 2.5,
					doc_id: "a & b\ud83d\ude00x'y(z)*!",
					error: true,
					steps: { a: 1 },
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: 7,
					currency: 'USD'
				},
				{
					title: '',
					status: 'running',
					tone: 'warn',
					kind: '0',
					level: false,
					id: '',
					tokens: 'in 0 \u00b7 out 0',
					cost: 'none recorded',
					time: '7 ms',
					actor: null,
					agent: 'worda & b',
					project: '2.5',
					doc: "a & b\ud83d\ude00x'y(z)*!",
					error: 'True'
				}
			],
			[
				{
					id: '%41',
					kind: 'ingest',
					status: 'ok',
					level: 1,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 'short',
					title: "\u00e9t\u00e9\u0422\u0435\u0441\u0442a/b?c=d&e#fx'y(z)*!",
					actor: ['x'],
					agent: 7,
					project: '',
					doc_id: '12',
					error: 1,
					steps: [],
					input_tokens: { a: 1 },
					output_tokens: 0,
					cost_usd: 0.0078125,
					currency: ['x']
				},
				{
					title: "\u00e9t\u00e9\u0422\u0435\u0441\u0442a/b?c=d&e#fx'y(z)*!",
					status: 'ok',
					tone: 'good',
					kind: 'Ingest',
					level: true,
					id: '%41',
					started: '                   , done ',
					time: ' ms',
					agent: '7',
					project: null,
					doc: '12',
					error: '1'
				}
			],
			[
				{
					kind: '12',
					status: 'ok',
					level: '\ud83d\ude00',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 'short',
					title: "word\u0422\u0435\u0441\u0442x'y(z)*!",
					actor: [],
					agent: true,
					project: '12',
					doc_id: 2.5,
					error: { a: 1 },
					steps: 120,
					input_tokens: 120,
					output_tokens: null,
					duration_ms: 0,
					cost_usd: 2.5e-5,
					currency: false
				},
				{
					title: "word\u0422\u0435\u0441\u0442x'y(z)*!",
					status: 'ok',
					tone: 'good',
					kind: '12',
					level: true,
					id: '',
					started: '                   , done ',
					steps: '120',
					tokens: 'in 120 \u00b7 out None',
					cost: '0.000025 USD',
					time: '0 ms',
					actor: null,
					agent: 'True',
					project: '12',
					doc: '2.5'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'agent_tool',
					status: null,
					started_at: '',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 7,
					actor: 'a & b',
					agent: null,
					project: ['x'],
					doc_id: 0,
					error: 1,
					steps: 3,
					input_tokens: false,
					output_tokens: 1,
					duration_ms: false,
					cost_usd: 0.03125,
					currency: 7
				},
				{
					title: '7',
					status: 'None',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: false,
					id: 'a/b?c=d&e#f',
					started: ', done 10:00:02',
					steps: '3',
					tokens: 'in False \u00b7 out 1',
					cost: '0.031250 7',
					time: 'False ms',
					actor: 'a & b',
					agent: null,
					doc: null,
					error: '1'
				}
			],
			[
				{
					id: null,
					kind: 'job',
					status: 'ok',
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					title: ' sp 46036',
					actor: {},
					agent: true,
					project: ['x'],
					doc_id: [],
					steps: null,
					output_tokens: 0,
					duration_ms: '12',
					cost_usd: 5e-5,
					currency: 'a & b'
				},
				{
					title: ' sp 46036',
					status: 'ok',
					tone: 'good',
					kind: 'Job',
					level: true,
					id: 'None',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					steps: 'None',
					tokens: 'in  \u00b7 out 0',
					cost: '0.000050 a & b',
					time: '12 ms',
					actor: null,
					agent: 'True',
					doc: null,
					error: null
				}
			],
			[
				{
					id: [],
					kind: 'editor_assist',
					status: 'problems',
					level: {},
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 'short',
					actor: '12',
					agent: 7,
					project: 1,
					doc_id: 7,
					steps: false,
					input_tokens: 120,
					output_tokens: 7,
					duration_ms: 1500,
					cost_usd: 0.00015,
					currency: ''
				},
				{
					status: 'problems',
					tone: 'bad',
					kind: "Editor's assistant",
					level: false,
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done ',
					steps: 'False',
					tokens: 'in 120 \u00b7 out 7',
					cost: '0.000150 USD',
					time: '1500 ms',
					actor: '12',
					agent: '7',
					project: '1',
					doc: '7',
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: null,
					status: null,
					level: true,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					title: ['x'],
					actor: '\ud83d\ude00\ud83d\ude0092\u00e9t\u00e9',
					agent: 0,
					project: '',
					doc_id: null,
					error: 'a & b',
					steps: 7,
					input_tokens: 1,
					cost_usd: 1e22,
					currency: 1
				},
				{
					status: 'None',
					tone: 'bad',
					kind: 'None',
					level: true,
					id: "x'y(z)*!",
					started: '                   ',
					steps: '7',
					tokens: 'in 1 \u00b7 out ',
					cost: '10000000000000000000000.000000 1',
					time: ' ms',
					actor: '\ud83d\ude00\ud83d\ude0092\u00e9t\u00e9',
					agent: null,
					project: null,
					doc: null,
					error: 'a & b'
				}
			],
			[
				{
					id: 'a b',
					kind: 'ingest',
					status: { a: 1 },
					level: 7,
					finished_at: 'short',
					actor: ' sp \u0422\u0435\u0441\u0442a & b',
					agent: false,
					project: 7,
					doc_id: 7,
					error: "\ud83d\ude00x'y(z)*!",
					steps: 1500,
					input_tokens: 3,
					duration_ms: 1,
					cost_usd: 0.00015,
					currency: 1
				},
				{
					title: 'a b',
					tone: 'bad',
					kind: 'Ingest',
					level: true,
					id: 'a b',
					started: ', done ',
					steps: '1500',
					tokens: 'in 3 \u00b7 out ',
					cost: '0.000150 1',
					time: '1 ms',
					actor: ' sp \u0422\u0435\u0441\u0442a & b',
					agent: null,
					project: '7',
					doc: '7',
					error: "\ud83d\ude00x'y(z)*!"
				}
			],
			[
				{
					kind: 'zz_new',
					status: 0,
					level: true,
					started_at: '2026-12-14',
					finished_at: '',
					title: 'word\ud83d\ude00\u00e9t\u00e9a & b sp \ud83d\ude00a & b',
					actor: 'word',
					agent: ' sp ',
					project: 7,
					doc_id: 1,
					error: null,
					steps: 3,
					input_tokens: 120,
					output_tokens: [],
					duration_ms: '12',
					cost_usd: 2.5e-5
				},
				{
					title: 'word\ud83d\ude00\u00e9t\u00e9a & b sp \ud83d\ude00a & b',
					status: '0',
					tone: 'bad',
					kind: 'zz_new',
					level: true,
					id: '',
					started: '2026-12-14',
					steps: '3',
					cost: '0.000025 USD',
					time: '12 ms',
					actor: 'word',
					agent: ' sp ',
					project: '7',
					doc: '1',
					error: null
				}
			],
			[
				{
					id: 0,
					kind: true,
					status: 7,
					level: 0,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					title: "it'swordx'y(z)*!a/b?c=d&e#f",
					actor: 2.5,
					agent: '',
					project: "it's\u0422\u0435\u0441\u0442it's",
					doc_id: 1,
					error: '',
					steps: null,
					input_tokens: 3,
					output_tokens: { a: 1 },
					duration_ms: 1500,
					cost_usd: 0.00015,
					currency: {}
				},
				{
					title: "it'swordx'y(z)*!a/b?c=d&e#f",
					status: '7',
					tone: 'bad',
					kind: 'True',
					level: false,
					id: '0',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					steps: 'None',
					cost: '0.000150 USD',
					time: '1500 ms',
					actor: '2.5',
					agent: null,
					project: "it's\u0422\u0435\u0441\u0442it's",
					doc: '1',
					error: null
				}
			],
			[
				{
					id: 7,
					kind: 'editor_assist',
					level: 7,
					finished_at: '',
					title: ['x'],
					actor: '\ud83d\ude00a/b?c=d&e#f',
					agent: '',
					project: 7,
					doc_id: { a: 1 },
					error: 7,
					input_tokens: 1500,
					output_tokens: {},
					duration_ms: 0,
					cost_usd: 0,
					currency: ['x']
				},
				{
					status: '',
					tone: 'bad',
					kind: "Editor's assistant",
					level: true,
					id: '7',
					started: '',
					steps: '',
					cost: 'none recorded',
					time: '0 ms',
					actor: '\ud83d\ude00a/b?c=d&e#f',
					agent: null,
					project: '7',
					error: '7'
				}
			],
			[
				{
					id: '%41',
					kind: 1,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: 2.5,
					agent: 1,
					project: 'word',
					error: 0,
					input_tokens: 0,
					output_tokens: {},
					duration_ms: null,
					cost_usd: { a: 1 },
					currency: 'USD'
				},
				{
					title: '2.5',
					status: '',
					tone: 'bad',
					kind: '1',
					level: false,
					id: '%41',
					started: '2026-12-14 10:00:00',
					steps: '',
					time: 'None ms',
					actor: null,
					agent: '1',
					project: 'word',
					doc: null,
					error: null
				}
			],
			[
				{
					id: '\ud83d\ude00',
					status: 'running',
					level: '',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: '\u0422\u0435\u0441\u0442',
					actor: null,
					agent: '\ud83d\ude00word',
					project: 1,
					doc_id: 7,
					error: [],
					steps: [],
					input_tokens: { a: 1 },
					output_tokens: { a: 1 },
					duration_ms: 'a & b\u00e9t\u00e9',
					cost_usd: 0.002,
					currency: 'EUR'
				},
				{
					title: '\u0422\u0435\u0441\u0442',
					status: 'running',
					tone: 'warn',
					kind: '',
					level: false,
					id: '\ud83d\ude00',
					cost: '0.002000 EUR',
					time: 'a & b\u00e9t\u00e9 ms',
					actor: null,
					agent: '\ud83d\ude00word',
					project: '1',
					doc: '7',
					error: null
				}
			],
			[
				{
					kind: 'gateway_test',
					status: '',
					level: '12',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					title: { a: 1 },
					actor: ' sp ',
					agent: 2.5,
					project: 2.5,
					doc_id: false,
					steps: 'word',
					input_tokens: 1500,
					output_tokens: '12',
					duration_ms: { a: 1 },
					cost_usd: '12',
					currency: 'USD'
				},
				{
					status: '',
					tone: 'bad',
					kind: 'Gateway test',
					level: true,
					id: '',
					started: '                   ',
					steps: 'word',
					tokens: 'in 1500 \u00b7 out 12',
					actor: ' sp ',
					agent: '2.5',
					project: '2.5',
					doc: null,
					error: null
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'agent_tool',
					status: 'problems',
					level: false,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 'short',
					title: '',
					agent: null,
					project: 2.5,
					doc_id: {},
					error: 0,
					input_tokens: 0,
					duration_ms: { a: 1 },
					cost_usd: {},
					currency: 1
				},
				{
					title: '\ud83d\ude00',
					status: 'problems',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: false,
					id: '\ud83d\ude00',
					started: '2026-12-14 10:00:00, done ',
					steps: '',
					tokens: 'in 0 \u00b7 out ',
					cost: 'none recorded',
					actor: null,
					agent: null,
					project: '2.5',
					doc: null,
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'ingest',
					status: null,
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					title: [],
					actor: { a: 1 },
					agent: false,
					doc_id: [],
					error: ['x'],
					steps: { a: 1 },
					input_tokens: '',
					output_tokens: ['x'],
					duration_ms: 0,
					currency: 'EUR'
				},
				{
					title: "x'y(z)*!",
					status: 'None',
					tone: 'bad',
					kind: 'Ingest',
					level: false,
					id: "x'y(z)*!",
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					cost: 'none recorded',
					time: '0 ms',
					agent: null,
					project: null,
					doc: null
				}
			],
			[
				{
					id: '%41',
					kind: 'reading_test',
					status: 'running',
					level: false,
					started_at: '',
					finished_at: 5,
					title: "it'sit'sa & bx'y(z)*!",
					actor: "x'y(z)*!",
					agent: false,
					project: ['x'],
					doc_id: null,
					error: [],
					steps: 1500,
					input_tokens: 120,
					output_tokens: { a: 1 },
					duration_ms: 'a/b?c=d&e#f',
					cost_usd: null,
					currency: true
				},
				{
					title: "it'sit'sa & bx'y(z)*!",
					status: 'running',
					tone: 'warn',
					kind: 'Test reading',
					level: false,
					id: '%41',
					steps: '1500',
					cost: 'none recorded',
					time: 'a/b?c=d&e#f ms',
					actor: "x'y(z)*!",
					agent: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: false,
					kind: 'zz_new',
					status: 'problems',
					level: 0,
					started_at: 5,
					finished_at: 'short',
					title: '',
					actor: ' sp word',
					agent: 0,
					project: 'a/b?c=d&e#f',
					error: '12',
					steps: {},
					input_tokens: 1500,
					output_tokens: 120,
					cost_usd: 0.002,
					currency: 'USD'
				},
				{
					title: 'False',
					status: 'problems',
					tone: 'bad',
					kind: 'zz_new',
					level: false,
					id: 'False',
					tokens: 'in 1500 \u00b7 out 120',
					cost: '0.002000 USD',
					time: ' ms',
					actor: ' sp word',
					agent: null,
					project: 'a/b?c=d&e#f',
					doc: null,
					error: '12'
				}
			],
			[
				{
					id: true,
					kind: 'search',
					status: 'running',
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '',
					title: {},
					actor: '',
					agent: ['x'],
					project: 2.5,
					error: '',
					steps: 0,
					input_tokens: false,
					output_tokens: 1,
					duration_ms: 0,
					cost_usd: 0.00015,
					currency: '\u0422\u0435\u0441\u0442 sp \u00e9t\u00e9'
				},
				{
					title: 'True',
					status: 'running',
					tone: 'warn',
					kind: 'Search',
					level: true,
					id: 'True',
					started: '2026-12-14 10:00:07',
					steps: '0',
					tokens: 'in False \u00b7 out 1',
					cost: '0.000150 \u0422\u0435\u0441\u0442 sp \u00e9t\u00e9',
					time: '0 ms',
					actor: null,
					project: '2.5',
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'ingest',
					status: {},
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '<b>x</b>',
					actor: '\u0422\u0435\u0441\u0442a & b',
					agent: 0,
					project: true,
					doc_id: ' sp ',
					error: 0,
					steps: 3,
					input_tokens: null,
					output_tokens: null,
					duration_ms: 0,
					cost_usd: true,
					currency: 'EUR'
				},
				{
					title: '<b>x</b>',
					tone: 'bad',
					kind: 'Ingest',
					level: false,
					id: 'a/b?c=d&e#f',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:02',
					steps: '3',
					tokens: 'in None \u00b7 out None',
					cost: '1.000000 EUR',
					time: '0 ms',
					actor: '\u0422\u0435\u0441\u0442a & b',
					agent: null,
					project: 'True',
					doc: ' sp ',
					error: null
				}
			],
			[
				{
					id: '12',
					kind: 'ingest',
					status: 'error',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: '',
					agent: '',
					project: '\u00e9t\u00e927\u0422\u0435\u0441\u0442',
					doc_id: null,
					error: true,
					steps: 0,
					input_tokens: false,
					output_tokens: 1500,
					duration_ms: 120,
					cost_usd: 1e22,
					currency: 'USD'
				},
				{
					title: '12',
					status: 'error',
					tone: 'bad',
					kind: 'Ingest',
					level: true,
					id: '12',
					started: '2026-12-14 10:00:00',
					steps: '0',
					tokens: 'in False \u00b7 out 1500',
					cost: '10000000000000000000000.000000 USD',
					time: '120 ms',
					actor: null,
					agent: null,
					project: '\u00e9t\u00e927\u0422\u0435\u0441\u0442',
					doc: null,
					error: 'True'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: false,
					status: 'ok',
					level: 1,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 'short',
					title: null,
					actor: null,
					agent: null,
					doc_id: '<b>x</b>',
					error: [],
					steps: 1,
					input_tokens: '',
					duration_ms: '\u00e9t\u00e9\u00e9t\u00e9 sp ',
					cost_usd: 2.5e-5,
					currency: 'EUR'
				},
				{
					title: "x'y(z)*!",
					status: 'ok',
					tone: 'good',
					kind: 'False',
					level: true,
					id: "x'y(z)*!",
					started: '2026-12-14 10:00:07, done ',
					steps: '1',
					tokens: 'in  \u00b7 out ',
					cost: '0.000025 EUR',
					time: '\u00e9t\u00e9\u00e9t\u00e9 sp  ms',
					actor: null,
					agent: null,
					project: null,
					doc: '<b>x</b>',
					error: null
				}
			],
			[
				{
					id: ['x'],
					kind: 'constructor',
					status: 1,
					level: {},
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 5,
					title: 7,
					actor: [],
					agent: {},
					project: 7,
					doc_id: ['x'],
					error: 7,
					steps: 0,
					input_tokens: 3,
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: 0.002,
					currency: 'EUR'
				},
				{
					title: '7',
					status: '1',
					tone: 'bad',
					kind: 'constructor',
					level: false,
					steps: '0',
					tokens: 'in 3 \u00b7 out 3',
					cost: '0.002000 EUR',
					time: '120 ms',
					actor: null,
					agent: null,
					project: '7',
					error: '7'
				}
			],
			[
				{
					id: '%41',
					kind: 'zz_new',
					status: [],
					level: true,
					started_at: 5,
					finished_at: null,
					title: {},
					actor: {},
					agent: 1,
					project: "it'sword",
					doc_id: '\u0422\u0435\u0441\u0442',
					error: 1,
					steps: 120,
					output_tokens: 120,
					duration_ms: null,
					cost_usd: 0.00015,
					currency: true
				},
				{
					title: '%41',
					tone: 'bad',
					kind: 'zz_new',
					level: true,
					id: '%41',
					steps: '120',
					tokens: 'in  \u00b7 out 120',
					cost: '0.000150 True',
					time: 'None ms',
					actor: null,
					agent: '1',
					project: "it'sword",
					doc: '\u0422\u0435\u0441\u0442',
					error: '1'
				}
			],
			[
				{
					id: ['x'],
					kind: 'agent_tool',
					status: [],
					level: false,
					started_at: 5,
					title: 1,
					actor: '',
					agent: '12',
					project: 7,
					doc_id: '',
					error: {},
					steps: '12',
					output_tokens: '',
					duration_ms: '12',
					cost_usd: 0,
					currency: 0
				},
				{
					title: '1',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: false,
					steps: '12',
					tokens: 'in  \u00b7 out ',
					cost: 'none recorded',
					time: '12 ms',
					actor: null,
					agent: '12',
					project: '7',
					doc: null,
					error: null
				}
			],
			[
				{
					id: true,
					kind: 0,
					status: [],
					level: true,
					started_at: '',
					finished_at: 5,
					title: ['x'],
					actor: { a: 1 },
					project: null,
					error: true,
					steps: 1500,
					input_tokens: 120,
					output_tokens: ['x'],
					duration_ms: 3,
					cost_usd: 0.002,
					currency: "x'y(z)*!\u0422\u0435\u0441\u0442"
				},
				{
					tone: 'bad',
					kind: '0',
					level: true,
					id: 'True',
					steps: '1500',
					cost: "0.002000 x'y(z)*!\u0422\u0435\u0441\u0442",
					time: '3 ms',
					agent: null,
					project: null,
					doc: null,
					error: 'True'
				}
			],
			[
				{
					id: '12',
					kind: 'job',
					status: 'error',
					started_at: '2026-12-14',
					title: 7,
					actor: '\ud83d\ude00\u00e9t\u00e9<b>x</b>',
					agent: 7,
					doc_id: true,
					error: 7,
					steps: 0,
					input_tokens: true,
					output_tokens: 120,
					duration_ms: 120,
					cost_usd: null,
					currency: 'USD'
				},
				{
					title: '7',
					status: 'error',
					tone: 'bad',
					kind: 'Job',
					level: false,
					id: '12',
					started: '2026-12-14',
					steps: '0',
					tokens: 'in True \u00b7 out 120',
					cost: 'none recorded',
					time: '120 ms',
					actor: '\ud83d\ude00\u00e9t\u00e9<b>x</b>',
					agent: '7',
					project: null,
					doc: 'True',
					error: '7'
				}
			],
			[
				{
					id: 2.5,
					kind: '',
					status: 'problems',
					started_at: 5,
					finished_at: 'short',
					title: '84\u00e9t\u00e9a/b?c=d&e#f',
					actor: "it's",
					agent: '\ud83d\ude00a & b',
					project: '12',
					doc_id: ['x'],
					error: { a: 1 },
					steps: 120,
					output_tokens: 1500,
					duration_ms: null,
					cost_usd: 0.0078125,
					currency: true
				},
				{
					title: '84\u00e9t\u00e9a/b?c=d&e#f',
					status: 'problems',
					tone: 'bad',
					kind: '',
					level: false,
					id: '2.5',
					steps: '120',
					tokens: 'in  \u00b7 out 1500',
					cost: '0.007812 True',
					time: 'None ms',
					actor: "it's",
					agent: '\ud83d\ude00a & b',
					project: '12'
				}
			],
			[
				{
					id: 0,
					status: 'running',
					level: '12',
					started_at: 5,
					finished_at: 5,
					title: {},
					actor: '12',
					agent: '12',
					project: 'a/b?c=d&e#f',
					doc_id: ' sp a/b?c=d&e#f',
					error: 7,
					input_tokens: 2.5,
					output_tokens: 120,
					duration_ms: "it's",
					cost_usd: 0.002,
					currency: 7
				},
				{
					title: '0',
					status: 'running',
					tone: 'warn',
					kind: '',
					level: true,
					id: '0',
					steps: '',
					tokens: 'in 2.5 \u00b7 out 120',
					cost: '0.002000 7',
					time: "it's ms",
					actor: '12',
					agent: '12',
					project: 'a/b?c=d&e#f',
					doc: ' sp a/b?c=d&e#f',
					error: '7'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: [],
					status: 'error',
					level: ['x'],
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '12',
					actor: 7,
					agent: 2.5,
					project: null,
					doc_id: { a: 1 },
					error: [],
					steps: 120,
					input_tokens: 120,
					duration_ms: 7,
					currency: true
				},
				{
					title: '12',
					status: 'error',
					tone: 'bad',
					level: true,
					id: '\ud83d\ude00',
					started: '                   , done 10:00:02',
					steps: '120',
					tokens: 'in 120 \u00b7 out ',
					cost: 'none recorded',
					time: '7 ms',
					actor: '7',
					agent: '2.5',
					project: null,
					error: null
				}
			],
			[
				{
					id: false,
					kind: null,
					status: 'problems',
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 'short',
					title: 0,
					actor: false,
					agent: 1,
					project: "\u0422\u0435\u0441\u044296x'y(z)*!",
					doc_id: ['x'],
					error: 'word<b>x</b>',
					steps: 1,
					input_tokens: true,
					output_tokens: 2.5,
					duration_ms: 0,
					cost_usd: 0.00015,
					currency: 'EUR'
				},
				{
					title: 'False',
					status: 'problems',
					tone: 'bad',
					kind: 'None',
					level: true,
					id: 'False',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done ',
					steps: '1',
					tokens: 'in True \u00b7 out 2.5',
					cost: '0.000150 EUR',
					time: '0 ms',
					actor: null,
					agent: '1',
					project: "\u0422\u0435\u0441\u044296x'y(z)*!",
					error: 'word<b>x</b>'
				}
			],
			[
				{
					id: null,
					kind: true,
					status: '12',
					level: "\u0422\u0435\u0441\u0442\ud83d\ude00x'y(z)*!",
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: null,
					agent: '12',
					project: { a: 1 },
					doc_id: '<b>x</b>',
					steps: [],
					input_tokens: {},
					output_tokens: 'a & b\ud83d\ude00',
					duration_ms: 120,
					currency: 1
				},
				{
					title: 'None',
					status: '12',
					tone: 'bad',
					kind: 'True',
					level: true,
					id: 'None',
					started: '2026-12-14 10:00:00, done 10:00:0\ud83d\ude00',
					cost: 'none recorded',
					time: '120 ms',
					actor: null,
					agent: '12',
					doc: '<b>x</b>',
					error: null
				}
			],
			[
				{
					id: [],
					kind: 'constructor',
					status: 0,
					level: false,
					started_at: null,
					finished_at: null,
					title: 'worda/b?c=d&e#f',
					actor: {},
					agent: {},
					project: 7,
					error: null,
					input_tokens: 0,
					duration_ms: 3,
					currency: true
				},
				{
					title: 'worda/b?c=d&e#f',
					status: '0',
					tone: 'bad',
					kind: 'constructor',
					level: false,
					started: '',
					steps: '',
					tokens: 'in 0 \u00b7 out ',
					cost: 'none recorded',
					time: '3 ms',
					actor: null,
					agent: null,
					project: '7',
					doc: null,
					error: null
				}
			],
			[
				{
					id: false,
					kind: 1,
					status: {},
					level: '',
					finished_at: 5,
					title: '12',
					actor: ['x'],
					agent: false,
					project: [],
					doc_id: 1,
					error: false,
					steps: 1,
					output_tokens: 120,
					duration_ms: 0,
					cost_usd: null,
					currency: 'EUR'
				},
				{
					title: '12',
					tone: 'bad',
					kind: '1',
					level: false,
					id: 'False',
					steps: '1',
					tokens: 'in  \u00b7 out 120',
					cost: 'none recorded',
					time: '0 ms',
					agent: null,
					project: null,
					doc: '1',
					error: null
				}
			],
			[
				{
					id: { a: 1 },
					kind: false,
					status: 1,
					level: 7,
					started_at: 5,
					finished_at: 'short',
					title: 'word\ud83d\ude00word<b>x</b>',
					agent: true,
					doc_id: '',
					error: false,
					input_tokens: 0,
					output_tokens: 2.5,
					duration_ms: 0,
					cost_usd: 0.0078125,
					currency: ['x']
				},
				{
					title: 'word\ud83d\ude00word<b>x</b>',
					status: '1',
					tone: 'bad',
					kind: 'False',
					level: true,
					steps: '',
					tokens: 'in 0 \u00b7 out 2.5',
					time: '0 ms',
					actor: null,
					agent: 'True',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: '\ud83d\ude00',
					status: 'ok',
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					title: "x'y(z)*!it's<b>x</b>\u00e9t\u00e9x'y(z)*!",
					actor: {},
					agent: "x'y(z)*!",
					project: { a: 1 },
					doc_id: false,
					error: 2.5,
					steps: {},
					input_tokens: 120,
					output_tokens: 1,
					duration_ms: 0,
					cost_usd: 2.5e-5,
					currency: 'EUR'
				},
				{
					title: "x'y(z)*!it's<b>x</b>\u00e9t\u00e9x'y(z)*!",
					status: 'ok',
					tone: 'good',
					kind: '',
					level: false,
					id: '\ud83d\ude00',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					tokens: 'in 120 \u00b7 out 1',
					cost: '0.000025 EUR',
					time: '0 ms',
					actor: null,
					agent: "x'y(z)*!",
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'ingest',
					status: 'error',
					level: true,
					finished_at: null,
					title: '\u0422\u0435\u0441\u0442',
					actor: { a: 1 },
					agent: false,
					project: 1,
					error: ' sp ',
					steps: 1500,
					input_tokens: '',
					output_tokens: 1500,
					cost_usd: 5e-5,
					currency: 'USD'
				},
				{
					title: '\u0422\u0435\u0441\u0442',
					status: 'error',
					tone: 'bad',
					kind: 'Ingest',
					level: true,
					id: 'job_1',
					started: '',
					steps: '1500',
					tokens: 'in  \u00b7 out 1500',
					cost: '0.000050 USD',
					time: ' ms',
					agent: null,
					project: '1',
					doc: null,
					error: ' sp '
				}
			],
			[
				{
					id: 2.5,
					kind: true,
					status: 'running',
					level: false,
					started_at: '',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 1,
					actor: null,
					agent: false,
					project: false,
					doc_id: 7,
					steps: "8it's",
					input_tokens: false,
					output_tokens: 120,
					duration_ms: true,
					cost_usd: 0.0078125,
					currency: 0
				},
				{
					title: '1',
					status: 'running',
					tone: 'warn',
					kind: 'True',
					level: false,
					id: '2.5',
					started: ', done 10:00:02',
					steps: "8it's",
					tokens: 'in False \u00b7 out 120',
					cost: '0.007812 USD',
					time: 'True ms',
					actor: null,
					agent: null,
					project: null,
					doc: '7',
					error: null
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'editor_assist',
					status: [],
					level: false,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 1,
					actor: [],
					agent: true,
					project: "it's",
					doc_id: 0,
					error: { a: 1 },
					steps: 120,
					input_tokens: null,
					duration_ms: {},
					cost_usd: 123.456789,
					currency: false
				},
				{
					title: '1',
					tone: 'bad',
					kind: "Editor's assistant",
					level: false,
					id: '\ud83d\ude00',
					started: '2026-12-14 10:00:00, done 10:00:0\ud83d\ude00',
					steps: '120',
					tokens: 'in None \u00b7 out ',
					cost: '123.456789 USD',
					actor: null,
					agent: 'True',
					project: "it's",
					doc: null
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'constructor',
					status: 'error',
					level: true,
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: "\u0422\u0435\u0441\u0442it's\u00e9t\u00e9",
					actor: 0,
					agent: ['x'],
					project: 1,
					doc_id: '',
					error: null,
					steps: 0,
					input_tokens: 2.5,
					output_tokens: [],
					cost_usd: 0.002,
					currency: 0
				},
				{
					title: "\u0422\u0435\u0441\u0442it's\u00e9t\u00e9",
					status: 'error',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14, done 10:00:0\ud83d\ude00',
					steps: '0',
					cost: '0.002000 USD',
					time: ' ms',
					actor: null,
					project: '1',
					doc: null,
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'ingest',
					status: 'ok',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: {},
					actor: "it's",
					agent: true,
					project: "x'y(z)*!",
					doc_id: '\ud83d\ude00 sp ',
					error: "word\u0422\u0435\u0441\u0442x'y(z)*!",
					input_tokens: 2.5,
					cost_usd: ['x'],
					currency: 'USD'
				},
				{
					title: "x'y(z)*!",
					status: 'ok',
					tone: 'good',
					kind: 'Ingest',
					level: true,
					id: "x'y(z)*!",
					started: '2026-12-14 10:00:00, done 10:00:0\ud83d\ude00',
					steps: '',
					tokens: 'in 2.5 \u00b7 out ',
					time: ' ms',
					actor: "it's",
					agent: 'True',
					project: "x'y(z)*!",
					doc: '\ud83d\ude00 sp ',
					error: "word\u0422\u0435\u0441\u0442x'y(z)*!"
				}
			],
			[
				{
					id: ['x'],
					kind: '__proto__',
					status: 1,
					level: true,
					started_at: '',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: { a: 1 },
					actor: 2.5,
					agent: true,
					project: 1,
					doc_id: '',
					error: 2.5,
					steps: '',
					input_tokens: 120,
					output_tokens: 0,
					duration_ms: 0,
					currency: 7
				},
				{
					status: '1',
					tone: 'bad',
					kind: '__proto__',
					level: true,
					started: ', done 10:00:0\ud83d\ude00',
					steps: '',
					tokens: 'in 120 \u00b7 out 0',
					cost: 'none recorded',
					time: '0 ms',
					actor: '2.5',
					agent: 'True',
					project: '1',
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'search',
					status: 'running',
					level: { a: 1 },
					started_at: '2026-12-14',
					actor: 1,
					agent: 'a/b?c=d&e#f',
					project: true,
					doc_id: 1,
					error: 7,
					steps: false,
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: '\u0422\u0435\u0441\u0442',
					cost_usd: 1e-7,
					currency: []
				},
				{
					title: 'job_1',
					status: 'running',
					tone: 'warn',
					kind: 'Search',
					level: true,
					id: 'job_1',
					started: '2026-12-14',
					steps: 'False',
					tokens: 'in 3 \u00b7 out 120',
					cost: '0.000000 USD',
					time: '\u0422\u0435\u0441\u0442 ms',
					actor: '1',
					agent: 'a/b?c=d&e#f',
					project: 'True',
					doc: '1',
					error: '7'
				}
			],
			[
				{
					id: "x'y(z)*!",
					status: 'error',
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '',
					title: '12',
					actor: true,
					doc_id: ['x'],
					error: 0,
					steps: {},
					input_tokens: 120,
					output_tokens: "it'sit's",
					duration_ms: '',
					cost_usd: 1e-7,
					currency: 1
				},
				{
					title: '12',
					status: 'error',
					tone: 'bad',
					kind: '',
					level: true,
					id: "x'y(z)*!",
					started: '2026-12-14 10:00:07',
					tokens: "in 120 \u00b7 out it'sit's",
					cost: '0.000000 1',
					time: ' ms',
					actor: 'True',
					agent: null,
					project: null,
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: 'constructor',
					status: '12',
					level: true,
					started_at: '',
					finished_at: null,
					title: false,
					actor: null,
					agent: 1,
					project: [],
					doc_id: {},
					error: true,
					steps: 2.5,
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: {},
					cost_usd: ['x'],
					currency: 'EUR'
				},
				{
					title: 'a b',
					status: '12',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					id: 'a b',
					started: '',
					steps: '2.5',
					tokens: 'in 3 \u00b7 out 120',
					actor: null,
					agent: '1',
					project: null,
					doc: null,
					error: 'True'
				}
			],
			[
				{
					kind: '',
					status: 'running',
					level: '',
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: "x'y(z)*!x'y(z)*!\u0422\u0435\u0441\u0442",
					actor: "it's",
					agent: 'a/b?c=d&e#f',
					doc_id: 7,
					error: '',
					steps: {},
					input_tokens: ['x'],
					output_tokens: null,
					duration_ms: 3,
					cost_usd: 1
				},
				{
					title: "x'y(z)*!x'y(z)*!\u0422\u0435\u0441\u0442",
					status: 'running',
					tone: 'warn',
					kind: '',
					level: false,
					id: '',
					started: '2026-12-14, done 10:00:0\ud83d\ude00',
					cost: '1.000000 USD',
					time: '3 ms',
					actor: "it's",
					agent: 'a/b?c=d&e#f',
					project: null,
					doc: '7',
					error: null
				}
			],
			[
				{
					id: 2.5,
					kind: 'reading_test',
					status: true,
					level: false,
					started_at: '',
					finished_at: 'short',
					agent: true,
					doc_id: ['x'],
					steps: 3,
					duration_ms: 2.5,
					cost_usd: 0.00015
				},
				{
					title: '2.5',
					status: 'True',
					tone: 'bad',
					kind: 'Test reading',
					level: false,
					id: '2.5',
					started: ', done ',
					steps: '3',
					tokens: 'in  \u00b7 out ',
					cost: '0.000150 USD',
					time: '2.5 ms',
					actor: null,
					agent: 'True',
					project: null,
					error: null
				}
			],
			[
				{
					id: { a: 1 },
					status: 'ok',
					level: false,
					started_at: null,
					finished_at: 5,
					title: 'a & b',
					actor: "\u00e9t\u00e982\ud83d\ude00x'y(z)*!",
					agent: true,
					project: { a: 1 },
					doc_id: { a: 1 },
					error: '6a/b?c=d&e#f',
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: false
				},
				{
					title: 'a & b',
					status: 'ok',
					tone: 'good',
					kind: '',
					level: false,
					steps: '',
					tokens: 'in 0 \u00b7 out 3',
					cost: 'none recorded',
					time: 'False ms',
					actor: "\u00e9t\u00e982\ud83d\ude00x'y(z)*!",
					agent: 'True',
					error: '6a/b?c=d&e#f'
				}
			],
			[
				{
					id: 'job_1',
					status: { a: 1 },
					level: { a: 1 },
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: '<b>x</b>',
					actor: false,
					agent: { a: 1 },
					project: true,
					doc_id: "x'y(z)*!",
					error: ' sp ',
					steps: 2.5,
					input_tokens: 1500,
					output_tokens: 120,
					duration_ms: 0,
					cost_usd: 1e-7,
					currency: 2.5
				},
				{
					title: '<b>x</b>',
					tone: 'bad',
					kind: '',
					level: true,
					id: 'job_1',
					started: '2026-12-14 10:00:00',
					steps: '2.5',
					tokens: 'in 1500 \u00b7 out 120',
					cost: '0.000000 2.5',
					time: '0 ms',
					actor: null,
					project: 'True',
					doc: "x'y(z)*!",
					error: ' sp '
				}
			],
			[
				{
					id: '\ud83d\ude00',
					status: 'problems',
					level: false,
					started_at: '2026-12-14T10:00:00Z',
					title: [],
					actor: 1,
					agent: '12',
					project: 0,
					doc_id: [],
					error: 1,
					steps: 3,
					input_tokens: 3,
					output_tokens: null,
					cost_usd: 0.0078125,
					currency: ''
				},
				{
					title: '\ud83d\ude00',
					status: 'problems',
					tone: 'bad',
					kind: '',
					level: false,
					id: '\ud83d\ude00',
					started: '2026-12-14 10:00:00',
					steps: '3',
					tokens: 'in 3 \u00b7 out None',
					cost: '0.007812 USD',
					time: ' ms',
					actor: '1',
					agent: '12',
					project: null,
					doc: null,
					error: '1'
				}
			],
			[
				{
					kind: 'entry_reading',
					status: 2.5,
					level: false,
					started_at: '',
					finished_at: null,
					title: 7,
					actor: { a: 1 },
					agent: "it's",
					project: 'a & b\u0422\u0435\u0441\u0442',
					doc_id: "x'y(z)*! sp ",
					error: 2.5,
					steps: 0,
					input_tokens: 0,
					output_tokens: 1500,
					cost_usd: 2.5e-5,
					currency: 2.5
				},
				{
					title: '7',
					status: '2.5',
					tone: 'bad',
					kind: 'Reading for entries',
					level: false,
					id: '',
					started: '',
					steps: '0',
					tokens: 'in 0 \u00b7 out 1500',
					cost: '0.000025 2.5',
					time: ' ms',
					agent: "it's",
					project: 'a & b\u0422\u0435\u0441\u0442',
					doc: "x'y(z)*! sp ",
					error: '2.5'
				}
			],
			[
				{
					id: { a: 1 },
					kind: 'reading_test',
					status: true,
					level: '12',
					started_at: 5,
					finished_at: '',
					title: ' sp  sp ',
					agent: [],
					doc_id: 0,
					error: "x'y(z)*!",
					steps: 2.5,
					input_tokens: "8it'sit's46",
					output_tokens: 120,
					duration_ms: ['x'],
					currency: 0
				},
				{
					title: ' sp  sp ',
					status: 'True',
					tone: 'bad',
					kind: 'Test reading',
					level: true,
					steps: '2.5',
					tokens: "in 8it'sit's46 \u00b7 out 120",
					cost: 'none recorded',
					actor: null,
					agent: null,
					project: null,
					doc: null,
					error: "x'y(z)*!"
				}
			],
			[
				{
					kind: 'zz_new',
					status: 2.5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 1,
					actor: 2.5,
					agent: true,
					project: ' sp  sp ',
					doc_id: 2.5,
					error: ['x'],
					steps: 1500,
					input_tokens: 3,
					output_tokens: 1500,
					duration_ms: [],
					cost_usd: 2.5e-5,
					currency: 'a & b'
				},
				{
					title: '1',
					status: '2.5',
					tone: 'bad',
					kind: 'zz_new',
					level: false,
					id: '',
					started: ', done 10:00:02',
					steps: '1500',
					tokens: 'in 3 \u00b7 out 1500',
					cost: '0.000025 a & b',
					actor: '2.5',
					agent: 'True',
					project: ' sp  sp ',
					doc: '2.5'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 7,
					status: 1,
					level: 1,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 2.5,
					actor: null,
					agent: '12',
					project: '\u00e9t\u00e9',
					doc_id: 2.5,
					error: '16 sp <b>x</b>',
					steps: 0,
					input_tokens: 120,
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: 123.456789,
					currency: 1
				},
				{
					title: '2.5',
					status: '1',
					tone: 'bad',
					kind: '7',
					level: true,
					id: 'a/b?c=d&e#f',
					started: '                   , done 10:00:0\ud83d\ude00',
					steps: '0',
					tokens: 'in 120 \u00b7 out 120',
					cost: '123.456789 1',
					time: '3 ms',
					actor: null,
					agent: '12',
					project: '\u00e9t\u00e9',
					doc: '2.5',
					error: '16 sp <b>x</b>'
				}
			],
			[
				{
					id: '%41',
					kind: true,
					status: "it's sp ",
					level: true,
					started_at: '2026-12-14',
					finished_at: 5,
					title: null,
					actor: '',
					agent: "it's",
					doc_id: "\u0422\u0435\u0441\u0442wordit's",
					steps: true,
					input_tokens: 0,
					output_tokens: true,
					duration_ms: { a: 1 },
					cost_usd: 2.5e-5,
					currency: 0
				},
				{
					title: '%41',
					status: "it's sp ",
					tone: 'bad',
					kind: 'True',
					level: true,
					id: '%41',
					steps: 'True',
					tokens: 'in 0 \u00b7 out True',
					cost: '0.000025 USD',
					actor: null,
					agent: "it's",
					project: null,
					doc: "\u0422\u0435\u0441\u0442wordit's",
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: 'editor_assist',
					status: 'running',
					level: true,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:02+00:00',
					actor: 7,
					agent: 1,
					project: 7,
					doc_id: {},
					error: null,
					steps: '<b>x</b>',
					input_tokens: null,
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: { a: 1 },
					currency: ''
				},
				{
					title: 'a b',
					status: 'running',
					tone: 'warn',
					kind: "Editor's assistant",
					level: true,
					id: 'a b',
					started: '                   , done 10:00:02',
					steps: '<b>x</b>',
					tokens: 'in None \u00b7 out 120',
					time: '3 ms',
					actor: '7',
					agent: '1',
					project: '7',
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'job_1',
					kind: 'editor_assist',
					status: 'ok',
					level: '',
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: { a: 1 },
					actor: '',
					agent: true,
					project: "x'y(z)*!",
					error: ['x'],
					steps: 1500,
					input_tokens: 3,
					output_tokens: false,
					duration_ms: 0,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					status: 'ok',
					tone: 'good',
					kind: "Editor's assistant",
					level: false,
					id: 'job_1',
					steps: '1500',
					tokens: 'in 3 \u00b7 out False',
					cost: '0.031250 USD',
					time: '0 ms',
					actor: null,
					agent: 'True',
					project: "x'y(z)*!",
					doc: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					status: 'problems',
					level: 7,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 2.5,
					agent: "it's",
					project: 0,
					doc_id: '',
					error: 2.5,
					steps: '12',
					output_tokens: false,
					duration_ms: 1,
					cost_usd: 0.0078125,
					currency: 'USD'
				},
				{
					title: '2.5',
					status: 'problems',
					tone: 'bad',
					kind: '',
					level: true,
					id: "x'y(z)*!",
					started: ', done 10:00:02',
					steps: '12',
					tokens: 'in  \u00b7 out False',
					cost: '0.007812 USD',
					time: '1 ms',
					actor: null,
					agent: "it's",
					project: null,
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'agent_tool',
					status: [],
					level: true,
					finished_at: 5,
					title: 1,
					actor: ['x'],
					agent: '12',
					project: 7,
					doc_id: {},
					error: '12',
					steps: 3,
					output_tokens: 120,
					duration_ms: { a: 1 },
					cost_usd: [],
					currency: { a: 1 }
				},
				{
					title: '1',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: true,
					id: "x'y(z)*!",
					steps: '3',
					tokens: 'in  \u00b7 out 120',
					cost: 'none recorded',
					agent: '12',
					project: '7',
					doc: null,
					error: '12'
				}
			],
			[
				{
					id: {},
					kind: 'gateway_test',
					status: 'error',
					level: 0,
					started_at: '',
					finished_at: 'short',
					title: ' sp ',
					agent: { a: 1 },
					project: 0,
					doc_id: [],
					error: '',
					steps: 3,
					output_tokens: 1500,
					duration_ms: 0,
					cost_usd: 0.0078125,
					currency: '12'
				},
				{
					title: ' sp ',
					status: 'error',
					tone: 'bad',
					kind: 'Gateway test',
					level: false,
					started: ', done ',
					steps: '3',
					tokens: 'in  \u00b7 out 1500',
					cost: '0.007812 12',
					time: '0 ms',
					actor: null,
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'job_1',
					kind: '',
					status: 1,
					level: {},
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: null,
					title: {},
					actor: "a & bx'y(z)*!",
					agent: [],
					project: '',
					doc_id: ['x'],
					error: '\u0422\u0435\u0441\u0442',
					steps: 2.5,
					input_tokens: { a: 1 },
					output_tokens: { a: 1 },
					duration_ms: 120,
					cost_usd: null,
					currency: 'EUR'
				},
				{
					title: 'job_1',
					status: '1',
					tone: 'bad',
					kind: '',
					level: false,
					id: 'job_1',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					steps: '2.5',
					cost: 'none recorded',
					time: '120 ms',
					actor: "a & bx'y(z)*!",
					agent: null,
					project: null,
					error: '\u0422\u0435\u0441\u0442'
				}
			],
			[
				{
					id: '%41',
					kind: 'zz_new',
					status: '',
					level: true,
					started_at: 5,
					finished_at: '',
					title: "\ud83d\ude00 sp 8\ud83d\ude00x'y(z)*!",
					actor: false,
					project: true,
					doc_id: 2.5,
					error: null,
					steps: false,
					input_tokens: '12',
					output_tokens: 120,
					duration_ms: 120,
					currency: []
				},
				{
					title: "\ud83d\ude00 sp 8\ud83d\ude00x'y(z)*!",
					status: '',
					tone: 'bad',
					kind: 'zz_new',
					level: true,
					id: '%41',
					steps: 'False',
					tokens: 'in 12 \u00b7 out 120',
					cost: 'none recorded',
					time: '120 ms',
					actor: null,
					agent: null,
					project: 'True',
					doc: '2.5',
					error: null
				}
			],
			[
				{
					id: 1,
					kind: 'editor_assist',
					status: {},
					level: true,
					finished_at: 5,
					title: false,
					actor: " sp it's",
					agent: 1,
					project: 'a & b',
					error: 2.5,
					steps: [],
					input_tokens: ['x'],
					output_tokens: '12',
					duration_ms: '',
					cost_usd: 2.5e-5,
					currency: 0
				},
				{
					title: '1',
					tone: 'bad',
					kind: "Editor's assistant",
					level: true,
					id: '1',
					cost: '0.000025 USD',
					time: ' ms',
					actor: " sp it's",
					agent: '1',
					project: 'a & b',
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: ' sp ',
					kind: 1,
					level: true,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: false,
					actor: '28\u00e9t\u00e9a/b?c=d&e#f',
					agent: ['x'],
					project: 1,
					doc_id: false,
					error: '12',
					steps: 7,
					input_tokens: {},
					output_tokens: 7,
					duration_ms: 0,
					cost_usd: 1e22,
					currency: ''
				},
				{
					title: ' sp ',
					status: '',
					tone: 'bad',
					kind: '1',
					level: true,
					id: ' sp ',
					started: '                   , done 10:00:02',
					steps: '7',
					cost: '10000000000000000000000.000000 USD',
					time: '0 ms',
					actor: '28\u00e9t\u00e9a/b?c=d&e#f',
					project: '1',
					doc: null,
					error: '12'
				}
			],
			[
				{
					id: '%41',
					kind: '__proto__',
					status: null,
					level: false,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 'short',
					title: { a: 1 },
					actor: 0,
					agent: 0,
					project: '',
					doc_id: 2.5,
					steps: 3,
					output_tokens: 120,
					cost_usd: 1e22,
					currency: null
				},
				{
					status: 'None',
					tone: 'bad',
					kind: '__proto__',
					level: false,
					id: '%41',
					started: '2026-12-14 10:00:07, done ',
					steps: '3',
					tokens: 'in  \u00b7 out 120',
					cost: '10000000000000000000000.000000 USD',
					time: ' ms',
					actor: null,
					agent: null,
					project: null,
					doc: '2.5',
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: ['x'],
					status: 0,
					level: 7,
					started_at: 5,
					finished_at: '',
					title: {},
					agent: ['x'],
					doc_id: true,
					error: true,
					steps: {},
					input_tokens: '',
					output_tokens: 0,
					duration_ms: 7,
					cost_usd: 'a/b?c=d&e#f'
				},
				{
					title: 'a b',
					status: '0',
					tone: 'bad',
					level: true,
					id: 'a b',
					tokens: 'in  \u00b7 out 0',
					time: '7 ms',
					actor: null,
					project: null,
					doc: 'True',
					error: 'True'
				}
			],
			[
				{
					id: 1,
					kind: 'search',
					status: 'error',
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 2.5,
					agent: "\ud83d\ude00a & bit's",
					project: [],
					doc_id: null,
					error: true,
					steps: 1500,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: false,
					cost_usd: null,
					currency: 'USD'
				},
				{
					title: '2.5',
					status: 'error',
					tone: 'bad',
					kind: 'Search',
					level: false,
					id: '1',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:02',
					steps: '1500',
					tokens: 'in 0 \u00b7 out 0',
					cost: 'none recorded',
					time: 'False ms',
					actor: null,
					agent: "\ud83d\ude00a & bit's",
					project: null,
					doc: null,
					error: 'True'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'job',
					status: 2.5,
					level: false,
					started_at: '2026-12-14T10:00:00Z',
					title: '<b>x</b>36\u00e9t\u00e9',
					actor: 2.5,
					agent: 'a & b<b>x</b>',
					project: '',
					doc_id: null,
					error: {},
					steps: 1500,
					input_tokens: [],
					duration_ms: ['x'],
					cost_usd: 0.0078125,
					currency: 'USD'
				},
				{
					title: '<b>x</b>36\u00e9t\u00e9',
					status: '2.5',
					tone: 'bad',
					kind: 'Job',
					level: false,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14 10:00:00',
					steps: '1500',
					cost: '0.007812 USD',
					actor: '2.5',
					agent: 'a & b<b>x</b>',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: '%41',
					status: "96x'y(z)*!",
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: null,
					title: 'a & b sp a/b?c=d&e#f',
					actor: '12',
					agent: 'a & b',
					project: {},
					doc_id: true,
					error: '12',
					steps: {},
					input_tokens: 0,
					output_tokens: '12',
					duration_ms: { a: 1 },
					cost_usd: 123.456789
				},
				{
					title: 'a & b sp a/b?c=d&e#f',
					status: "96x'y(z)*!",
					tone: 'bad',
					kind: '',
					level: true,
					id: '%41',
					started: '2026-12-14 10:00:07',
					tokens: 'in 0 \u00b7 out 12',
					cost: '123.456789 USD',
					actor: '12',
					agent: 'a & b',
					project: null,
					doc: 'True',
					error: '12'
				}
			],
			[
				{
					id: 7,
					kind: 'job',
					status: true,
					level: null,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: '',
					actor: '',
					agent: {},
					project: '\u00e9t\u00e9<b>x</b>',
					error: {},
					input_tokens: 120,
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: 1e-7,
					currency: true
				},
				{
					title: '7',
					status: 'True',
					tone: 'bad',
					kind: 'Job',
					level: false,
					id: '7',
					started: '2026-12-14 10:00:00',
					steps: '',
					tokens: 'in 120 \u00b7 out 1500',
					cost: '0.000000 True',
					time: '3 ms',
					actor: null,
					agent: null,
					project: '\u00e9t\u00e9<b>x</b>',
					doc: null,
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'search',
					status: '',
					level: '\u0422\u0435\u0441\u0442a & b',
					started_at: '',
					finished_at: '',
					title: 7,
					actor: ['x'],
					agent: '<b>x</b>',
					project: {},
					doc_id: { a: 1 },
					error: '\u00e9t\u00e9',
					steps: 1500,
					input_tokens: ['x'],
					output_tokens: 3,
					duration_ms: 0,
					cost_usd: 0.0078125,
					currency: true
				},
				{
					title: '7',
					status: '',
					tone: 'bad',
					kind: 'Search',
					level: true,
					id: "x'y(z)*!",
					started: '',
					steps: '1500',
					cost: '0.007812 True',
					time: '0 ms',
					agent: '<b>x</b>',
					project: null,
					error: '\u00e9t\u00e9'
				}
			],
			[
				{
					id: { a: 1 },
					kind: {},
					status: 0,
					level: '2\ud83d\ude00',
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 'short',
					title: '\u0422\u0435\u0441\u0442',
					actor: false,
					agent: false,
					project: { a: 1 },
					doc_id: 2.5,
					error: [],
					input_tokens: true,
					output_tokens: 2.5,
					duration_ms: 2.5,
					cost_usd: 1e22,
					currency: 7
				},
				{
					title: '\u0422\u0435\u0441\u0442',
					status: '0',
					tone: 'bad',
					level: true,
					started: '2026-12-14 10:00:07, done ',
					steps: '',
					tokens: 'in True \u00b7 out 2.5',
					cost: '10000000000000000000000.000000 7',
					time: '2.5 ms',
					actor: null,
					agent: null,
					doc: '2.5',
					error: null
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: '\u0422\u0435\u0441\u0442a & b',
					status: 'problems',
					level: false,
					started_at: '',
					finished_at: null,
					actor: 0,
					agent: 'a & b',
					project: 'a & b\u0422\u0435\u0441\u0442',
					doc_id: {},
					error: true,
					steps: true,
					input_tokens: true,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 2.5e-5,
					currency: 'EUR'
				},
				{
					title: '\ud83d\ude00',
					status: 'problems',
					tone: 'bad',
					kind: '\u0422\u0435\u0441\u0442a & b',
					level: false,
					id: '\ud83d\ude00',
					started: '',
					steps: 'True',
					tokens: 'in True \u00b7 out 0',
					cost: '0.000025 EUR',
					time: '0 ms',
					actor: null,
					agent: 'a & b',
					project: 'a & b\u0422\u0435\u0441\u0442',
					doc: null,
					error: 'True'
				}
			],
			[
				{
					id: 'a b',
					kind: 'editor_assist',
					status: {},
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: "wordx'y(z)*!",
					agent: '',
					project: 7,
					doc_id: {},
					error: 7,
					steps: [],
					input_tokens: [],
					output_tokens: "a & bwordit's",
					cost_usd: 2.5,
					currency: 'USD'
				},
				{
					title: "wordx'y(z)*!",
					tone: 'bad',
					kind: "Editor's assistant",
					level: true,
					id: 'a b',
					cost: '2.500000 USD',
					time: ' ms',
					actor: null,
					agent: null,
					project: '7',
					doc: null,
					error: '7'
				}
			],
			[
				{
					id: {},
					kind: ['x'],
					status: 1,
					level: { a: 1 },
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: { a: 1 },
					agent: {},
					project: 0,
					doc_id: null,
					error: true,
					steps: 0,
					input_tokens: 7,
					output_tokens: 120,
					duration_ms: null,
					currency: true
				},
				{
					status: '1',
					tone: 'bad',
					level: true,
					started: ', done 10:00:0\ud83d\ude00',
					steps: '0',
					tokens: 'in 7 \u00b7 out 120',
					cost: 'none recorded',
					time: 'None ms',
					actor: null,
					agent: null,
					project: null,
					doc: null,
					error: 'True'
				}
			],
			[
				{
					status: 'running',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					title: {},
					actor: ' sp ',
					agent: true,
					project: [],
					doc_id: false,
					error: true,
					steps: { a: 1 },
					input_tokens: 120,
					duration_ms: { a: 1 },
					currency: []
				},
				{
					title: '',
					status: 'running',
					tone: 'warn',
					kind: '',
					level: false,
					id: '',
					started: '                   ',
					tokens: 'in 120 \u00b7 out ',
					cost: 'none recorded',
					actor: ' sp ',
					agent: 'True',
					project: null,
					doc: null,
					error: 'True'
				}
			],
			[
				{
					id: '12',
					kind: true,
					status: 'ok',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: [],
					actor: 7,
					agent: '\u00e9t\u00e9',
					project: '12',
					doc_id: {},
					error: "\u0422\u0435\u0441\u0442it'sa & b",
					steps: '',
					output_tokens: { a: 1 },
					duration_ms: false,
					cost_usd: {},
					currency: 1
				},
				{
					title: '12',
					status: 'ok',
					tone: 'good',
					kind: 'True',
					level: true,
					id: '12',
					started: '2026-12-14 10:00:00, done 10:00:0\ud83d\ude00',
					steps: '',
					cost: 'none recorded',
					time: 'False ms',
					actor: '7',
					agent: '\u00e9t\u00e9',
					project: '12',
					doc: null,
					error: "\u0422\u0435\u0441\u0442it'sa & b"
				}
			],
			[
				{
					id: [],
					kind: 'constructor',
					status: true,
					level: '12',
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '12',
					actor: '\ud83d\ude00\ud83d\ude0018\u00e9t\u00e9',
					agent: true,
					project: true,
					doc_id: "it's\ud83d\ude00it's",
					error: {},
					steps: 0,
					input_tokens: {},
					output_tokens: 120,
					duration_ms: false,
					cost_usd: '',
					currency: 1
				},
				{
					title: '12',
					status: 'True',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					started: ', done 10:00:0\ud83d\ude00',
					steps: '0',
					cost: 'none recorded',
					time: 'False ms',
					actor: '\ud83d\ude00\ud83d\ude0018\u00e9t\u00e9',
					agent: 'True',
					project: 'True',
					doc: "it's\ud83d\ude00it's",
					error: null
				}
			],
			[
				{
					id: '%41',
					kind: '__proto__',
					status: 0,
					level: {},
					started_at: '2026-12-14',
					title: 1,
					actor: 7,
					project: { a: 1 },
					doc_id: { a: 1 },
					error: 1,
					steps: 1500,
					input_tokens: "\u0422\u0435\u0441\u0442it's",
					duration_ms: [],
					cost_usd: 2.5e-5,
					currency: { a: 1 }
				},
				{
					title: '1',
					status: '0',
					tone: 'bad',
					kind: '__proto__',
					level: false,
					id: '%41',
					started: '2026-12-14',
					steps: '1500',
					tokens: "in \u0422\u0435\u0441\u0442it's \u00b7 out ",
					actor: '7',
					agent: null,
					error: '1'
				}
			],
			[
				{
					id: '',
					kind: 'search',
					status: true,
					level: true,
					started_at: null,
					actor: '12',
					agent: { a: 1 },
					project: '',
					doc_id: 2.5,
					error: 'a/b?c=d&e#f',
					steps: { a: 1 },
					input_tokens: 0,
					output_tokens: '',
					duration_ms: '12',
					cost_usd: 5e-5,
					currency: { a: 1 }
				},
				{
					title: '',
					status: 'True',
					tone: 'bad',
					kind: 'Search',
					level: true,
					id: '',
					started: '',
					tokens: 'in 0 \u00b7 out ',
					time: '12 ms',
					actor: '12',
					project: null,
					doc: '2.5',
					error: 'a/b?c=d&e#f'
				}
			],
			[
				{
					kind: 0,
					status: 'error',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: null,
					title: '',
					actor: 'a/b?c=d&e#f',
					project: false,
					doc_id: 'a/b?c=d&e#f',
					error: 7,
					steps: 1500,
					input_tokens: 120,
					output_tokens: 3,
					duration_ms: 1500,
					cost_usd: []
				},
				{
					title: '',
					status: 'error',
					tone: 'bad',
					kind: '0',
					level: true,
					id: '',
					started: '2026-12-14 10:00:00',
					steps: '1500',
					tokens: 'in 120 \u00b7 out 3',
					cost: 'none recorded',
					time: '1500 ms',
					actor: 'a/b?c=d&e#f',
					agent: null,
					project: null,
					doc: 'a/b?c=d&e#f',
					error: '7'
				}
			],
			[
				{
					id: 1,
					kind: 'editor_assist',
					status: 'ok',
					level: 0,
					started_at: null,
					finished_at: 5,
					title: [],
					actor: '27<b>x</b>',
					agent: ['x'],
					project: 2.5,
					doc_id: '',
					error: 2.5,
					input_tokens: 2.5,
					output_tokens: 1,
					cost_usd: ['x'],
					currency: true
				},
				{
					title: '1',
					status: 'ok',
					tone: 'good',
					kind: "Editor's assistant",
					level: false,
					id: '1',
					steps: '',
					tokens: 'in 2.5 \u00b7 out 1',
					time: ' ms',
					actor: '27<b>x</b>',
					project: '2.5',
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: null,
					kind: 'agent_tool',
					level: 2.5,
					started_at: 5,
					finished_at: null,
					title: '',
					actor: "x'y(z)*!",
					agent: true,
					project: false,
					doc_id: 0,
					error: 2.5,
					steps: 1,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: '12',
					currency: 7
				},
				{
					title: 'None',
					status: '',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: true,
					id: 'None',
					steps: '1',
					tokens: 'in 0 \u00b7 out 0',
					cost: 'none recorded',
					time: '12 ms',
					actor: "x'y(z)*!",
					agent: 'True',
					project: null,
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'reading_test',
					status: 'error',
					level: 1,
					started_at: '',
					title: ['x'],
					actor: 2.5,
					agent: { a: 1 },
					project: null,
					doc_id: 1,
					error: '71\ud83d\ude00a/b?c=d&e#f',
					input_tokens: 120,
					output_tokens: true,
					duration_ms: 3,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					status: 'error',
					tone: 'bad',
					kind: 'Test reading',
					level: true,
					id: 'job_1',
					started: '',
					steps: '',
					tokens: 'in 120 \u00b7 out True',
					cost: '0.031250 USD',
					time: '3 ms',
					actor: '2.5',
					project: null,
					doc: '1',
					error: '71\ud83d\ude00a/b?c=d&e#f'
				}
			],
			[
				{
					id: true,
					kind: 7,
					status: '12',
					level: '',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					title: { a: 1 },
					actor: ['x'],
					doc_id: '12',
					error: 2.5,
					steps: false,
					input_tokens: 0,
					output_tokens: 2.5,
					cost_usd: 1,
					currency: 7
				},
				{
					status: '12',
					tone: 'bad',
					kind: '7',
					level: false,
					id: 'True',
					started: '                   ',
					steps: 'False',
					tokens: 'in 0 \u00b7 out 2.5',
					cost: '1.000000 7',
					time: ' ms',
					agent: null,
					project: null,
					doc: '12',
					error: '2.5'
				}
			],
			[
				{
					id: false,
					kind: 1,
					status: '12',
					level: false,
					started_at: '2026-12-14',
					finished_at: 5,
					title: true,
					actor: "x'y(z)*!",
					agent: '12',
					project: '12',
					doc_id: 0,
					error: 2.5,
					steps: 0,
					input_tokens: '12',
					output_tokens: 1,
					duration_ms: 1500,
					currency: 'EUR'
				},
				{
					title: 'True',
					status: '12',
					tone: 'bad',
					kind: '1',
					level: false,
					id: 'False',
					steps: '0',
					tokens: 'in 12 \u00b7 out 1',
					cost: 'none recorded',
					time: '1500 ms',
					actor: "x'y(z)*!",
					agent: '12',
					project: '12',
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: 7,
					kind: '__proto__',
					status: 'running',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: { a: 1 },
					actor: true,
					agent: 0,
					project: {},
					doc_id: {},
					error: [],
					steps: 120,
					input_tokens: 0,
					output_tokens: ['x'],
					duration_ms: ['x'],
					cost_usd: 1e22,
					currency: 'EUR'
				},
				{
					status: 'running',
					tone: 'warn',
					kind: '__proto__',
					level: false,
					id: '7',
					started: '2026-12-14 10:00:00, done 10:00:02',
					steps: '120',
					cost: '10000000000000000000000.000000 EUR',
					actor: 'True',
					agent: null,
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: '%41',
					kind: [],
					status: 'ok',
					level: null,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: ['x'],
					agent: '12',
					project: [],
					doc_id: { a: 1 },
					error: {},
					steps: true,
					input_tokens: 7,
					output_tokens: true,
					duration_ms: 2.5,
					cost_usd: 0.00015,
					currency: null
				},
				{
					status: 'ok',
					tone: 'good',
					level: false,
					id: '%41',
					steps: 'True',
					tokens: 'in 7 \u00b7 out True',
					cost: '0.000150 USD',
					time: '2.5 ms',
					actor: null,
					agent: '12',
					project: null,
					error: null
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: false,
					status: 7,
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: ['x'],
					actor: null,
					agent: 2.5,
					project: "x'y(z)*!",
					doc_id: true,
					error: 7,
					steps: 120,
					input_tokens: [],
					output_tokens: 1500,
					duration_ms: '',
					cost_usd: 7,
					currency: 0
				},
				{
					status: '7',
					tone: 'bad',
					kind: 'False',
					level: false,
					id: '\ud83d\ude00',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:02',
					steps: '120',
					cost: '7.000000 USD',
					time: ' ms',
					actor: null,
					agent: '2.5',
					project: "x'y(z)*!",
					doc: 'True',
					error: '7'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'gateway_test',
					status: true,
					level: 7,
					finished_at: null,
					title: '\ud83d\ude00a & b sp a/b?c=d&e#f<b>x</b>',
					actor: null,
					agent: '',
					project: " sp x'y(z)*!",
					doc_id: '\u00e9t\u00e929<b>x</b>',
					error: false,
					steps: true,
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: false,
					cost_usd: 0.00015,
					currency: false
				},
				{
					title: '\ud83d\ude00a & b sp a/b?c=d&e#f<b>x</b>',
					status: 'True',
					tone: 'bad',
					kind: 'Gateway test',
					level: true,
					id: "x'y(z)*!",
					started: '',
					steps: 'True',
					tokens: 'in 1500 \u00b7 out 0',
					cost: '0.000150 USD',
					time: 'False ms',
					actor: null,
					agent: null,
					project: " sp x'y(z)*!",
					doc: '\u00e9t\u00e929<b>x</b>',
					error: null
				}
			],
			[
				{
					id: 'job_1',
					kind: null,
					status: 'error',
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					title: [],
					actor: '',
					agent: 2.5,
					project: {},
					doc_id: ['x'],
					error: '<b>x</b>',
					steps: false,
					input_tokens: 3,
					output_tokens: 3,
					duration_ms: true,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					title: 'job_1',
					status: 'error',
					tone: 'bad',
					kind: 'None',
					level: false,
					id: 'job_1',
					started: '                   ',
					steps: 'False',
					tokens: 'in 3 \u00b7 out 3',
					cost: '0.031250 USD',
					time: 'True ms',
					actor: null,
					agent: '2.5',
					project: null,
					error: '<b>x</b>'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'ingest',
					status: 'ok',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: "\ud83d\ude00a & bit's\u00e9t\u00e9",
					actor: '\u00e9t\u00e9a & b',
					agent: 2.5,
					project: null,
					doc_id: '12',
					error: [],
					steps: 120,
					input_tokens: [],
					output_tokens: 1500,
					duration_ms: 0,
					cost_usd: 0,
					currency: 'EUR'
				},
				{
					title: "\ud83d\ude00a & bit's\u00e9t\u00e9",
					status: 'ok',
					tone: 'good',
					kind: 'Ingest',
					level: false,
					id: "x'y(z)*!",
					started: ', done 10:00:02',
					steps: '120',
					cost: 'none recorded',
					time: '0 ms',
					actor: '\u00e9t\u00e9a & b',
					agent: '2.5',
					project: null,
					doc: '12',
					error: null
				}
			],
			[
				{
					id: 2.5,
					kind: null,
					status: 'running',
					level: null,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: "it'sit'sa & b",
					actor: 0,
					agent: 7,
					project: 0,
					doc_id: '',
					error: 2.5,
					steps: { a: 1 },
					input_tokens: false,
					output_tokens: 7,
					duration_ms: 0,
					cost_usd: 2.5e-5,
					currency: 0
				},
				{
					title: "it'sit'sa & b",
					status: 'running',
					tone: 'warn',
					kind: 'None',
					level: false,
					id: '2.5',
					started: '2026-12-14 10:00:07, done 10:00:02',
					tokens: 'in False \u00b7 out 7',
					cost: '0.000025 USD',
					time: '0 ms',
					actor: null,
					agent: '7',
					project: null,
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'ingest',
					level: false,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '',
					title: 1,
					actor: { a: 1 },
					agent: false,
					project: {},
					doc_id: '95',
					steps: true,
					input_tokens: 120,
					output_tokens: '12',
					duration_ms: '',
					currency: null
				},
				{
					title: '1',
					status: '',
					tone: 'bad',
					kind: 'Ingest',
					level: false,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14 10:00:07',
					steps: 'True',
					tokens: 'in 120 \u00b7 out 12',
					cost: 'none recorded',
					time: ' ms',
					agent: null,
					project: null,
					doc: '95',
					error: null
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					status: [],
					level: false,
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '',
					actor: ['x'],
					agent: false,
					project: {},
					error: { a: 1 },
					steps: 3,
					input_tokens: 3,
					output_tokens: null,
					duration_ms: '12',
					cost_usd: false,
					currency: 1
				},
				{
					title: 'a/b?c=d&e#f',
					tone: 'bad',
					kind: '',
					level: false,
					id: 'a/b?c=d&e#f',
					started: ', done 10:00:0\ud83d\ude00',
					steps: '3',
					tokens: 'in 3 \u00b7 out None',
					cost: 'none recorded',
					time: '12 ms',
					agent: null,
					project: null,
					doc: null
				}
			],
			[
				{
					id: 'a b',
					status: 1,
					level: false,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: "a & b\ud83d\ude00a/b?c=d&e#f\ud83d\ude00\u00e9t\u00e9it's",
					actor: 1,
					agent: true,
					project: {},
					doc_id: false,
					error: { a: 1 },
					steps: 3,
					input_tokens: 1,
					output_tokens: 120,
					duration_ms: 1500,
					cost_usd: 0.002,
					currency: 'USD'
				},
				{
					title: "a & b\ud83d\ude00a/b?c=d&e#f\ud83d\ude00\u00e9t\u00e9it's",
					status: '1',
					tone: 'bad',
					kind: '',
					level: false,
					id: 'a b',
					started: '2026-12-14 10:00:07, done 10:00:02',
					steps: '3',
					tokens: 'in 1 \u00b7 out 120',
					cost: '0.002000 USD',
					time: '1500 ms',
					actor: '1',
					agent: 'True',
					project: null,
					doc: null
				}
			],
			[
				{
					id: 'job_1',
					kind: 'agent_tool',
					status: 'running',
					level: '',
					started_at: '',
					title: ['x'],
					actor: '12',
					agent: null,
					project: "\u00e9t\u00e9it's",
					doc_id: 'a & ba & b',
					error: ['x'],
					steps: 3,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: 2.5,
					cost_usd: 123.456789,
					currency: 'EUR'
				},
				{
					status: 'running',
					tone: 'warn',
					kind: "AI agent's tool call",
					level: false,
					id: 'job_1',
					started: '',
					steps: '3',
					tokens: 'in 0 \u00b7 out 0',
					cost: '123.456789 EUR',
					time: '2.5 ms',
					actor: '12',
					agent: null,
					project: "\u00e9t\u00e9it's",
					doc: 'a & ba & b'
				}
			],
			[
				{
					kind: {},
					status: 'running',
					level: '',
					started_at: '2026-12-14',
					finished_at: '',
					title: '\u0422\u0435\u0441\u0442a & b',
					agent: {},
					project: true,
					doc_id: { a: 1 },
					error: 2.5,
					input_tokens: {},
					output_tokens: null,
					cost_usd: 123.456789,
					currency: { a: 1 }
				},
				{
					title: '\u0422\u0435\u0441\u0442a & b',
					status: 'running',
					tone: 'warn',
					level: false,
					id: '',
					started: '2026-12-14',
					steps: '',
					time: ' ms',
					actor: null,
					agent: null,
					project: 'True',
					error: '2.5'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'editor_assist',
					status: [],
					level: ['x'],
					started_at: '',
					finished_at: 5,
					title: '',
					actor: 0,
					agent: null,
					project: 0,
					doc_id: false,
					error: 2.5,
					input_tokens: 120,
					duration_ms: {},
					cost_usd: 0
				},
				{
					title: '\ud83d\ude00',
					tone: 'bad',
					kind: "Editor's assistant",
					level: true,
					id: '\ud83d\ude00',
					steps: '',
					tokens: 'in 120 \u00b7 out ',
					cost: 'none recorded',
					actor: null,
					agent: null,
					project: null,
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: '12',
					kind: 'constructor',
					status: { a: 1 },
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 5,
					title: [],
					actor: [],
					agent: false,
					project: "x'y(z)*!",
					doc_id: [],
					error: 'word',
					steps: '12',
					input_tokens: 120,
					duration_ms: 120,
					cost_usd: [],
					currency: { a: 1 }
				},
				{
					title: '12',
					tone: 'bad',
					kind: 'constructor',
					level: false,
					id: '12',
					steps: '12',
					tokens: 'in 120 \u00b7 out ',
					cost: 'none recorded',
					time: '120 ms',
					actor: null,
					agent: null,
					project: "x'y(z)*!",
					doc: null,
					error: 'word'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					status: ['x'],
					level: true,
					started_at: '2026-12-14',
					finished_at: null,
					title: '12',
					actor: true,
					agent: {},
					project: true,
					doc_id: { a: 1 },
					error: { a: 1 },
					steps: 1500,
					output_tokens: '12',
					duration_ms: '',
					cost_usd: '12'
				},
				{
					title: '12',
					tone: 'bad',
					kind: '',
					level: true,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14',
					steps: '1500',
					tokens: 'in  \u00b7 out 12',
					time: ' ms',
					actor: 'True',
					agent: null,
					project: 'True'
				}
			],
			[
				{
					id: '%41',
					kind: 'job',
					status: {},
					level: { a: 1 },
					started_at: '',
					finished_at: '',
					title: 7,
					actor: 2.5,
					agent: 1,
					project: '12',
					doc_id: "x'y(z)*!",
					error: '12',
					steps: [],
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: '12',
					cost_usd: 123.456789,
					currency: 'EUR'
				},
				{
					title: '7',
					tone: 'bad',
					kind: 'Job',
					level: true,
					id: '%41',
					started: '',
					tokens: 'in 0 \u00b7 out 0',
					cost: '123.456789 EUR',
					time: '12 ms',
					actor: '2.5',
					agent: '1',
					project: '12',
					doc: "x'y(z)*!",
					error: '12'
				}
			],
			[
				{
					id: ['x'],
					kind: 'search',
					status: 'problems',
					level: '',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					title: 7,
					actor: 0,
					agent: 1,
					project: 0,
					doc_id: 1,
					error: '12',
					steps: 0,
					input_tokens: false,
					output_tokens: 120,
					duration_ms: '',
					cost_usd: 0.0078125,
					currency: null
				},
				{
					title: '7',
					status: 'problems',
					tone: 'bad',
					kind: 'Search',
					level: false,
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					steps: '0',
					tokens: 'in False \u00b7 out 120',
					cost: '0.007812 USD',
					time: ' ms',
					actor: null,
					agent: '1',
					project: null,
					doc: '1',
					error: '12'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: [],
					status: { a: 1 },
					level: false,
					started_at: '',
					finished_at: 5,
					actor: '',
					doc_id: [],
					error: '12',
					steps: 1500,
					input_tokens: null,
					output_tokens: 1500,
					duration_ms: 0,
					cost_usd: '',
					currency: '52'
				},
				{
					title: 'a/b?c=d&e#f',
					tone: 'bad',
					level: false,
					id: 'a/b?c=d&e#f',
					steps: '1500',
					tokens: 'in None \u00b7 out 1500',
					cost: 'none recorded',
					time: '0 ms',
					actor: null,
					agent: null,
					project: null,
					doc: null,
					error: '12'
				}
			],
			[
				{
					id: 2.5,
					kind: 'agent_tool',
					status: 'error',
					level: true,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: ['x'],
					actor: 0,
					agent: [],
					project: '',
					doc_id: { a: 1 },
					error: { a: 1 },
					steps: '\u0422\u0435\u0441\u0442',
					input_tokens: 2.5,
					output_tokens: 3,
					cost_usd: '12',
					currency: 'USD'
				},
				{
					status: 'error',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: true,
					id: '2.5',
					started: '2026-12-14, done ',
					steps: '\u0422\u0435\u0441\u0442',
					tokens: 'in 2.5 \u00b7 out 3',
					time: ' ms',
					actor: null,
					agent: null,
					project: null
				}
			],
			[
				{
					id: 1,
					kind: 'zz_new',
					status: '12',
					level: { a: 1 },
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					actor: "wordit's",
					agent: ['x'],
					project: '',
					doc_id: 1,
					error: 'a & b',
					steps: 3,
					input_tokens: [],
					output_tokens: 3,
					duration_ms: 2.5,
					cost_usd: 2.5e-5,
					currency: 7
				},
				{
					title: '1',
					status: '12',
					tone: 'bad',
					kind: 'zz_new',
					level: true,
					id: '1',
					started: '                   ',
					steps: '3',
					cost: '0.000025 7',
					time: '2.5 ms',
					actor: "wordit's",
					project: null,
					doc: '1',
					error: 'a & b'
				}
			],
			[
				{
					id: true,
					kind: 'entry_reading',
					started_at: null,
					finished_at: 5,
					title: ' sp \ud83d\ude00',
					actor: 0,
					agent: null,
					project: '10',
					error: { a: 1 },
					steps: 0,
					input_tokens: 2.5,
					output_tokens: 0,
					duration_ms: 1500,
					cost_usd: '',
					currency: 'a/b?c=d&e#f'
				},
				{
					title: ' sp \ud83d\ude00',
					status: '',
					tone: 'bad',
					kind: 'Reading for entries',
					level: false,
					id: 'True',
					steps: '0',
					tokens: 'in 2.5 \u00b7 out 0',
					cost: 'none recorded',
					time: '1500 ms',
					actor: null,
					agent: null,
					project: '10',
					doc: null
				}
			],
			[
				{
					id: 'job_1',
					kind: 'constructor',
					status: 7,
					level: 7,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: ['x'],
					actor: 'word',
					agent: 'a & b\ud83d\ude0090',
					project: '12',
					doc_id: 1,
					error: [],
					steps: [],
					input_tokens: 3,
					output_tokens: true,
					duration_ms: 120,
					cost_usd: 123.456789,
					currency: '12'
				},
				{
					status: '7',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					id: 'job_1',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:02',
					tokens: 'in 3 \u00b7 out True',
					cost: '123.456789 12',
					time: '120 ms',
					actor: 'word',
					agent: 'a & b\ud83d\ude0090',
					project: '12',
					doc: '1',
					error: null
				}
			],
			[
				{
					status: 'running',
					level: false,
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 1,
					actor: [],
					agent: 2.5,
					doc_id: '',
					steps: 120,
					input_tokens: 120,
					output_tokens: ['x'],
					cost_usd: 0.0078125,
					currency: null
				},
				{
					title: '1',
					status: 'running',
					tone: 'warn',
					kind: '',
					level: false,
					id: '',
					steps: '120',
					cost: '0.007812 USD',
					time: ' ms',
					actor: null,
					agent: '2.5',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: null,
					kind: 0,
					status: true,
					level: 1,
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '\u00e9t\u00e9',
					actor: 0,
					agent: 1,
					project: ['x'],
					doc_id: 7,
					error: 2.5,
					input_tokens: 3,
					output_tokens: 1,
					duration_ms: 1500,
					cost_usd: 1e-7
				},
				{
					title: '\u00e9t\u00e9',
					status: 'True',
					tone: 'bad',
					kind: '0',
					level: true,
					id: 'None',
					steps: '',
					tokens: 'in 3 \u00b7 out 1',
					cost: '0.000000 USD',
					time: '1500 ms',
					actor: null,
					agent: '1',
					doc: '7',
					error: '2.5'
				}
			],
			[
				{
					id: false,
					kind: 'entry_reading',
					status: {},
					level: ['x'],
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: ['x'],
					actor: true,
					agent: '12',
					project: null,
					doc_id: 0,
					error: '',
					input_tokens: 7,
					output_tokens: 3,
					duration_ms: '12',
					cost_usd: 0.00015,
					currency: 2.5
				},
				{
					tone: 'bad',
					kind: 'Reading for entries',
					level: true,
					id: 'False',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:0\ud83d\ude00',
					steps: '',
					tokens: 'in 7 \u00b7 out 3',
					cost: '0.000150 2.5',
					time: '12 ms',
					actor: 'True',
					agent: '12',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: 'job',
					status: ['x'],
					started_at: '',
					finished_at: '',
					actor: 0,
					agent: 0,
					project: true,
					doc_id: "it's",
					error: 2.5,
					steps: 3,
					input_tokens: 3,
					output_tokens: true,
					duration_ms: 3,
					cost_usd: 0.00015,
					currency: []
				},
				{
					title: 'a b',
					tone: 'bad',
					kind: 'Job',
					level: false,
					id: 'a b',
					started: '',
					steps: '3',
					tokens: 'in 3 \u00b7 out True',
					cost: '0.000150 USD',
					time: '3 ms',
					actor: null,
					agent: null,
					project: 'True',
					doc: "it's",
					error: '2.5'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'search',
					status: 'error',
					level: ['x'],
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 2.5,
					actor: true,
					agent: { a: 1 },
					project: [],
					doc_id: null,
					error: null,
					steps: 7,
					input_tokens: 0,
					output_tokens: 1500,
					duration_ms: 1500,
					cost_usd: 0.002,
					currency: { a: 1 }
				},
				{
					title: '2.5',
					status: 'error',
					tone: 'bad',
					kind: 'Search',
					level: true,
					id: "x'y(z)*!",
					started: ', done 10:00:0\ud83d\ude00',
					steps: '7',
					tokens: 'in 0 \u00b7 out 1500',
					time: '1500 ms',
					actor: 'True',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: {},
					kind: 'agent_tool',
					status: 'running',
					level: false,
					started_at: null,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 2.5,
					actor: ['x'],
					agent: { a: 1 },
					project: 2.5,
					doc_id: [],
					error: "a & bit's",
					steps: 3,
					input_tokens: 120,
					output_tokens: '12',
					duration_ms: 1500,
					cost_usd: 1e22,
					currency: false
				},
				{
					title: '2.5',
					status: 'running',
					tone: 'warn',
					kind: "AI agent's tool call",
					level: false,
					started: ', done 10:00:02',
					steps: '3',
					tokens: 'in 120 \u00b7 out 12',
					cost: '10000000000000000000000.000000 USD',
					time: '1500 ms',
					project: '2.5',
					doc: null,
					error: "a & bit's"
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'constructor',
					status: 'problems',
					level: 0,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: null,
					title: { a: 1 },
					actor: { a: 1 },
					agent: { a: 1 },
					project: {},
					doc_id: 1,
					error: false,
					steps: 1500,
					output_tokens: 1,
					duration_ms: 3,
					cost_usd: 0,
					currency: '13 sp '
				},
				{
					status: 'problems',
					tone: 'bad',
					kind: 'constructor',
					level: false,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14 10:00:00',
					steps: '1500',
					tokens: 'in  \u00b7 out 1',
					cost: 'none recorded',
					time: '3 ms',
					project: null,
					doc: '1',
					error: null
				}
			],
			[
				{
					kind: 'search',
					status: false,
					level: false,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: { a: 1 },
					actor: ' sp ',
					agent: false,
					doc_id: 2.5,
					error: "\ud83d\ude00x'y(z)*!",
					steps: null,
					input_tokens: true,
					output_tokens: 2.5,
					cost_usd: [],
					currency: 'EUR'
				},
				{
					status: 'False',
					tone: 'bad',
					kind: 'Search',
					level: false,
					id: '',
					started: '2026-12-14 10:00:00',
					steps: 'None',
					tokens: 'in True \u00b7 out 2.5',
					cost: 'none recorded',
					time: ' ms',
					actor: ' sp ',
					agent: null,
					project: null,
					doc: '2.5',
					error: "\ud83d\ude00x'y(z)*!"
				}
			],
			[
				{
					id: '%41',
					status: 7,
					level: { a: 1 },
					started_at: 5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: [],
					actor: '',
					agent: '',
					project: null,
					doc_id: false,
					error: null,
					steps: 120,
					input_tokens: 0,
					output_tokens: '',
					duration_ms: ['x'],
					cost_usd: 1e-7
				},
				{
					title: '%41',
					status: '7',
					tone: 'bad',
					kind: '',
					level: true,
					id: '%41',
					steps: '120',
					tokens: 'in 0 \u00b7 out ',
					cost: '0.000000 USD',
					actor: null,
					agent: null,
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 2.5,
					status: 'error',
					level: {},
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 5,
					actor: '',
					agent: '',
					doc_id: 2.5,
					error: null,
					steps: null,
					input_tokens: 1500,
					output_tokens: 3,
					duration_ms: 1,
					cost_usd: 123.456789,
					currency: 0
				},
				{
					title: "x'y(z)*!",
					status: 'error',
					tone: 'bad',
					kind: '2.5',
					level: false,
					id: "x'y(z)*!",
					steps: 'None',
					tokens: 'in 1500 \u00b7 out 3',
					cost: '123.456789 USD',
					time: '1 ms',
					actor: null,
					agent: null,
					project: null,
					doc: '2.5',
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'zz_new',
					status: false,
					level: '',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '23 sp ',
					actor: '12',
					agent: '<b>x</b>word',
					project: '12',
					error: 7,
					steps: '12',
					input_tokens: true,
					output_tokens: 120,
					duration_ms: 7,
					cost_usd: 2.5e-5,
					currency: ''
				},
				{
					title: '23 sp ',
					status: 'False',
					tone: 'bad',
					kind: 'zz_new',
					level: false,
					id: "x'y(z)*!",
					started: ', done 10:00:0\ud83d\ude00',
					steps: '12',
					tokens: 'in True \u00b7 out 120',
					cost: '0.000025 USD',
					time: '7 ms',
					actor: '12',
					agent: '<b>x</b>word',
					project: '12',
					doc: null,
					error: '7'
				}
			],
			[
				{
					id: false,
					kind: 'zz_new',
					status: null,
					level: false,
					started_at: null,
					finished_at: 'short',
					title: false,
					actor: null,
					agent: 1,
					project: true,
					doc_id: 0,
					error: 2.5,
					steps: 0,
					input_tokens: 3,
					output_tokens: true,
					duration_ms: '12',
					cost_usd: 0.0078125,
					currency: []
				},
				{
					title: 'False',
					status: 'None',
					tone: 'bad',
					kind: 'zz_new',
					level: false,
					id: 'False',
					started: ', done ',
					steps: '0',
					tokens: 'in 3 \u00b7 out True',
					cost: '0.007812 USD',
					time: '12 ms',
					actor: null,
					agent: '1',
					project: 'True',
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: 'a b',
					kind: 'ingest',
					status: ['x'],
					level: false,
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: [],
					actor: '',
					agent: true,
					project: 0,
					doc_id: {},
					error: '\ud83d\ude00\ud83d\ude00<b>x</b>',
					steps: true,
					input_tokens: 7,
					output_tokens: 1500,
					duration_ms: 3,
					cost_usd: 0.03125,
					currency: false
				},
				{
					title: 'a b',
					tone: 'bad',
					kind: 'Ingest',
					level: false,
					id: 'a b',
					started: ', done 10:00:0\ud83d\ude00',
					steps: 'True',
					tokens: 'in 7 \u00b7 out 1500',
					cost: '0.031250 USD',
					time: '3 ms',
					actor: null,
					agent: 'True',
					project: null,
					doc: null,
					error: '\ud83d\ude00\ud83d\ude00<b>x</b>'
				}
			],
			[
				{
					id: 2.5,
					status: {},
					level: [],
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: null,
					actor: 7,
					agent: ['x'],
					project: 'a & b',
					doc_id: ['x'],
					error: 2.5,
					steps: '',
					input_tokens: 3,
					output_tokens: null,
					duration_ms: '',
					cost_usd: 1e22,
					currency: 'USD'
				},
				{
					title: '2.5',
					tone: 'bad',
					kind: '',
					level: false,
					id: '2.5',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:02',
					steps: '',
					tokens: 'in 3 \u00b7 out None',
					cost: '10000000000000000000000.000000 USD',
					time: ' ms',
					actor: '7',
					project: 'a & b',
					error: '2.5'
				}
			],
			[
				{
					id: '%41',
					status: ['x'],
					level: false,
					started_at: '2026-12-14',
					finished_at: 5,
					title: "\ud83d\ude00x'y(z)*!33\ud83d\ude00a/b?c=d&e#f",
					actor: 1,
					agent: null,
					project: {},
					doc_id: "it's\ud83d\ude00a/b?c=d&e#f",
					error: 7,
					steps: '',
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: "it's",
					cost_usd: 2.5e-5,
					currency: 'USD'
				},
				{
					title: "\ud83d\ude00x'y(z)*!33\ud83d\ude00a/b?c=d&e#f",
					tone: 'bad',
					kind: '',
					level: false,
					id: '%41',
					steps: '',
					tokens: 'in 1500 \u00b7 out 0',
					cost: '0.000025 USD',
					time: "it's ms",
					actor: '1',
					agent: null,
					project: null,
					doc: "it's\ud83d\ude00a/b?c=d&e#f",
					error: '7'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'constructor',
					status: 1,
					level: false,
					finished_at: null,
					actor: [],
					agent: 'a/b?c=d&e#f',
					project: 2.5,
					doc_id: '12',
					error: {},
					steps: 1500,
					input_tokens: null,
					output_tokens: [],
					duration_ms: {},
					cost_usd: 1e22,
					currency: 'USD'
				},
				{
					title: 'job_1',
					status: '1',
					tone: 'bad',
					kind: 'constructor',
					level: false,
					id: 'job_1',
					started: '',
					steps: '1500',
					cost: '10000000000000000000000.000000 USD',
					actor: null,
					agent: 'a/b?c=d&e#f',
					project: '2.5',
					doc: '12',
					error: null
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'zz_new',
					status: false,
					level: { a: 1 },
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: 7,
					project: 2.5,
					doc_id: false,
					error: 2.5,
					steps: 1500,
					input_tokens: true,
					output_tokens: 120,
					duration_ms: 2.5
				},
				{
					title: '\ud83d\ude00',
					status: 'False',
					tone: 'bad',
					kind: 'zz_new',
					level: true,
					id: '\ud83d\ude00',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:0\ud83d\ude00',
					steps: '1500',
					tokens: 'in True \u00b7 out 120',
					cost: 'none recorded',
					time: '2.5 ms',
					actor: '7',
					agent: null,
					project: '2.5',
					doc: null,
					error: '2.5'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'constructor',
					status: 'error',
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: null,
					actor: '527a & ba & b',
					agent: { a: 1 },
					project: true,
					doc_id: "it'sa/b?c=d&e#f",
					error: '',
					steps: 0,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 1e-7,
					currency: 'EUR'
				},
				{
					title: 'a/b?c=d&e#f',
					status: 'error',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					id: 'a/b?c=d&e#f',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:0\ud83d\ude00',
					steps: '0',
					tokens: 'in 0 \u00b7 out 0',
					cost: '0.000000 EUR',
					time: '0 ms',
					actor: '527a & ba & b',
					project: 'True',
					doc: "it'sa/b?c=d&e#f",
					error: null
				}
			],
			[
				{
					id: '',
					kind: 'job',
					started_at: '',
					finished_at: null,
					title: null,
					actor: 2.5,
					agent: true,
					doc_id: '',
					error: 0,
					steps: 1500,
					input_tokens: 0,
					duration_ms: 3,
					cost_usd: 1e22
				},
				{
					title: '',
					status: '',
					tone: 'bad',
					kind: 'Job',
					level: false,
					id: '',
					started: '',
					steps: '1500',
					tokens: 'in 0 \u00b7 out ',
					cost: '10000000000000000000000.000000 USD',
					time: '3 ms',
					actor: '2.5',
					agent: 'True',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: { a: 1 },
					kind: 'job',
					status: 'running',
					level: ['x'],
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: null,
					title: 0,
					actor: '12',
					agent: [],
					project: '',
					doc_id: true,
					error: false,
					input_tokens: '12',
					output_tokens: 1500,
					duration_ms: 120,
					cost_usd: 5e-5,
					currency: 'EUR'
				},
				{
					status: 'running',
					tone: 'warn',
					kind: 'Job',
					level: true,
					started: '2026-12-14 10:00:07',
					steps: '',
					tokens: 'in 12 \u00b7 out 1500',
					cost: '0.000050 EUR',
					time: '120 ms',
					actor: '12',
					agent: null,
					project: null,
					doc: 'True',
					error: null
				}
			],
			[
				{
					id: '12',
					kind: '__proto__',
					status: 1,
					level: ['x'],
					started_at: 5,
					finished_at: null,
					title: null,
					agent: 7,
					project: '',
					doc_id: {},
					error: [],
					steps: 120,
					input_tokens: 'word170',
					output_tokens: 0,
					duration_ms: 1500,
					cost_usd: 0.002,
					currency: 7
				},
				{
					title: '12',
					status: '1',
					tone: 'bad',
					kind: '__proto__',
					level: true,
					id: '12',
					steps: '120',
					tokens: 'in word170 \u00b7 out 0',
					cost: '0.002000 7',
					time: '1500 ms',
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
					kind: 'ingest',
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: null,
					title: { a: 1 },
					actor: {},
					agent: '\u00e9t\u00e9<b>x</b>',
					project: 'a/b?c=d&e#f',
					doc_id: [],
					error: null,
					steps: 2.5,
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: 3,
					cost_usd: 2.5e-5,
					currency: false
				},
				{
					status: '',
					tone: 'bad',
					kind: 'Ingest',
					level: true,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14 10:00:07',
					steps: '2.5',
					tokens: 'in 0 \u00b7 out 3',
					cost: '0.000025 USD',
					time: '3 ms',
					actor: null,
					agent: '\u00e9t\u00e9<b>x</b>',
					project: 'a/b?c=d&e#f',
					doc: null,
					error: null
				}
			],
			[
				{
					id: true,
					kind: 'zz_new',
					status: 'running',
					level: 2.5,
					finished_at: 'short',
					title: [],
					actor: true,
					agent: "it's\u00e9t\u00e9x'y(z)*!",
					project: "\u0422\u0435\u0441\u0442x'y(z)*!",
					doc_id: ['x'],
					error: ['x'],
					steps: 0,
					input_tokens: 'a & b',
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: 1e22,
					currency: ''
				},
				{
					title: 'True',
					status: 'running',
					tone: 'warn',
					kind: 'zz_new',
					level: true,
					id: 'True',
					started: ', done ',
					steps: '0',
					tokens: 'in a & b \u00b7 out 0',
					cost: '10000000000000000000000.000000 USD',
					time: '120 ms',
					actor: 'True',
					agent: "it's\u00e9t\u00e9x'y(z)*!",
					project: "\u0422\u0435\u0441\u0442x'y(z)*!"
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'editor_assist',
					status: null,
					level: '',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					title: 1,
					actor: 0,
					project: '',
					doc_id: true,
					error: "\ud83d\ude00it'sword",
					steps: 1,
					input_tokens: null,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: 0.00015,
					currency: false
				},
				{
					title: '1',
					status: 'None',
					tone: 'bad',
					kind: "Editor's assistant",
					level: false,
					id: '\ud83d\ude00',
					started: '                   ',
					steps: '1',
					tokens: 'in None \u00b7 out 0',
					cost: '0.000150 USD',
					time: '3 ms',
					actor: null,
					agent: null,
					project: null,
					doc: 'True',
					error: "\ud83d\ude00it'sword"
				}
			],
			[
				{
					id: 0,
					kind: 'agent_tool',
					status: 'problems',
					level: [],
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: ['x'],
					actor: 'a/b?c=d&e#f',
					project: { a: 1 },
					doc_id: 'word',
					error: 2.5,
					steps: ['x'],
					input_tokens: 1500,
					output_tokens: 7,
					duration_ms: 3,
					cost_usd: '',
					currency: 'USD'
				},
				{
					status: 'problems',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: false,
					id: '0',
					started: '2026-12-14, done 10:00:0\ud83d\ude00',
					tokens: 'in 1500 \u00b7 out 7',
					cost: 'none recorded',
					time: '3 ms',
					actor: 'a/b?c=d&e#f',
					agent: null,
					doc: 'word',
					error: '2.5'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'entry_reading',
					status: 'error',
					level: { a: 1 },
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 'short',
					title: '',
					actor: '12',
					agent: ['x'],
					project: true,
					doc_id: 'a & bword',
					error: null,
					steps: 3,
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 0.0078125,
					currency: 'USD'
				},
				{
					title: 'a/b?c=d&e#f',
					status: 'error',
					tone: 'bad',
					kind: 'Reading for entries',
					level: true,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14 10:00:07, done ',
					steps: '3',
					tokens: 'in 1500 \u00b7 out 0',
					cost: '0.007812 USD',
					time: '0 ms',
					actor: '12',
					project: 'True',
					doc: 'a & bword',
					error: null
				}
			],
			[
				{
					kind: 'gateway_test',
					status: 'running',
					level: null,
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '\u00e9t\u00e9<b>x</b>',
					agent: { a: 1 },
					project: 0,
					doc_id: 'a & b',
					error: 1,
					steps: false,
					input_tokens: 120,
					output_tokens: 1500,
					duration_ms: [],
					cost_usd: 0.0078125,
					currency: 'USD'
				},
				{
					title: '\u00e9t\u00e9<b>x</b>',
					status: 'running',
					tone: 'warn',
					kind: 'Gateway test',
					level: false,
					id: '',
					started: '2026-12-14, done 10:00:02',
					steps: 'False',
					tokens: 'in 120 \u00b7 out 1500',
					cost: '0.007812 USD',
					actor: null,
					project: null,
					doc: 'a & b',
					error: '1'
				}
			],
			[
				{
					id: '%41',
					kind: '',
					status: 0,
					level: {},
					finished_at: 5,
					title: 1,
					actor: "x'y(z)*!",
					agent: ['x'],
					project: true,
					doc_id: "x'y(z)*!",
					error: ['x'],
					steps: false,
					input_tokens: 0,
					output_tokens: '12',
					duration_ms: null,
					cost_usd: 0.03125,
					currency: '<b>x</b>'
				},
				{
					title: '1',
					status: '0',
					tone: 'bad',
					kind: '',
					level: false,
					id: '%41',
					steps: 'False',
					tokens: 'in 0 \u00b7 out 12',
					cost: '0.031250 <b>x</b>',
					time: 'None ms',
					actor: "x'y(z)*!",
					project: 'True',
					doc: "x'y(z)*!"
				}
			],
			[
				{
					id: 'a b',
					kind: 'job',
					level: [],
					finished_at: null,
					title: '',
					actor: true,
					agent: false,
					project: '<b>x</b>',
					error: {},
					steps: false,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: false,
					cost_usd: 123.456789,
					currency: 1
				},
				{
					title: 'a b',
					status: '',
					tone: 'bad',
					kind: 'Job',
					level: false,
					id: 'a b',
					started: '',
					steps: 'False',
					tokens: 'in 0 \u00b7 out 120',
					cost: '123.456789 1',
					time: 'False ms',
					actor: 'True',
					agent: null,
					project: '<b>x</b>',
					doc: null,
					error: null
				}
			],
			[
				{
					id: '%41',
					kind: { a: 1 },
					status: 1,
					level: false,
					started_at: '',
					finished_at: null,
					title: 0,
					actor: [],
					agent: 1,
					project: "it's",
					doc_id: true,
					steps: null,
					input_tokens: 3,
					duration_ms: 1500,
					currency: 'EUR'
				},
				{
					title: '%41',
					status: '1',
					tone: 'bad',
					level: false,
					id: '%41',
					started: '',
					steps: 'None',
					tokens: 'in 3 \u00b7 out ',
					cost: 'none recorded',
					time: '1500 ms',
					actor: null,
					agent: '1',
					project: "it's",
					doc: 'True',
					error: null
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 1,
					status: 'ok',
					level: null,
					started_at: 5,
					finished_at: null,
					title: 'a & b\u00e9t\u00e9<b>x</b>a & b',
					actor: '',
					agent: { a: 1 },
					project: '12',
					doc_id: 'a/b?c=d&e#f',
					steps: ['x'],
					input_tokens: 120,
					output_tokens: ['x'],
					duration_ms: 7,
					cost_usd: 2.5e-5,
					currency: ['x']
				},
				{
					title: 'a & b\u00e9t\u00e9<b>x</b>a & b',
					status: 'ok',
					tone: 'good',
					kind: '1',
					level: false,
					id: 'a/b?c=d&e#f',
					time: '7 ms',
					actor: null,
					project: '12',
					doc: 'a/b?c=d&e#f',
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: true,
					status: 'ok',
					level: '',
					started_at: 5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: '12',
					actor: 7,
					project: [],
					error: '\u0422\u0435\u0441\u0442',
					steps: 3,
					output_tokens: 120,
					duration_ms: 120
				},
				{
					title: '12',
					status: 'ok',
					tone: 'good',
					kind: 'True',
					level: false,
					id: "x'y(z)*!",
					steps: '3',
					tokens: 'in  \u00b7 out 120',
					cost: 'none recorded',
					time: '120 ms',
					actor: '7',
					agent: null,
					project: null,
					doc: null,
					error: '\u0422\u0435\u0441\u0442'
				}
			],
			[
				{
					id: 1,
					kind: '12',
					status: 'ok',
					level: true,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: { a: 1 },
					agent: 1,
					project: 7,
					doc_id: '',
					error: {},
					steps: 3,
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: {},
					cost_usd: null,
					currency: 'USD'
				},
				{
					status: 'ok',
					tone: 'good',
					kind: '12',
					level: true,
					id: '1',
					started: '2026-12-14 10:00:00, done 10:00:02',
					steps: '3',
					tokens: 'in 1500 \u00b7 out 0',
					cost: 'none recorded',
					actor: null,
					agent: '1',
					project: '7',
					doc: null,
					error: null
				}
			],
			[
				{
					id: '',
					kind: [],
					status: ['x'],
					level: false,
					started_at: '2026-12-14',
					finished_at: null,
					title: 7,
					agent: true,
					project: [],
					doc_id: 'a/b?c=d&e#f',
					error: "it's",
					steps: 1,
					input_tokens: 3,
					output_tokens: {},
					duration_ms: 1500,
					cost_usd: {},
					currency: 'EUR'
				},
				{
					title: '7',
					tone: 'bad',
					level: false,
					id: '',
					started: '2026-12-14',
					steps: '1',
					cost: 'none recorded',
					time: '1500 ms',
					actor: null,
					agent: 'True',
					project: null,
					doc: 'a/b?c=d&e#f',
					error: "it's"
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'zz_new',
					status: { a: 1 },
					level: '',
					started_at: 5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 0,
					actor: '12',
					agent: ['x'],
					project: 1,
					doc_id: [],
					error: true,
					steps: 3,
					input_tokens: 0,
					output_tokens: 7,
					duration_ms: 0,
					cost_usd: 2.5e-5
				},
				{
					title: "x'y(z)*!",
					tone: 'bad',
					kind: 'zz_new',
					level: false,
					id: "x'y(z)*!",
					steps: '3',
					tokens: 'in 0 \u00b7 out 7',
					cost: '0.000025 USD',
					time: '0 ms',
					actor: '12',
					project: '1',
					doc: null,
					error: 'True'
				}
			],
			[
				{
					id: {},
					kind: 1,
					status: 7,
					level: true,
					started_at: 5,
					finished_at: '2026-12-14T10:00:02+00:00',
					title: false,
					actor: ' sp wordword',
					agent: 2.5,
					project: ' sp a & b',
					doc_id: '12',
					error: { a: 1 },
					steps: {},
					output_tokens: false,
					duration_ms: true,
					cost_usd: true,
					currency: null
				},
				{
					status: '7',
					tone: 'bad',
					kind: '1',
					level: true,
					tokens: 'in  \u00b7 out False',
					cost: '1.000000 USD',
					time: 'True ms',
					actor: ' sp wordword',
					agent: '2.5',
					project: ' sp a & b',
					doc: '12'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'search',
					status: 'error',
					level: {},
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: true,
					actor: 0,
					project: "word sp \ud83d\ude00it's",
					doc_id: 7,
					error: null,
					steps: 2.5,
					input_tokens: 3,
					output_tokens: 0,
					cost_usd: 0.03125,
					currency: 'USD'
				},
				{
					title: 'True',
					status: 'error',
					tone: 'bad',
					kind: 'Search',
					level: false,
					id: 'a/b?c=d&e#f',
					steps: '2.5',
					tokens: 'in 3 \u00b7 out 0',
					cost: '0.031250 USD',
					time: ' ms',
					actor: null,
					agent: null,
					project: "word sp \ud83d\ude00it's",
					doc: '7',
					error: null
				}
			],
			[
				{
					id: 'a b',
					level: 2.5,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					title: 'word\u00e9t\u00e9\u00e9t\u00e9\u00e9t\u00e9',
					actor: {},
					agent: '12',
					project: null,
					doc_id: '',
					error: "a & bwordx'y(z)*!",
					steps: 120,
					output_tokens: ['x'],
					duration_ms: 7,
					cost_usd: [],
					currency: 'USD'
				},
				{
					title: 'word\u00e9t\u00e9\u00e9t\u00e9\u00e9t\u00e9',
					status: '',
					tone: 'bad',
					kind: '',
					level: true,
					id: 'a b',
					started: '                   ',
					steps: '120',
					cost: 'none recorded',
					time: '7 ms',
					actor: null,
					agent: '12',
					project: null,
					doc: null,
					error: "a & bwordx'y(z)*!"
				}
			],
			[
				{
					id: '\ud83d\ude00',
					kind: 'reading_test',
					status: 1,
					level: true,
					started_at: '',
					finished_at: '',
					title: false,
					actor: null,
					agent: '',
					project: ['x'],
					doc_id: 7,
					error: '\ud83d\ude00 sp ',
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 0.002,
					currency: true
				},
				{
					title: '\ud83d\ude00',
					status: '1',
					tone: 'bad',
					kind: 'Test reading',
					level: true,
					id: '\ud83d\ude00',
					started: '',
					steps: '',
					tokens: 'in 1500 \u00b7 out 0',
					cost: '0.002000 True',
					time: '0 ms',
					actor: null,
					agent: null,
					doc: '7',
					error: '\ud83d\ude00 sp '
				}
			],
			[
				{
					id: 'a b',
					kind: {},
					started_at: '',
					finished_at: null,
					actor: null,
					agent: 0,
					project: ['x'],
					doc_id: '<b>x</b>',
					error: { a: 1 },
					input_tokens: 0,
					output_tokens: [],
					duration_ms: 3,
					currency: 'USD'
				},
				{
					title: 'a b',
					status: '',
					tone: 'bad',
					level: false,
					id: 'a b',
					started: '',
					steps: '',
					cost: 'none recorded',
					time: '3 ms',
					actor: null,
					agent: null,
					doc: '<b>x</b>'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 0,
					status: true,
					level: 'a/b?c=d&e#f',
					started_at: '',
					finished_at: 'short',
					title: "x'y(z)*!a/b?c=d&e#f",
					agent: [],
					project: [],
					error: '<b>x</b>',
					steps: { a: 1 },
					input_tokens: {},
					duration_ms: 0,
					cost_usd: 1,
					currency: 7
				},
				{
					title: "x'y(z)*!a/b?c=d&e#f",
					status: 'True',
					tone: 'bad',
					kind: '0',
					level: true,
					id: 'a/b?c=d&e#f',
					started: ', done ',
					cost: '1.000000 7',
					time: '0 ms',
					actor: null,
					agent: null,
					project: null,
					doc: null,
					error: '<b>x</b>'
				}
			],
			[
				{
					id: 'a b',
					kind: 'agent_tool',
					status: false,
					level: { a: 1 },
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: "\u00e9t\u00e9wordword sp  sp x'y(z)*!",
					actor: 1,
					agent: "it's",
					doc_id: "it'sx'y(z)*!",
					error: true,
					steps: 3,
					output_tokens: '12',
					duration_ms: true,
					cost_usd: '12'
				},
				{
					title: "\u00e9t\u00e9wordword sp  sp x'y(z)*!",
					status: 'False',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: true,
					id: 'a b',
					steps: '3',
					tokens: 'in  \u00b7 out 12',
					time: 'True ms',
					actor: '1',
					agent: "it's",
					project: null,
					doc: "it'sx'y(z)*!",
					error: 'True'
				}
			],
			[
				{
					id: '',
					kind: 1,
					status: 'problems',
					level: 7,
					started_at: null,
					finished_at: '2026-12-14T10:00:02+00:00',
					actor: true,
					agent: 'word',
					project: 1,
					doc_id: 0,
					error: '',
					steps: 1500,
					input_tokens: 120,
					output_tokens: 3,
					duration_ms: '12',
					cost_usd: 1e22,
					currency: 'word<b>x</b>'
				},
				{
					title: '',
					status: 'problems',
					tone: 'bad',
					kind: '1',
					level: true,
					id: '',
					started: ', done 10:00:02',
					steps: '1500',
					tokens: 'in 120 \u00b7 out 3',
					cost: '10000000000000000000000.000000 word<b>x</b>',
					time: '12 ms',
					actor: 'True',
					agent: 'word',
					project: '1',
					doc: null,
					error: null
				}
			],
			[
				{
					id: true,
					kind: 'constructor',
					status: ['x'],
					level: true,
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: {},
					actor: null,
					agent: { a: 1 },
					project: 0,
					doc_id: 1,
					error: 2.5,
					steps: { a: 1 },
					input_tokens: 0,
					output_tokens: null,
					duration_ms: 0,
					currency: 1
				},
				{
					title: 'True',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					id: 'True',
					started: '2026-12-14, done 10:00:02',
					tokens: 'in 0 \u00b7 out None',
					cost: 'none recorded',
					time: '0 ms',
					actor: null,
					project: null,
					doc: '1',
					error: '2.5'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					status: [],
					level: 7,
					started_at: '',
					finished_at: null,
					title: '',
					actor: "x'y(z)*!<b>x</b>",
					agent: true,
					doc_id: 0,
					error: "x'y(z)*!",
					steps: '12',
					output_tokens: 3,
					duration_ms: 3,
					cost_usd: ['x'],
					currency: 'EUR'
				},
				{
					title: 'a/b?c=d&e#f',
					tone: 'bad',
					kind: '',
					level: true,
					id: 'a/b?c=d&e#f',
					started: '',
					steps: '12',
					tokens: 'in  \u00b7 out 3',
					time: '3 ms',
					actor: "x'y(z)*!<b>x</b>",
					agent: 'True',
					project: null,
					doc: null,
					error: "x'y(z)*!"
				}
			],
			[
				{
					id: 1,
					kind: 'ingest',
					status: 'ok',
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 7,
					actor: {},
					agent: false,
					project: "x'y(z)*!",
					doc_id: [],
					error: '',
					steps: 0,
					input_tokens: {},
					output_tokens: '12',
					duration_ms: 0,
					cost_usd: 0.002,
					currency: ['x']
				},
				{
					title: '7',
					status: 'ok',
					tone: 'good',
					kind: 'Ingest',
					level: false,
					id: '1',
					started: ', done 10:00:0\ud83d\ude00',
					steps: '0',
					time: '0 ms',
					actor: null,
					agent: null,
					project: "x'y(z)*!",
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'constructor',
					status: 'error',
					level: 1,
					finished_at: null,
					title: 1,
					actor: "it's",
					agent: [],
					project: { a: 1 },
					error: {},
					steps: 7,
					input_tokens: 1500,
					output_tokens: { a: 1 },
					duration_ms: 120,
					cost_usd: 0.0078125,
					currency: "a & b\u00e9t\u00e9it's"
				},
				{
					title: '1',
					status: 'error',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					id: 'a/b?c=d&e#f',
					started: '',
					steps: '7',
					cost: "0.007812 a & b\u00e9t\u00e9it's",
					time: '120 ms',
					actor: "it's",
					agent: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: '',
					status: 'problems',
					level: '',
					started_at: '2026-12-14T10:00:00Z',
					actor: 0,
					agent: 2.5,
					project: '\u0422\u0435\u0441\u0442a & b',
					doc_id: '<b>x</b>',
					error: '12',
					steps: 120,
					output_tokens: { a: 1 },
					duration_ms: true,
					cost_usd: 123.456789,
					currency: 0
				},
				{
					title: 'a b',
					status: 'problems',
					tone: 'bad',
					kind: '',
					level: false,
					id: 'a b',
					started: '2026-12-14 10:00:00',
					steps: '120',
					cost: '123.456789 USD',
					time: 'True ms',
					actor: null,
					agent: '2.5',
					project: '\u0422\u0435\u0441\u0442a & b',
					doc: '<b>x</b>',
					error: '12'
				}
			],
			[
				{
					kind: 'ingest',
					status: 2.5,
					level: 2.5,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: 'short',
					title: "<b>x</b>a & b\u0422\u0435\u0441\u0442x'y(z)*!",
					actor: '',
					agent: null,
					project: {},
					doc_id: 'a & b',
					error: '952687',
					steps: false,
					input_tokens: '',
					output_tokens: false,
					duration_ms: 120,
					cost_usd: 0.03125,
					currency: ''
				},
				{
					title: "<b>x</b>a & b\u0422\u0435\u0441\u0442x'y(z)*!",
					status: '2.5',
					tone: 'bad',
					kind: 'Ingest',
					level: true,
					id: '',
					started: '                   , done ',
					steps: 'False',
					tokens: 'in  \u00b7 out False',
					cost: '0.031250 USD',
					time: '120 ms',
					actor: null,
					agent: null,
					project: null,
					doc: 'a & b',
					error: '952687'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: {},
					status: 1,
					level: 0,
					started_at: 5,
					finished_at: 'short',
					title: {},
					actor: 'word1<b>x</b>',
					agent: {},
					project: [],
					doc_id: null,
					error: 1,
					steps: 0,
					input_tokens: 1500,
					output_tokens: '12',
					cost_usd: 0.0078125,
					currency: 'EUR'
				},
				{
					title: 'a/b?c=d&e#f',
					status: '1',
					tone: 'bad',
					level: false,
					id: 'a/b?c=d&e#f',
					steps: '0',
					tokens: 'in 1500 \u00b7 out 12',
					cost: '0.007812 EUR',
					time: ' ms',
					actor: 'word1<b>x</b>',
					agent: null,
					project: null,
					doc: null,
					error: '1'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'entry_reading',
					status: 'ok',
					level: true,
					started_at: '2026-12-14',
					title: false,
					agent: ['x'],
					project: { a: 1 },
					error: 7,
					steps: 120,
					input_tokens: 7,
					duration_ms: 0,
					cost_usd: 5e-5,
					currency: 2.5
				},
				{
					title: "x'y(z)*!",
					status: 'ok',
					tone: 'good',
					kind: 'Reading for entries',
					level: true,
					id: "x'y(z)*!",
					started: '2026-12-14',
					steps: '120',
					tokens: 'in 7 \u00b7 out ',
					cost: '0.000050 2.5',
					time: '0 ms',
					actor: null,
					doc: null,
					error: '7'
				}
			],
			[
				{
					id: '\ud83d\ude00',
					status: 'running',
					started_at: '2026-12-14',
					finished_at: '',
					title: null,
					actor: '12',
					project: '12',
					error: {},
					steps: true,
					input_tokens: true,
					output_tokens: 1500,
					duration_ms: 0,
					cost_usd: 2.5e-5
				},
				{
					title: '\ud83d\ude00',
					status: 'running',
					tone: 'warn',
					kind: '',
					level: false,
					id: '\ud83d\ude00',
					started: '2026-12-14',
					steps: 'True',
					tokens: 'in True \u00b7 out 1500',
					cost: '0.000025 USD',
					time: '0 ms',
					actor: '12',
					agent: null,
					project: '12',
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'reading_test',
					status: 'running',
					level: { a: 1 },
					started_at: '2026-12-14T10:00:00Z',
					title: 2.5,
					actor: 0,
					agent: '',
					doc_id: {},
					error: false,
					steps: 1,
					input_tokens: false,
					output_tokens: 2.5,
					duration_ms: 120
				},
				{
					title: '2.5',
					status: 'running',
					tone: 'warn',
					kind: 'Test reading',
					level: true,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14 10:00:00',
					steps: '1',
					tokens: 'in False \u00b7 out 2.5',
					cost: 'none recorded',
					time: '120 ms',
					actor: null,
					agent: null,
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					kind: 'editor_assist',
					status: true,
					level: [],
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: "<b>x</b>wordx'y(z)*!",
					actor: '',
					agent: false,
					project: 2.5,
					doc_id: 1,
					error: 0,
					input_tokens: 1500,
					output_tokens: {},
					duration_ms: 0,
					cost_usd: ['x'],
					currency: 'EUR'
				},
				{
					title: "<b>x</b>wordx'y(z)*!",
					status: 'True',
					tone: 'bad',
					kind: "Editor's assistant",
					level: false,
					id: '',
					started: '2026-12-14 10:00:00, done 10:00:0\ud83d\ude00',
					steps: '',
					time: '0 ms',
					actor: null,
					agent: null,
					project: '2.5',
					doc: '1',
					error: null
				}
			],
			[
				{
					id: true,
					kind: '12',
					status: 'ok',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: 'short',
					title: 1,
					actor: { a: 1 },
					agent: '',
					project: 0,
					doc_id: '12',
					error: '12',
					input_tokens: '12',
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: 2.5e-5,
					currency: 7
				},
				{
					title: '1',
					status: 'ok',
					tone: 'good',
					kind: '12',
					level: false,
					id: 'True',
					started: '2026-12-14 10:00:00, done ',
					steps: '',
					tokens: 'in 12 \u00b7 out 3',
					cost: '0.000025 7',
					time: '120 ms',
					agent: null,
					project: null,
					doc: '12',
					error: '12'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'zz_new',
					status: 'error',
					level: false,
					started_at: '2026-12-14',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '\ud83d\ude00 sp \u00e9t\u00e9',
					actor: "x'y(z)*!",
					agent: "\u0422\u0435\u0441\u0442it's",
					project: 0,
					doc_id: '57',
					error: [],
					steps: false,
					input_tokens: 3,
					output_tokens: '',
					duration_ms: 3,
					cost_usd: 2.5e-5,
					currency: 1
				},
				{
					title: '\ud83d\ude00 sp \u00e9t\u00e9',
					status: 'error',
					tone: 'bad',
					kind: 'zz_new',
					level: false,
					id: 'a/b?c=d&e#f',
					started: '2026-12-14, done 10:00:0\ud83d\ude00',
					steps: 'False',
					tokens: 'in 3 \u00b7 out ',
					cost: '0.000025 1',
					time: '3 ms',
					actor: "x'y(z)*!",
					agent: "\u0422\u0435\u0441\u0442it's",
					project: null,
					doc: '57',
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'reading_test',
					status: 'error',
					level: '\u0422\u0435\u0441\u0442\ud83d\ude00 sp ',
					started_at: '',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: "wordx'y(z)*!a & b sp \u0422\u0435\u0441\u0442",
					actor: true,
					agent: 7,
					project: "\u00e9t\u00e9x'y(z)*!",
					doc_id: '',
					error: false,
					steps: 1,
					input_tokens: 3,
					output_tokens: [],
					duration_ms: '',
					cost_usd: false,
					currency: 'USD'
				},
				{
					title: "wordx'y(z)*!a & b sp \u0422\u0435\u0441\u0442",
					status: 'error',
					tone: 'bad',
					kind: 'Test reading',
					level: true,
					id: "x'y(z)*!",
					started: ', done 10:00:0\ud83d\ude00',
					steps: '1',
					cost: 'none recorded',
					time: ' ms',
					actor: 'True',
					agent: '7',
					project: "\u00e9t\u00e9x'y(z)*!",
					doc: null,
					error: null
				}
			],
			[
				{
					id: 1,
					kind: 'zz_new',
					status: 'problems',
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 7,
					actor: {},
					agent: ['x'],
					project: '',
					error: ['x'],
					steps: [],
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: 0,
					cost_usd: false
				},
				{
					title: '7',
					status: 'problems',
					tone: 'bad',
					kind: 'zz_new',
					level: true,
					id: '1',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:02',
					tokens: 'in 0 \u00b7 out 3',
					cost: 'none recorded',
					time: '0 ms',
					actor: null,
					project: null,
					doc: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'agent_tool',
					status: [],
					level: 2.5,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: 5,
					title: [],
					actor: 2.5,
					agent: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					project: { a: 1 },
					doc_id: ['x'],
					error: 'a/b?c=d&e#f',
					steps: 0,
					input_tokens: 1,
					output_tokens: 7,
					duration_ms: 120,
					cost_usd: 1e-7,
					currency: ''
				},
				{
					title: "x'y(z)*!",
					tone: 'bad',
					kind: "AI agent's tool call",
					level: true,
					id: "x'y(z)*!",
					steps: '0',
					tokens: 'in 1 \u00b7 out 7',
					cost: '0.000000 USD',
					time: '120 ms',
					actor: '2.5',
					agent: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					error: 'a/b?c=d&e#f'
				}
			],
			[
				{
					id: {},
					kind: 'agent_tool',
					status: 'running',
					level: 1,
					started_at: '2026-12-14',
					finished_at: null,
					title: 1,
					actor: null,
					agent: '12',
					project: '',
					doc_id: 1,
					error: '12',
					steps: 1,
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: 2.5e-5,
					currency: 'USD'
				},
				{
					title: '1',
					status: 'running',
					tone: 'warn',
					kind: "AI agent's tool call",
					level: true,
					started: '2026-12-14',
					steps: '1',
					tokens: 'in  \u00b7 out 3',
					cost: '0.000025 USD',
					time: '120 ms',
					actor: null,
					agent: '12',
					project: null,
					doc: '1',
					error: '12'
				}
			],
			[
				{
					id: null,
					kind: 'ingest',
					status: 7,
					level: true,
					finished_at: null,
					title: {},
					actor: '12',
					agent: true,
					project: { a: 1 },
					doc_id: '<b>x</b>',
					error: null,
					steps: '12',
					input_tokens: 120,
					output_tokens: '<b>x</b>',
					duration_ms: [],
					currency: 1
				},
				{
					title: 'None',
					status: '7',
					tone: 'bad',
					kind: 'Ingest',
					level: true,
					id: 'None',
					started: '',
					steps: '12',
					tokens: 'in 120 \u00b7 out <b>x</b>',
					cost: 'none recorded',
					actor: '12',
					agent: 'True',
					doc: '<b>x</b>',
					error: null
				}
			],
			[
				{
					id: [],
					kind: 'agent_tool',
					status: 2.5,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					title: false,
					actor: true,
					agent: 1,
					project: {},
					doc_id: {},
					error: ['x'],
					steps: [],
					input_tokens: '',
					output_tokens: { a: 1 },
					cost_usd: 5e-5,
					currency: 'USD'
				},
				{
					status: '2.5',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: false,
					started: '                   ',
					cost: '0.000050 USD',
					time: ' ms',
					actor: 'True',
					agent: '1',
					project: null,
					doc: null
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'editor_assist',
					status: '',
					started_at: 5,
					finished_at: 5,
					title: true,
					agent: {},
					project: null,
					doc_id: false,
					steps: 120,
					input_tokens: 120,
					output_tokens: 120,
					duration_ms: false,
					cost_usd: '\ud83d\ude00 sp ',
					currency: ''
				},
				{
					title: 'True',
					status: '',
					tone: 'bad',
					kind: "Editor's assistant",
					level: false,
					id: 'a/b?c=d&e#f',
					steps: '120',
					tokens: 'in 120 \u00b7 out 120',
					time: 'False ms',
					actor: null,
					agent: null,
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					kind: 7,
					status: 'running',
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: 2.5,
					actor: 7,
					project: '\u0422\u0435\u0441\u0442a & b',
					doc_id: '',
					error: null,
					input_tokens: {},
					output_tokens: 120,
					cost_usd: 0.0078125,
					currency: 1
				},
				{
					title: '2.5',
					status: 'running',
					tone: 'warn',
					kind: '7',
					level: false,
					id: '',
					steps: '',
					cost: '0.007812 1',
					time: ' ms',
					actor: '7',
					agent: null,
					project: '\u0422\u0435\u0441\u0442a & b',
					doc: null,
					error: null
				}
			],
			[
				{
					kind: 'constructor',
					status: '',
					level: {},
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 0,
					agent: ['x'],
					project: { a: 1 },
					doc_id: '12',
					error: "it's sp a & b",
					steps: 0,
					input_tokens: 1500,
					output_tokens: 120,
					duration_ms: null,
					cost_usd: null,
					currency: null
				},
				{
					title: '',
					status: '',
					tone: 'bad',
					kind: 'constructor',
					level: false,
					id: '',
					started: '2026-12-14 10:00:00, done 10:00:02',
					steps: '0',
					tokens: 'in 1500 \u00b7 out 120',
					cost: 'none recorded',
					time: 'None ms',
					actor: null,
					doc: '12',
					error: "it's sp a & b"
				}
			],
			[
				{
					id: {},
					kind: 'editor_assist',
					status: 'error',
					level: true,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: false,
					agent: true,
					project: 7,
					doc_id: 2.5,
					error: ['x'],
					steps: 1500,
					input_tokens: 0,
					output_tokens: null,
					cost_usd: 2.5e-5,
					currency: '12'
				},
				{
					status: 'error',
					tone: 'bad',
					kind: "Editor's assistant",
					level: true,
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:0\ud83d\ude00',
					steps: '1500',
					tokens: 'in 0 \u00b7 out None',
					cost: '0.000025 12',
					time: ' ms',
					actor: null,
					agent: 'True',
					project: '7',
					doc: '2.5'
				}
			],
			[
				{
					id: {},
					kind: null,
					status: 'problems',
					level: { a: 1 },
					started_at: '',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: '',
					actor: '',
					project: '117',
					doc_id: '12',
					error: false,
					steps: 0,
					input_tokens: '',
					output_tokens: 1500,
					duration_ms: 120,
					currency: 7
				},
				{
					status: 'problems',
					tone: 'bad',
					kind: 'None',
					level: true,
					started: ', done 10:00:0\ud83d\ude00',
					steps: '0',
					tokens: 'in  \u00b7 out 1500',
					cost: 'none recorded',
					time: '120 ms',
					actor: null,
					agent: null,
					project: '117',
					doc: '12',
					error: null
				}
			],
			[
				{
					id: '%41',
					kind: 0,
					status: 'error',
					level: false,
					started_at: 5,
					actor: [],
					agent: '12',
					project: 1,
					doc_id: 2.5,
					error: 'a/b?c=d&e#f',
					steps: 2.5,
					input_tokens: 1500,
					output_tokens: 3,
					duration_ms: '',
					cost_usd: 1e22,
					currency: 'USD'
				},
				{
					title: '%41',
					status: 'error',
					tone: 'bad',
					kind: '0',
					level: false,
					id: '%41',
					steps: '2.5',
					tokens: 'in 1500 \u00b7 out 3',
					cost: '10000000000000000000000.000000 USD',
					time: ' ms',
					actor: null,
					agent: '12',
					project: '1',
					doc: '2.5',
					error: 'a/b?c=d&e#f'
				}
			],
			[
				{
					id: 'job_1',
					kind: 'search',
					status: ['x'],
					level: 7,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: null,
					title: 7,
					actor: '12',
					agent: false,
					doc_id: 7,
					error: '12',
					steps: 1500,
					input_tokens: { a: 1 },
					output_tokens: 3,
					duration_ms: 1,
					cost_usd: ['x'],
					currency: 0
				},
				{
					title: '7',
					tone: 'bad',
					kind: 'Search',
					level: true,
					id: 'job_1',
					started: '2026-12-14 10:00:00',
					steps: '1500',
					time: '1 ms',
					actor: '12',
					agent: null,
					project: null,
					doc: '7',
					error: '12'
				}
			],
			[
				{
					kind: { a: 1 },
					status: {},
					level: '12',
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					title: { a: 1 },
					actor: true,
					agent: '',
					project: '',
					error: "a & bx'y(z)*!",
					steps: 1500,
					input_tokens: 1,
					output_tokens: 3,
					duration_ms: {},
					cost_usd: 5e-5
				},
				{
					tone: 'bad',
					level: true,
					id: '',
					started: '                   ',
					steps: '1500',
					tokens: 'in 1 \u00b7 out 3',
					cost: '0.000050 USD',
					actor: 'True',
					agent: null,
					project: null,
					doc: null,
					error: "a & bx'y(z)*!"
				}
			],
			[
				{
					id: 'a b',
					kind: 'constructor',
					status: '',
					level: true,
					started_at: 5,
					finished_at: '',
					title: '12',
					actor: null,
					agent: true,
					doc_id: true,
					error: true,
					steps: 2.5,
					input_tokens: {},
					output_tokens: 1500,
					duration_ms: 120,
					cost_usd: '\u00e9t\u00e9',
					currency: 'USD'
				},
				{
					title: '12',
					status: '',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					id: 'a b',
					steps: '2.5',
					time: '120 ms',
					actor: null,
					agent: 'True',
					project: null,
					doc: 'True',
					error: 'True'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 1,
					status: 'running',
					level: true,
					started_at: 5,
					finished_at: 'short',
					title: 1,
					actor: { a: 1 },
					agent: 0,
					project: 1,
					doc_id: [],
					error: ' sp word',
					steps: 120,
					input_tokens: {},
					duration_ms: 120,
					cost_usd: 1e-7,
					currency: 'USD'
				},
				{
					title: '1',
					status: 'running',
					tone: 'warn',
					kind: '1',
					level: true,
					id: 'a/b?c=d&e#f',
					steps: '120',
					cost: '0.000000 USD',
					time: '120 ms',
					agent: null,
					project: '1',
					doc: null,
					error: ' sp word'
				}
			],
			[
				{
					id: '%41',
					kind: 'constructor',
					status: 1,
					level: ['x'],
					started_at: '',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: { a: 1 },
					actor: '<b>x</b>',
					agent: '5678<b>x</b>',
					project: false,
					doc_id: 'word',
					error: [],
					input_tokens: 0,
					output_tokens: 1500,
					duration_ms: true,
					cost_usd: 1e22,
					currency: {}
				},
				{
					status: '1',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					id: '%41',
					started: ', done 10:00:02',
					steps: '',
					tokens: 'in 0 \u00b7 out 1500',
					cost: '10000000000000000000000.000000 USD',
					time: 'True ms',
					actor: '<b>x</b>',
					agent: '5678<b>x</b>',
					project: null,
					doc: 'word',
					error: null
				}
			],
			[
				{
					id: 'job_1',
					kind: 'agent_tool',
					status: 'problems',
					level: true,
					started_at: null,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 7,
					actor: false,
					agent: 2.5,
					project: '',
					doc_id: 0,
					error: {},
					steps: 1500,
					input_tokens: 7,
					output_tokens: 2.5,
					duration_ms: 1,
					cost_usd: 1e-7
				},
				{
					title: '7',
					status: 'problems',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: true,
					id: 'job_1',
					started: ', done 10:00:0\ud83d\ude00',
					steps: '1500',
					tokens: 'in 7 \u00b7 out 2.5',
					cost: '0.000000 USD',
					time: '1 ms',
					actor: null,
					agent: '2.5',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: '%41',
					kind: 'search',
					status: 'error',
					level: '',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '',
					title: [],
					actor: {},
					agent: 'a & b',
					project: '12',
					doc_id: '<b>x</b>',
					error: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					steps: 3,
					output_tokens: 1500,
					cost_usd: '<b>x</b>',
					currency: 'USD'
				},
				{
					title: '%41',
					status: 'error',
					tone: 'bad',
					kind: 'Search',
					level: false,
					id: '%41',
					started: '2026-12-14 10:00:00',
					steps: '3',
					tokens: 'in  \u00b7 out 1500',
					time: ' ms',
					actor: null,
					agent: 'a & b',
					project: '12',
					doc: '<b>x</b>',
					error: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442'
				}
			],
			[
				{
					id: '%41',
					status: '\ud83d\ude00a/b?c=d&e#f',
					level: '12',
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '',
					title: ' sp a/b?c=d&e#f',
					actor: ['x'],
					agent: '12',
					project: '\u0422\u0435\u0441\u0442',
					doc_id: false,
					error: '\ud83d\ude0037a/b?c=d&e#f',
					steps: [],
					input_tokens: 0,
					output_tokens: null,
					duration_ms: 120,
					cost_usd: ['x'],
					currency: 'EUR'
				},
				{
					title: ' sp a/b?c=d&e#f',
					status: '\ud83d\ude00a/b?c=d&e#f',
					tone: 'bad',
					kind: '',
					level: true,
					id: '%41',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					tokens: 'in 0 \u00b7 out None',
					time: '120 ms',
					agent: '12',
					project: '\u0422\u0435\u0441\u0442',
					doc: null,
					error: '\ud83d\ude0037a/b?c=d&e#f'
				}
			],
			[
				{
					kind: 'job',
					status: 'ok',
					level: 2.5,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: 5,
					title: null,
					actor: [],
					project: 0,
					doc_id: '',
					error: {},
					steps: 0,
					output_tokens: 120,
					cost_usd: 0.002,
					currency: {}
				},
				{
					title: '',
					status: 'ok',
					tone: 'good',
					kind: 'Job',
					level: true,
					id: '',
					steps: '0',
					tokens: 'in  \u00b7 out 120',
					cost: '0.002000 USD',
					time: ' ms',
					actor: null,
					agent: null,
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: '%41',
					kind: 'constructor',
					status: {},
					started_at: '2026-12-14T10:00:00Z',
					title: 7,
					agent: false,
					project: ['x'],
					doc_id: '',
					error: [],
					steps: {},
					output_tokens: 3,
					duration_ms: ['x'],
					currency: 'EUR'
				},
				{
					title: '7',
					tone: 'bad',
					kind: 'constructor',
					level: false,
					id: '%41',
					started: '2026-12-14 10:00:00',
					tokens: 'in  \u00b7 out 3',
					cost: 'none recorded',
					actor: null,
					agent: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: [],
					kind: 'agent_tool',
					status: 'error',
					level: true,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: {},
					actor: 7,
					agent: 2.5,
					project: ' sp ',
					doc_id: 'word',
					error: { a: 1 },
					steps: 2.5,
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: {},
					cost_usd: 2.5e-5,
					currency: "it's"
				},
				{
					status: 'error',
					tone: 'bad',
					kind: "AI agent's tool call",
					level: true,
					started: '2026-12-14 10:00:07, done 10:00:0\ud83d\ude00',
					steps: '2.5',
					tokens: 'in 3 \u00b7 out 0',
					cost: "0.000025 it's",
					actor: '7',
					agent: '2.5',
					project: ' sp ',
					doc: 'word'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					kind: 'job',
					status: 'running',
					level: null,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					actor: 'a/b?c=d&e#f',
					agent: 2.5,
					doc_id: false,
					steps: ['x'],
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 2.5,
					cost_usd: 0.03125,
					currency: 'EUR'
				},
				{
					title: 'a/b?c=d&e#f',
					status: 'running',
					tone: 'warn',
					kind: 'Job',
					level: false,
					id: 'a/b?c=d&e#f',
					started: '                   , done 10:00:0\ud83d\ude00',
					tokens: 'in 0 \u00b7 out 120',
					cost: '0.031250 EUR',
					time: '2.5 ms',
					actor: 'a/b?c=d&e#f',
					agent: '2.5',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 7,
					kind: 'job',
					status: false,
					started_at: '2026-12-14T10:00:07.5+00:00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: false,
					actor: [],
					agent: "it's\ud83d\ude00\ud83d\ude00a/b?c=d&e#f",
					project: 2.5,
					doc_id: '\ud83d\ude00\u0422\u0435\u0441\u0442',
					error: 7,
					steps: {},
					input_tokens: 1,
					output_tokens: 1500,
					duration_ms: ['x'],
					cost_usd: 2.5e-5,
					currency: null
				},
				{
					title: '7',
					status: 'False',
					tone: 'bad',
					kind: 'Job',
					level: false,
					id: '7',
					started: '2026-12-14 10:00:07, done 10:00:02',
					tokens: 'in 1 \u00b7 out 1500',
					cost: '0.000025 USD',
					actor: null,
					agent: "it's\ud83d\ude00\ud83d\ude00a/b?c=d&e#f",
					project: '2.5',
					doc: '\ud83d\ude00\u0422\u0435\u0441\u0442',
					error: '7'
				}
			],
			[
				{
					kind: '12',
					status: 'running',
					level: 2.5,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					title: { a: 1 },
					actor: false,
					agent: ['x'],
					project: ['x'],
					error: [],
					steps: ['x'],
					input_tokens: 7,
					output_tokens: { a: 1 },
					duration_ms: ['x'],
					cost_usd: 0.0078125,
					currency: false
				},
				{
					status: 'running',
					tone: 'warn',
					kind: '12',
					level: true,
					id: '',
					started: '                   ',
					cost: '0.007812 USD',
					actor: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: 'search',
					status: 'running',
					level: [],
					started_at: '',
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 1,
					actor: 0,
					agent: '5569\u00e9t\u00e9',
					project: '<b>x</b>',
					doc_id: [],
					error: true,
					steps: 7,
					input_tokens: 2.5,
					duration_ms: null,
					cost_usd: { a: 1 },
					currency: true
				},
				{
					title: '1',
					status: 'running',
					tone: 'warn',
					kind: 'Search',
					level: false,
					id: 'a b',
					started: ', done 10:00:0\ud83d\ude00',
					steps: '7',
					tokens: 'in 2.5 \u00b7 out ',
					time: 'None ms',
					actor: null,
					agent: '5569\u00e9t\u00e9',
					project: '<b>x</b>',
					doc: null,
					error: 'True'
				}
			],
			[
				{
					id: false,
					kind: 'constructor',
					status: 1,
					level: true,
					started_at: 5,
					finished_at: 5,
					title: 7,
					actor: 2.5,
					agent: '\u0422\u0435\u0441\u0442word\u0422\u0435\u0441\u0442',
					project: 0,
					doc_id: '<b>x</b>',
					error: 'word23<b>x</b>',
					steps: 1,
					input_tokens: 1500,
					output_tokens: ['x'],
					duration_ms: ['x'],
					cost_usd: 1e-7
				},
				{
					title: '7',
					status: '1',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					id: 'False',
					steps: '1',
					cost: '0.000000 USD',
					actor: '2.5',
					agent: '\u0422\u0435\u0441\u0442word\u0422\u0435\u0441\u0442',
					project: null,
					doc: '<b>x</b>',
					error: 'word23<b>x</b>'
				}
			],
			[
				{
					id: [],
					status: 'running',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 0,
					actor: 2.5,
					agent: '\u00e9t\u00e9',
					project: '<b>x</b>',
					doc_id: 'a & b',
					steps: false,
					output_tokens: 1500,
					duration_ms: false,
					cost_usd: '',
					currency: []
				},
				{
					status: 'running',
					tone: 'warn',
					kind: '',
					level: false,
					started: '2026-12-14 10:00:00, done 10:00:02',
					steps: 'False',
					tokens: 'in  \u00b7 out 1500',
					cost: 'none recorded',
					time: 'False ms',
					actor: '2.5',
					agent: '\u00e9t\u00e9',
					project: '<b>x</b>',
					doc: 'a & b',
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'ingest',
					status: '',
					level: true,
					started_at: 5,
					actor: 2.5,
					agent: '\u0422\u0435\u0441\u0442',
					project: false,
					error: '',
					steps: 3,
					input_tokens: { a: 1 },
					output_tokens: null,
					duration_ms: 1,
					cost_usd: 1e-7,
					currency: null
				},
				{
					title: "x'y(z)*!",
					status: '',
					tone: 'bad',
					kind: 'Ingest',
					level: true,
					id: "x'y(z)*!",
					steps: '3',
					cost: '0.000000 USD',
					time: '1 ms',
					actor: '2.5',
					agent: '\u0422\u0435\u0441\u0442',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'gateway_test',
					level: false,
					started_at: 'TTTTTTTTTTTTTTTTTTTTTTTTT',
					finished_at: '',
					actor: 7,
					agent: 7,
					project: null,
					error: [],
					steps: 2.5,
					input_tokens: 0,
					output_tokens: {},
					duration_ms: 2.5,
					cost_usd: null,
					currency: true
				},
				{
					title: "x'y(z)*!",
					status: '',
					tone: 'bad',
					kind: 'Gateway test',
					level: false,
					id: "x'y(z)*!",
					started: '                   ',
					steps: '2.5',
					cost: 'none recorded',
					time: '2.5 ms',
					actor: '7',
					agent: '7',
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: '',
					status: { a: 1 },
					level: null,
					started_at: '2026-12-14',
					finished_at: 'short',
					title: 0,
					actor: {},
					agent: 'a & b',
					project: '<b>x</b>a/b?c=d&e#f',
					doc_id: 0,
					error: 'a & ba/b?c=d&e#f',
					input_tokens: { a: 1 },
					output_tokens: '<b>x</b>',
					duration_ms: '12',
					cost_usd: 2.5,
					currency: []
				},
				{
					title: 'a b',
					tone: 'bad',
					kind: '',
					level: false,
					id: 'a b',
					started: '2026-12-14, done ',
					steps: '',
					cost: '2.500000 USD',
					time: '12 ms',
					actor: null,
					agent: 'a & b',
					project: '<b>x</b>a/b?c=d&e#f',
					doc: null,
					error: 'a & ba/b?c=d&e#f'
				}
			],
			[
				{
					id: 0,
					kind: 'gateway_test',
					status: 2.5,
					level: false,
					started_at:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: null,
					agent: { a: 1 },
					project: 'a/b?c=d&e#f',
					doc_id: '12',
					error: {},
					steps: 120,
					input_tokens: { a: 1 },
					output_tokens: [],
					duration_ms: 1,
					cost_usd: 5e-5,
					currency: null
				},
				{
					title: '0',
					status: '2.5',
					tone: 'bad',
					kind: 'Gateway test',
					level: false,
					id: '0',
					started:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00, done 10:00:02',
					steps: '120',
					cost: '0.000050 USD',
					time: '1 ms',
					actor: null,
					project: 'a/b?c=d&e#f',
					doc: '12',
					error: null
				}
			],
			[
				{
					id: 'a b',
					kind: 'reading_test',
					status: 1,
					level: 2.5,
					started_at: '',
					finished_at: null,
					title: false,
					actor: true,
					agent: null,
					project: '\ud83d\ude00',
					error: 7,
					steps: 1500,
					input_tokens: false,
					duration_ms: { a: 1 },
					cost_usd: 1e22,
					currency: []
				},
				{
					title: 'a b',
					status: '1',
					tone: 'bad',
					kind: 'Test reading',
					level: true,
					id: 'a b',
					started: '',
					steps: '1500',
					tokens: 'in False \u00b7 out ',
					cost: '10000000000000000000000.000000 USD',
					actor: 'True',
					agent: null,
					project: '\ud83d\ude00',
					doc: null,
					error: '7'
				}
			],
			[
				{
					id: 'a b',
					kind: 'job',
					status: 'word',
					level: false,
					started_at: '',
					title: '\u00e9t\u00e9a/b?c=d&e#f',
					actor: true,
					agent: true,
					project: 1,
					error: '\ud83d\ude00 sp ',
					steps: 120,
					output_tokens: 3,
					duration_ms: null,
					cost_usd: 123.456789
				},
				{
					title: '\u00e9t\u00e9a/b?c=d&e#f',
					status: 'word',
					tone: 'bad',
					kind: 'Job',
					level: false,
					id: 'a b',
					started: '',
					steps: '120',
					tokens: 'in  \u00b7 out 3',
					cost: '123.456789 USD',
					time: 'None ms',
					actor: 'True',
					agent: 'True',
					project: '1',
					doc: null,
					error: '\ud83d\ude00 sp '
				}
			],
			[
				{
					id: '%41',
					kind: 2.5,
					status: 'problems',
					level: false,
					started_at: 5,
					finished_at: 5,
					title: 1,
					actor: 'a/b?c=d&e#f',
					agent: "x'y(z)*!",
					doc_id: 2.5,
					error: ['x'],
					steps: null,
					input_tokens: 3,
					output_tokens: null,
					cost_usd: 2.5,
					currency: 'USD'
				},
				{
					title: '1',
					status: 'problems',
					tone: 'bad',
					kind: '2.5',
					level: false,
					id: '%41',
					steps: 'None',
					tokens: 'in 3 \u00b7 out None',
					cost: '2.500000 USD',
					time: ' ms',
					actor: 'a/b?c=d&e#f',
					agent: "x'y(z)*!",
					project: null,
					doc: '2.5'
				}
			],
			[
				{
					id: "it's",
					kind: 7,
					status: 'running',
					level: false,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: null,
					title: 7,
					actor: '12',
					agent: '<b>x</b>',
					project: null,
					doc_id: "it'sa & bit's",
					error: false,
					steps: [],
					input_tokens: { a: 1 },
					output_tokens: 0,
					duration_ms: ['x'],
					cost_usd: false,
					currency: null
				},
				{
					title: '7',
					status: 'running',
					tone: 'warn',
					kind: '7',
					level: false,
					id: "it's",
					started: '2026-12-14 10:00:00',
					cost: 'none recorded',
					actor: '12',
					agent: '<b>x</b>',
					project: null,
					doc: "it'sa & bit's",
					error: null
				}
			],
			[
				{
					id: false,
					kind: 'constructor',
					status: 'error',
					level: true,
					started_at: 5,
					finished_at: '2026-12-14T10:00:0\ud83d\ude00\ud83d\ude00',
					title: 7,
					actor: 0,
					agent: {},
					doc_id: true,
					error: 7,
					input_tokens: 1500,
					output_tokens: 120,
					duration_ms: 'a/b?c=d&e#f'
				},
				{
					title: '7',
					status: 'error',
					tone: 'bad',
					kind: 'constructor',
					level: true,
					id: 'False',
					steps: '',
					tokens: 'in 1500 \u00b7 out 120',
					cost: 'none recorded',
					time: 'a/b?c=d&e#f ms',
					actor: null,
					agent: null,
					project: null,
					doc: 'True',
					error: '7'
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: 'entry_reading',
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: [],
					actor: true,
					agent: 1,
					doc_id: '\u00e9t\u00e9',
					error: {},
					steps: 0,
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: 1500,
					cost_usd: 0.002,
					currency: false
				},
				{
					title: "x'y(z)*!",
					status: '',
					tone: 'bad',
					kind: 'Reading for entries',
					level: false,
					id: "x'y(z)*!",
					started: '2026-12-14 10:00:00, done 10:00:02',
					steps: '0',
					tokens: 'in 1500 \u00b7 out 0',
					cost: '0.002000 USD',
					time: '1500 ms',
					actor: 'True',
					agent: '1',
					project: null,
					doc: '\u00e9t\u00e9',
					error: null
				}
			],
			[
				{
					id: 'job_1',
					kind: [],
					status: ['x'],
					level: 7,
					finished_at: null,
					actor: "x'y(z)*!",
					project: false,
					steps: true,
					input_tokens: 1500,
					output_tokens: 0,
					duration_ms: 0,
					currency: 'EUR'
				},
				{
					title: 'job_1',
					tone: 'bad',
					level: true,
					id: 'job_1',
					started: '',
					steps: 'True',
					tokens: 'in 1500 \u00b7 out 0',
					cost: 'none recorded',
					time: '0 ms',
					actor: "x'y(z)*!",
					agent: null,
					project: null,
					doc: null,
					error: null
				}
			],
			[
				{
					id: "x'y(z)*!",
					kind: '12',
					status: 'running',
					level: false,
					started_at: '2026-12-14T10:00:00Z',
					finished_at: '2026-12-14T10:00:02+00:00',
					title: 0,
					actor: '',
					agent: { a: 1 },
					project: '',
					doc_id: "x'y(z)*!",
					error: true,
					input_tokens: 120,
					output_tokens: "x'y(z)*!",
					duration_ms: 120,
					currency: ''
				},
				{
					title: "x'y(z)*!",
					status: 'running',
					tone: 'warn',
					kind: '12',
					level: false,
					id: "x'y(z)*!",
					started: '2026-12-14 10:00:00, done 10:00:02',
					steps: '',
					tokens: "in 120 \u00b7 out x'y(z)*!",
					cost: 'none recorded',
					time: '120 ms',
					actor: null,
					project: null,
					doc: "x'y(z)*!",
					error: 'True'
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
					id: 'word',
					seq: '',
					name: false,
					status: '\u00e9t\u00e9a/b?c=d&e#f',
					model: 'a & ba & b',
					input_tokens: ['x'],
					duration_ms: 0,
					cost_usd: 0,
					erased: false,
					request_preview: 2.5,
					response_preview: 'wordword'
				},
				{
					id: 'word',
					seq: '',
					kind: '',
					name: 'False',
					model: 'a & ba & b',
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: '\u00e9t\u00e9a/b?c=d&e#f',
					tone: 'bad',
					preview: 'wordword'
				}
			],
			[
				{
					id: 2,
					seq: '12',
					kind: 1,
					name: '12',
					model: 'a/model',
					input_tokens: {},
					output_tokens: true,
					duration_ms: 3,
					cost_usd: 1e22,
					erased: true,
					response_preview: 0
				},
				{
					id: '2',
					seq: '12',
					kind: '1',
					name: '12',
					model: 'a/model',
					cost: '10000000000000000000000.0000',
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 2.5,
					seq: 1,
					kind: 'tool',
					name: '\u0422\u0435\u0441\u0442a/b?c=d&e#fa/b?c=d&e#f',
					status: 'problems',
					input_tokens: '',
					output_tokens: '',
					duration_ms: false,
					cost_usd: 1e-7,
					erased: '',
					request_preview: 0,
					response_preview: 'a/b?c=d&e#f'
				},
				{
					id: '2.5',
					seq: '1',
					kind: 'Tool',
					name: '\u0422\u0435\u0441\u0442a/b?c=d&e#fa/b?c=d&e#f',
					model: null,
					tokens: null,
					cost: '0.0000',
					time: 'False ms',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: 'a/b?c=d&e#f'
				}
			],
			[
				{
					id: 2,
					seq: ['x'],
					kind: 'tool',
					name: null,
					status: 2.5,
					model: '12',
					input_tokens: 0,
					output_tokens: {},
					duration_ms: {},
					erased: true,
					request_preview: null,
					response_preview: 1
				},
				{
					id: '2',
					kind: 'Tool',
					name: 'None',
					model: '12',
					tokens: null,
					cost: null,
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					seq: ['x'],
					kind: 2.5,
					name: 0,
					status: 'error',
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: 1e-7,
					request_preview: { a: 1 },
					response_preview: true
				},
				{
					id: '',
					kind: '2.5',
					name: '0',
					model: null,
					tokens: null,
					cost: '0.0000',
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: false,
					seq: false,
					kind: [],
					name: '<b>x</b>',
					status: 'running',
					model: true,
					input_tokens: 0,
					cost_usd: 1e22,
					erased: '12',
					request_preview: 0,
					response_preview: 7
				},
				{
					id: 'False',
					seq: 'False',
					name: '<b>x</b>',
					model: 'True',
					tokens: null,
					cost: '10000000000000000000000.0000',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: '\ud83d\ude00<b>x</b>',
					seq: 2.5,
					kind: 'decision',
					name: true,
					status: 0,
					model: 1,
					input_tokens: 3,
					output_tokens: '\ud83d\ude00<b>x</b>',
					duration_ms: 0,
					erased: 7,
					request_preview: '12'
				},
				{
					id: '\ud83d\ude00<b>x</b>',
					seq: '2.5',
					kind: 'Decision',
					name: 'True',
					model: '1',
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: '0',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: 100,
					seq: 100,
					kind: 'other',
					name: '<b>x</b>',
					status: 'ok',
					model: '',
					input_tokens: 0,
					output_tokens: '12',
					duration_ms: 120,
					erased: null,
					request_preview: null,
					response_preview: 1
				},
				{
					id: '100',
					seq: '100',
					kind: 'other',
					name: '<b>x</b>',
					model: null,
					cost: null,
					time: '120 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: '1'
				}
			],
			[
				{
					id: false,
					seq: [],
					kind: 2.5,
					status: [],
					model: '12',
					input_tokens: true,
					output_tokens: '12',
					duration_ms: 0,
					cost_usd: { a: 1 },
					erased: [],
					request_preview: 7,
					response_preview: []
				},
				{
					id: 'False',
					kind: '2.5',
					name: '',
					model: '12',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 2,
					seq: '12',
					kind: true,
					name: 'a & b\ud83d\ude0076a & b',
					status: '12',
					model: '',
					input_tokens: 0,
					output_tokens: true,
					duration_ms: 3,
					cost_usd: 0.00015,
					erased: 1,
					request_preview: false,
					response_preview: false
				},
				{
					id: '2',
					seq: '12',
					kind: 'True',
					name: 'a & b\ud83d\ude0076a & b',
					model: null,
					tokens: '1 tok',
					cost: '0.0001',
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: '12',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 100,
					seq: 1,
					kind: null,
					name: { a: 1 },
					status: 'running',
					model: true,
					input_tokens: 0,
					output_tokens: '12',
					duration_ms: true,
					cost_usd: 0,
					erased: ['x'],
					request_preview: 2.5,
					response_preview: "\u00e9t\u00e9wordit's sp "
				},
				{
					id: '100',
					seq: '1',
					kind: 'None',
					model: 'True',
					cost: null,
					time: 'True ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad',
					preview: "\u00e9t\u00e9wordit's sp "
				}
			],
			[
				{
					id: 2,
					seq: 2.5,
					kind: 'other',
					status: 'running',
					model: 2.5,
					input_tokens: 3,
					output_tokens: 3,
					cost_usd: 0,
					erased: false,
					request_preview: 0,
					response_preview: 0
				},
				{
					id: '2',
					seq: '2.5',
					kind: 'other',
					name: '',
					model: '2.5',
					tokens: '6 tok',
					cost: null,
					time: ' ms',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					seq: {},
					kind: 'constructor',
					name: null,
					status: 7,
					model: '',
					input_tokens: [],
					output_tokens: false,
					duration_ms: ['x'],
					cost_usd: 1e-7,
					request_preview: false,
					response_preview: 7
				},
				{
					id: '',
					kind: 'constructor',
					name: 'None',
					model: null,
					tokens: null,
					cost: '0.0000',
					meter: 'bad',
					erased: false,
					status: '7',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 0,
					seq: 0,
					kind: 'decision',
					name: 'a & ba & ba/b?c=d&e#f',
					status: false,
					model: ['x'],
					input_tokens: '12',
					duration_ms: 120,
					cost_usd: 1e-7,
					erased: '\u00e9t\u00e9',
					request_preview: "a & ba & b34it's\u00e9t\u00e9",
					response_preview: { a: 1 }
				},
				{
					id: '0',
					seq: '0',
					kind: 'Decision',
					name: 'a & ba & ba/b?c=d&e#f',
					cost: '0.0000',
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					seq: '',
					kind: 'decision',
					name: null,
					status: null,
					model: [],
					output_tokens: 1,
					duration_ms: 1,
					erased: { a: 1 },
					request_preview: '<b>x</b>',
					response_preview: []
				},
				{
					id: '1',
					seq: '',
					kind: 'Decision',
					name: 'None',
					model: null,
					cost: null,
					time: '1 ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad',
					preview: '<b>x</b>'
				}
			],
			[
				{
					id: 100,
					seq: false,
					kind: false,
					name: {},
					status: 'problems',
					model: ['x'],
					input_tokens: 0,
					output_tokens: 7,
					duration_ms: 0,
					cost_usd: true,
					erased: { a: 1 },
					request_preview: {}
				},
				{
					id: '100',
					seq: 'False',
					kind: 'False',
					tokens: '7 tok',
					cost: '1.0000',
					time: '0 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: null
				}
			],
			[
				{
					id: '12',
					seq: 7,
					kind: 'constructor',
					name: 7,
					status: 'error',
					model: '',
					input_tokens: {},
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 0.03125,
					erased: 'a & b',
					request_preview: { a: 1 },
					response_preview: {}
				},
				{
					id: '12',
					seq: '7',
					kind: 'constructor',
					name: '7',
					model: null,
					tokens: null,
					cost: '0.0312',
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 2,
					seq: '',
					kind: [],
					name: 2.5,
					status: '12',
					input_tokens: [],
					output_tokens: '12',
					duration_ms: 0,
					cost_usd: 1e-7,
					erased: false,
					request_preview: 'a/b?c=d&e#f\u0422\u0435\u0441\u0442',
					response_preview: true
				},
				{
					id: '2',
					seq: '',
					name: '2.5',
					model: null,
					cost: '0.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: '12',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: {},
					seq: 7,
					kind: 'decision',
					name: 7,
					status: 'ok',
					model: 'a/model',
					output_tokens: [],
					duration_ms: '',
					cost_usd: 1e-7,
					erased: 2.5,
					response_preview: {}
				},
				{
					seq: '7',
					kind: 'Decision',
					name: '7',
					model: 'a/model',
					tokens: null,
					cost: '0.0000',
					time: ' ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: null
				}
			],
			[
				{
					id: 100,
					seq: '',
					kind: 1,
					name: [],
					model: 2.5,
					input_tokens: 3,
					output_tokens: [],
					duration_ms: 7,
					cost_usd: 1e-7,
					erased: true,
					request_preview: false,
					response_preview: '<b>x</b>word'
				},
				{
					id: '100',
					seq: '',
					kind: '1',
					model: '2.5',
					cost: '0.0000',
					time: '7 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: '<b>x</b>word'
				}
			],
			[
				{
					id: 1,
					seq: 100,
					kind: 'other',
					name: 1,
					status: 'running',
					model: 'a/model',
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: {},
					cost_usd: 0,
					erased: true,
					request_preview: false,
					response_preview: 7
				},
				{
					id: '1',
					seq: '100',
					kind: 'other',
					name: '1',
					model: 'a/model',
					tokens: '120 tok',
					cost: null,
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					seq: ['x'],
					kind: 'rag',
					name: {},
					status: 7,
					model: 7,
					input_tokens: ['x'],
					output_tokens: 7,
					duration_ms: true,
					cost_usd: '12',
					erased: 7,
					request_preview: '12',
					response_preview: 2.5
				},
				{
					id: '',
					kind: 'Search',
					model: '7',
					time: 'True ms',
					meter: 'bad',
					erased: true,
					status: '7',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: 2,
					seq: '',
					kind: 'constructor',
					name: '12',
					status: 0,
					model: true,
					input_tokens: 0,
					output_tokens: {},
					duration_ms: 3,
					cost_usd: 0.002,
					erased: 0,
					request_preview: ['x'],
					response_preview: '<b>x</b>'
				},
				{
					id: '2',
					seq: '',
					kind: 'constructor',
					name: '12',
					model: 'True',
					tokens: null,
					cost: '0.0020',
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: '0',
					tone: 'bad',
					preview: '<b>x</b>'
				}
			],
			[
				{
					seq: ['x'],
					kind: {},
					name: [],
					status: ['x'],
					model: '',
					output_tokens: 1,
					duration_ms: [],
					cost_usd: 0,
					erased: true,
					request_preview: [],
					response_preview: ['x']
				},
				{ id: '', model: null, cost: null, meter: 'bad', erased: true, tone: 'bad' }
			],
			[
				{
					seq: 100,
					status: { a: 1 },
					model: 1,
					input_tokens: 0,
					output_tokens: false,
					duration_ms: 0,
					erased: true,
					request_preview: '12',
					response_preview: []
				},
				{
					id: '',
					seq: '100',
					kind: '',
					name: '',
					model: '1',
					tokens: null,
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: [],
					seq: '',
					kind: '',
					name: false,
					status: '',
					model: false,
					input_tokens: 120,
					output_tokens: 2.5,
					duration_ms: 0,
					cost_usd: null,
					erased: 0,
					request_preview: 0,
					response_preview: '<b>x</b>'
				},
				{
					seq: '',
					kind: '',
					name: 'False',
					model: null,
					tokens: '122.5 tok',
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: '<b>x</b>'
				}
			],
			[
				{
					id: 1,
					seq: null,
					kind: 7,
					name: ['x'],
					model: true,
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: [],
					cost_usd: 2.5,
					erased: '12',
					request_preview: 2.5,
					response_preview: null
				},
				{
					id: '1',
					seq: 'None',
					kind: '7',
					model: 'True',
					tokens: '3 tok',
					cost: '2.5000',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: 100,
					seq: [],
					kind: 'decision',
					name: '<b>x</b>',
					status: '12',
					model: ['x'],
					input_tokens: 120,
					output_tokens: {},
					duration_ms: "it'sword",
					cost_usd: 1e-7,
					erased: true,
					request_preview: { a: 1 },
					response_preview: 7
				},
				{
					id: '100',
					kind: 'Decision',
					name: '<b>x</b>',
					cost: '0.0000',
					time: "it'sword ms",
					meter: 'bad',
					erased: true,
					status: '12',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: [],
					seq: true,
					kind: 'decision',
					name: false,
					status: 'ok',
					model: 'a/model',
					input_tokens: 120,
					output_tokens: '12',
					duration_ms: 3,
					request_preview: null,
					response_preview: 1
				},
				{
					seq: 'True',
					kind: 'Decision',
					name: 'False',
					model: 'a/model',
					cost: null,
					time: '3 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: '1'
				}
			],
			[
				{
					id: 100,
					seq: 2,
					kind: 'constructor',
					name: null,
					status: null,
					model: 2.5,
					input_tokens: 3,
					output_tokens: 0,
					cost_usd: 1,
					request_preview: true,
					response_preview: 'a/b?c=d&e#fa/b?c=d&e#f'
				},
				{
					id: '100',
					seq: '2',
					kind: 'constructor',
					name: 'None',
					model: '2.5',
					tokens: '3 tok',
					cost: '1.0000',
					time: ' ms',
					meter: 'bad',
					erased: false,
					status: 'None',
					tone: 'bad',
					preview: 'a/b?c=d&e#fa/b?c=d&e#f'
				}
			],
			[
				{
					id: ['x'],
					kind: 'tool',
					name: true,
					status: ['x'],
					model: [],
					input_tokens: 120,
					output_tokens: {},
					duration_ms: 0,
					cost_usd: 0.00015,
					erased: true,
					request_preview: null,
					response_preview: {}
				},
				{
					seq: '',
					kind: 'Tool',
					name: 'True',
					model: null,
					cost: '0.0001',
					time: '0 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					seq: '',
					kind: true,
					name: false,
					status: false,
					model: 2.5,
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: 1,
					cost_usd: '<b>x</b>',
					erased: false,
					request_preview: { a: 1 },
					response_preview: true
				},
				{
					id: '',
					seq: '',
					kind: 'True',
					name: 'False',
					model: '2.5',
					tokens: '3 tok',
					time: '1 ms',
					meter: 'bad',
					erased: false,
					status: 'False',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: 1,
					seq: '',
					kind: 7,
					name: ['x'],
					status: { a: 1 },
					model: 'a/model',
					input_tokens: 3,
					output_tokens: 1,
					duration_ms: 7,
					cost_usd: { a: 1 },
					erased: null,
					request_preview: { a: 1 },
					response_preview: 7
				},
				{
					id: '1',
					seq: '',
					kind: '7',
					model: 'a/model',
					tokens: '4 tok',
					time: '7 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 100,
					seq: 1,
					kind: 'constructor',
					name: '',
					status: 'problems',
					model: false,
					input_tokens: '\u00e9t\u00e9a/b?c=d&e#f',
					output_tokens: 1,
					duration_ms: ['x'],
					cost_usd: 1e-7,
					erased: " sp it's",
					request_preview: "\ud83d\ude00it's",
					response_preview: 7
				},
				{
					id: '100',
					seq: '1',
					kind: 'constructor',
					name: '',
					model: null,
					cost: '0.0000',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: '7'
				}
			],
			[
				{
					id: '\u00e9t\u00e9',
					seq: 2,
					kind: 'check',
					name: 'a & b',
					status: '12',
					model: 1,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: null,
					cost_usd: ['x'],
					erased: '',
					request_preview: {},
					response_preview: "<b>x</b>x'y(z)*!"
				},
				{
					id: '\u00e9t\u00e9',
					seq: '2',
					kind: 'Check',
					name: 'a & b',
					model: '1',
					tokens: null,
					time: 'None ms',
					meter: 'bad',
					erased: false,
					status: '12',
					tone: 'bad',
					preview: "<b>x</b>x'y(z)*!"
				}
			],
			[
				{
					id: 100,
					seq: 2.5,
					kind: 'check',
					name: ' sp a & b\ud83d\ude00\u00e9t\u00e9\u0422\u0435\u0441\u0442word',
					status: 'problems',
					model: {},
					input_tokens: 1,
					output_tokens: true,
					duration_ms: {},
					cost_usd: 1e-7,
					erased: '',
					request_preview: null,
					response_preview: 1
				},
				{
					id: '100',
					seq: '2.5',
					kind: 'Check',
					name: ' sp a & b\ud83d\ude00\u00e9t\u00e9\u0422\u0435\u0441\u0442word',
					model: null,
					tokens: '2 tok',
					cost: '0.0000',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: '1'
				}
			],
			[
				{
					id: null,
					seq: true,
					kind: 'other',
					name: ' sp ',
					status: 'running',
					model: [],
					input_tokens: 1,
					output_tokens: "it's88",
					duration_ms: ['x'],
					cost_usd: 1e22,
					erased: false,
					request_preview: ['x'],
					response_preview: 'a/b?c=d&e#f'
				},
				{
					id: 'None',
					seq: 'True',
					kind: 'other',
					name: ' sp ',
					model: null,
					cost: '10000000000000000000000.0000',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: 'a/b?c=d&e#f'
				}
			],
			[
				{
					id: 1,
					seq: [],
					name: ['x'],
					status: 'error',
					model: 'a/model',
					input_tokens: 3,
					duration_ms: 120,
					cost_usd: '\u0422\u0435\u0441\u0442',
					request_preview: 0,
					response_preview: []
				},
				{
					id: '1',
					kind: '',
					model: 'a/model',
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 'a & b',
					seq: 100,
					kind: 'decision',
					name: 2.5,
					status: 'problems',
					model: '\u00e9t\u00e9',
					input_tokens: true,
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: '12',
					erased: 0,
					request_preview: ['x'],
					response_preview: '\ud83d\ude00worda & b'
				},
				{
					id: 'a & b',
					seq: '100',
					kind: 'Decision',
					name: '2.5',
					model: '\u00e9t\u00e9',
					tokens: '121 tok',
					time: '3 ms',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: '\ud83d\ude00worda & b'
				}
			],
			[
				{
					id: null,
					kind: null,
					name: 0,
					status: '12',
					model: false,
					input_tokens: 120,
					output_tokens: [],
					duration_ms: null,
					cost_usd: 0.03125,
					request_preview: false,
					response_preview: 'word\u00e9t\u00e9'
				},
				{
					id: 'None',
					seq: '',
					kind: 'None',
					name: '0',
					model: null,
					cost: '0.0312',
					time: 'None ms',
					meter: 'bad',
					erased: false,
					status: '12',
					tone: 'bad',
					preview: 'word\u00e9t\u00e9'
				}
			],
			[
				{
					id: 1,
					seq: "it'sword",
					kind: { a: 1 },
					name: null,
					model: 0,
					input_tokens: {},
					output_tokens: null,
					duration_ms: 2.5,
					cost_usd: 0.00015,
					erased: 'wordword',
					request_preview: "word\ud83d\ude00a & bit's",
					response_preview: 'a & b\ud83d\ude00a/b?c=d&e#f'
				},
				{
					id: '1',
					seq: "it'sword",
					name: 'None',
					model: null,
					tokens: null,
					cost: '0.0001',
					time: '2.5 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: 'a & b\ud83d\ude00a/b?c=d&e#f'
				}
			],
			[
				{
					id: { a: 1 },
					seq: 2.5,
					kind: 'decision',
					name: 1,
					status: 'running',
					model: 'a/model',
					input_tokens: {},
					output_tokens: {},
					duration_ms: 3,
					erased: 1
				},
				{
					seq: '2.5',
					kind: 'Decision',
					name: '1',
					model: 'a/model',
					tokens: null,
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
					id: 1,
					seq: ['x'],
					name: 7,
					status: 'ok',
					model: {},
					input_tokens: {},
					output_tokens: 'a/b?c=d&e#f',
					duration_ms: 1,
					cost_usd: 2.5,
					erased: "it's",
					response_preview: '<b>x</b>'
				},
				{
					id: '1',
					kind: '',
					name: '7',
					model: null,
					cost: '2.5000',
					time: '1 ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: '<b>x</b>'
				}
			],
			[
				{
					id: { a: 1 },
					seq: false,
					kind: 'tool',
					name: {},
					status: 'problems',
					model: {},
					input_tokens: 0,
					duration_ms: null,
					erased: false,
					request_preview: '\u0422\u0435\u0441\u04426<b>x</b>word',
					response_preview: "x'y(z)*!"
				},
				{
					seq: 'False',
					kind: 'Tool',
					model: null,
					tokens: null,
					cost: null,
					time: 'None ms',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: "x'y(z)*!"
				}
			],
			[
				{
					name: 0,
					status: 'running',
					model: ['x'],
					input_tokens: 120,
					output_tokens: null,
					duration_ms: { a: 1 },
					cost_usd: '12',
					erased: false,
					request_preview: "0x'y(z)*!",
					response_preview: true
				},
				{
					id: '',
					seq: '',
					kind: '',
					name: '0',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: [],
					seq: 100,
					kind: false,
					name: 7,
					status: 'error',
					model: 'a/model',
					input_tokens: 120,
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: { a: 1 },
					erased: null,
					request_preview: "\u0422\u0435\u0441\u0442it'sa & b",
					response_preview: { a: 1 }
				},
				{
					seq: '100',
					kind: 'False',
					name: '7',
					model: 'a/model',
					tokens: '120 tok',
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: ['x'],
					kind: 'constructor',
					name: 7,
					status: '',
					model: null,
					input_tokens: 1,
					output_tokens: 3,
					duration_ms: 'a/b?c=d&e#f',
					cost_usd: 0.03125,
					erased: '',
					request_preview: '',
					response_preview: ['x']
				},
				{
					seq: '',
					kind: 'constructor',
					name: '7',
					model: null,
					tokens: '4 tok',
					cost: '0.0312',
					time: 'a/b?c=d&e#f ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: null,
					seq: '\u00e9t\u00e9word\u0422\u0435\u0441\u0442',
					kind: 0,
					name: 2.5,
					status: '12',
					input_tokens: 3,
					output_tokens: 0,
					cost_usd: 0.03125,
					erased: true,
					request_preview: true,
					response_preview: true
				},
				{
					id: 'None',
					seq: '\u00e9t\u00e9word\u0422\u0435\u0441\u0442',
					kind: '0',
					name: '2.5',
					model: null,
					tokens: '3 tok',
					cost: '0.0312',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '12',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: 2,
					kind: 'llm',
					name: "it'sa/b?c=d&e#f\ud83d\ude00\ud83d\ude00a/b?c=d&e#f",
					status: 'running',
					model: 'a/model',
					input_tokens: 7,
					output_tokens: {},
					duration_ms: 3,
					cost_usd: 0.002,
					request_preview: ['x'],
					response_preview: '\u0422\u0435\u0441\u0442 sp \ud83d\ude00 sp \ud83d\ude006a & b'
				},
				{
					id: '2',
					seq: '',
					kind: 'AI',
					name: "it'sa/b?c=d&e#f\ud83d\ude00\ud83d\ude00a/b?c=d&e#f",
					model: 'a/model',
					cost: '0.0020',
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: '\u0422\u0435\u0441\u0442 sp \ud83d\ude00 sp \ud83d\ude006a & b'
				}
			],
			[
				{
					seq: { a: 1 },
					kind: 'rag',
					name: " sp it'sword sp ",
					status: 7,
					model: 7,
					output_tokens: 0,
					duration_ms: '12',
					erased: true,
					request_preview: ['x'],
					response_preview: '12'
				},
				{
					id: '',
					kind: 'Search',
					name: " sp it'sword sp ",
					model: '7',
					tokens: null,
					cost: null,
					time: '12 ms',
					meter: 'bad',
					erased: true,
					status: '7',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: null,
					seq: 2.5,
					kind: 'other',
					name: 7,
					status: false,
					model: 'a/model',
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 1e-7,
					erased: false,
					response_preview: {}
				},
				{
					id: 'None',
					seq: '2.5',
					kind: 'other',
					name: '7',
					model: 'a/model',
					tokens: null,
					cost: '0.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: 'False',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 1,
					seq: 0,
					kind: 'decision',
					name: '',
					status: 'ok',
					model: 0,
					input_tokens: 120,
					output_tokens: 3,
					duration_ms: "25x'y(z)*!",
					cost_usd: '',
					erased: "84\ud83d\ude00it'sx'y(z)*!",
					request_preview: 2.5,
					response_preview: ['x']
				},
				{
					id: '1',
					seq: '0',
					kind: 'Decision',
					name: '',
					model: null,
					tokens: '123 tok',
					cost: null,
					time: "25x'y(z)*! ms",
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					seq: 'a/b?c=d&e#f',
					kind: 'llm',
					name: ' sp ',
					status: 'problems',
					model: 2.5,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: '12',
					erased: 7,
					response_preview: "x'y(z)*!it's sp it's"
				},
				{
					id: '',
					seq: 'a/b?c=d&e#f',
					kind: 'AI',
					name: ' sp ',
					model: '2.5',
					tokens: null,
					cost: null,
					time: '12 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: "x'y(z)*!it's sp it's"
				}
			],
			[
				{
					id: 7,
					seq: '12',
					kind: 7,
					name: '',
					status: 'error',
					model: 1,
					input_tokens: '',
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: '',
					erased: false,
					request_preview: "\u00e9t\u00e9 sp x'y(z)*!",
					response_preview: ''
				},
				{
					id: '7',
					seq: '12',
					kind: '7',
					name: '',
					model: '1',
					cost: null,
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad',
					preview: "\u00e9t\u00e9 sp x'y(z)*!"
				}
			],
			[
				{
					id: 2,
					seq: { a: 1 },
					kind: 'tool',
					name: '',
					status: 2.5,
					input_tokens: 3,
					output_tokens: ['x'],
					duration_ms: 3,
					cost_usd: 0.03125,
					erased: '',
					request_preview: 2.5,
					response_preview: null
				},
				{
					id: '2',
					kind: 'Tool',
					name: '',
					model: null,
					cost: '0.0312',
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: '2.5',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: 0,
					seq: 2.5,
					kind: 'tool',
					name: 'a/b?c=d&e#f',
					model: 'a/model',
					input_tokens: true,
					output_tokens: 120,
					duration_ms: '<b>x</b>',
					erased: "x'y(z)*!",
					request_preview: null,
					response_preview: "word\u0422\u0435\u0441\u0442it'sword"
				},
				{
					id: '0',
					seq: '2.5',
					kind: 'Tool',
					name: 'a/b?c=d&e#f',
					model: 'a/model',
					tokens: '121 tok',
					cost: null,
					time: '<b>x</b> ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: "word\u0422\u0435\u0441\u0442it'sword"
				}
			],
			[
				{
					id: 100,
					seq: null,
					kind: 'llm',
					name: 7,
					status: {},
					model: 'a/model',
					input_tokens: '12',
					output_tokens: null,
					duration_ms: 1,
					cost_usd: 1e-7,
					erased: 7,
					request_preview: 2.5
				},
				{
					id: '100',
					seq: 'None',
					kind: 'AI',
					name: '7',
					model: 'a/model',
					cost: '0.0000',
					time: '1 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: null,
					name: [],
					status: true,
					model: 'a/model',
					input_tokens: 3,
					output_tokens: '\u0422\u0435\u0441\u0442',
					duration_ms: '\ud83d\ude00\u00e9t\u00e955',
					cost_usd: 1,
					erased: true,
					request_preview: true,
					response_preview: 2.5
				},
				{
					id: 'None',
					seq: '',
					kind: '',
					model: 'a/model',
					cost: '1.0000',
					time: '\ud83d\ude00\u00e9t\u00e955 ms',
					meter: 'bad',
					erased: true,
					status: 'True',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: [],
					seq: 2,
					kind: null,
					name: false,
					status: 'word',
					model: '',
					input_tokens: "66x'y(z)*!",
					output_tokens: 2.5,
					duration_ms: 1,
					cost_usd: [],
					erased: 1,
					request_preview: [],
					response_preview: "\u00e9t\u00e9 sp it's93"
				},
				{
					seq: '2',
					kind: 'None',
					name: 'False',
					model: null,
					cost: null,
					time: '1 ms',
					meter: 'bad',
					erased: true,
					status: 'word',
					tone: 'bad',
					preview: "\u00e9t\u00e9 sp it's93"
				}
			],
			[
				{
					id: {},
					seq: '<b>x</b>\ud83d\ude00',
					kind: 2.5,
					name: true,
					status: 0,
					model: ['x'],
					input_tokens: 2.5,
					output_tokens: '12',
					cost_usd: 0.03125,
					erased: '12',
					request_preview: false,
					response_preview: true
				},
				{
					seq: '<b>x</b>\ud83d\ude00',
					kind: '2.5',
					name: 'True',
					cost: '0.0312',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '0',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: ['x'],
					seq: ' sp \u0422\u0435\u0441\u0442',
					kind: 'tool',
					name: {},
					status: ['x'],
					model: true,
					input_tokens: [],
					output_tokens: 1,
					duration_ms: 0,
					cost_usd: false,
					erased: [],
					request_preview: ['x'],
					response_preview: 2.5
				},
				{
					seq: ' sp \u0422\u0435\u0441\u0442',
					kind: 'Tool',
					model: 'True',
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: ['x'],
					seq: 100,
					kind: false,
					name: "a/b?c=d&e#fx'y(z)*!",
					status: 'ok',
					model: 1,
					input_tokens: 0,
					output_tokens: 7,
					duration_ms: 3,
					cost_usd: '12',
					erased: 2.5,
					request_preview: 7,
					response_preview: []
				},
				{
					seq: '100',
					kind: 'False',
					name: "a/b?c=d&e#fx'y(z)*!",
					model: '1',
					tokens: '7 tok',
					time: '3 ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: '7'
				}
			],
			[
				{
					id: ['x'],
					seq: ['x'],
					kind: 'check',
					name: ' sp \u00e9t\u00e9<b>x</b>',
					status: '',
					model: 'a/model',
					input_tokens: false,
					output_tokens: 3,
					duration_ms: '12',
					cost_usd: null,
					erased: false,
					request_preview: null,
					response_preview: 2.5
				},
				{
					kind: 'Check',
					name: ' sp \u00e9t\u00e9<b>x</b>',
					model: 'a/model',
					tokens: '3 tok',
					cost: null,
					time: '12 ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: 2.5,
					seq: 1,
					kind: 'decision',
					name: [],
					status: '',
					model: 7,
					input_tokens: false,
					output_tokens: { a: 1 },
					duration_ms: 120,
					cost_usd: 0.03125,
					request_preview: null,
					response_preview: 7
				},
				{
					id: '2.5',
					seq: '1',
					kind: 'Decision',
					model: '7',
					cost: '0.0312',
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 2,
					seq: 7,
					kind: 2.5,
					name: '12',
					status: 2.5,
					model: 2.5,
					input_tokens: 120,
					output_tokens: '\u0422\u0435\u0441\u0442',
					cost_usd: [],
					erased: 7,
					response_preview: 7
				},
				{
					id: '2',
					seq: '7',
					kind: '2.5',
					name: '12',
					model: '2.5',
					cost: null,
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 100,
					seq: '\u0422\u0435\u0441\u0442',
					kind: 'constructor',
					name: {},
					status: 'a/b?c=d&e#f',
					model: ['x'],
					input_tokens: 2.5,
					output_tokens: { a: 1 },
					duration_ms: false,
					cost_usd: 0.00015,
					erased: true,
					request_preview: '',
					response_preview: '<b>x</b> sp <b>x</b>'
				},
				{
					id: '100',
					seq: '\u0422\u0435\u0441\u0442',
					kind: 'constructor',
					cost: '0.0001',
					time: 'False ms',
					meter: 'bad',
					erased: true,
					status: 'a/b?c=d&e#f',
					tone: 'bad',
					preview: '<b>x</b> sp <b>x</b>'
				}
			],
			[
				{
					id: 2.5,
					seq: 2,
					kind: true,
					name: 7,
					status: 'ok',
					input_tokens: 120,
					output_tokens: '12',
					duration_ms: true,
					cost_usd: {},
					erased: '12',
					request_preview: true,
					response_preview: ['x']
				},
				{
					id: '2.5',
					seq: '2',
					kind: 'True',
					name: '7',
					model: null,
					cost: null,
					time: 'True ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					seq: '',
					kind: 2.5,
					name: true,
					status: [],
					model: false,
					input_tokens: true,
					duration_ms: 0,
					erased: 7,
					request_preview: 0,
					response_preview: 1
				},
				{
					id: '',
					seq: '',
					kind: '2.5',
					name: 'True',
					model: null,
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: null,
					seq: 100,
					kind: 'constructor',
					name: ['x'],
					status: 'problems',
					model: ['x'],
					input_tokens: '12',
					output_tokens: 7,
					duration_ms: [],
					cost_usd: 2.5,
					erased: {},
					request_preview: "it'sx'y(z)*!55",
					response_preview: ''
				},
				{
					id: 'None',
					seq: '100',
					kind: 'constructor',
					cost: '2.5000',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: "it'sx'y(z)*!55"
				}
			],
			[
				{
					id: 2,
					seq: [],
					name: true,
					status: 'error',
					input_tokens: true,
					output_tokens: ['x'],
					duration_ms: 1,
					cost_usd: null,
					erased: 7,
					request_preview: [],
					response_preview: "\u00e9t\u00e9\ud83d\ude00x'y(z)*!"
				},
				{
					id: '2',
					kind: '',
					name: 'True',
					model: null,
					cost: null,
					time: '1 ms',
					meter: 'bad',
					erased: true,
					status: 'error',
					tone: 'bad',
					preview: "\u00e9t\u00e9\ud83d\ude00x'y(z)*!"
				}
			],
			[
				{
					id: {},
					seq: { a: 1 },
					kind: 'llm',
					name: 1,
					status: { a: 1 },
					model: 'a/model',
					output_tokens: {},
					duration_ms: '12',
					cost_usd: { a: 1 },
					erased: false,
					request_preview: '\u0422\u0435\u0441\u0442\ud83d\ude00a & ba/b?c=d&e#f',
					response_preview: 2.5
				},
				{
					kind: 'AI',
					name: '1',
					model: 'a/model',
					tokens: null,
					time: '12 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: 1,
					kind: false,
					name: 2.5,
					status: 'ok',
					model: 'a/model',
					input_tokens: 0,
					output_tokens: {},
					duration_ms: 0,
					cost_usd: 0.03125,
					erased: false,
					request_preview: 2.5
				},
				{
					id: '1',
					seq: '',
					kind: 'False',
					name: '2.5',
					model: 'a/model',
					tokens: null,
					cost: '0.0312',
					time: '0 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: '2.5'
				}
			],
			[
				{
					seq: 1,
					kind: 'check',
					name: 7,
					status: 7,
					model: 0,
					input_tokens: 120,
					output_tokens: false,
					duration_ms: 120,
					cost_usd: 1e22,
					erased: 7,
					response_preview: {}
				},
				{
					id: '',
					seq: '1',
					kind: 'Check',
					name: '7',
					model: null,
					tokens: '120 tok',
					cost: '10000000000000000000000.0000',
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: '7',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 2,
					seq: '12',
					kind: 'rag',
					name: { a: 1 },
					status: 'error',
					model: 'a/model',
					input_tokens: ['x'],
					output_tokens: 120,
					duration_ms: 7,
					erased: 0,
					request_preview: 0,
					response_preview: "it's<b>x</b>it'sa & b"
				},
				{
					id: '2',
					seq: '12',
					kind: 'Search',
					model: 'a/model',
					cost: null,
					time: '7 ms',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad',
					preview: "it's<b>x</b>it'sa & b"
				}
			],
			[
				{
					id: '12',
					seq: 1,
					kind: { a: 1 },
					name: 1,
					status: 7,
					model: {},
					output_tokens: 7,
					duration_ms: 120,
					cost_usd: '',
					erased: 1,
					request_preview: 2.5,
					response_preview: 2.5
				},
				{
					id: '12',
					seq: '1',
					name: '1',
					model: null,
					cost: null,
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: '7',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: 1,
					seq: 100,
					kind: 'constructor',
					name: ['x'],
					status: 'problems',
					model: true,
					input_tokens: { a: 1 },
					output_tokens: 1,
					duration_ms: [],
					cost_usd: 0.002,
					erased: ['x'],
					response_preview: null
				},
				{
					id: '1',
					seq: '100',
					kind: 'constructor',
					model: 'True',
					cost: '0.0020',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: null
				}
			],
			[
				{
					id: 0,
					seq: 0,
					kind: 'rag',
					name: 'a/b?c=d&e#f',
					status: {},
					model: ['x'],
					input_tokens: false,
					duration_ms: null,
					cost_usd: 1e22,
					erased: true,
					request_preview: '',
					response_preview: null
				},
				{
					id: '0',
					seq: '0',
					kind: 'Search',
					name: 'a/b?c=d&e#f',
					tokens: null,
					cost: '10000000000000000000000.0000',
					time: 'None ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 2,
					seq: 2,
					kind: 7,
					name: ['x'],
					status: 'error',
					model: '',
					input_tokens: '31word',
					output_tokens: 0,
					cost_usd: 1,
					erased: [],
					request_preview: 1,
					response_preview: null
				},
				{
					id: '2',
					seq: '2',
					kind: '7',
					model: null,
					cost: '1.0000',
					time: ' ms',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: 1,
					seq: 7,
					kind: 'decision',
					name: "\u0422\u0435\u0441\u0442x'y(z)*!",
					status: {},
					model: '12',
					input_tokens: 0,
					output_tokens: true,
					duration_ms: null,
					cost_usd: '12',
					erased: 0,
					request_preview: {},
					response_preview: "x'y(z)*!a & b"
				},
				{
					id: '1',
					seq: '7',
					kind: 'Decision',
					name: "\u0422\u0435\u0441\u0442x'y(z)*!",
					model: '12',
					tokens: '1 tok',
					time: 'None ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: "x'y(z)*!a & b"
				}
			],
			[
				{
					id: 0,
					seq: '',
					kind: 'check',
					name: 1,
					status: 1,
					model: 'a/model',
					input_tokens: null,
					duration_ms: 120,
					cost_usd: 0.002,
					erased: true,
					request_preview: [],
					response_preview: { a: 1 }
				},
				{
					id: '0',
					seq: '',
					kind: 'Check',
					name: '1',
					model: 'a/model',
					tokens: null,
					cost: '0.0020',
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: '1',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					seq: 1,
					kind: 'constructor',
					name: 7,
					status: 1,
					model: [],
					input_tokens: null,
					output_tokens: "a & b\ud83d\ude00\ud83d\ude00it's",
					cost_usd: false,
					erased: true,
					response_preview: null
				},
				{
					id: '12',
					seq: '1',
					kind: 'constructor',
					name: '7',
					model: null,
					cost: null,
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '1',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 1,
					seq: null,
					kind: [],
					name: 0,
					status: { a: 1 },
					model: [],
					input_tokens: true,
					output_tokens: '',
					duration_ms: 3,
					cost_usd: '12',
					erased: true,
					request_preview: '\ud83d\ude00 sp \u00e9t\u00e9 sp \u0422\u0435\u0441\u0442',
					response_preview: 1
				},
				{
					id: '1',
					seq: 'None',
					name: '0',
					model: null,
					time: '3 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: {},
					seq: 2,
					kind: 'llm',
					name: null,
					status: 7,
					model: false,
					input_tokens: 1,
					output_tokens: 0,
					duration_ms: { a: 1 },
					cost_usd: 1e-7,
					request_preview: null,
					response_preview: 1
				},
				{
					seq: '2',
					kind: 'AI',
					name: 'None',
					model: null,
					tokens: '1 tok',
					cost: '0.0000',
					meter: 'bad',
					erased: false,
					status: '7',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					seq: 100,
					kind: '12',
					name: '12',
					status: ['x'],
					model: ['x'],
					input_tokens: null,
					output_tokens: 7,
					duration_ms: 3,
					cost_usd: 7,
					erased: false,
					request_preview: 'word\ud83d\ude00<b>x</b>word',
					response_preview: 7
				},
				{
					id: '',
					seq: '100',
					kind: '12',
					name: '12',
					cost: '7.0000',
					time: '3 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 1,
					seq: 2,
					name: '',
					status: 'ok',
					model: 'a/model',
					input_tokens: 7,
					output_tokens: 1,
					duration_ms: [],
					cost_usd: 0.002,
					erased: 0,
					request_preview: '',
					response_preview: "a & bit's"
				},
				{
					id: '1',
					seq: '2',
					kind: '',
					name: '',
					model: 'a/model',
					tokens: '8 tok',
					cost: '0.0020',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: "a & bit's"
				}
			],
			[
				{
					id: 100,
					seq: {},
					kind: 'check',
					name: '\ud83d\ude00<b>x</b>a/b?c=d&e#f',
					status: '',
					model: "it's",
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: '\ud83d\ude00 sp ',
					cost_usd: 1e22,
					erased: null,
					request_preview: '12',
					response_preview: null
				},
				{
					id: '100',
					kind: 'Check',
					name: '\ud83d\ude00<b>x</b>a/b?c=d&e#f',
					model: "it's",
					tokens: null,
					cost: '10000000000000000000000.0000',
					time: '\ud83d\ude00 sp  ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: true,
					seq: true,
					kind: 'other',
					name: null,
					status: 1,
					model: 2.5,
					input_tokens: 2.5,
					output_tokens: "x'y(z)*!",
					duration_ms: 120,
					cost_usd: false,
					erased: false,
					request_preview: [],
					response_preview: false
				},
				{
					id: 'True',
					seq: 'True',
					kind: 'other',
					name: 'None',
					model: '2.5',
					cost: null,
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: '1',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 100,
					seq: 2.5,
					kind: 'check',
					name: 1,
					status: 'problems',
					model: [],
					input_tokens: 2.5,
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: '12',
					erased: 1,
					request_preview: 7,
					response_preview: "\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442wordx'y(z)*!"
				},
				{
					id: '100',
					seq: '2.5',
					kind: 'Check',
					name: '1',
					model: null,
					tokens: '2.5 tok',
					time: '120 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: "\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442wordx'y(z)*!"
				}
			],
			[
				{
					id: {},
					seq: 2,
					kind: {},
					name: "x'y(z)*!",
					status: 'running',
					model: [],
					input_tokens: {},
					output_tokens: '',
					duration_ms: 2.5,
					cost_usd: 1e22,
					erased: true,
					request_preview: "a/b?c=d&e#fit'sa & b",
					response_preview: "73a & bx'y(z)*!x'y(z)*!"
				},
				{
					seq: '2',
					name: "x'y(z)*!",
					model: null,
					tokens: null,
					cost: '10000000000000000000000.0000',
					time: '2.5 ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad',
					preview: "73a & bx'y(z)*!x'y(z)*!"
				}
			],
			[
				{
					id: 1,
					seq: '12',
					kind: '12',
					name: 7,
					status: 'error',
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: '',
					erased: 1,
					request_preview: 7,
					response_preview: 7
				},
				{
					id: '1',
					seq: '12',
					kind: '12',
					name: '7',
					model: null,
					tokens: null,
					cost: null,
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
					id: 100,
					seq: 100,
					kind: 'other',
					name: '<b>x</b>',
					status: null,
					model: '12',
					input_tokens: 120,
					output_tokens: '',
					duration_ms: '',
					cost_usd: 0.002,
					erased: false,
					response_preview: '<b>x</b>'
				},
				{
					id: '100',
					seq: '100',
					kind: 'other',
					name: '<b>x</b>',
					model: '12',
					cost: '0.0020',
					time: ' ms',
					meter: 'bad',
					erased: false,
					status: 'None',
					tone: 'bad',
					preview: '<b>x</b>'
				}
			],
			[
				{
					id: 7,
					seq: 100,
					kind: 'llm',
					name: true,
					status: "it's<b>x</b>",
					model: '\u0422\u0435\u0441\u0442\ud83d\ude00word',
					input_tokens: [],
					output_tokens: 3,
					duration_ms: true,
					cost_usd: 0.03125,
					erased: '',
					request_preview: 0,
					response_preview: []
				},
				{
					id: '7',
					seq: '100',
					kind: 'AI',
					name: 'True',
					model: '\u0422\u0435\u0441\u0442\ud83d\ude00word',
					cost: '0.0312',
					time: 'True ms',
					meter: 'bad',
					erased: false,
					status: "it's<b>x</b>",
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 2,
					seq: { a: 1 },
					kind: { a: 1 },
					name: '12',
					status: null,
					model: "x'y(z)*!",
					input_tokens: null,
					output_tokens: {},
					cost_usd: true,
					erased: true,
					request_preview: 'a/b?c=d&e#f',
					response_preview: ['x']
				},
				{
					id: '2',
					name: '12',
					model: "x'y(z)*!",
					tokens: null,
					cost: '1.0000',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad'
				}
			],
			[
				{
					id: 'a & b',
					seq: 2,
					kind: null,
					name: [],
					status: 'running',
					model: 'a/model',
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: null,
					cost_usd: { a: 1 },
					erased: null,
					request_preview: true,
					response_preview: null
				},
				{
					id: 'a & b',
					seq: '2',
					kind: 'None',
					model: 'a/model',
					tokens: null,
					time: 'None ms',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: 2,
					seq: [],
					kind: 'decision',
					name: '72\u00e9t\u00e9',
					status: 'ok',
					model: 2.5,
					input_tokens: 120,
					output_tokens: '',
					duration_ms: 'word',
					cost_usd: null,
					erased: true,
					request_preview: { a: 1 },
					response_preview: 'a & b84word\u00e9t\u00e9'
				},
				{
					id: '2',
					kind: 'Decision',
					name: '72\u00e9t\u00e9',
					model: '2.5',
					cost: null,
					time: 'word ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: 'a & b84word\u00e9t\u00e9'
				}
			],
			[
				{
					id: null,
					seq: 100,
					kind: 1,
					name: 2.5,
					status: null,
					model: false,
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: '',
					cost_usd: 1e-7,
					erased: '12',
					request_preview: '',
					response_preview: true
				},
				{
					id: 'None',
					seq: '100',
					kind: '1',
					name: '2.5',
					model: null,
					tokens: '123 tok',
					cost: '0.0000',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					seq: 2,
					kind: {},
					status: true,
					model: 'a/model',
					input_tokens: 3,
					output_tokens: false,
					duration_ms: [],
					cost_usd: 1e-7,
					erased: [],
					response_preview: 0
				},
				{
					id: '',
					seq: '2',
					name: '',
					model: 'a/model',
					tokens: '3 tok',
					cost: '0.0000',
					meter: 'bad',
					erased: false,
					status: 'True',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 1,
					seq: { a: 1 },
					kind: [],
					name: '12',
					status: 'error',
					model: 1,
					input_tokens: 3,
					output_tokens: 3,
					duration_ms: false,
					cost_usd: 0.03125,
					erased: { a: 1 },
					request_preview: 7,
					response_preview: true
				},
				{
					id: '1',
					name: '12',
					model: '1',
					tokens: '6 tok',
					cost: '0.0312',
					time: 'False ms',
					meter: 'bad',
					erased: true,
					status: 'error',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: 2,
					seq: '12',
					kind: 'check',
					name: 1,
					status: '',
					model: 'a/model',
					input_tokens: 2.5,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: '\u00e9t\u00e9 sp ',
					erased: {},
					response_preview: []
				},
				{
					id: '2',
					seq: '12',
					kind: 'Check',
					name: '1',
					model: 'a/model',
					tokens: '2.5 tok',
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: false,
					seq: ['x'],
					kind: 'llm',
					name: 0,
					status: 'error',
					model: true,
					input_tokens: [],
					output_tokens: false,
					duration_ms: 0,
					cost_usd: '12',
					erased: [],
					request_preview: [],
					response_preview: {}
				},
				{
					id: 'False',
					kind: 'AI',
					name: '0',
					model: 'True',
					tokens: null,
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 2,
					seq: 2,
					kind: 0,
					name: '\u0422\u0435\u0441\u0442',
					status: ['x'],
					model: true,
					input_tokens: ['x'],
					output_tokens: [],
					duration_ms: null,
					cost_usd: 0.03125,
					erased: null,
					request_preview: 'a/b?c=d&e#f',
					response_preview: true
				},
				{
					id: '2',
					seq: '2',
					kind: '0',
					name: '\u0422\u0435\u0441\u0442',
					model: 'True',
					cost: '0.0312',
					time: 'None ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: [],
					seq: 100,
					kind: 'constructor',
					name: '<b>x</b>',
					model: 'a/model',
					input_tokens: true,
					output_tokens: 0,
					duration_ms: [],
					cost_usd: false,
					erased: true,
					request_preview: '\ud83d\ude00\u00e9t\u00e9<b>x</b>a/b?c=d&e#f',
					response_preview: ['x']
				},
				{
					seq: '100',
					kind: 'constructor',
					name: '<b>x</b>',
					model: 'a/model',
					tokens: '1 tok',
					cost: null,
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 100,
					seq: ['x'],
					kind: 'rag',
					name: 7,
					status: 'running',
					model: 'a/model',
					input_tokens: [],
					output_tokens: 2.5,
					duration_ms: 1,
					cost_usd: '',
					erased: '\u0422\u0435\u0441\u0442 sp \ud83d\ude00',
					request_preview: 2.5,
					response_preview: 0
				},
				{
					id: '100',
					kind: 'Search',
					name: '7',
					model: 'a/model',
					cost: null,
					time: '1 ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					seq: 7,
					kind: 'other',
					name: false,
					status: 7,
					model: 0,
					output_tokens: null,
					duration_ms: 0,
					cost_usd: true,
					erased: [],
					response_preview: "x'y(z)*!word\u00e9t\u00e9a/b?c=d&e#f"
				},
				{
					id: '',
					seq: '7',
					kind: 'other',
					name: 'False',
					model: null,
					tokens: null,
					cost: '1.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: '7',
					tone: 'bad',
					preview: "x'y(z)*!word\u00e9t\u00e9a/b?c=d&e#f"
				}
			],
			[
				{
					id: [],
					kind: 0,
					name: 'a/b?c=d&e#f\ud83d\ude00a/b?c=d&e#f',
					status: 'running',
					model: false,
					output_tokens: 0,
					duration_ms: true,
					cost_usd: 2.5,
					erased: 0,
					request_preview: ['x'],
					response_preview: 'a & b'
				},
				{
					seq: '',
					kind: '0',
					name: 'a/b?c=d&e#f\ud83d\ude00a/b?c=d&e#f',
					model: null,
					tokens: null,
					cost: '2.5000',
					time: 'True ms',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: 'a & b'
				}
			],
			[
				{
					id: '\u0422\u0435\u0441\u0442',
					seq: 100,
					kind: 'tool',
					name: ['x'],
					status: false,
					model: 7,
					input_tokens: '',
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 1e22,
					request_preview: 'a/b?c=d&e#f',
					response_preview: 7
				},
				{
					id: '\u0422\u0435\u0441\u0442',
					seq: '100',
					kind: 'Tool',
					model: '7',
					tokens: null,
					cost: '10000000000000000000000.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: 'False',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: true,
					seq: 1,
					kind: '12',
					name: [],
					status: null,
					model: null,
					cost_usd: '12',
					erased: { a: 1 },
					request_preview: { a: 1 },
					response_preview: "it'sword sp \ud83d\ude00\u00e9t\u00e9it's"
				},
				{
					id: 'True',
					seq: '1',
					kind: '12',
					model: null,
					tokens: null,
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad',
					preview: "it'sword sp \ud83d\ude00\u00e9t\u00e9it's"
				}
			],
			[
				{
					seq: null,
					kind: 'tool',
					name: '58\u0422\u0435\u0441\u0442a & b',
					status: 'ok',
					model: 2.5,
					input_tokens: 3,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 1e22,
					erased: 0,
					response_preview: { a: 1 }
				},
				{
					id: '',
					seq: 'None',
					kind: 'Tool',
					name: '58\u0422\u0435\u0441\u0442a & b',
					model: '2.5',
					tokens: '3 tok',
					cost: '10000000000000000000000.0000',
					time: '0 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 100,
					seq: true,
					kind: false,
					status: 'ok',
					model: '12',
					input_tokens: 120,
					output_tokens: null,
					duration_ms: {},
					cost_usd: ['x'],
					erased: 1,
					request_preview: false,
					response_preview: { a: 1 }
				},
				{
					id: '100',
					seq: 'True',
					kind: 'False',
					name: '',
					model: '12',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 1,
					seq: '12',
					kind: 2.5,
					name: 0,
					status: 2.5,
					model: '',
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: 7,
					cost_usd: 1e22,
					erased: {},
					request_preview: { a: 1 },
					response_preview: "44x'y(z)*!\u0422\u0435\u0441\u0442<b>x</b>"
				},
				{
					id: '1',
					seq: '12',
					kind: '2.5',
					name: '0',
					model: null,
					tokens: null,
					cost: '10000000000000000000000.0000',
					time: '7 ms',
					meter: 'bad',
					erased: false,
					status: '2.5',
					tone: 'bad',
					preview: "44x'y(z)*!\u0422\u0435\u0441\u0442<b>x</b>"
				}
			],
			[
				{
					seq: false,
					kind: 7,
					name: ['x'],
					status: 1,
					model: {},
					input_tokens: "\u00e9t\u00e9it's\ud83d\ude00\u00e9t\u00e9",
					output_tokens: 7,
					duration_ms: null,
					cost_usd: 0.03125,
					erased: {},
					request_preview: 0,
					response_preview: 2.5
				},
				{
					id: '',
					seq: 'False',
					kind: '7',
					model: null,
					cost: '0.0312',
					time: 'None ms',
					meter: 'bad',
					erased: false,
					status: '1',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: 100,
					seq: 2,
					kind: 'rag',
					name: true,
					status: 'running',
					model: "x'y(z)*!a & b",
					output_tokens: 0,
					duration_ms: { a: 1 },
					cost_usd: 0,
					request_preview: { a: 1 },
					response_preview: ''
				},
				{
					id: '100',
					seq: '2',
					kind: 'Search',
					name: 'True',
					model: "x'y(z)*!a & b",
					tokens: null,
					cost: null,
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad'
				}
			],
			[
				{
					id: 100,
					kind: 'rag',
					name: '\u00e9t\u00e9 sp a/b?c=d&e#f\u00e9t\u00e9',
					status: ['x'],
					model: 1,
					input_tokens: 1,
					output_tokens: '12',
					duration_ms: { a: 1 },
					cost_usd: 0.002,
					erased: 2.5,
					request_preview: { a: 1 },
					response_preview: '12'
				},
				{
					id: '100',
					seq: '',
					kind: 'Search',
					name: '\u00e9t\u00e9 sp a/b?c=d&e#f\u00e9t\u00e9',
					model: '1',
					cost: '0.0020',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: 1,
					seq: 1,
					kind: 'check',
					name: "\u0422\u0435\u0441\u0442576\u00e9t\u00e9\u00e9t\u00e9x'y(z)*!",
					status: { a: 1 },
					model: true,
					input_tokens: '',
					duration_ms: 7,
					cost_usd: { a: 1 },
					erased: 2.5,
					request_preview: 7,
					response_preview: 1
				},
				{
					id: '1',
					seq: '1',
					kind: 'Check',
					name: "\u0422\u0435\u0441\u0442576\u00e9t\u00e9\u00e9t\u00e9x'y(z)*!",
					model: 'True',
					tokens: null,
					time: '7 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: ['x'],
					seq: 1,
					kind: 'other',
					name: '<b>x</b>a & b12\u0422\u0435\u0441\u0442',
					status: 'running',
					input_tokens: true,
					output_tokens: 7,
					duration_ms: 1,
					cost_usd: ['x'],
					erased: ['x'],
					request_preview: true,
					response_preview: false
				},
				{
					seq: '1',
					kind: 'other',
					name: '<b>x</b>a & b12\u0422\u0435\u0441\u0442',
					model: null,
					tokens: '8 tok',
					time: '1 ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: 2,
					seq: 2,
					kind: 2.5,
					name: true,
					status: 'error',
					model: { a: 1 },
					input_tokens: 0,
					output_tokens: 2.5,
					duration_ms: 3,
					cost_usd: 1,
					erased: ['x'],
					request_preview: 1,
					response_preview: { a: 1 }
				},
				{
					id: '2',
					seq: '2',
					kind: '2.5',
					name: 'True',
					tokens: '2.5 tok',
					cost: '1.0000',
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					seq: 1,
					kind: 'check',
					name: 'a & b',
					status: { a: 1 },
					model: {},
					input_tokens: 120,
					output_tokens: { a: 1 },
					duration_ms: 7,
					cost_usd: 0,
					erased: '',
					request_preview: null
				},
				{
					id: '1',
					seq: '1',
					kind: 'Check',
					name: 'a & b',
					model: null,
					cost: null,
					time: '7 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 100,
					seq: 2,
					kind: 'tool',
					name: 'a/b?c=d&e#f',
					status: true,
					model: ['x'],
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: [],
					cost_usd: 1e-7,
					erased: false,
					request_preview: 1,
					response_preview: '12'
				},
				{
					id: '100',
					seq: '2',
					kind: 'Tool',
					name: 'a/b?c=d&e#f',
					tokens: '120 tok',
					cost: '0.0000',
					meter: 'bad',
					erased: false,
					status: 'True',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: '',
					seq: { a: 1 },
					kind: 1,
					status: { a: 1 },
					model: ['x'],
					input_tokens: 3,
					output_tokens: 7,
					duration_ms: 120,
					cost_usd: 1e-7,
					erased: "it's",
					request_preview: "\u0422\u0435\u0441\u0442x'y(z)*!",
					response_preview: null
				},
				{
					id: '',
					kind: '1',
					name: '',
					tokens: '10 tok',
					cost: '0.0000',
					time: '120 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: "\u0422\u0435\u0441\u0442x'y(z)*!"
				}
			],
			[
				{
					id: [],
					seq: 0,
					kind: "it's",
					name: true,
					status: 'problems',
					model: {},
					input_tokens: 120,
					output_tokens: 1,
					duration_ms: [],
					erased: 7,
					request_preview: false,
					response_preview: 0
				},
				{
					seq: '0',
					kind: "it's",
					name: 'True',
					model: null,
					tokens: '121 tok',
					cost: null,
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: null
				}
			],
			[
				{
					id: 1,
					seq: 2.5,
					kind: ['x'],
					name: 7,
					status: 'running',
					model: 'a/model',
					input_tokens: 3,
					output_tokens: 3,
					duration_ms: 3,
					cost_usd: null,
					erased: 7,
					request_preview: '12',
					response_preview: ['x']
				},
				{
					id: '1',
					seq: '2.5',
					name: '7',
					model: 'a/model',
					tokens: '6 tok',
					cost: null,
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad'
				}
			],
			[
				{
					id: '12',
					seq: '',
					kind: 'rag',
					name: null,
					status: ['x'],
					model: '12',
					input_tokens: 2.5,
					duration_ms: 0,
					cost_usd: 0.03125,
					erased: ['x'],
					request_preview: "it's",
					response_preview: 7
				},
				{
					id: '12',
					seq: '',
					kind: 'Search',
					name: 'None',
					model: '12',
					cost: '0.0312',
					time: '0 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: null,
					seq: 0,
					kind: 'other',
					name: '12',
					status: null,
					model: true,
					input_tokens: 3,
					output_tokens: true,
					duration_ms: 0,
					erased: true,
					request_preview: 0,
					response_preview: true
				},
				{
					id: 'None',
					seq: '0',
					kind: 'other',
					name: '12',
					model: 'True',
					tokens: '4 tok',
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: 1,
					seq: "96x'y(z)*!",
					kind: '12',
					name: '',
					status: 'running',
					model: {},
					output_tokens: '12',
					duration_ms: '\ud83d\ude00<b>x</b>',
					cost_usd: 0.03125,
					erased: ['x'],
					request_preview: [],
					response_preview: { a: 1 }
				},
				{
					id: '1',
					seq: "96x'y(z)*!",
					kind: '12',
					name: '',
					model: null,
					cost: '0.0312',
					time: '\ud83d\ude00<b>x</b> ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad'
				}
			],
			[
				{
					id: 2,
					seq: 2,
					kind: 'decision',
					name: "it's",
					status: 'problems',
					model: [],
					input_tokens: ['x'],
					output_tokens: false,
					duration_ms: 0,
					cost_usd: 1e22,
					erased: true,
					request_preview: "it's",
					response_preview: '12'
				},
				{
					id: '2',
					seq: '2',
					kind: 'Decision',
					name: "it's",
					model: null,
					cost: '10000000000000000000000.0000',
					time: '0 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: '12'
				}
			],
			[
				{
					id: {},
					seq: null,
					kind: ['x'],
					name: 1,
					status: 'error',
					model: '',
					input_tokens: 120,
					output_tokens: 2.5,
					duration_ms: {},
					cost_usd: 0.00015,
					erased: 0,
					request_preview: '12',
					response_preview: []
				},
				{
					seq: 'None',
					name: '1',
					model: null,
					tokens: '122.5 tok',
					cost: '0.0001',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: 2,
					seq: '12',
					kind: 'other',
					status: 'error',
					input_tokens: '',
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: { a: 1 },
					erased: true,
					request_preview: ' sp '
				},
				{
					id: '2',
					seq: '12',
					kind: 'other',
					name: '',
					model: null,
					tokens: null,
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: 'error',
					tone: 'bad',
					preview: ' sp '
				}
			],
			[
				{
					id: 1,
					kind: '',
					name: 2.5,
					status: 7,
					model: { a: 1 },
					input_tokens: true,
					output_tokens: '12',
					duration_ms: '12',
					cost_usd: 1e-7,
					erased: { a: 1 },
					request_preview: { a: 1 },
					response_preview: 2.5
				},
				{
					id: '1',
					seq: '',
					kind: '',
					name: '2.5',
					cost: '0.0000',
					time: '12 ms',
					meter: 'bad',
					erased: true,
					status: '7',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: { a: 1 },
					seq: null,
					kind: true,
					name: [],
					status: 'ok',
					model: { a: 1 },
					input_tokens: 0,
					output_tokens: [],
					duration_ms: 3,
					erased: 0,
					request_preview: "x'y(z)*!",
					response_preview: 7
				},
				{
					seq: 'None',
					kind: 'True',
					tokens: null,
					cost: null,
					time: '3 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: '7'
				}
			],
			[
				{
					id: { a: 1 },
					seq: 0,
					kind: 'decision',
					name: {},
					model: true,
					input_tokens: 2.5,
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: [],
					erased: true,
					request_preview: '<b>x</b>a & b\ud83d\ude0027\ud83d\ude00word',
					response_preview: ['x']
				},
				{
					seq: '0',
					kind: 'Decision',
					model: 'True',
					tokens: '5.5 tok',
					cost: null,
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: '\u0422\u0435\u0441\u0442',
					seq: [],
					kind: 'check',
					name: 0,
					status: false,
					model: 'a & b',
					input_tokens: 7,
					duration_ms: ['x'],
					cost_usd: [],
					erased: 2.5,
					request_preview: '',
					response_preview: {}
				},
				{
					id: '\u0422\u0435\u0441\u0442',
					kind: 'Check',
					name: '0',
					model: 'a & b',
					cost: null,
					meter: 'bad',
					erased: true,
					status: 'False',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 1,
					kind: 'tool',
					name: '12',
					status: 'problems',
					model: true,
					input_tokens: [],
					output_tokens: { a: 1 },
					duration_ms: '',
					cost_usd: 0.002,
					erased: true,
					request_preview: "\ud83d\ude00x'y(z)*!it's sp ",
					response_preview: ''
				},
				{
					id: '1',
					seq: '',
					kind: 'Tool',
					name: '12',
					model: 'True',
					cost: '0.0020',
					time: ' ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: "\ud83d\ude00x'y(z)*!it's sp "
				}
			],
			[
				{
					seq: 1,
					kind: 'constructor',
					name: [],
					status: { a: 1 },
					model: '',
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: { a: 1 },
					erased: false,
					request_preview: 0,
					response_preview: { a: 1 }
				},
				{
					id: '',
					seq: '1',
					kind: 'constructor',
					model: null,
					tokens: null,
					time: '0 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad'
				}
			],
			[
				{
					id: 2,
					seq: 2.5,
					kind: 'tool',
					name: '12',
					status: null,
					model: ['x'],
					input_tokens: false,
					output_tokens: true,
					cost_usd: 1e-7,
					erased: '12',
					response_preview: null
				},
				{
					id: '2',
					seq: '2.5',
					kind: 'Tool',
					name: '12',
					tokens: '1 tok',
					cost: '0.0000',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 2.5,
					seq: false,
					name: "it's<b>x</b>",
					status: 'ok',
					model: '12',
					input_tokens: 120,
					output_tokens: ['x'],
					duration_ms: 0,
					cost_usd: 0.002,
					erased: '',
					request_preview: { a: 1 },
					response_preview: "it's"
				},
				{
					id: '2.5',
					seq: 'False',
					kind: '',
					name: "it's<b>x</b>",
					model: '12',
					cost: '0.0020',
					time: '0 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: "it's"
				}
			],
			[
				{
					id: 1,
					seq: 100,
					kind: 'other',
					name: 1,
					status: 'ok',
					model: 2.5,
					input_tokens: '',
					output_tokens: 0,
					duration_ms: '',
					cost_usd: '\ud83d\ude00a & bword',
					erased: [],
					request_preview: 2.5,
					response_preview: 0
				},
				{
					id: '1',
					seq: '100',
					kind: 'other',
					name: '1',
					model: '2.5',
					tokens: null,
					time: ' ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: '2.5'
				}
			],
			[
				{
					id: null,
					seq: 2,
					kind: 'llm',
					name: 1,
					status: [],
					model: [],
					input_tokens: 0,
					output_tokens: '',
					cost_usd: 0.03125,
					erased: 7,
					request_preview: ['x'],
					response_preview: []
				},
				{
					id: 'None',
					seq: '2',
					kind: 'AI',
					name: '1',
					model: null,
					tokens: null,
					cost: '0.0312',
					time: ' ms',
					meter: 'bad',
					erased: true,
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					seq: 0,
					kind: {},
					name: 1,
					status: 1,
					model: "x'y(z)*!",
					input_tokens: '',
					output_tokens: 120,
					duration_ms: 0,
					cost_usd: { a: 1 },
					erased: ['x'],
					request_preview: 7,
					response_preview: 2.5
				},
				{
					id: '1',
					seq: '0',
					name: '1',
					model: "x'y(z)*!",
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: '1',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: 1,
					seq: 1,
					kind: null,
					name: 1,
					status: 'problems',
					model: 0,
					input_tokens: 2.5,
					output_tokens: [],
					duration_ms: 0,
					cost_usd: { a: 1 },
					request_preview: null,
					response_preview: {}
				},
				{
					id: '1',
					seq: '1',
					kind: 'None',
					name: '1',
					model: null,
					time: '0 ms',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: null
				}
			],
			[
				{
					id: 7,
					seq: [],
					kind: 7,
					name: "it'swordx'y(z)*!a & b",
					status: true,
					model: null,
					input_tokens: true,
					output_tokens: 7,
					duration_ms: 120,
					cost_usd: 1e22,
					erased: {},
					response_preview: 7
				},
				{
					id: '7',
					kind: '7',
					name: "it'swordx'y(z)*!a & b",
					model: null,
					tokens: '8 tok',
					cost: '10000000000000000000000.0000',
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: 'True',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 2,
					seq: ['x'],
					kind: false,
					name: null,
					status: '12',
					model: ['x'],
					input_tokens: 120,
					output_tokens: { a: 1 },
					duration_ms: "\u0422\u0435\u0441\u0442x'y(z)*!",
					cost_usd: 1,
					erased: '12',
					request_preview: '',
					response_preview: 7
				},
				{
					id: '2',
					kind: 'False',
					name: 'None',
					cost: '1.0000',
					time: "\u0422\u0435\u0441\u0442x'y(z)*! ms",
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
					seq: 2,
					kind: 'decision',
					name: '',
					input_tokens: 2.5,
					output_tokens: '12',
					duration_ms: 0,
					cost_usd: 1,
					erased: false,
					request_preview: null,
					response_preview: ['x']
				},
				{
					id: '1',
					seq: '2',
					kind: 'Decision',
					name: '',
					model: null,
					cost: '1.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: '',
					seq: {},
					kind: 'llm',
					name: '\u00e9t\u00e9\u00e9t\u00e9',
					status: null,
					model: 2.5,
					input_tokens: 1,
					output_tokens: false,
					duration_ms: 0,
					cost_usd: null,
					erased: "x'y(z)*!",
					request_preview: 2.5,
					response_preview: 7
				},
				{
					id: '',
					kind: 'AI',
					name: '\u00e9t\u00e9\u00e9t\u00e9',
					model: '2.5',
					tokens: '1 tok',
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 0,
					seq: 2,
					kind: 'llm',
					name: null,
					status: true,
					model: ['x'],
					input_tokens: null,
					output_tokens: '12',
					duration_ms: 3,
					cost_usd: [],
					erased: false,
					response_preview: 7
				},
				{
					id: '0',
					seq: '2',
					kind: 'AI',
					name: 'None',
					cost: null,
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: 'True',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: ' sp ',
					seq: 2,
					name: 2.5,
					model: [],
					input_tokens: 2.5,
					output_tokens: 3,
					duration_ms: 1,
					erased: false,
					request_preview: '',
					response_preview: 1
				},
				{
					id: ' sp ',
					seq: '2',
					kind: '',
					name: '2.5',
					model: null,
					tokens: '5.5 tok',
					cost: null,
					time: '1 ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: false,
					seq: 1,
					kind: 'rag',
					name: 7,
					status: true,
					model: 'a/model',
					input_tokens: { a: 1 },
					output_tokens: 3,
					duration_ms: '',
					cost_usd: {},
					erased: 7,
					request_preview: "x'y(z)*!\ud83d\ude0096",
					response_preview: 'a & b<b>x</b>'
				},
				{
					id: 'False',
					seq: '1',
					kind: 'Search',
					name: '7',
					model: 'a/model',
					cost: null,
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: 'True',
					tone: 'bad',
					preview: 'a & b<b>x</b>'
				}
			],
			[
				{
					id: true,
					kind: null,
					name: true,
					status: null,
					model: {},
					input_tokens: null,
					output_tokens: 0,
					duration_ms: '',
					cost_usd: ['x'],
					erased: 7,
					request_preview: true,
					response_preview: null
				},
				{
					id: 'True',
					seq: '',
					kind: 'None',
					name: 'True',
					model: null,
					tokens: null,
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: 2,
					seq: 0,
					kind: 'rag',
					name: ['x'],
					input_tokens: 120,
					output_tokens: '12',
					duration_ms: 120,
					cost_usd: 0.002,
					request_preview: 'word\u00e9t\u00e94',
					response_preview: 'a & bword'
				},
				{
					id: '2',
					seq: '0',
					kind: 'Search',
					model: null,
					cost: '0.0020',
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: 'a & bword'
				}
			],
			[
				{
					id: {},
					seq: null,
					kind: '\ud83d\ude00word15a & b',
					name: false,
					model: '12',
					input_tokens: 120,
					output_tokens: '12',
					duration_ms: 3,
					cost_usd: {},
					erased: ['x'],
					response_preview: '12'
				},
				{
					seq: 'None',
					kind: '\ud83d\ude00word15a & b',
					name: 'False',
					model: '12',
					cost: null,
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: 100,
					seq: [],
					kind: 'rag',
					name: false,
					status: ['x'],
					model: '12',
					input_tokens: 0,
					output_tokens: ['x'],
					duration_ms: 0,
					cost_usd: 0.00015,
					erased: false,
					request_preview: '\ud83d\ude00<b>x</b>',
					response_preview: '3657a & b'
				},
				{
					id: '100',
					kind: 'Search',
					name: 'False',
					model: '12',
					cost: '0.0001',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: '3657a & b'
				}
			],
			[
				{
					id: true,
					seq: 2.5,
					kind: 'decision',
					name: {},
					status: 'problems',
					model: null,
					input_tokens: true,
					duration_ms: 3,
					cost_usd: 0.00015,
					erased: true,
					request_preview: 1,
					response_preview: ['x']
				},
				{
					id: 'True',
					seq: '2.5',
					kind: 'Decision',
					model: null,
					cost: '0.0001',
					time: '3 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn'
				}
			],
			[
				{
					id: 100,
					seq: 1,
					kind: '12',
					status: 'ok',
					model: null,
					input_tokens: 120,
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: 0.002,
					erased: {},
					request_preview: 2.5
				},
				{
					id: '100',
					seq: '1',
					kind: '12',
					name: '',
					model: null,
					tokens: '120 tok',
					cost: '0.0020',
					time: '0 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: '2.5'
				}
			],
			[
				{
					id: '',
					kind: 'other',
					name: 2.5,
					status: '12',
					model: 2.5,
					input_tokens: { a: 1 },
					output_tokens: true,
					duration_ms: 0,
					cost_usd: [],
					erased: false,
					request_preview: "\ud83d\ude00\u00e9t\u00e9x'y(z)*!\u00e9t\u00e9x'y(z)*!",
					response_preview: ['x']
				},
				{
					id: '',
					seq: '',
					kind: 'other',
					name: '2.5',
					model: '2.5',
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: 2.5,
					seq: null,
					kind: 'llm',
					name: [],
					status: ['x'],
					model: 2.5,
					input_tokens: { a: 1 },
					output_tokens: "x'y(z)*!\ud83d\ude00",
					duration_ms: {},
					cost_usd: 2.5,
					erased: 2.5,
					response_preview: []
				},
				{
					id: '2.5',
					seq: 'None',
					kind: 'AI',
					model: '2.5',
					cost: '2.5000',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: {},
					seq: false,
					kind: 'decision',
					name: ' sp 99\u00e9t\u00e9',
					model: 0,
					input_tokens: ['x'],
					output_tokens: 120,
					cost_usd: 0.03125,
					erased: '',
					request_preview: '71\u0422\u0435\u0441\u0442',
					response_preview: true
				},
				{
					seq: 'False',
					kind: 'Decision',
					name: ' sp 99\u00e9t\u00e9',
					model: null,
					cost: '0.0312',
					time: ' ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: '',
					seq: {},
					kind: 'other',
					name: 1,
					status: 'problems',
					input_tokens: 3,
					output_tokens: false,
					duration_ms: null,
					cost_usd: null,
					erased: true,
					request_preview: {},
					response_preview: '12'
				},
				{
					id: '',
					kind: 'other',
					name: '1',
					model: null,
					tokens: '3 tok',
					cost: null,
					time: 'None ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: '12'
				}
			],
			[
				{
					seq: 100,
					kind: [],
					name: 1,
					status: 'running',
					model: [],
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 120,
					cost_usd: 1e22,
					erased: 0,
					request_preview: ['x'],
					response_preview: 2.5
				},
				{
					id: '',
					seq: '100',
					name: '1',
					model: null,
					tokens: '120 tok',
					cost: '10000000000000000000000.0000',
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: 0,
					seq: 7,
					kind: 2.5,
					name: null,
					status: true,
					model: 1,
					input_tokens: 0,
					output_tokens: 1,
					duration_ms: 120,
					cost_usd: { a: 1 },
					erased: ['x'],
					request_preview: 2.5
				},
				{
					id: '0',
					seq: '7',
					kind: '2.5',
					name: 'None',
					model: '1',
					tokens: '1 tok',
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: 'True',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: {},
					seq: false,
					name: {},
					model: { a: 1 },
					input_tokens: false,
					output_tokens: 2.5,
					duration_ms: 3,
					cost_usd: 1e-7,
					request_preview: ' sp ',
					response_preview: ['x']
				},
				{
					seq: 'False',
					kind: '',
					tokens: '2.5 tok',
					cost: '0.0000',
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 2,
					seq: 100,
					kind: 'constructor',
					name: true,
					status: 7,
					model: 0,
					input_tokens: 3,
					duration_ms: ['x'],
					cost_usd: 2.5,
					erased: true,
					request_preview: '\u00e9t\u00e9\u00e9t\u00e9a & b',
					response_preview: 1
				},
				{
					id: '2',
					seq: '100',
					kind: 'constructor',
					name: 'True',
					model: null,
					cost: '2.5000',
					meter: 'bad',
					erased: true,
					status: '7',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: 7,
					seq: 2.5,
					kind: {},
					name: {},
					status: false,
					model: true,
					input_tokens: 7,
					output_tokens: 1,
					duration_ms: 0,
					cost_usd: 7,
					erased: false,
					request_preview: [],
					response_preview: 1
				},
				{
					id: '7',
					seq: '2.5',
					model: 'True',
					tokens: '8 tok',
					cost: '7.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: 'False',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: '12',
					seq: 1,
					kind: 'decision',
					name: {},
					status: 2.5,
					model: 'a/b?c=d&e#f',
					input_tokens: { a: 1 },
					duration_ms: [],
					cost_usd: 0.002,
					erased: 2.5,
					request_preview: 0
				},
				{
					id: '12',
					seq: '1',
					kind: 'Decision',
					model: 'a/b?c=d&e#f',
					cost: '0.0020',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: true,
					seq: 0,
					kind: '',
					name: 'word',
					status: 'ok',
					model: '12',
					input_tokens: 3,
					output_tokens: 3,
					cost_usd: 0.00015,
					erased: [],
					request_preview: 1,
					response_preview: { a: 1 }
				},
				{
					id: 'True',
					seq: '0',
					kind: '',
					name: 'word',
					model: '12',
					tokens: '6 tok',
					cost: '0.0001',
					time: ' ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 'a/b?c=d&e#f',
					seq: 7,
					kind: 'tool',
					name: 2.5,
					status: null,
					model: 'a/model',
					input_tokens: { a: 1 },
					output_tokens: {},
					duration_ms: 3,
					cost_usd: '',
					request_preview: "x'y(z)*!",
					response_preview: ['x']
				},
				{
					id: 'a/b?c=d&e#f',
					seq: '7',
					kind: 'Tool',
					name: '2.5',
					model: 'a/model',
					cost: null,
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: 'None',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					seq: true,
					name: '12',
					status: {},
					model: ['x'],
					input_tokens: ['x'],
					output_tokens: 3,
					duration_ms: '',
					cost_usd: 0,
					erased: ['x'],
					request_preview: '',
					response_preview: '12'
				},
				{
					id: '1',
					seq: 'True',
					kind: '',
					name: '12',
					cost: null,
					time: ' ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: 7,
					seq: true,
					name: {},
					status: null,
					model: '',
					input_tokens: 1,
					duration_ms: 3,
					cost_usd: false,
					erased: true,
					response_preview: '4\ud83d\ude00a & b'
				},
				{
					id: '7',
					seq: 'True',
					kind: '',
					model: null,
					cost: null,
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: 'None',
					tone: 'bad',
					preview: '4\ud83d\ude00a & b'
				}
			],
			[
				{
					seq: 2,
					kind: 0,
					name: 'word',
					status: {},
					model: {},
					input_tokens: " sp x'y(z)*!",
					output_tokens: 0,
					duration_ms: 0,
					cost_usd: true,
					request_preview: 1,
					response_preview: null
				},
				{
					id: '',
					seq: '2',
					kind: '0',
					name: 'word',
					model: null,
					cost: '1.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: 100,
					seq: false,
					kind: {},
					status: 'ok',
					model: false,
					input_tokens: 120,
					output_tokens: [],
					duration_ms: true,
					erased: null,
					request_preview: 1,
					response_preview: 0
				},
				{
					id: '100',
					seq: 'False',
					name: '',
					model: null,
					cost: null,
					time: 'True ms',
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
					seq: ['x'],
					kind: 'rag',
					name: false,
					status: 'ok',
					model: '12',
					output_tokens: 3,
					duration_ms: '12',
					cost_usd: 0.00015,
					erased: 1,
					request_preview: '\u0422\u0435\u0441\u0442a & b',
					response_preview: ''
				},
				{
					id: '1',
					kind: 'Search',
					name: 'False',
					model: '12',
					cost: '0.0001',
					time: '12 ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: '\u0422\u0435\u0441\u0442a & b'
				}
			],
			[
				{
					id: { a: 1 },
					seq: 100,
					kind: { a: 1 },
					name: { a: 1 },
					status: 'running',
					model: [],
					input_tokens: 2.5,
					output_tokens: '12',
					duration_ms: 3,
					cost_usd: 0.03125,
					erased: {},
					request_preview: '\u0422\u0435\u0441\u0442\u00e9t\u00e9word',
					response_preview: ['x']
				},
				{
					seq: '100',
					model: null,
					cost: '0.0312',
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad'
				}
			],
			[
				{
					id: false,
					seq: '12',
					kind: 0,
					name: '\u00e9t\u00e9word',
					status: '',
					output_tokens: 120,
					duration_ms: '12',
					cost_usd: [],
					erased: 2.5,
					request_preview: false,
					response_preview: "\u00e9t\u00e9\u00e9t\u00e9it's\ud83d\ude00<b>x</b>"
				},
				{
					id: 'False',
					seq: '12',
					kind: '0',
					name: '\u00e9t\u00e9word',
					model: null,
					cost: null,
					time: '12 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: "\u00e9t\u00e9\u00e9t\u00e9it's\ud83d\ude00<b>x</b>"
				}
			],
			[
				{
					id: 2,
					seq: 100,
					kind: 'constructor',
					name: 0,
					status: '12',
					model: false,
					input_tokens: "it'sa/b?c=d&e#f",
					duration_ms: 120,
					cost_usd: 1e22,
					erased: 7,
					request_preview: true,
					response_preview: 0
				},
				{
					id: '2',
					seq: '100',
					kind: 'constructor',
					name: '0',
					model: null,
					cost: '10000000000000000000000.0000',
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: '12',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					seq: 1,
					kind: [],
					name: '',
					status: 'problems',
					model: {},
					input_tokens: 2.5,
					output_tokens: [],
					duration_ms: '\ud83d\ude00\u00e9t\u00e9',
					cost_usd: 0.03125,
					erased: true,
					request_preview: '12',
					response_preview: {}
				},
				{
					id: '',
					seq: '1',
					name: '',
					model: null,
					cost: '0.0312',
					time: '\ud83d\ude00\u00e9t\u00e9 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: '12'
				}
			],
			[
				{
					id: 100,
					kind: 'check',
					name: '12',
					status: 'ok',
					model: 2.5,
					input_tokens: 0,
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: '',
					erased: 1,
					request_preview: '\u0422\u0435\u0441\u0442\u00e9t\u00e9\u00e9t\u00e9a & b',
					response_preview: 2.5
				},
				{
					id: '100',
					seq: '',
					kind: 'Check',
					name: '12',
					model: '2.5',
					tokens: '120 tok',
					cost: null,
					time: '3 ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: '2.5'
				}
			],
			[
				{
					id: "x'y(z)*!\ud83d\ude00\ud83d\ude00",
					seq: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					kind: 'check',
					name: 2.5,
					status: false,
					model: false,
					input_tokens: 7,
					output_tokens: null,
					duration_ms: 0,
					cost_usd: '',
					erased: {},
					request_preview: ['x'],
					response_preview: []
				},
				{
					id: "x'y(z)*!\ud83d\ude00\ud83d\ude00",
					seq: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					kind: 'Check',
					name: '2.5',
					model: null,
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: 'False',
					tone: 'bad'
				}
			],
			[
				{
					id: 1,
					seq: '',
					kind: false,
					name: 'a & b25',
					status: 'running',
					model: [],
					output_tokens: {},
					cost_usd: 0.00015,
					erased: '',
					request_preview: '',
					response_preview: []
				},
				{
					id: '1',
					seq: '',
					kind: 'False',
					name: 'a & b25',
					model: null,
					tokens: null,
					cost: '0.0001',
					time: ' ms',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 100,
					seq: true,
					kind: ['x'],
					name: {},
					status: 'ok',
					model: { a: 1 },
					input_tokens: 2.5,
					output_tokens: '',
					duration_ms: 7,
					cost_usd: {},
					erased: true,
					request_preview: "a & bx'y(z)*!"
				},
				{
					id: '100',
					seq: 'True',
					cost: null,
					time: '7 ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: "a & bx'y(z)*!"
				}
			],
			[
				{
					id: 0,
					seq: true,
					kind: 'tool',
					name: 0,
					status: ['x'],
					model: 1,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: '12',
					cost_usd: {},
					erased: 1,
					request_preview: [],
					response_preview: 7
				},
				{
					id: '0',
					seq: 'True',
					kind: 'Tool',
					name: '0',
					model: '1',
					tokens: null,
					cost: null,
					time: '12 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: '12',
					seq: { a: 1 },
					kind: false,
					name: true,
					status: true,
					input_tokens: '\u00e9t\u00e9',
					output_tokens: 120,
					duration_ms: null,
					cost_usd: {},
					erased: 7,
					request_preview: '<b>x</b>',
					response_preview: '<b>x</b>'
				},
				{
					id: '12',
					kind: 'False',
					name: 'True',
					model: null,
					cost: null,
					time: 'None ms',
					meter: 'bad',
					erased: true,
					status: 'True',
					tone: 'bad',
					preview: '<b>x</b>'
				}
			],
			[
				{
					id: false,
					seq: 0,
					kind: {},
					name: '12',
					status: 'problems',
					model: 7,
					input_tokens: "it's",
					output_tokens: "x'y(z)*!",
					duration_ms: '12',
					cost_usd: 2.5,
					erased: true
				},
				{
					id: 'False',
					seq: '0',
					name: '12',
					model: '7',
					tokens: "it'sx'y(z)*! tok",
					cost: '2.5000',
					time: '12 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: null
				}
			],
			[
				{
					id: ['x'],
					seq: ['x'],
					kind: 'check',
					name: { a: 1 },
					status: '',
					input_tokens: 3,
					output_tokens: 3,
					duration_ms: 2.5,
					erased: ['x'],
					request_preview: {},
					response_preview: 1
				},
				{
					kind: 'Check',
					model: null,
					tokens: '6 tok',
					cost: null,
					time: '2.5 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: 1,
					seq: 1,
					kind: 'llm',
					name: "\u0422\u0435\u0441\u0442it's",
					status: 'running',
					model: 'word',
					input_tokens: '',
					output_tokens: { a: 1 },
					duration_ms: [],
					cost_usd: 2.5,
					erased: false,
					request_preview: "it'sit'sx'y(z)*!\u00e9t\u00e9",
					response_preview: 0
				},
				{
					id: '1',
					seq: '1',
					kind: 'AI',
					name: "\u0422\u0435\u0441\u0442it's",
					model: 'word',
					cost: '2.5000',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: "it'sit'sx'y(z)*!\u00e9t\u00e9"
				}
			],
			[
				{
					id: 7,
					seq: true,
					kind: 'rag',
					name: {},
					status: 'ok',
					model: 1,
					input_tokens: true,
					output_tokens: {},
					duration_ms: 120,
					cost_usd: true,
					erased: 2.5,
					response_preview: '\ud83d\ude00\u0422\u0435\u0441\u0442\ud83d\ude00 sp <b>x</b>'
				},
				{
					id: '7',
					seq: 'True',
					kind: 'Search',
					model: '1',
					cost: '1.0000',
					time: '120 ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: '\ud83d\ude00\u0422\u0435\u0441\u0442\ud83d\ude00 sp <b>x</b>'
				}
			],
			[
				{
					id: 2.5,
					seq: 7,
					name: 'word',
					status: 1,
					model: 7,
					input_tokens: true,
					output_tokens: [],
					duration_ms: 3,
					cost_usd: ' sp a & b',
					erased: ['x'],
					request_preview: '12',
					response_preview: false
				},
				{
					id: '2.5',
					seq: '7',
					kind: '',
					name: 'word',
					model: '7',
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: '1',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: "\u0422\u0435\u0441\u0442 sp it's",
					seq: '12',
					kind: 'llm',
					name: '',
					status: true,
					model: '',
					input_tokens: '\u00e9t\u00e9',
					output_tokens: 3,
					duration_ms: 0,
					cost_usd: true,
					erased: false,
					request_preview: ' sp ',
					response_preview: '12'
				},
				{
					id: "\u0422\u0435\u0441\u0442 sp it's",
					seq: '12',
					kind: 'AI',
					name: '',
					model: null,
					cost: '1.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: 'True',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					seq: 1,
					kind: 'rag',
					status: {},
					model: 1,
					input_tokens: '12',
					output_tokens: 3,
					duration_ms: 0,
					cost_usd: 0.03125,
					erased: null,
					request_preview: false
				},
				{
					id: '',
					seq: '1',
					kind: 'Search',
					name: '',
					model: '1',
					cost: '0.0312',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 2,
					seq: '12',
					name: '',
					status: 2.5,
					model: ['x'],
					input_tokens: ' sp a/b?c=d&e#f',
					duration_ms: 2.5,
					cost_usd: 0.03125,
					erased: '\ud83d\ude00\u0422\u0435\u0441\u0442word',
					request_preview: false,
					response_preview: 7
				},
				{
					id: '2',
					seq: '12',
					kind: '',
					name: '',
					cost: '0.0312',
					time: '2.5 ms',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 2,
					seq: ['x'],
					name: '',
					status: 'running',
					model: ['x'],
					input_tokens: 1,
					output_tokens: { a: 1 },
					duration_ms: 0,
					cost_usd: 0.00015,
					erased: 'a & b sp word',
					request_preview: 1,
					response_preview: true
				},
				{
					id: '2',
					kind: '',
					name: '',
					cost: '0.0001',
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: [],
					seq: '12',
					kind: 'decision',
					name: '\u00e9t\u00e9\ud83d\ude00\u00e9t\u00e9\u0422\u0435\u0441\u0442word',
					status: {},
					model: true,
					input_tokens: '',
					duration_ms: true,
					cost_usd: [],
					erased: '12',
					request_preview: {},
					response_preview: []
				},
				{
					seq: '12',
					kind: 'Decision',
					name: '\u00e9t\u00e9\ud83d\ude00\u00e9t\u00e9\u0422\u0435\u0441\u0442word',
					model: 'True',
					tokens: null,
					cost: null,
					time: 'True ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 1,
					seq: 1,
					kind: 'tool',
					name: ['x'],
					model: 2.5,
					input_tokens: 120,
					output_tokens: { a: 1 },
					cost_usd: 0.00015,
					erased: { a: 1 },
					request_preview: '<b>x</b>\u0422\u0435\u0441\u0442'
				},
				{
					id: '1',
					seq: '1',
					kind: 'Tool',
					model: '2.5',
					cost: '0.0001',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: '<b>x</b>\u0422\u0435\u0441\u0442'
				}
			],
			[
				{
					id: 1,
					seq: '\ud83d\ude00',
					kind: 'constructor',
					name: 0,
					status: 'ok',
					model: 7,
					input_tokens: { a: 1 },
					output_tokens: ' sp \ud83d\ude00\u00e9t\u00e947',
					duration_ms: {},
					cost_usd: '12',
					request_preview: { a: 1 },
					response_preview: 'word sp '
				},
				{
					id: '1',
					seq: '\ud83d\ude00',
					kind: 'constructor',
					name: '0',
					model: '7',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: 'word sp '
				}
			],
			[
				{
					id: null,
					seq: null,
					kind: null,
					name: 7,
					status: false,
					model: true,
					input_tokens: [],
					output_tokens: 7,
					duration_ms: {},
					cost_usd: '',
					erased: false,
					request_preview: {},
					response_preview: '12'
				},
				{
					id: 'None',
					seq: 'None',
					kind: 'None',
					name: '7',
					model: 'True',
					cost: null,
					meter: 'bad',
					erased: false,
					status: 'False',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: 1,
					seq: true,
					kind: 'llm',
					name: '',
					status: false,
					model: '12',
					input_tokens: 0,
					output_tokens: false,
					duration_ms: 2.5,
					cost_usd: 0.002,
					erased: false,
					response_preview: 'a/b?c=d&e#f'
				},
				{
					id: '1',
					seq: 'True',
					kind: 'AI',
					name: '',
					model: '12',
					tokens: null,
					cost: '0.0020',
					time: '2.5 ms',
					meter: 'bad',
					erased: false,
					status: 'False',
					tone: 'bad',
					preview: 'a/b?c=d&e#f'
				}
			],
			[
				{
					id: 1,
					seq: [],
					kind: { a: 1 },
					name: '12',
					status: 'running',
					model: '12',
					input_tokens: 0,
					output_tokens: ['x'],
					duration_ms: ['x'],
					cost_usd: 0.00015,
					request_preview: { a: 1 },
					response_preview: 'a/b?c=d&e#f42\u0422\u0435\u0441\u0442\u00e9t\u00e9'
				},
				{
					id: '1',
					name: '12',
					model: '12',
					cost: '0.0001',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: 'a/b?c=d&e#f42\u0422\u0435\u0441\u0442\u00e9t\u00e9'
				}
			],
			[
				{
					seq: {},
					kind: 'tool',
					name: 7,
					status: 'problems',
					model: 7,
					input_tokens: 120,
					output_tokens: {},
					duration_ms: true,
					cost_usd: 0.00015,
					erased: true,
					request_preview: { a: 1 },
					response_preview: null
				},
				{
					id: '',
					kind: 'Tool',
					name: '7',
					model: '7',
					cost: '0.0001',
					time: 'True ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn'
				}
			],
			[
				{
					id: {},
					kind: 'decision',
					name: 2.5,
					status: 0,
					model: '12',
					input_tokens: 3,
					duration_ms: '12',
					cost_usd: 0,
					erased: {},
					request_preview: ['x'],
					response_preview: "x'y(z)*!"
				},
				{
					seq: '',
					kind: 'Decision',
					name: '2.5',
					model: '12',
					cost: null,
					time: '12 ms',
					meter: 'bad',
					erased: false,
					status: '0',
					tone: 'bad',
					preview: "x'y(z)*!"
				}
			],
			[
				{
					id: 0,
					seq: { a: 1 },
					kind: {},
					name: null,
					status: 2.5,
					input_tokens: 120,
					duration_ms: true,
					cost_usd: 7,
					erased: 2.5,
					request_preview: null,
					response_preview: true
				},
				{
					id: '0',
					name: 'None',
					model: null,
					cost: '7.0000',
					time: 'True ms',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: '\u00e9t\u00e9',
					seq: 2,
					name: 2.5,
					status: 'running',
					model: null,
					input_tokens: true,
					output_tokens: 2.5,
					cost_usd: {},
					erased: false,
					request_preview: 0,
					response_preview: 0
				},
				{
					id: '\u00e9t\u00e9',
					seq: '2',
					kind: '',
					name: '2.5',
					model: null,
					tokens: '3.5 tok',
					cost: null,
					time: ' ms',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					seq: { a: 1 },
					kind: {},
					name: '12',
					status: '12',
					model: 7,
					duration_ms: 120,
					cost_usd: 1,
					erased: 0,
					request_preview: 0,
					response_preview: { a: 1 }
				},
				{
					id: '',
					name: '12',
					model: '7',
					tokens: null,
					cost: '1.0000',
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: '12',
					tone: 'bad'
				}
			],
			[
				{
					id: 2,
					seq: [],
					kind: false,
					name: "\ud83d\ude00<b>x</b>it's",
					status: 0,
					model: [],
					input_tokens: 3,
					output_tokens: {},
					cost_usd: 2.5,
					erased: false,
					request_preview: "\ud83d\ude00 sp \u00e9t\u00e9\u00e9t\u00e9x'y(z)*!",
					response_preview: {}
				},
				{
					id: '2',
					kind: 'False',
					name: "\ud83d\ude00<b>x</b>it's",
					model: null,
					cost: '2.5000',
					time: ' ms',
					meter: 'bad',
					erased: false,
					status: '0',
					tone: 'bad',
					preview: "\ud83d\ude00 sp \u00e9t\u00e9\u00e9t\u00e9x'y(z)*!"
				}
			],
			[
				{
					id: false,
					seq: {},
					kind: {},
					name: null,
					status: {},
					output_tokens: 2.5,
					duration_ms: 'a/b?c=d&e#f',
					erased: {},
					request_preview: '12',
					response_preview: 'a/b?c=d&e#f'
				},
				{
					id: 'False',
					name: 'None',
					model: null,
					cost: null,
					time: 'a/b?c=d&e#f ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: 'a/b?c=d&e#f'
				}
			],
			[
				{
					id: 2,
					seq: [],
					kind: 'tool',
					name: "\ud83d\ude00x'y(z)*!\u00e9t\u00e9\u0422\u0435\u0441\u0442it's",
					model: { a: 1 },
					output_tokens: 120,
					duration_ms: 0,
					cost_usd: 0.00015,
					erased: true,
					request_preview: null,
					response_preview: ''
				},
				{
					id: '2',
					kind: 'Tool',
					name: "\ud83d\ude00x'y(z)*!\u00e9t\u00e9\u0422\u0435\u0441\u0442it's",
					cost: '0.0001',
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: 0,
					seq: false,
					kind: 'decision',
					name: "x'y(z)*!\u00e9t\u00e9\u00e9t\u00e9",
					status: ['x'],
					model: true,
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: 1,
					cost_usd: 7,
					erased: '12',
					request_preview: '12',
					response_preview: null
				},
				{
					id: '0',
					seq: 'False',
					kind: 'Decision',
					name: "x'y(z)*!\u00e9t\u00e9\u00e9t\u00e9",
					model: 'True',
					tokens: '123 tok',
					cost: '7.0000',
					time: '1 ms',
					meter: 'bad',
					erased: true,
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: 100,
					seq: { a: 1 },
					kind: 'tool',
					name: 2.5,
					model: true,
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: 3,
					cost_usd: null,
					erased: false,
					response_preview: '12'
				},
				{
					id: '100',
					kind: 'Tool',
					name: '2.5',
					model: 'True',
					tokens: '3 tok',
					cost: null,
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: '12',
					kind: '12',
					name: 1,
					status: 'running',
					model: 'a/model',
					input_tokens: 2.5,
					output_tokens: 120,
					duration_ms: 3,
					cost_usd: 0.002,
					erased: ['x'],
					request_preview: 1,
					response_preview: '\ud83d\ude00a/b?c=d&e#f'
				},
				{
					id: '12',
					seq: '',
					kind: '12',
					name: '1',
					model: 'a/model',
					tokens: '122.5 tok',
					cost: '0.0020',
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad',
					preview: '\ud83d\ude00a/b?c=d&e#f'
				}
			],
			[
				{
					id: 2,
					seq: 1,
					kind: '',
					name: null,
					model: '',
					input_tokens: ['x'],
					output_tokens: 0,
					duration_ms: {},
					cost_usd: false,
					erased: '',
					request_preview: 7
				},
				{
					id: '2',
					seq: '1',
					kind: '',
					name: 'None',
					model: null,
					cost: null,
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 1,
					seq: true,
					kind: 'tool',
					name: 2.5,
					status: 'running',
					model: { a: 1 },
					input_tokens: 7,
					output_tokens: 0,
					duration_ms: 3,
					cost_usd: 7,
					erased: false,
					request_preview: 1,
					response_preview: '\ud83d\ude00<b>x</b>'
				},
				{
					id: '1',
					seq: 'True',
					kind: 'Tool',
					name: '2.5',
					tokens: '7 tok',
					cost: '7.0000',
					time: '3 ms',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad',
					preview: '\ud83d\ude00<b>x</b>'
				}
			],
			[
				{
					id: 1,
					seq: 100,
					kind: 'llm',
					name: [],
					status: 'error',
					model: 7,
					input_tokens: 0,
					output_tokens: 0,
					duration_ms: '',
					cost_usd: 1e22,
					erased: 7,
					request_preview: '12',
					response_preview: ['x']
				},
				{
					id: '1',
					seq: '100',
					kind: 'AI',
					model: '7',
					tokens: null,
					cost: '10000000000000000000000.0000',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: false,
					seq: 100,
					name: 1,
					status: 'problems',
					model: 'a/model',
					input_tokens: 3,
					output_tokens: 3,
					duration_ms: 2.5,
					erased: 7,
					request_preview: true,
					response_preview: null
				},
				{
					id: 'False',
					seq: '100',
					kind: '',
					name: '1',
					model: 'a/model',
					tokens: '6 tok',
					cost: null,
					time: '2.5 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: 'True'
				}
			],
			[
				{
					id: true,
					seq: 1,
					kind: 'constructor',
					name: 0,
					status: 'problems',
					model: ['x'],
					output_tokens: false,
					cost_usd: null,
					erased: false,
					request_preview: '',
					response_preview: "\u0422\u0435\u0441\u0442x'y(z)*!"
				},
				{
					id: 'True',
					seq: '1',
					kind: 'constructor',
					name: '0',
					tokens: null,
					cost: null,
					time: ' ms',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: "\u0422\u0435\u0441\u0442x'y(z)*!"
				}
			],
			[
				{
					id: '12',
					seq: 0,
					kind: 'constructor',
					name: 2.5,
					status: 'error',
					input_tokens: 0,
					output_tokens: true,
					duration_ms: false,
					cost_usd: 0.03125,
					request_preview: true,
					response_preview: ['x']
				},
				{
					id: '12',
					seq: '0',
					kind: 'constructor',
					name: '2.5',
					model: null,
					tokens: '1 tok',
					cost: '0.0312',
					time: 'False ms',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad'
				}
			],
			[
				{
					id: 100,
					seq: 100,
					kind: 'other',
					name: '',
					status: 'ok',
					model: 'a/model',
					input_tokens: { a: 1 },
					output_tokens: 0,
					duration_ms: 7,
					cost_usd: '12',
					erased: [],
					request_preview: false,
					response_preview: { a: 1 }
				},
				{
					id: '100',
					seq: '100',
					kind: 'other',
					name: '',
					model: 'a/model',
					time: '7 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: '\ud83d\ude0074\u0422\u0435\u0441\u0442',
					seq: 1,
					kind: 'check',
					name: '\u0422\u0435\u0441\u0442',
					status: 'problems',
					model: true,
					input_tokens: '',
					output_tokens: 3,
					duration_ms: null,
					cost_usd: true,
					erased: ''
				},
				{
					id: '\ud83d\ude0074\u0422\u0435\u0441\u0442',
					seq: '1',
					kind: 'Check',
					name: '\u0422\u0435\u0441\u0442',
					model: 'True',
					cost: '1.0000',
					time: 'None ms',
					meter: 'near',
					erased: false,
					status: 'problems',
					tone: 'warn',
					preview: null
				}
			],
			[
				{
					id: ['x'],
					name: 2.5,
					status: 'error',
					model: { a: 1 },
					input_tokens: true,
					output_tokens: {},
					duration_ms: false,
					erased: false,
					request_preview: 'a & b',
					response_preview: ''
				},
				{
					seq: '',
					kind: '',
					name: '2.5',
					cost: null,
					time: 'False ms',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad',
					preview: 'a & b'
				}
			],
			[
				{
					id: 1,
					seq: 2,
					kind: [],
					name: '\u00e9t\u00e9\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					status: false,
					model: 7,
					input_tokens: 2.5,
					output_tokens: 0,
					duration_ms: '',
					cost_usd: '',
					erased: '\u0422\u0435\u0441\u044244word',
					request_preview: 'a & ba/b?c=d&e#f',
					response_preview: '72 sp \u00e9t\u00e9\u0422\u0435\u0441\u0442'
				},
				{
					id: '1',
					seq: '2',
					name: '\u00e9t\u00e9\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					model: '7',
					tokens: '2.5 tok',
					cost: null,
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: 'False',
					tone: 'bad',
					preview: '72 sp \u00e9t\u00e9\u0422\u0435\u0441\u0442'
				}
			],
			[
				{
					id: null,
					seq: 1,
					kind: 'other',
					name: 1,
					status: 2.5,
					model: true,
					input_tokens: 0,
					output_tokens: 3,
					duration_ms: { a: 1 },
					cost_usd: 1e-7,
					erased: { a: 1 },
					request_preview: "it's66<b>x</b>",
					response_preview: ''
				},
				{
					id: 'None',
					seq: '1',
					kind: 'other',
					name: '1',
					model: 'True',
					tokens: '3 tok',
					cost: '0.0000',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: "it's66<b>x</b>"
				}
			],
			[
				{
					id: '12',
					seq: 100,
					kind: 'rag',
					name: "it'sword",
					status: {},
					input_tokens: 0,
					output_tokens: 1,
					duration_ms: 0,
					cost_usd: 1,
					erased: false,
					request_preview: {},
					response_preview: ' sp '
				},
				{
					id: '12',
					seq: '100',
					kind: 'Search',
					name: "it'sword",
					model: null,
					tokens: '1 tok',
					cost: '1.0000',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					tone: 'bad',
					preview: ' sp '
				}
			],
			[
				{
					id: 2,
					seq: 2,
					kind: 'decision',
					name: null,
					status: '12',
					model: 1,
					input_tokens: '',
					output_tokens: ['x'],
					duration_ms: 1,
					erased: 0,
					request_preview: 2.5,
					response_preview: '\u00e9t\u00e9\ud83d\ude00 sp \u00e9t\u00e9\u00e9t\u00e9 sp '
				},
				{
					id: '2',
					seq: '2',
					kind: 'Decision',
					name: 'None',
					model: '1',
					cost: null,
					time: '1 ms',
					meter: 'bad',
					erased: false,
					status: '12',
					tone: 'bad',
					preview: '\u00e9t\u00e9\ud83d\ude00 sp \u00e9t\u00e9\u00e9t\u00e9 sp '
				}
			],
			[
				{
					id: null,
					seq: '12',
					kind: 'other',
					name: '',
					status: '12',
					input_tokens: 0,
					output_tokens: true,
					cost_usd: 0.00015,
					erased: false,
					request_preview: ['x'],
					response_preview: ' sp \u0422\u0435\u0441\u0442'
				},
				{
					id: 'None',
					seq: '12',
					kind: 'other',
					name: '',
					model: null,
					tokens: '1 tok',
					cost: '0.0001',
					time: ' ms',
					meter: 'bad',
					erased: false,
					status: '12',
					tone: 'bad',
					preview: ' sp \u0422\u0435\u0441\u0442'
				}
			],
			[
				{
					id: ['x'],
					seq: '\u0422\u0435\u0441\u0442 sp ',
					kind: 'check',
					name: 2.5,
					status: ' sp ',
					input_tokens: [],
					output_tokens: 3,
					duration_ms: 120,
					cost_usd: ['x'],
					erased: [],
					request_preview: '',
					response_preview: true
				},
				{
					seq: '\u0422\u0435\u0441\u0442 sp ',
					kind: 'Check',
					name: '2.5',
					model: null,
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: ' sp ',
					tone: 'bad',
					preview: 'True'
				}
			],
			[
				{
					id: 100,
					seq: false,
					name: '\u0422\u0435\u0441\u0442 sp ',
					status: 'ok',
					model: false,
					input_tokens: ['x'],
					output_tokens: {},
					duration_ms: 3,
					cost_usd: 1e22,
					erased: '31a & b',
					response_preview: true
				},
				{
					id: '100',
					seq: 'False',
					kind: '',
					name: '\u0422\u0435\u0441\u0442 sp ',
					model: null,
					cost: '10000000000000000000000.0000',
					time: '3 ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: 'True'
				}
			],
			[
				{
					id: 1,
					kind: 'llm',
					name: '\u00e9t\u00e9\ud83d\ude00<b>x</b>',
					status: 'ok',
					input_tokens: 2.5,
					output_tokens: [],
					cost_usd: false,
					erased: '',
					request_preview: 7,
					response_preview: 0
				},
				{
					id: '1',
					seq: '',
					kind: 'AI',
					name: '\u00e9t\u00e9\ud83d\ude00<b>x</b>',
					model: null,
					cost: null,
					time: ' ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: '7'
				}
			],
			[
				{
					id: 2,
					seq: ' sp ',
					kind: 'constructor',
					name: { a: 1 },
					status: 2.5,
					model: 'a/model',
					input_tokens: 2.5,
					duration_ms: 3,
					cost_usd: 1e-7,
					erased: '12',
					request_preview: 'a & b',
					response_preview: 0
				},
				{
					id: '2',
					seq: ' sp ',
					kind: 'constructor',
					model: 'a/model',
					cost: '0.0000',
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: 'a & b'
				}
			],
			[
				{
					id: 2,
					kind: 'rag',
					name: ['x'],
					status: 'problems',
					model: 0,
					input_tokens: 0,
					output_tokens: { a: 1 },
					duration_ms: true,
					cost_usd: false,
					erased: true,
					request_preview: 0
				},
				{
					id: '2',
					seq: '',
					kind: 'Search',
					model: null,
					cost: null,
					time: 'True ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn',
					preview: null
				}
			],
			[
				{
					id: [],
					seq: false,
					kind: 'llm',
					name: 'a & bword',
					status: 'ok',
					model: 'a/model',
					input_tokens: 2.5,
					output_tokens: '<b>x</b>',
					duration_ms: 0,
					cost_usd: "x'y(z)*!",
					erased: '12',
					request_preview: 1,
					response_preview: '12'
				},
				{
					seq: 'False',
					kind: 'AI',
					name: 'a & bword',
					model: 'a/model',
					time: '0 ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: '12'
				}
			],
			[
				{
					id: {},
					seq: 100,
					kind: 'decision',
					name: null,
					status: 2.5,
					model: '',
					input_tokens: false,
					output_tokens: '',
					duration_ms: 120,
					cost_usd: 0.002,
					erased: true,
					request_preview: 2.5,
					response_preview: []
				},
				{
					seq: '100',
					kind: 'Decision',
					name: 'None',
					model: null,
					tokens: null,
					cost: '0.0020',
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: '',
					seq: 2,
					kind: ['x'],
					name: '',
					status: '',
					model: 'a/model',
					input_tokens: false,
					output_tokens: {},
					duration_ms: 120,
					cost_usd: 1e22,
					erased: false,
					request_preview: '77a/b?c=d&e#f',
					response_preview: ''
				},
				{
					id: '',
					seq: '2',
					name: '',
					model: 'a/model',
					tokens: null,
					cost: '10000000000000000000000.0000',
					time: '120 ms',
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: '77a/b?c=d&e#f'
				}
			],
			[
				{
					id: {},
					seq: 1,
					kind: "it'sword sp ",
					name: '12',
					status: 2.5,
					model: null,
					input_tokens: ['x'],
					output_tokens: 3,
					duration_ms: ['x'],
					cost_usd: 0.00015,
					erased: true,
					response_preview: '<b>x</b>a/b?c=d&e#f'
				},
				{
					seq: '1',
					kind: "it'sword sp ",
					name: '12',
					model: null,
					cost: '0.0001',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: '<b>x</b>a/b?c=d&e#f'
				}
			],
			[
				{
					id: true,
					seq: true,
					kind: '<b>x</b>',
					status: 'ok',
					model: '12',
					input_tokens: null,
					output_tokens: { a: 1 },
					duration_ms: 3,
					cost_usd: 2.5,
					erased: '',
					request_preview: 0,
					response_preview: null
				},
				{
					id: 'True',
					seq: 'True',
					kind: '<b>x</b>',
					name: '',
					model: '12',
					cost: '2.5000',
					time: '3 ms',
					meter: 'good',
					erased: false,
					status: 'ok',
					tone: 'good',
					preview: null
				}
			],
			[
				{
					id: 2,
					seq: 2,
					kind: true,
					name: false,
					status: 'error',
					model: ['x'],
					input_tokens: ['x'],
					output_tokens: 120,
					duration_ms: 0,
					erased: {},
					request_preview: 2.5,
					response_preview: "\u0422\u0435\u0441\u0442it's"
				},
				{
					id: '2',
					seq: '2',
					kind: 'True',
					name: 'False',
					cost: null,
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: 'error',
					tone: 'bad',
					preview: "\u0422\u0435\u0441\u0442it's"
				}
			],
			[
				{
					id: 100,
					seq: 2,
					kind: '12',
					name: ['x'],
					status: 2.5,
					model: 'a/model',
					input_tokens: 0,
					output_tokens: {},
					cost_usd: 1e22,
					erased: true,
					request_preview: [],
					response_preview: 1
				},
				{
					id: '100',
					seq: '2',
					kind: '12',
					model: 'a/model',
					tokens: null,
					cost: '10000000000000000000000.0000',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: '',
					kind: ['x'],
					name: '',
					status: 'error',
					input_tokens: '12',
					output_tokens: 3,
					duration_ms: 3,
					cost_usd: 1e22,
					erased: 2.5,
					response_preview: '12'
				},
				{
					id: '',
					seq: '',
					name: '',
					model: null,
					cost: '10000000000000000000000.0000',
					time: '3 ms',
					meter: 'bad',
					erased: true,
					status: 'error',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: true,
					seq: 2,
					kind: 'tool',
					name: '',
					status: false,
					model: 0,
					input_tokens: ['x'],
					duration_ms: { a: 1 },
					cost_usd: { a: 1 },
					erased: {},
					request_preview: "\ud83d\ude00it's",
					response_preview: false
				},
				{
					id: 'True',
					seq: '2',
					kind: 'Tool',
					name: '',
					model: null,
					meter: 'bad',
					erased: false,
					status: 'False',
					tone: 'bad',
					preview: "\ud83d\ude00it's"
				}
			],
			[
				{
					id: 2,
					seq: true,
					kind: { a: 1 },
					status: 'ok',
					model: 'a/model',
					input_tokens: 7,
					output_tokens: 1,
					duration_ms: '12',
					cost_usd: 0.03125,
					erased: {},
					request_preview: {},
					response_preview: null
				},
				{
					id: '2',
					seq: 'True',
					name: '',
					model: 'a/model',
					tokens: '8 tok',
					cost: '0.0312',
					time: '12 ms',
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
					seq: '',
					kind: 'check',
					name: true,
					status: 'running',
					model: null,
					input_tokens: '',
					output_tokens: {},
					duration_ms: null,
					cost_usd: false,
					erased: null,
					request_preview: 2.5,
					response_preview: { a: 1 }
				},
				{
					id: 'False',
					seq: '',
					kind: 'Check',
					name: 'True',
					model: null,
					tokens: null,
					cost: null,
					time: 'None ms',
					meter: 'bad',
					erased: false,
					status: 'running',
					tone: 'bad'
				}
			],
			[
				{
					id: 100,
					seq: '12',
					kind: 1,
					name: { a: 1 },
					status: 'ok',
					model: '12',
					input_tokens: 3,
					output_tokens: 0,
					cost_usd: 0,
					erased: 7,
					request_preview: false,
					response_preview: true
				},
				{
					id: '100',
					seq: '12',
					kind: '1',
					model: '12',
					tokens: '3 tok',
					cost: null,
					time: ' ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good',
					preview: 'True'
				}
			],
			[
				{
					id: '60a/b?c=d&e#f',
					seq: false,
					kind: 1,
					name: { a: 1 },
					status: 7,
					model: '12',
					input_tokens: 120,
					output_tokens: 1,
					duration_ms: 0,
					cost_usd: { a: 1 },
					erased: false,
					response_preview: false
				},
				{
					id: '60a/b?c=d&e#f',
					seq: 'False',
					kind: '1',
					model: '12',
					tokens: '121 tok',
					time: '0 ms',
					meter: 'bad',
					erased: false,
					status: '7',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: '12',
					seq: 1,
					kind: 'other',
					name: 0,
					status: 'word\u0422\u0435\u0441\u0442 sp ',
					model: true,
					input_tokens: 3,
					output_tokens: [],
					duration_ms: 7,
					cost_usd: 2.5,
					erased: 2.5,
					request_preview: 7,
					response_preview: []
				},
				{
					id: '12',
					seq: '1',
					kind: 'other',
					name: '0',
					model: 'True',
					cost: '2.5000',
					time: '7 ms',
					meter: 'bad',
					erased: true,
					status: 'word\u0422\u0435\u0441\u0442 sp ',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					id: 100,
					seq: null,
					kind: 'rag',
					name: "a & bx'y(z)*!",
					status: 'ok',
					model: 1,
					input_tokens: 120,
					output_tokens: true,
					duration_ms: 1,
					cost_usd: 1e22,
					erased: ['x'],
					request_preview: ['x'],
					response_preview: null
				},
				{
					id: '100',
					seq: 'None',
					kind: 'Search',
					name: "a & bx'y(z)*!",
					model: '1',
					tokens: '121 tok',
					cost: '10000000000000000000000.0000',
					time: '1 ms',
					meter: 'good',
					erased: true,
					status: 'ok',
					tone: 'good'
				}
			],
			[
				{
					id: 2,
					seq: '12',
					kind: {},
					name: { a: 1 },
					status: 2.5,
					model: "x'y(z)*!",
					input_tokens: '12',
					output_tokens: true,
					duration_ms: "it's",
					cost_usd: null,
					erased: 'a & b\ud83d\ude00\ud83d\ude00<b>x</b>',
					request_preview: 0,
					response_preview: 1
				},
				{
					id: '2',
					seq: '12',
					model: "x'y(z)*!",
					cost: null,
					time: "it's ms",
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: { a: 1 },
					seq: [],
					kind: 'other',
					name: '\u00e9t\u00e9\ud83d\ude00\u0422\u0435\u0441\u0442\u00e9t\u00e9a/b?c=d&e#f',
					status: '12',
					model: {},
					input_tokens: 3,
					output_tokens: 120,
					duration_ms: true,
					cost_usd: 7,
					erased: '12',
					response_preview: 0
				},
				{
					kind: 'other',
					name: '\u00e9t\u00e9\ud83d\ude00\u0422\u0435\u0441\u0442\u00e9t\u00e9a/b?c=d&e#f',
					model: null,
					tokens: '123 tok',
					cost: '7.0000',
					time: 'True ms',
					meter: 'bad',
					erased: true,
					status: '12',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: { a: 1 },
					seq: 2,
					kind: '12',
					name: { a: 1 },
					status: '',
					model: 'a/model',
					input_tokens: 120,
					output_tokens: true,
					duration_ms: 0,
					cost_usd: 1e-7,
					erased: true,
					request_preview: ['x']
				},
				{
					seq: '2',
					kind: '12',
					model: 'a/model',
					tokens: '121 tok',
					cost: '0.0000',
					time: '0 ms',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad'
				}
			],
			[
				{
					id: 2,
					seq: 1,
					kind: 'check',
					status: 1,
					model: true,
					input_tokens: 1,
					output_tokens: 3,
					duration_ms: {},
					cost_usd: 1e22,
					erased: 2.5,
					request_preview: false,
					response_preview: []
				},
				{
					id: '2',
					seq: '1',
					kind: 'Check',
					name: '',
					model: 'True',
					tokens: '4 tok',
					cost: '10000000000000000000000.0000',
					meter: 'bad',
					erased: true,
					status: '1',
					tone: 'bad',
					preview: null
				}
			],
			[
				{
					id: true,
					seq: [],
					kind: 'tool',
					status: 'running',
					model: '12',
					input_tokens: [],
					output_tokens: 0,
					duration_ms: 120,
					cost_usd: ['x'],
					erased: ['x'],
					request_preview: '12'
				},
				{
					id: 'True',
					kind: 'Tool',
					name: '',
					model: '12',
					tokens: null,
					time: '120 ms',
					meter: 'bad',
					erased: true,
					status: 'running',
					tone: 'bad',
					preview: '12'
				}
			],
			[
				{
					id: '',
					seq: {},
					kind: 'decision',
					name: 1,
					model: null,
					input_tokens: '',
					output_tokens: 120,
					duration_ms: { a: 1 },
					cost_usd: 1e-7,
					erased: 2.5,
					request_preview: '<b>x</b> sp a & b',
					response_preview: "x'y(z)*!a & ba & b"
				},
				{
					id: '',
					kind: 'Decision',
					name: '1',
					model: null,
					cost: '0.0000',
					meter: 'bad',
					erased: true,
					status: '',
					tone: 'bad',
					preview: "x'y(z)*!a & ba & b"
				}
			],
			[
				{
					id: 1,
					name: 1,
					status: 0,
					model: '12',
					input_tokens: [],
					output_tokens: 0,
					cost_usd: true,
					erased: '\u0422\u0435\u0441\u0442',
					request_preview: "\ud83d\ude00x'y(z)*!",
					response_preview: 1
				},
				{
					id: '1',
					seq: '',
					kind: '',
					name: '1',
					model: '12',
					tokens: null,
					cost: '1.0000',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '0',
					tone: 'bad',
					preview: '1'
				}
			],
			[
				{
					id: '\u0422\u0435\u0441\u0442',
					seq: 0,
					kind: 'other',
					name: false,
					model: "x'y(z)*!",
					input_tokens: true,
					output_tokens: 3,
					duration_ms: ['x'],
					cost_usd: '',
					request_preview: "x'y(z)*!",
					response_preview: 2.5
				},
				{
					id: '\u0422\u0435\u0441\u0442',
					seq: '0',
					kind: 'other',
					name: 'False',
					model: "x'y(z)*!",
					tokens: '4 tok',
					cost: null,
					meter: 'bad',
					erased: false,
					status: '',
					tone: 'bad',
					preview: '2.5'
				}
			],
			[
				{
					id: true,
					seq: 1,
					kind: 'rag',
					name: "\u00e9t\u00e9x'y(z)*!",
					status: 'problems',
					input_tokens: 0,
					output_tokens: 'word',
					duration_ms: 3,
					cost_usd: 1e22,
					erased: true,
					request_preview: true,
					response_preview: { a: 1 }
				},
				{
					id: 'True',
					seq: '1',
					kind: 'Search',
					name: "\u00e9t\u00e9x'y(z)*!",
					model: null,
					cost: '10000000000000000000000.0000',
					time: '3 ms',
					meter: 'near',
					erased: true,
					status: 'problems',
					tone: 'warn'
				}
			],
			[
				{
					id: 100,
					seq: true,
					kind: 'llm',
					name: 'a & ba & b',
					status: 2.5,
					input_tokens: 3,
					duration_ms: '',
					cost_usd: 1e-7,
					erased: true,
					request_preview: 7,
					response_preview: 0
				},
				{
					id: '100',
					seq: 'True',
					kind: 'AI',
					name: 'a & ba & b',
					model: null,
					cost: '0.0000',
					time: ' ms',
					meter: 'bad',
					erased: true,
					status: '2.5',
					tone: 'bad',
					preview: '7'
				}
			],
			[
				{
					seq: ['x'],
					kind: 'constructor',
					name: '12',
					status: 0,
					model: ['x'],
					input_tokens: 120,
					output_tokens: 3,
					duration_ms: 'a & b',
					cost_usd: null,
					erased: '12',
					request_preview: [],
					response_preview: {}
				},
				{
					id: '',
					kind: 'constructor',
					name: '12',
					tokens: '123 tok',
					cost: null,
					time: 'a & b ms',
					meter: 'bad',
					erased: true,
					status: '0',
					tone: 'bad',
					preview: null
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
				{
					erased: '',
					error: "\ud83d\ude00\ud83d\ude00x'y(z)*!",
					request: true,
					response: '',
					interaction: 'x'
				},
				{
					erased: false,
					error: "\ud83d\ude00\ud83d\ude00x'y(z)*!",
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: "it's\u00e9t\u00e9<b>x</b><b>x</b>",
					request: 2.5,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: false,
						purpose: 7,
						model: 7,
						model_served: false,
						finish_reason: ['x'],
						request_system: 'word<b>x</b>',
						request_user: 1,
						response_text: '',
						error: {}
					}
				},
				{
					erased: true,
					error: "it's\u00e9t\u00e9<b>x</b><b>x</b>",
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': '7',
					'ai.model': '7',
					'ai.system': 'word<b>x</b>',
					'ai.request': '1',
					'ai.response': null,
					'ai.error': null,
					given: '2.5',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: 2.5,
					error: 'a/b?c=d&e#f',
					request: false,
					response: 0,
					interaction: {
						id: 2.5,
						purpose: '\ud83d\ude00 sp word',
						model: true,
						model_served: { a: 1 },
						finish_reason: true,
						request_system: 7,
						request_user: 0,
						response_text: 1,
						error: 1
					}
				},
				{
					erased: true,
					error: 'a/b?c=d&e#f',
					'ai?': true,
					'ai.id': '2.5',
					'ai.purpose': '\ud83d\ude00 sp word',
					'ai.finish': 'True',
					'ai.system': '7',
					'ai.request': null,
					'ai.response': '1',
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					request: '\ud83d\ude00word\ud83d\ude00 sp \ud83d\ude00a/b?c=d&e#f',
					response: '12'
				},
				{
					erased: true,
					error: null,
					'ai?': false,
					given: '\ud83d\ude00word\ud83d\ude00 sp \ud83d\ude00a/b?c=d&e#f',
					answered: '12',
					none: false
				}
			],
			[
				{ error: '12', request: 0, response: false, interaction: {} },
				{ erased: false, error: '12', 'ai?': false, given: null, answered: null, none: true }
			],
			[
				{
					erased: true,
					error: true,
					request: 7,
					response: 0,
					interaction: {
						id: 7,
						purpose: { a: 1 },
						model: " sp \u0422\u0435\u0441\u0442it's",
						model_served: '',
						finish_reason: true,
						request_system: 7,
						response_text: [],
						error: false
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': '7',
					'ai.model': " sp \u0422\u0435\u0441\u0442it's",
					'ai.finish': 'True',
					'ai.system': '7',
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: '7',
					answered: null,
					none: false
				}
			],
			[
				{
					error: "48\ud83d\ude00x'y(z)*!",
					request: 'line 1\n  line 2\n',
					response: true,
					interaction: 'x'
				},
				{
					erased: false,
					error: "48\ud83d\ude00x'y(z)*!",
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: 'a/b?c=d&e#f',
					error: '95<b>x</b>',
					request: 'line 1\n  line 2\n',
					response: true,
					interaction: {
						id: false,
						purpose: null,
						model: 1,
						model_served: "it's",
						finish_reason: { a: 1 },
						request_system: { a: 1 },
						request_user: [],
						error: true
					}
				},
				{
					erased: true,
					error: '95<b>x</b>',
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': 'None',
					'ai.model': "it's",
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: '',
					error: 7,
					request: true,
					response: true,
					interaction: {
						id: 'a/b?c=d&e#f',
						purpose: '\u0422\u0435\u0441\u0442word',
						model_served: '\u00e9t\u00e9',
						finish_reason: 7,
						request_system: [],
						request_user: '\ud83d\ude00\ud83d\ude00',
						response_text: [],
						error: 1
					}
				},
				{
					erased: false,
					error: '7',
					'ai?': true,
					'ai.id': 'a/b?c=d&e#f',
					'ai.purpose': '\u0422\u0435\u0441\u0442word',
					'ai.model': '\u00e9t\u00e9',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': '\ud83d\ude00\ud83d\ude00',
					'ai.response': null,
					'ai.error': null,
					given: 'True',
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: ['x'],
					error: 0,
					request: [],
					interaction: {
						id: null,
						purpose: 2.5,
						model: 7,
						model_served: '<b>x</b>\u00e9t\u00e9',
						request_system: 7,
						request_user: '\ud83d\ude00word',
						response_text: "it'sx'y(z)*!",
						error: "x'y(z)*!"
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '2.5',
					'ai.model': '<b>x</b>\u00e9t\u00e9',
					'ai.finish': null,
					'ai.system': '7',
					'ai.request': '\ud83d\ude00word',
					'ai.response': "it'sx'y(z)*!",
					'ai.error': "x'y(z)*!",
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{ erased: 2.5, request: null, response: '12', interaction: 'x' },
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
					answered: '12',
					none: false
				}
			],
			[
				{
					erased: "a & bit'sit's",
					error: '',
					request: 'line 1\n  line 2\n',
					response: 0,
					interaction: 7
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
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					error: {},
					request: 2.5,
					response: null,
					interaction: {
						id: '12',
						purpose: [],
						model: 0,
						model_served: {},
						finish_reason: '\u0422\u0435\u0441\u0442',
						request_system: '',
						request_user: '<b>x</b>',
						response_text: 1,
						error: 7
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '12',
					'ai.model': '0',
					'ai.finish': '\u0422\u0435\u0441\u0442',
					'ai.system': null,
					'ai.request': '<b>x</b>',
					'ai.response': '1',
					'ai.error': '7',
					given: '2.5',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: { a: 1 },
					error: 0,
					request: { a: 1 },
					response: 'line 1\n  line 2\n',
					interaction: {
						id: 7,
						purpose: [],
						model: 7,
						model_served: true,
						finish_reason: ' sp \u0422\u0435\u0441\u0442a/b?c=d&e#f',
						request_system: '\u0422\u0435\u0441\u0442\u00e9t\u00e9',
						request_user: [],
						response_text: null,
						error: '<b>x</b>'
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '7',
					'ai.model': 'True',
					'ai.finish': ' sp \u0422\u0435\u0441\u0442a/b?c=d&e#f',
					'ai.system': '\u0422\u0435\u0441\u0442\u00e9t\u00e9',
					'ai.request': null,
					'ai.response': null,
					'ai.error': '<b>x</b>',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: ['x'],
					error: 1,
					request: { a: 1 },
					response: 0,
					interaction: {
						purpose: '\ud83d\ude00',
						model_served: true,
						finish_reason: '\u00e9t\u00e9\u00e9t\u00e9',
						request_system: '12',
						request_user: 2.5,
						error: 0
					}
				},
				{
					erased: true,
					error: '1',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '\ud83d\ude00',
					'ai.model': 'True',
					'ai.finish': '\u00e9t\u00e9\u00e9t\u00e9',
					'ai.system': '12',
					'ai.request': '2.5',
					'ai.response': null,
					'ai.error': null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 7,
					error: 1,
					request: 'a/b?c=d&e#f',
					interaction: {
						id: false,
						purpose: {},
						model: 0,
						model_served: '\u00e9t\u00e9',
						finish_reason: 'a & b\u00e9t\u00e965',
						request_user: '19word<b>x</b>',
						response_text: null
					}
				},
				{
					erased: true,
					error: '1',
					'ai?': true,
					'ai.id': 'False',
					'ai.model': '\u00e9t\u00e9',
					'ai.finish': 'a & b\u00e9t\u00e965',
					'ai.system': null,
					'ai.request': '19word<b>x</b>',
					'ai.response': null,
					'ai.error': null,
					given: 'a/b?c=d&e#f',
					answered: null,
					none: false
				}
			],
			[
				{ erased: 'line 1\n  line 2\n', error: { a: 1 }, request: 7, response: true },
				{ erased: true, 'ai?': false, given: '7', answered: 'True', none: false }
			],
			[
				{
					erased: true,
					error: '12',
					request: 2.5,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: '',
						purpose: 1,
						model: null,
						model_served: 2.5,
						finish_reason: { a: 1 },
						request_system: true,
						request_user: '<b>x</b>',
						response_text: '<b>x</b>',
						error: ['x']
					}
				},
				{
					erased: true,
					error: '12',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '1',
					'ai.model': '2.5',
					'ai.system': 'True',
					'ai.request': '<b>x</b>',
					'ai.response': '<b>x</b>',
					'ai.error': null,
					given: '2.5',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: "24\ud83d\ude00\u00e9t\u00e955it's",
					error: 0,
					request: {},
					response: 'line 1\n  line 2\n'
				},
				{
					erased: true,
					error: null,
					'ai?': false,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: { a: 1 },
					error: null,
					request: false,
					interaction: {
						id: "it's\ud83d\ude0044a/b?c=d&e#f",
						model: false,
						model_served: 7,
						finish_reason: '12',
						request_system: '<b>x</b>',
						request_user: 'word\u0422\u0435\u0441\u0442',
						response_text: ['x'],
						error: 7
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': "it's\ud83d\ude0044a/b?c=d&e#f",
					'ai.purpose': '',
					'ai.model': '7',
					'ai.finish': '12',
					'ai.system': '<b>x</b>',
					'ai.request': 'word\u0422\u0435\u0441\u0442',
					'ai.error': '7',
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: null,
					error: 'line 1\n  line 2\n',
					request: "x'y(z)*!wordit's\u0422\u0435\u0441\u0442",
					response: 'line 1\n  line 2\n',
					interaction: '\u00e9t\u00e928word'
				},
				{
					erased: false,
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
					given: "x'y(z)*!wordit's\u0422\u0435\u0441\u0442",
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: 1,
					error: 0,
					request: 0,
					response: false,
					interaction: {
						id: [],
						purpose: '\u0422\u0435\u0441\u0442\u00e9t\u00e9',
						model: 2.5,
						model_served: 7,
						request_system: true,
						request_user: ['x'],
						response_text: { a: 1 },
						error: 7
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.purpose': '\u0422\u0435\u0441\u0442\u00e9t\u00e9',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': 'True',
					'ai.error': '7',
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: [],
					error: "\u00e9t\u00e9\u00e9t\u00e913it'sa & b",
					request: '',
					response: true,
					interaction: {
						id: false,
						purpose: { a: 1 },
						model: 7,
						model_served: {},
						request_system: [],
						request_user: { a: 1 },
						response_text: "a & bx'y(z)*!",
						error: 2.5
					}
				},
				{
					erased: false,
					error: "\u00e9t\u00e9\u00e9t\u00e913it'sa & b",
					'ai?': true,
					'ai.id': 'False',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': null,
					'ai.response': "a & bx'y(z)*!",
					'ai.error': null,
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: '12',
					error: "\u00e9t\u00e9x'y(z)*!",
					request: '\ud83d\ude00word\u0422\u0435\u0441\u0442',
					response: 0
				},
				{
					erased: true,
					error: "\u00e9t\u00e9x'y(z)*!",
					'ai?': false,
					given: '\ud83d\ude00word\u0422\u0435\u0441\u0442',
					answered: null,
					none: false
				}
			],
			[
				{ erased: 0, error: { a: 1 }, request: '74', interaction: ['x'] },
				{
					erased: false,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: '74',
					answered: null,
					none: false
				}
			],
			[
				{ erased: true, error: 2.5, request: "it's", interaction: 1 },
				{
					erased: true,
					error: '2.5',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: "it's",
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 'line 1\n  line 2\n',
					request: 'a/b?c=d&e#f',
					response: true
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': false,
					given: 'a/b?c=d&e#f',
					answered: 'True',
					none: false
				}
			],
			[
				{
					error: true,
					request: {},
					response: true,
					interaction: {
						id: {},
						purpose: " sp a & bx'y(z)*!",
						model: '',
						model_served: '12',
						finish_reason: ['x'],
						request_system: 1,
						request_user: '12',
						error: '12'
					}
				},
				{
					erased: false,
					error: 'True',
					'ai?': true,
					'ai.purpose': " sp a & bx'y(z)*!",
					'ai.model': '12',
					'ai.system': '1',
					'ai.request': '12',
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: '',
					error: 'a & b',
					request: 'line 1\n  line 2\n',
					response: 1,
					interaction: ['x']
				},
				{
					erased: false,
					error: 'a & b',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: '1',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: true,
					request: { a: 1 },
					response: 'line 1\n  line 2\n',
					interaction: {
						id: '61\ud83d\ude00',
						purpose: 1,
						model: ['x'],
						model_served: null,
						finish_reason: '\ud83d\ude00a/b?c=d&e#f',
						request_system: '12',
						request_user: 2.5,
						response_text: ' sp ',
						error: null
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': '61\ud83d\ude00',
					'ai.purpose': '1',
					'ai.finish': '\ud83d\ude00a/b?c=d&e#f',
					'ai.system': '12',
					'ai.request': '2.5',
					'ai.response': ' sp ',
					'ai.error': null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{ erased: true, error: null, request: 0, response: '', interaction: 'x' },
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
					answered: null,
					none: false
				}
			],
			[
				{
					error: [],
					request: 'line 1\n  line 2\n',
					response: 1,
					interaction: {
						id: 2.5,
						purpose: 7,
						model: { a: 1 },
						model_served: '<b>x</b>',
						finish_reason: 'a & ba & b',
						request_system: 7,
						request_user: '3\u0422\u0435\u0441\u0442',
						response_text: 0,
						error: null
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '2.5',
					'ai.purpose': '7',
					'ai.model': '<b>x</b>',
					'ai.finish': 'a & ba & b',
					'ai.system': '7',
					'ai.request': '3\u0422\u0435\u0441\u0442',
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: '1',
					none: false
				}
			],
			[
				{
					erased: 2.5,
					error: '\ud83d\ude0082a/b?c=d&e#f',
					request: 'line 1\n  line 2\n',
					response: '\u0422\u0435\u0441\u0442a & b\u0422\u0435\u0441\u0442a & b',
					interaction: {
						purpose: '12',
						model: '12',
						model_served: 7,
						finish_reason: ['x'],
						request_system: 1,
						request_user: 0,
						response_text: '',
						error: 7
					}
				},
				{
					erased: true,
					error: '\ud83d\ude0082a/b?c=d&e#f',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '12',
					'ai.model': '7',
					'ai.system': '1',
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: '\u0422\u0435\u0441\u0442a & b\u0422\u0435\u0441\u0442a & b',
					none: false
				}
			],
			[
				{
					erased: null,
					error: true,
					request: ['x'],
					response: 0,
					interaction: {
						id: ['x'],
						purpose: ' sp a/b?c=d&e#f',
						model: 1,
						model_served: "\u00e9t\u00e9it's",
						finish_reason: 1,
						request_system: ['x'],
						request_user: 0,
						response_text: 0,
						error: '12'
					}
				},
				{
					erased: false,
					error: 'True',
					'ai?': true,
					'ai.purpose': ' sp a/b?c=d&e#f',
					'ai.model': "\u00e9t\u00e9it's",
					'ai.finish': '1',
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 2.5,
					error: '<b>x</b>\u0422\u0435\u0441\u0442word',
					request: true,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: 7,
						model: 'a & b',
						model_served: 1,
						finish_reason: [],
						request_system: false,
						response_text: 7,
						error: '\ud83d\ude00\ud83d\ude00word'
					}
				},
				{
					erased: true,
					error: '<b>x</b>\u0422\u0435\u0441\u0442word',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '',
					'ai.model': '1',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: 'True',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					error: 'line 1\n  line 2\n',
					request: true,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: '',
						model: [],
						finish_reason: 1,
						request_system: 1,
						request_user: 0,
						response_text: false,
						error: 0
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.finish': '1',
					'ai.system': '1',
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'True',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: "\u00e9t\u00e9\u0422\u0435\u0441\u0442x'y(z)*!",
					error: 2.5,
					request: '12',
					response: ['x'],
					interaction: {
						purpose: null,
						model: "x'y(z)*!",
						model_served: '35a/b?c=d&e#f',
						finish_reason: 7,
						request_system: '12',
						request_user: '<b>x</b>',
						response_text: { a: 1 },
						error: 'a & b'
					}
				},
				{
					erased: true,
					error: '2.5',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': 'None',
					'ai.model': '35a/b?c=d&e#f',
					'ai.finish': '7',
					'ai.system': '12',
					'ai.request': '<b>x</b>',
					'ai.error': null,
					given: '12',
					none: false
				}
			],
			[
				{ erased: ['x'], error: '', request: ['x'], interaction: 'x' },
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
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					error: true,
					request: [],
					response: 'word',
					interaction: {
						id: {},
						purpose: {},
						model: {},
						model_served: 7,
						finish_reason: [],
						request_user: {},
						response_text: false,
						error: "it's"
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: 'word',
					none: false
				}
			],
			[
				{
					erased: '12',
					error: false,
					response: true,
					interaction: {
						id: 7,
						purpose: "it's<b>x</b>",
						model: true,
						model_served: 2.5,
						finish_reason: false,
						request_system: 7,
						response_text: 0,
						error: ''
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': "it's<b>x</b>",
					'ai.model': '2.5',
					'ai.finish': null,
					'ai.system': '7',
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased:
						'\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442\ud83d\ude00\u0422\u0435\u0441\u0442<b>x</b>',
					error: 0,
					request: false,
					response: 7,
					interaction: {
						id: '',
						purpose: 7,
						model: 'a/b?c=d&e#f',
						model_served: true,
						finish_reason: '<b>x</b>',
						request_system: 'word\ud83d\ude00word',
						request_user: false,
						response_text: 0,
						error: 'a & b<b>x</b>'
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '7',
					'ai.model': 'True',
					'ai.finish': '<b>x</b>',
					'ai.system': 'word\ud83d\ude00word',
					'ai.request': null,
					'ai.response': null,
					'ai.error': 'a & b<b>x</b>',
					given: null,
					answered: '7',
					none: false
				}
			],
			[
				{ erased: 'line 1\n  line 2\n', error: '12' },
				{ erased: true, error: '12', 'ai?': false, given: null, answered: null, none: false }
			],
			[
				{
					erased: ['x'],
					error: true,
					request: true,
					response: '\u0422\u0435\u0441\u0442',
					interaction: 'word'
				},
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
					given: 'True',
					answered: '\u0422\u0435\u0441\u0442',
					none: false
				}
			],
			[
				{
					erased: 'a & b86',
					error: ['x'],
					request: {},
					response: "a & b\ud83d\ude00 sp \u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442it's",
					interaction: {
						id: 7,
						purpose: ['x'],
						model: 0,
						model_served: 7,
						finish_reason: 0,
						request_system: '\u0422\u0435\u0441\u0442 sp \u00e9t\u00e9',
						request_user: "\u00e9t\u00e9\ud83d\ude00it's",
						response_text: ['x'],
						error: false
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': '7',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': '\u0422\u0435\u0441\u0442 sp \u00e9t\u00e9',
					'ai.request': "\u00e9t\u00e9\ud83d\ude00it's",
					'ai.error': null,
					given: null,
					answered: "a & b\ud83d\ude00 sp \u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442it's",
					none: false
				}
			],
			[
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					request: true,
					response: null,
					interaction: {
						id: {},
						purpose: 'a & b',
						model: '',
						model_served: [],
						finish_reason: 7,
						request_system: 7,
						request_user: 1,
						response_text: 7,
						error: true
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.purpose': 'a & b',
					'ai.model': '',
					'ai.finish': '7',
					'ai.system': '7',
					'ai.request': '1',
					'ai.response': '7',
					'ai.error': null,
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					error: 1,
					request: '12',
					response: 'line 1\n  line 2\n',
					interaction: {
						id: 7,
						purpose: [],
						model: true,
						finish_reason: 2.5,
						request_system: 7,
						request_user: null,
						response_text: 7,
						error: ''
					}
				},
				{
					erased: true,
					error: '1',
					'ai?': true,
					'ai.id': '7',
					'ai.model': 'True',
					'ai.finish': '2.5',
					'ai.system': '7',
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: '12',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: "x'y(z)*!<b>x</b>\u0422\u0435\u0441\u0442",
					error: false,
					request: true,
					interaction: '12'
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
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: { a: 1 },
					request: true,
					response: '12',
					interaction: {
						id: '<b>x</b>',
						purpose: false,
						model: false,
						model_served: true,
						finish_reason: null,
						request_user: 7,
						response_text: false,
						error: 1
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': '<b>x</b>',
					'ai.purpose': 'False',
					'ai.model': 'True',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': '7',
					'ai.response': null,
					'ai.error': null,
					given: 'True',
					answered: '12',
					none: false
				}
			],
			[
				{
					erased: 1,
					error: 'a & b',
					request: 'line 1\n  line 2\n',
					response: {},
					interaction: {
						id: {},
						purpose: null,
						model: [],
						finish_reason: "\ud83d\ude00x'y(z)*!",
						request_system: 1,
						request_user: 2.5,
						error: 1
					}
				},
				{
					erased: true,
					error: 'a & b',
					'ai?': true,
					'ai.purpose': 'None',
					'ai.finish': "\ud83d\ude00x'y(z)*!",
					'ai.system': '1',
					'ai.request': '2.5',
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{ request: '12', response: 7, interaction: 2.5 },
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
					given: '12',
					answered: '7',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: "it's",
					request: { a: 1 },
					response: false,
					interaction: {
						id: 1,
						purpose: [],
						finish_reason: 1,
						request_system: ['x'],
						request_user: ['x'],
						response_text: [],
						error: 0
					}
				},
				{
					erased: true,
					error: "it's",
					'ai?': true,
					'ai.id': '1',
					'ai.model': '',
					'ai.finish': '1',
					'ai.response': null,
					'ai.error': null,
					answered: null,
					none: false
				}
			],
			[
				{
					error: 'line 1\n  line 2\n',
					response: 0,
					interaction: {
						model: null,
						model_served: 1,
						finish_reason: '',
						request_system: '\u0422\u0435\u0441\u0442\ud83d\ude00a/b?c=d&e#f',
						request_user: 1,
						response_text: 'word',
						error: '12'
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '1',
					'ai.finish': null,
					'ai.system': '\u0422\u0435\u0441\u0442\ud83d\ude00a/b?c=d&e#f',
					'ai.request': '1',
					'ai.response': 'word',
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 1,
					request: 'line 1\n  line 2\n',
					interaction: {
						id: 7,
						purpose: '12',
						model: 2.5,
						model_served: false,
						finish_reason: 7,
						request_system: 0,
						request_user: 2.5,
						response_text: ['x'],
						error: 7
					}
				},
				{
					erased: true,
					error: '1',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '12',
					'ai.model': '2.5',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': '2.5',
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					error: true,
					request: true,
					response: false,
					interaction: {
						id: "it's sp ",
						model: false,
						model_served: null,
						finish_reason: false,
						request_system: { a: 1 },
						request_user: null,
						response_text: null,
						error: 1
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': "it's sp ",
					'ai.purpose': '',
					'ai.model': 'False',
					'ai.finish': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: {},
					request: 1,
					response: '12',
					interaction: {
						id: false,
						purpose: 'a & b',
						model: {},
						finish_reason: null,
						request_system: true,
						request_user: 7,
						response_text: 7,
						error: {}
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': 'a & b',
					'ai.finish': null,
					'ai.system': 'True',
					'ai.request': '7',
					'ai.response': '7',
					'ai.error': null,
					given: '1',
					answered: '12',
					none: false
				}
			],
			[
				{
					erased: { a: 1 },
					request: 'line 1\n  line 2\n',
					response: null,
					interaction: {
						id: 7,
						purpose: "x'y(z)*!\u0422\u0435\u0441\u0442",
						model_served: 7,
						request_system: 1,
						request_user: [],
						response_text: 1,
						error: "it's<b>x</b>"
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': "x'y(z)*!\u0422\u0435\u0441\u0442",
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': '1',
					'ai.request': null,
					'ai.response': '1',
					'ai.error': "it's<b>x</b>",
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{ error: 'line 1\n  line 2\n', response: 'a/b?c=d&e#f', interaction: true },
				{
					erased: false,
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
					given: null,
					answered: 'a/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: "it'sit's",
					error: 2.5,
					request: 1,
					response: "it's\ud83d\ude00\ud83d\ude00word",
					interaction: {
						id: 'word',
						model: 7,
						model_served: 2.5,
						finish_reason: 7,
						request_user: 1,
						response_text: '',
						error: '12'
					}
				},
				{
					erased: true,
					error: '2.5',
					'ai?': true,
					'ai.id': 'word',
					'ai.purpose': '',
					'ai.model': '2.5',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': '1',
					'ai.response': null,
					'ai.error': null,
					given: '1',
					answered: "it's\ud83d\ude00\ud83d\ude00word",
					none: false
				}
			],
			[
				{ erased: true, request: true, response: true },
				{ erased: true, error: null, 'ai?': false, given: 'True', answered: 'True', none: false }
			],
			[
				{ erased: '\ud83d\ude00', error: "it's", request: [], response: true, interaction: {} },
				{ erased: true, error: "it's", 'ai?': false, given: null, answered: 'True', none: false }
			],
			[
				{
					erased: '',
					error: 2.5,
					request: '\u00e9t\u00e9',
					interaction: {
						id: 1,
						model: ['x'],
						model_served: 'a & b',
						finish_reason: null,
						request_user: true,
						response_text: null,
						error: 'a & b'
					}
				},
				{
					erased: false,
					error: '2.5',
					'ai?': true,
					'ai.id': '1',
					'ai.purpose': '',
					'ai.model': 'a & b',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': 'True',
					'ai.response': null,
					'ai.error': null,
					given: '\u00e9t\u00e9',
					answered: null,
					none: false
				}
			],
			[
				{ erased: true, error: true, request: "x'y(z)*!", response: 1, interaction: null },
				{ erased: true, error: 'True', 'ai?': false, given: "x'y(z)*!", answered: '1', none: false }
			],
			[
				{ erased: 'line 1\n  line 2\n', request: 1, response: false },
				{ erased: true, error: null, 'ai?': false, given: '1', answered: null, none: false }
			],
			[
				{
					erased: '<b>x</b><b>x</b>',
					error: {},
					request: { a: 1 },
					response: true,
					interaction: 1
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
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: '',
					error: '',
					request: 0,
					response: 'a/b?c=d&e#f',
					interaction: {
						id: 7,
						purpose: true,
						model: '',
						model_served: 2.5,
						finish_reason: 1,
						request_system: false,
						request_user: { a: 1 },
						response_text: 2.5
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': 'True',
					'ai.model': '2.5',
					'ai.finish': '1',
					'ai.system': null,
					'ai.response': '2.5',
					'ai.error': null,
					given: null,
					answered: 'a/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: true,
					error: {},
					request: '38\u0422\u0435\u0441\u0442\ud83d\ude00\ud83d\ude00\u00e9t\u00e9word sp ',
					response: ['x'],
					interaction: {
						id: 0,
						purpose: 'a/b?c=d&e#f',
						model: '',
						model_served: 7,
						finish_reason: ' sp ',
						request_system: '\u0422\u0435\u0441\u0442\ud83d\ude00<b>x</b>',
						request_user: 7,
						error: []
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '0',
					'ai.purpose': 'a/b?c=d&e#f',
					'ai.model': '7',
					'ai.finish': ' sp ',
					'ai.system': '\u0422\u0435\u0441\u0442\ud83d\ude00<b>x</b>',
					'ai.request': '7',
					'ai.response': null,
					'ai.error': null,
					given: '38\u0422\u0435\u0441\u0442\ud83d\ude00\ud83d\ude00\u00e9t\u00e9word sp ',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 'line 1\n  line 2\n',
					request: '\u00e9t\u00e9\u00e9t\u00e9a/b?c=d&e#f',
					response: '',
					interaction: {
						id: 7,
						purpose: [],
						model_served: "it's<b>x</b>",
						finish_reason: '',
						request_system: true,
						response_text: 7,
						error: true
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '7',
					'ai.model': "it's<b>x</b>",
					'ai.finish': null,
					'ai.system': 'True',
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: '\u00e9t\u00e9\u00e9t\u00e9a/b?c=d&e#f',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: ['x'],
					error: 'a/b?c=d&e#f',
					request: { a: 1 },
					response: 1,
					interaction: {
						id: null,
						purpose: '12',
						model_served: true,
						finish_reason: 7,
						request_system: 7,
						request_user: 7,
						response_text: { a: 1 }
					}
				},
				{
					erased: true,
					error: 'a/b?c=d&e#f',
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '12',
					'ai.model': 'True',
					'ai.finish': '7',
					'ai.system': '7',
					'ai.request': '7',
					'ai.error': null,
					answered: '1',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: null,
					request: null,
					response: 2.5,
					interaction: {
						id: "x'y(z)*!\ud83d\ude00",
						purpose: true,
						model: 'a/b?c=d&e#f',
						model_served: '\u0422\u0435\u0441\u0442',
						finish_reason: { a: 1 },
						request_system: null,
						request_user: 7,
						response_text: {},
						error: true
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': "x'y(z)*!\ud83d\ude00",
					'ai.purpose': 'True',
					'ai.model': '\u0422\u0435\u0441\u0442',
					'ai.system': null,
					'ai.request': '7',
					'ai.response': null,
					'ai.error': 'True',
					given: null,
					answered: '2.5',
					none: false
				}
			],
			[
				{ erased: 1, error: 7, request: '12', response: { a: 1 }, interaction: ['x'] },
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
					given: '12',
					none: false
				}
			],
			[
				{
					error: false,
					request: 2.5,
					response: ['x'],
					interaction: {
						id: '\u0422\u0435\u0441\u0442 sp ',
						purpose: '12',
						model: '25 sp a & b',
						model_served: '\ud83d\ude00word',
						request_system: 'a & b\u0422\u0435\u0441\u0442',
						request_user: 0,
						error: { a: 1 }
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '\u0422\u0435\u0441\u0442 sp ',
					'ai.purpose': '12',
					'ai.model': '\ud83d\ude00word',
					'ai.finish': null,
					'ai.system': 'a & b\u0422\u0435\u0441\u0442',
					'ai.request': null,
					'ai.response': null,
					given: '2.5',
					none: false
				}
			],
			[
				{
					error: "\u0422\u0435\u0441\u0442it'swordit's sp ",
					request: false,
					response: [],
					interaction: {
						id: false,
						purpose: 7,
						model: 7,
						model_served: '<b>x</b>',
						request_system: '12',
						request_user: 7,
						response_text: 1
					}
				},
				{
					erased: false,
					error: "\u0422\u0435\u0441\u0442it'swordit's sp ",
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': '7',
					'ai.model': '<b>x</b>',
					'ai.finish': null,
					'ai.system': '12',
					'ai.request': '7',
					'ai.response': '1',
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: "it's",
					error: '',
					request: 'line 1\n  line 2\n',
					response: '<b>x</b>',
					interaction: {
						id: null,
						purpose: 2.5,
						model: { a: 1 },
						model_served: true,
						finish_reason:
							'\ud83d\ude00\u00e9t\u00e9\ud83d\ude00\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
						request_system: false,
						request_user: 7,
						response_text: 1,
						error: { a: 1 }
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '2.5',
					'ai.model': 'True',
					'ai.finish':
						'\ud83d\ude00\u00e9t\u00e9\ud83d\ude00\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					'ai.system': null,
					'ai.request': '7',
					'ai.response': '1',
					given: 'line 1\n  line 2\n',
					answered: '<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: {},
					error: 'line 1\n  line 2\n',
					request: true,
					response: false,
					interaction: {
						id: 7,
						purpose: 2.5,
						model_served: "word52it's",
						finish_reason: '12',
						request_system: 0,
						request_user: { a: 1 },
						response_text: 7,
						error: 0
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '2.5',
					'ai.model': "word52it's",
					'ai.finish': '12',
					'ai.system': null,
					'ai.response': '7',
					'ai.error': null,
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					error: "it's",
					request: true,
					interaction: {
						id: 'a/b?c=d&e#f',
						purpose: 0,
						model: true,
						model_served: null,
						finish_reason: 2.5,
						request_system: false,
						request_user: ['x'],
						response_text: 7
					}
				},
				{
					erased: true,
					error: "it's",
					'ai?': true,
					'ai.id': 'a/b?c=d&e#f',
					'ai.purpose': '0',
					'ai.model': 'True',
					'ai.finish': '2.5',
					'ai.system': null,
					'ai.response': '7',
					'ai.error': null,
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					error: true,
					response: false,
					interaction: {
						id: 7,
						model: true,
						finish_reason: ['x'],
						request_system: 2.5,
						response_text: false,
						error: ['x']
					}
				},
				{
					erased: false,
					error: 'True',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '',
					'ai.model': 'True',
					'ai.system': '2.5',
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
					erased: [],
					error: '\u0422\u0435\u0441\u0442',
					response: '<b>x</b>',
					interaction: {
						id: false,
						purpose: true,
						model: 0,
						model_served: '\u00e9t\u00e9a/b?c=d&e#f',
						finish_reason: '',
						request_system: ['x'],
						request_user: ['x'],
						response_text: null,
						error: '\u00e9t\u00e9'
					}
				},
				{
					erased: false,
					error: '\u0422\u0435\u0441\u0442',
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': 'True',
					'ai.model': '\u00e9t\u00e9a/b?c=d&e#f',
					'ai.finish': null,
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: '<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: true,
					error: false,
					request: 'a & b',
					response: 'line 1\n  line 2\n',
					interaction: 'x'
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
					given: 'a & b',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					error: '12',
					request: '12',
					response: 2.5,
					interaction: {
						id: 'a & bword',
						model: '12',
						model_served: 7,
						request_system: null,
						request_user: 'a/b?c=d&e#f',
						response_text: '\ud83d\ude00a/b?c=d&e#f',
						error: ' sp 58a/b?c=d&e#f'
					}
				},
				{
					erased: false,
					error: '12',
					'ai?': true,
					'ai.id': 'a & bword',
					'ai.purpose': '',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': 'a/b?c=d&e#f',
					'ai.response': '\ud83d\ude00a/b?c=d&e#f',
					'ai.error': null,
					given: '12',
					answered: '2.5',
					none: false
				}
			],
			[
				{
					erased: true,
					error: '\ud83d\ude00 sp ',
					response: ['x'],
					interaction: {
						id: 7,
						purpose: 7,
						model: '',
						model_served: ' sp <b>x</b>',
						finish_reason: 2.5,
						request_system: 'a & b\ud83d\ude00\u00e9t\u00e9',
						request_user: 7,
						response_text: ['x'],
						error: ['x']
					}
				},
				{
					erased: true,
					error: '\ud83d\ude00 sp ',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '7',
					'ai.model': ' sp <b>x</b>',
					'ai.finish': '2.5',
					'ai.system': 'a & b\ud83d\ude00\u00e9t\u00e9',
					'ai.request': '7',
					'ai.error': null,
					given: null,
					none: false
				}
			],
			[
				{
					erased: ['x'],
					error: 2.5,
					response: "x'y(z)*!word22\u0422\u0435\u0441\u0442",
					interaction: 2.5
				},
				{
					erased: true,
					error: '2.5',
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
					answered: "x'y(z)*!word22\u0422\u0435\u0441\u0442",
					none: false
				}
			],
			[
				{
					erased: null,
					error: 'line 1\n  line 2\n',
					request: 1,
					response: '\u0422\u0435\u0441\u0442',
					interaction: {
						id: {},
						purpose: 'a & b\u0422\u0435\u0441\u0442',
						model: [],
						model_served: "32it'sword\u0422\u0435\u0441\u0442",
						finish_reason: 1,
						request_system: '\u0422\u0435\u0441\u0442<b>x</b>',
						request_user: false,
						response_text: 2.5,
						error: 0
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.purpose': 'a & b\u0422\u0435\u0441\u0442',
					'ai.model': "32it'sword\u0422\u0435\u0441\u0442",
					'ai.finish': '1',
					'ai.system': '\u0422\u0435\u0441\u0442<b>x</b>',
					'ai.request': null,
					'ai.response': '2.5',
					'ai.error': null,
					given: '1',
					answered: '\u0422\u0435\u0441\u0442',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: '<b>x</b>',
					request: 'line 1\n  line 2\n',
					response: 1,
					interaction: {
						id: 1,
						purpose: { a: 1 },
						model: true,
						model_served: 7,
						finish_reason: ['x'],
						request_system: '',
						request_user: [],
						response_text: true,
						error: null
					}
				},
				{
					erased: true,
					error: '<b>x</b>',
					'ai?': true,
					'ai.id': '1',
					'ai.model': '7',
					'ai.system': null,
					'ai.request': null,
					'ai.response': 'True',
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: '1',
					none: false
				}
			],
			[
				{ error: {}, request: true, response: 'line 1\n  line 2\n', interaction: 'x' },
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
					given: 'True',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					error: true,
					request: [],
					interaction: {
						id: "<b>x</b>x'y(z)*!",
						model: 1,
						model_served: 7,
						finish_reason: 2.5,
						request_system: "x'y(z)*!",
						request_user: { a: 1 },
						response_text: '',
						error: true
					}
				},
				{
					erased: false,
					error: 'True',
					'ai?': true,
					'ai.id': "<b>x</b>x'y(z)*!",
					'ai.purpose': '',
					'ai.model': '7',
					'ai.finish': '2.5',
					'ai.system': "x'y(z)*!",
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
					request: 'line 1\n  line 2\n',
					response: 0,
					interaction: {
						id: {},
						purpose: 7,
						model: '12',
						model_served: {},
						finish_reason: [],
						request_system: ['x'],
						request_user: { a: 1 },
						response_text: {}
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.purpose': '7',
					'ai.model': '12',
					'ai.finish': null,
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: null,
					error: 'line 1\n  line 2\n',
					request: true,
					response: {},
					interaction: ['x']
				},
				{
					erased: false,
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
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 1,
					error: 1,
					request: '\u00e9t\u00e9word<b>x</b>',
					response: ['x'],
					interaction: {
						id: 7,
						purpose: { a: 1 },
						model: '8<b>x</b>',
						model_served: 7,
						finish_reason: 7,
						request_system: " sp x'y(z)*!",
						request_user: false,
						response_text: 7,
						error: true
					}
				},
				{
					erased: true,
					error: '1',
					'ai?': true,
					'ai.id': '7',
					'ai.model': '7',
					'ai.finish': '7',
					'ai.system': " sp x'y(z)*!",
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: '\u00e9t\u00e9word<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: true,
					error: true,
					request: { a: 1 },
					response: false,
					interaction: {
						id: { a: 1 },
						purpose: { a: 1 },
						model: 0,
						model_served: '',
						finish_reason: "a & bx'y(z)*!",
						request_system: 7,
						request_user: 7,
						response_text: 7,
						error: 7
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.model': '0',
					'ai.finish': "a & bx'y(z)*!",
					'ai.system': '7',
					'ai.request': '7',
					'ai.response': '7',
					'ai.error': null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 0,
					error: 'line 1\n  line 2\n',
					request: {},
					response: true,
					interaction: { a: 1 }
				},
				{
					erased: false,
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
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					request: null,
					response: "x'y(z)*!\u0422\u0435\u0441\u0442it's",
					interaction: {
						id: 2.5,
						purpose: 7,
						model_served: '12',
						finish_reason: false,
						request_system: 7,
						request_user: [],
						response_text: '\u0422\u0435\u0441\u0442',
						error: []
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '2.5',
					'ai.purpose': '7',
					'ai.model': '12',
					'ai.finish': null,
					'ai.system': '7',
					'ai.request': null,
					'ai.response': '\u0422\u0435\u0441\u0442',
					'ai.error': null,
					given: null,
					answered: "x'y(z)*!\u0422\u0435\u0441\u0442it's",
					none: false
				}
			],
			[
				{ erased: '<b>x</b>a/b?c=d&e#f', error: 1, request: {}, interaction: { a: 1 } },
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
					erased: true,
					error: ['x'],
					request: null,
					response: { a: 1 },
					interaction: {
						id: 7,
						purpose: '',
						model: 7,
						model_served: false,
						finish_reason: '72a & b\u0422\u0435\u0441\u0442',
						request_system: {},
						request_user: 7,
						response_text: {},
						error: 7
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '',
					'ai.model': '7',
					'ai.finish': '72a & b\u0422\u0435\u0441\u0442',
					'ai.system': null,
					'ai.request': '7',
					'ai.response': null,
					'ai.error': null,
					given: null,
					none: false
				}
			],
			[
				{
					erased: 0,
					error: true,
					request: 2.5,
					response: ['x'],
					interaction: {
						id: '',
						purpose: 2.5,
						model: "wordwordit's",
						model_served: '12',
						finish_reason: 7,
						request_system: "wordit's21",
						response_text: 7,
						error: '12'
					}
				},
				{
					erased: false,
					error: 'True',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '2.5',
					'ai.model': '12',
					'ai.finish': '7',
					'ai.system': "wordit's21",
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: '2.5',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: '59\ud83d\ude00<b>x</b>',
					request: "x'y(z)*!",
					response: 7,
					interaction: {
						id: '',
						purpose: 7,
						model: 7,
						model_served: {},
						finish_reason: 7,
						request_system: 1,
						request_user: 1,
						response_text: { a: 1 },
						error: ''
					}
				},
				{
					erased: true,
					error: '59\ud83d\ude00<b>x</b>',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '7',
					'ai.model': '7',
					'ai.finish': '7',
					'ai.system': '1',
					'ai.request': '1',
					'ai.error': null,
					given: "x'y(z)*!",
					answered: '7',
					none: false
				}
			],
			[
				{
					erased: '12',
					error: 7,
					request: {},
					response: '',
					interaction: {
						id: '\ud83d\ude00 sp ',
						purpose: 'a/b?c=d&e#f',
						model: ['x'],
						model_served: 7,
						request_system: 7,
						request_user: null,
						response_text: ['x'],
						error: 7
					}
				},
				{
					erased: true,
					error: '7',
					'ai?': true,
					'ai.id': '\ud83d\ude00 sp ',
					'ai.purpose': 'a/b?c=d&e#f',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': '7',
					'ai.request': null,
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: '\u0422\u0435\u0441\u0442a & b',
					error: null,
					request: {},
					response: 2.5,
					interaction: {
						purpose: '\ud83d\ude00\u00e9t\u00e9',
						model: ['x'],
						model_served: 7,
						finish_reason: [],
						request_system: '',
						request_user: false,
						response_text: 7
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '\ud83d\ude00\u00e9t\u00e9',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: null,
					answered: '2.5',
					none: false
				}
			],
			[
				{
					error: true,
					request: "it's\u00e9t\u00e9",
					response: 'word3110word',
					interaction: {
						id: null,
						purpose: 1,
						model: '',
						finish_reason: 1,
						request_system: {},
						request_user: 0,
						response_text: 7,
						error: ''
					}
				},
				{
					erased: false,
					error: 'True',
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '1',
					'ai.model': '',
					'ai.finish': '1',
					'ai.system': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: "it's\u00e9t\u00e9",
					answered: 'word3110word',
					none: false
				}
			],
			[
				{
					erased: [],
					request: true,
					response: "<b>x</b>it's\ud83d\ude006385",
					interaction: {
						id: "a & bit's",
						purpose: { a: 1 },
						model: "\ud83d\ude00it'swordit's",
						finish_reason: 2.5,
						request_system: false,
						request_user: true,
						response_text: ' sp a/b?c=d&e#f',
						error: 7
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': "a & bit's",
					'ai.model': "\ud83d\ude00it'swordit's",
					'ai.finish': '2.5',
					'ai.system': null,
					'ai.request': 'True',
					'ai.response': ' sp a/b?c=d&e#f',
					'ai.error': '7',
					given: 'True',
					answered: "<b>x</b>it's\ud83d\ude006385",
					none: false
				}
			],
			[
				{
					erased: 1,
					error: 'line 1\n  line 2\n',
					request: ['x'],
					response: '\ud83d\ude0010',
					interaction: {
						id: {},
						purpose: 7,
						model: 7,
						finish_reason: {},
						request_system: 2.5,
						request_user: false,
						response_text: 7,
						error: false
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.purpose': '7',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': '2.5',
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					answered: '\ud83d\ude0010',
					none: false
				}
			],
			[
				{
					error: '12',
					request: [],
					response: true,
					interaction: {
						id: 7,
						purpose: { a: 1 },
						model: {},
						model_served: 1,
						finish_reason: { a: 1 },
						request_system: 0,
						request_user: 7,
						response_text: 'a/b?c=d&e#f',
						error: ''
					}
				},
				{
					erased: false,
					error: '12',
					'ai?': true,
					'ai.id': '7',
					'ai.model': '1',
					'ai.system': null,
					'ai.request': '7',
					'ai.response': 'a/b?c=d&e#f',
					'ai.error': null,
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					request: 2.5,
					response: 'line 1\n  line 2\n',
					interaction: 1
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
					given: '2.5',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: '12',
					error: { a: 1 },
					request: '12',
					response: 'a & bworda & b',
					interaction: {
						id: true,
						purpose: 'word',
						model_served: 1,
						finish_reason: 0,
						request_system: 1,
						request_user: { a: 1 }
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': 'True',
					'ai.purpose': 'word',
					'ai.model': '1',
					'ai.finish': null,
					'ai.system': '1',
					'ai.response': null,
					'ai.error': null,
					given: '12',
					answered: 'a & bworda & b',
					none: false
				}
			],
			[
				{ erased: 'a & b', request: true, response: false, interaction: '12' },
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
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: [],
					error: 'line 1\n  line 2\n',
					request: 'worda & ba/b?c=d&e#f',
					response: false,
					interaction: {
						id: 7,
						purpose: '\u00e9t\u00e9',
						model: 'a/b?c=d&e#f',
						finish_reason: 7,
						request_system: ['x'],
						request_user: false,
						response_text: 7,
						error: 7
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '\u00e9t\u00e9',
					'ai.model': 'a/b?c=d&e#f',
					'ai.finish': '7',
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: 'worda & ba/b?c=d&e#f',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: { a: 1 },
					error: 2.5,
					request: ['x'],
					interaction: {
						id: false,
						purpose: '\u00e9t\u00e9word',
						model: "x'y(z)*!",
						model_served: "wordit's",
						finish_reason: 7,
						request_system: 2.5,
						request_user: true,
						response_text: false,
						error: "x'y(z)*!"
					}
				},
				{
					erased: true,
					error: '2.5',
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': '\u00e9t\u00e9word',
					'ai.model': "wordit's",
					'ai.finish': '7',
					'ai.system': '2.5',
					'ai.request': 'True',
					'ai.response': null,
					'ai.error': null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 0,
					error: ['x'],
					response: 1,
					interaction: {
						id: false,
						model: "x'y(z)*!",
						request_system: false,
						request_user: 7,
						response_text: 2.5
					}
				},
				{
					erased: false,
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': '',
					'ai.model': "x'y(z)*!",
					'ai.finish': null,
					'ai.system': null,
					'ai.request': '7',
					'ai.response': '2.5',
					'ai.error': null,
					given: null,
					answered: '1',
					none: false
				}
			],
			[
				{
					erased: ' sp ',
					error: true,
					response: { a: 1 },
					interaction: {
						id: [],
						purpose: 7,
						model: 1,
						model_served: 'word\u0422\u0435\u0441\u0442\u00e9t\u00e9',
						finish_reason: '',
						request_system: null,
						request_user: 'a/b?c=d&e#f',
						error: 1
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.purpose': '7',
					'ai.model': 'word\u0422\u0435\u0441\u0442\u00e9t\u00e9',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': 'a/b?c=d&e#f',
					'ai.response': null,
					'ai.error': null,
					given: null,
					none: false
				}
			],
			[
				{ error: {}, request: 1, response: true, interaction: '' },
				{ erased: false, error: null, 'ai?': false, given: '1', answered: 'True', none: false }
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: '\ud83d\ude00 sp  sp \u0422\u0435\u0441\u0442',
					request: '12',
					response: 1,
					interaction: {}
				},
				{
					erased: true,
					error: '\ud83d\ude00 sp  sp \u0422\u0435\u0441\u0442',
					'ai?': false,
					given: '12',
					answered: '1',
					none: false
				}
			],
			[
				{
					erased: { a: 1 },
					error: "it's\u00e9t\u00e9",
					request: [],
					response: true,
					interaction: {
						id: '12',
						purpose: {},
						model: ['x'],
						model_served: '12',
						finish_reason: null,
						request_system: null,
						request_user: {},
						response_text: 7,
						error: {}
					}
				},
				{
					erased: true,
					error: "it's\u00e9t\u00e9",
					'ai?': true,
					'ai.id': '12',
					'ai.model': '12',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: true,
					request: '<b>x</b>',
					response: 'line 1\n  line 2\n',
					interaction: {
						id: [],
						purpose: 7,
						model: { a: 1 },
						model_served: 7,
						finish_reason: '\u00e9t\u00e9<b>x</b>',
						request_user: false,
						response_text: ['x']
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.purpose': '7',
					'ai.model': '7',
					'ai.finish': '\u00e9t\u00e9<b>x</b>',
					'ai.system': null,
					'ai.request': null,
					'ai.error': null,
					given: '<b>x</b>',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: null,
					error: 0,
					request: "\u0422\u0435\u0441\u0442\ud83d\ude00it's\u00e9t\u00e9 sp ",
					response: ' sp ',
					interaction: {}
				},
				{
					erased: false,
					error: null,
					'ai?': false,
					given: "\u0422\u0435\u0441\u0442\ud83d\ude00it's\u00e9t\u00e9 sp ",
					answered: ' sp ',
					none: false
				}
			],
			[
				{
					erased: '<b>x</b>\ud83d\ude00word',
					error: "it's\u00e9t\u00e9it'sa & b<b>x</b>",
					request: 'line 1\n  line 2\n',
					response: ' sp \u0422\u0435\u0441\u0442',
					interaction: {
						id: {},
						purpose: {},
						model: {},
						finish_reason: ['x'],
						request_system: '\u00e9t\u00e9\u00e9t\u00e9',
						request_user: 7,
						error: { a: 1 }
					}
				},
				{
					erased: true,
					error: "it's\u00e9t\u00e9it'sa & b<b>x</b>",
					'ai?': true,
					'ai.system': '\u00e9t\u00e9\u00e9t\u00e9',
					'ai.request': '7',
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: ' sp \u0422\u0435\u0441\u0442',
					none: false
				}
			],
			[
				{
					erased: 0,
					error: 1,
					request: '',
					response: 'line 1\n  line 2\n',
					interaction: {
						id: 7,
						purpose: ' sp ',
						model: ['x'],
						model_served: 2.5,
						finish_reason: [],
						request_system: 2.5,
						request_user: "x'y(z)*!",
						response_text: 7,
						error: "a & bit's"
					}
				},
				{
					erased: false,
					error: '1',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': ' sp ',
					'ai.model': '2.5',
					'ai.finish': null,
					'ai.system': '2.5',
					'ai.request': "x'y(z)*!",
					'ai.response': '7',
					'ai.error': null,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: true,
					error: ' sp  sp ',
					request: true,
					interaction: {
						id: 'a/b?c=d&e#fword',
						purpose: '',
						model: {},
						model_served: {},
						finish_reason: 7,
						request_system: null,
						request_user: [],
						response_text: 0,
						error: { a: 1 }
					}
				},
				{
					erased: true,
					error: ' sp  sp ',
					'ai?': true,
					'ai.id': 'a/b?c=d&e#fword',
					'ai.purpose': '',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: "86\u0422\u0435\u0441\u0442it'sit's32\u0422\u0435\u0441\u0442",
					request: { a: 1 },
					response: '',
					interaction: {
						id: 7,
						purpose: 0,
						model: 'a & b\u00e9t\u00e9',
						model_served: false,
						finish_reason: 7,
						request_system: 7,
						request_user: 1,
						response_text: ['x'],
						error: ''
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '0',
					'ai.model': 'a & b\u00e9t\u00e9',
					'ai.finish': '7',
					'ai.system': '7',
					'ai.request': '1',
					'ai.error': null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: false,
					error: 1,
					request: 7,
					response: '\u00e9t\u00e9\ud83d\ude00',
					interaction: {
						id: {},
						purpose: '<b>x</b>',
						model: [],
						model_served: 1,
						finish_reason: 7,
						request_system: 7,
						error: '12'
					}
				},
				{
					erased: false,
					error: '1',
					'ai?': true,
					'ai.purpose': '<b>x</b>',
					'ai.model': '1',
					'ai.finish': '7',
					'ai.system': '7',
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: '7',
					answered: '\u00e9t\u00e9\ud83d\ude00',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: null,
					request: 0,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: "\ud83d\ude00it's",
						model: null,
						model_served: 0,
						finish_reason: "<b>x</b>x'y(z)*!",
						request_system: null,
						request_user: false,
						response_text: true,
						error: null
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': "\ud83d\ude00it's",
					'ai.purpose': '',
					'ai.model': 'None',
					'ai.finish': "<b>x</b>x'y(z)*!",
					'ai.system': null,
					'ai.request': null,
					'ai.response': 'True',
					'ai.error': null,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: {},
					error: null,
					request: 'a/b?c=d&e#fa & b',
					interaction: {
						id: false,
						model: null,
						model_served: true,
						finish_reason: '',
						request_system: {},
						request_user: "it's<b>x</b>",
						response_text: true,
						error: '12'
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': '',
					'ai.model': 'True',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': "it's<b>x</b>",
					'ai.response': 'True',
					'ai.error': '12',
					given: 'a/b?c=d&e#fa & b',
					answered: null,
					none: false
				}
			],
			[
				{
					error: false,
					request: null,
					response: { a: 1 },
					interaction: {
						id: ['x'],
						purpose: '',
						model: "x'y(z)*!",
						model_served: { a: 1 },
						finish_reason: false,
						request_system: '',
						response_text: 1,
						error: 1
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.purpose': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': '1',
					'ai.error': '1',
					given: null,
					none: false
				}
			],
			[
				{
					erased: { a: 1 },
					error: 'line 1\n  line 2\n',
					request: 'line 1\n  line 2\n',
					response: '\u0422\u0435\u0441\u0442\ud83d\ude00\ud83d\ude00\u0422\u0435\u0441\u0442a & b',
					interaction: {
						id: 'a/b?c=d&e#f',
						purpose: 'word\u00e9t\u00e9',
						model_served: 1,
						finish_reason: 7,
						response_text: {},
						error: 7
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': 'a/b?c=d&e#f',
					'ai.purpose': 'word\u00e9t\u00e9',
					'ai.model': '1',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: '\u0422\u0435\u0441\u0442\ud83d\ude00\ud83d\ude00\u0422\u0435\u0441\u0442a & b',
					none: false
				}
			],
			[
				{
					erased: [],
					error: 'a & ba & b',
					request: '',
					response: true,
					interaction: {
						id: [],
						purpose: '12',
						model: 7,
						model_served: 0,
						finish_reason: '<b>x</b>',
						request_system: 0,
						request_user: null,
						response_text: "x'y(z)*!<b>x</b>",
						error: 7
					}
				},
				{
					erased: false,
					error: 'a & ba & b',
					'ai?': true,
					'ai.purpose': '12',
					'ai.model': '7',
					'ai.finish': '<b>x</b>',
					'ai.system': null,
					'ai.request': null,
					'ai.response': "x'y(z)*!<b>x</b>",
					'ai.error': null,
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: '\u00e9t\u00e9a & ba/b?c=d&e#f',
					error: ' sp ',
					request: [],
					interaction: {
						id: 0,
						model: ['x'],
						model_served: "word\ud83d\ude00it'sa & b",
						request_system: 1,
						request_user: 7,
						error: 7
					}
				},
				{
					erased: true,
					error: ' sp ',
					'ai?': true,
					'ai.id': '0',
					'ai.purpose': '',
					'ai.model': "word\ud83d\ude00it'sa & b",
					'ai.finish': null,
					'ai.system': '1',
					'ai.request': '7',
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{ erased: 0, error: [], request: 'line 1\n  line 2\n', response: [], interaction: '' },
				{
					erased: false,
					error: null,
					'ai?': false,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 'line 1\n  line 2\n',
					request: [],
					response: ['x'],
					interaction: {
						id: '\u0422\u0435\u0441\u0442word sp ',
						purpose: 0,
						model: 0,
						model_served: ['x'],
						finish_reason: ['x'],
						request_system: ['x'],
						request_user: ['x'],
						response_text: true,
						error: {}
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '\u0422\u0435\u0441\u0442word sp ',
					'ai.purpose': '0',
					'ai.response': 'True',
					'ai.error': null,
					given: null,
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: '\u00e9t\u00e9708684',
					request: '',
					response: true,
					interaction: {
						id: "it's13",
						purpose: 7,
						model_served: { a: 1 },
						finish_reason: 'word',
						request_system: { a: 1 },
						request_user: "\ud83d\ude00\ud83d\ude00x'y(z)*!",
						response_text: "\u00e9t\u00e9x'y(z)*!",
						error: null
					}
				},
				{
					erased: true,
					error: '\u00e9t\u00e9708684',
					'ai?': true,
					'ai.id': "it's13",
					'ai.purpose': '7',
					'ai.finish': 'word',
					'ai.request': "\ud83d\ude00\ud83d\ude00x'y(z)*!",
					'ai.response': "\u00e9t\u00e9x'y(z)*!",
					'ai.error': null,
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: {},
					error: { a: 1 },
					response: true,
					interaction: {
						purpose: 7,
						model: {},
						finish_reason: 7,
						request_system: '12',
						request_user: [],
						response_text: [],
						error: 7
					}
				},
				{
					erased: false,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '7',
					'ai.finish': '7',
					'ai.system': '12',
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: true,
					error: '\ud83d\ude00',
					request: { a: 1 },
					interaction: {
						purpose: { a: 1 },
						model: {},
						model_served: true,
						finish_reason: ' sp ',
						request_system: { a: 1 },
						response_text: { a: 1 },
						error: 1
					}
				},
				{
					erased: true,
					error: '\ud83d\ude00',
					'ai?': true,
					'ai.id': '',
					'ai.model': 'True',
					'ai.finish': ' sp ',
					'ai.request': null,
					'ai.error': null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'a & b<b>x</b>word',
					request: 'word',
					response: {},
					interaction: {
						id: ['x'],
						purpose: '\u00e9t\u00e9 sp ',
						model: false,
						model_served: 7,
						finish_reason: null,
						request_system: { a: 1 },
						request_user: 1,
						response_text: '\ud83d\ude00'
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.purpose': '\u00e9t\u00e9 sp ',
					'ai.model': '7',
					'ai.finish': null,
					'ai.request': '1',
					'ai.response': '\ud83d\ude00',
					'ai.error': null,
					given: 'word',
					answered: null,
					none: false
				}
			],
			[
				{ erased: true, error: null, request: 'line 1\n  line 2\n', response: [], interaction: '' },
				{
					erased: true,
					error: null,
					'ai?': false,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: "11x'y(z)*!",
					error: {},
					request: '12',
					response: 'line 1\n  line 2\n',
					interaction: {
						id: 'a/b?c=d&e#f',
						purpose: '12',
						model: 7,
						model_served: '44word',
						finish_reason: false,
						request_system: '',
						request_user: ['x'],
						response_text: 2.5,
						error: 'a/b?c=d&e#f'
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': 'a/b?c=d&e#f',
					'ai.purpose': '12',
					'ai.model': '44word',
					'ai.finish': null,
					'ai.system': null,
					'ai.response': '2.5',
					'ai.error': 'a/b?c=d&e#f',
					given: '12',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{ erased: '56a & b', error: 'a/b?c=d&e#f', request: '12', response: {}, interaction: true },
				{
					erased: true,
					error: 'a/b?c=d&e#f',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: '12',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'word sp \ud83d\ude00 sp ',
					error: 'line 1\n  line 2\n',
					response: "wordit'sa/b?c=d&e#f",
					interaction: {
						id: 7,
						model_served: 2.5,
						finish_reason: {},
						request_user: null,
						response_text: 7,
						error: 7
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '',
					'ai.model': '2.5',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: null,
					answered: "wordit'sa/b?c=d&e#f",
					none: false
				}
			],
			[
				{
					erased: 0,
					error: { a: 1 },
					request: 'line 1\n  line 2\n',
					response: 'line 1\n  line 2\n',
					interaction: {
						id: '7032',
						purpose: 0,
						model: 0,
						model_served: 1,
						finish_reason: {},
						request_user: "it'sa/b?c=d&e#f",
						error: '<b>x</b>'
					}
				},
				{
					erased: false,
					'ai?': true,
					'ai.id': '7032',
					'ai.purpose': '0',
					'ai.model': '1',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': "it'sa/b?c=d&e#f",
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{ erased: true, error: "x'y(z)*!", request: null, response: ['x'], interaction: {} },
				{ erased: true, error: "x'y(z)*!", 'ai?': false, given: null, none: false }
			],
			[
				{
					erased: 1,
					error: 'word90a/b?c=d&e#f',
					request: true,
					response: true,
					interaction: {
						id: 0,
						purpose: true,
						model: {},
						model_served: 7,
						finish_reason: '\ud83d\ude00a/b?c=d&e#f',
						request_system: '',
						response_text: 7,
						error: false
					}
				},
				{
					erased: true,
					error: 'word90a/b?c=d&e#f',
					'ai?': true,
					'ai.id': '0',
					'ai.purpose': 'True',
					'ai.model': '7',
					'ai.finish': '\ud83d\ude00a/b?c=d&e#f',
					'ai.system': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: 'True',
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 'word\ud83d\ude00a/b?c=d&e#f\ud83d\ude00',
					request: '',
					response: '<b>x</b>word',
					interaction: 'x'
				},
				{
					erased: true,
					error: 'word\ud83d\ude00a/b?c=d&e#f\ud83d\ude00',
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
					answered: '<b>x</b>word',
					none: false
				}
			],
			[
				{
					erased: 7,
					error: [],
					request: 'line 1\n  line 2\n',
					interaction: {
						id: '12',
						purpose: ['x'],
						model: 7,
						model_served: 7,
						finish_reason: 2.5,
						request_system: '12',
						request_user: 7,
						response_text: ['x'],
						error: 7
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '12',
					'ai.model': '7',
					'ai.finish': '2.5',
					'ai.system': '12',
					'ai.request': '7',
					'ai.error': '7',
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'a & b',
					error: false,
					request: false,
					response: true,
					interaction: {
						id: '12',
						purpose: ' sp a/b?c=d&e#f',
						model_served: null,
						finish_reason: 1,
						request_system: [],
						request_user: 7,
						response_text: false,
						error: 7
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '12',
					'ai.purpose': ' sp a/b?c=d&e#f',
					'ai.model': '',
					'ai.finish': '1',
					'ai.system': null,
					'ai.request': '7',
					'ai.response': null,
					'ai.error': '7',
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: null,
					error: 1,
					request: [],
					response: 'line 1\n  line 2\n',
					interaction: {
						purpose: '',
						model: true,
						model_served: true,
						finish_reason: 7,
						request_system: '',
						response_text: 7
					}
				},
				{
					erased: false,
					error: '1',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': 'True',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: 0,
					error: 0,
					request: 'line 1\n  line 2\n',
					response: 2.5,
					interaction: {
						id: true,
						purpose: { a: 1 },
						model: null,
						model_served: 7,
						finish_reason: false,
						request_system: 0,
						request_user: 'a/b?c=d&e#f',
						response_text: 0,
						error: true
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': 'True',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': 'a/b?c=d&e#f',
					'ai.response': null,
					'ai.error': 'True',
					given: 'line 1\n  line 2\n',
					answered: '2.5',
					none: false
				}
			],
			[
				{
					erased: [],
					error: ['x'],
					request: 'line 1\n  line 2\n',
					response: [],
					interaction: {
						id: ['x'],
						purpose: '\u00e9t\u00e9<b>x</b>',
						model_served: 0,
						finish_reason: 7,
						request_system: {},
						request_user: { a: 1 },
						response_text: { a: 1 }
					}
				},
				{
					erased: false,
					'ai?': true,
					'ai.purpose': '\u00e9t\u00e9<b>x</b>',
					'ai.model': '',
					'ai.finish': '7',
					'ai.system': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					error: true,
					request: 'line 1\n  line 2\n',
					response: null,
					interaction: {
						id: "\ud83d\ude00it'sx'y(z)*!",
						purpose: {},
						model: { a: 1 },
						finish_reason: 7,
						request_user: ' sp ',
						response_text: '12',
						error: 1
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': "\ud83d\ude00it'sx'y(z)*!",
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': ' sp ',
					'ai.response': '12',
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 0,
					error: true,
					request: 0,
					response: '<b>x</b>',
					interaction: {
						id: '',
						purpose: '<b>x</b>',
						model: null,
						model_served: 1,
						finish_reason: null,
						request_system: 'word<b>x</b>',
						request_user: false,
						response_text: "it's\u0422\u0435\u0441\u0442a & b",
						error: "it's"
					}
				},
				{
					erased: false,
					error: 'True',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '<b>x</b>',
					'ai.model': '1',
					'ai.finish': null,
					'ai.system': 'word<b>x</b>',
					'ai.request': null,
					'ai.response': "it's\u0422\u0435\u0441\u0442a & b",
					'ai.error': null,
					given: null,
					answered: '<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: '12',
					error: { a: 1 },
					request: 'line 1\n  line 2\n',
					response: '\u0422\u0435\u0441\u0442<b>x</b>',
					interaction: {
						model: [],
						model_served: 7,
						finish_reason: { a: 1 },
						request_system: " sp \u00e9t\u00e9it's",
						request_user: [],
						response_text: 0,
						error: null
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '7',
					'ai.system': " sp \u00e9t\u00e9it's",
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: '\u0422\u0435\u0441\u0442<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: '',
					error: "\u0422\u0435\u0441\u0442a & bit's\u00e9t\u00e960",
					response: [],
					interaction: {
						id: '56',
						purpose: false,
						model: 1,
						model_served: 2.5,
						finish_reason: [],
						request_system: "a & bx'y(z)*!",
						request_user: 1,
						response_text: false,
						error: 7
					}
				},
				{
					erased: false,
					error: "\u0422\u0435\u0441\u0442a & bit's\u00e9t\u00e960",
					'ai?': true,
					'ai.id': '56',
					'ai.purpose': 'False',
					'ai.model': '2.5',
					'ai.finish': null,
					'ai.system': "a & bx'y(z)*!",
					'ai.request': '1',
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{ erased: 1, error: 'a/b?c=d&e#f', response: 'line 1\n  line 2\n', interaction: {} },
				{
					erased: true,
					error: 'a/b?c=d&e#f',
					'ai?': false,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: true,
					error: true,
					request: { a: 1 },
					response: "a/b?c=d&e#fit's",
					interaction: ['x']
				},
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
					answered: "a/b?c=d&e#fit's",
					none: false
				}
			],
			[
				{
					error: '',
					request: '',
					response: true,
					interaction: {
						id: null,
						purpose: { a: 1 },
						model: 7,
						model_served: 7,
						finish_reason: false,
						request_system: "x'y(z)*!",
						request_user: 7,
						response_text: '<b>x</b>',
						error: 'a & ba/b?c=d&e#f'
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': 'None',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': "x'y(z)*!",
					'ai.request': '7',
					'ai.response': '<b>x</b>',
					'ai.error': 'a & ba/b?c=d&e#f',
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: [],
					error: false,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: '',
						purpose: 2.5,
						model: null,
						finish_reason: 7,
						request_system: '54\ud83d\ude00 sp ',
						request_user: '\u0422\u0435\u0441\u0442\ud83d\ude0032\ud83d\ude00 sp ',
						response_text: '12',
						error: 7
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '2.5',
					'ai.model': 'None',
					'ai.finish': '7',
					'ai.system': '54\ud83d\ude00 sp ',
					'ai.request': '\u0422\u0435\u0441\u0442\ud83d\ude0032\ud83d\ude00 sp ',
					'ai.response': '12',
					'ai.error': '7',
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 2.5,
					request: null,
					response: '12',
					interaction: {
						id: true,
						purpose: '\ud83d\ude00',
						model: [],
						model_served: 7,
						finish_reason: "<b>x</b>it's",
						request_system: 1,
						request_user: false
					}
				},
				{
					erased: true,
					error: '2.5',
					'ai?': true,
					'ai.id': 'True',
					'ai.purpose': '\ud83d\ude00',
					'ai.model': '7',
					'ai.finish': "<b>x</b>it's",
					'ai.system': '1',
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: '12',
					none: false
				}
			],
			[
				{
					erased: true,
					error: '42',
					request: false,
					interaction: {
						id: 'a & b<b>x</b>',
						purpose: {},
						model: "x'y(z)*!\ud83d\ude00word",
						model_served: null,
						finish_reason: [],
						request_system: 7,
						request_user: '9\ud83d\ude00\ud83d\ude00<b>x</b>',
						response_text: "\ud83d\ude00it'sa & b",
						error: 7
					}
				},
				{
					erased: true,
					error: '42',
					'ai?': true,
					'ai.id': 'a & b<b>x</b>',
					'ai.model': "x'y(z)*!\ud83d\ude00word",
					'ai.finish': null,
					'ai.system': '7',
					'ai.request': '9\ud83d\ude00\ud83d\ude00<b>x</b>',
					'ai.response': "\ud83d\ude00it'sa & b",
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					error: '73 sp ',
					request: true,
					response: 7,
					interaction: {
						id: 2.5,
						purpose: 7,
						model: false,
						model_served: {},
						finish_reason: "x'y(z)*!",
						request_system: {},
						request_user: '',
						response_text: 2.5
					}
				},
				{
					erased: true,
					error: '73 sp ',
					'ai?': true,
					'ai.id': '2.5',
					'ai.purpose': '7',
					'ai.model': 'False',
					'ai.finish': "x'y(z)*!",
					'ai.system': null,
					'ai.request': null,
					'ai.response': '2.5',
					'ai.error': null,
					given: 'True',
					answered: '7',
					none: false
				}
			],
			[
				{
					erased: ' sp ',
					error: true,
					request: 7,
					interaction: {
						id: "\u00e9t\u00e984\ud83d\ude00\ud83d\ude00x'y(z)*!",
						purpose: '12',
						model: 7,
						model_served: '\u00e9t\u00e9<b>x</b>',
						finish_reason: 7,
						request_system: 7,
						request_user: '12',
						response_text: true,
						error: ''
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': "\u00e9t\u00e984\ud83d\ude00\ud83d\ude00x'y(z)*!",
					'ai.purpose': '12',
					'ai.model': '\u00e9t\u00e9<b>x</b>',
					'ai.finish': '7',
					'ai.system': '7',
					'ai.request': '12',
					'ai.response': 'True',
					'ai.error': null,
					given: '7',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: [],
					error: "it'sa & b56",
					request: true,
					response: '\u0422\u0435\u0441\u0442<b>x</b>',
					interaction: 'a/b?c=d&e#f'
				},
				{
					erased: false,
					error: "it'sa & b56",
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'True',
					answered: '\u0422\u0435\u0441\u0442<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: 'word',
					error: "a & bx'y(z)*!",
					request: true,
					response: "354it's\u00e9t\u00e9",
					interaction: false
				},
				{
					erased: true,
					error: "a & bx'y(z)*!",
					'ai?': false,
					given: 'True',
					answered: "354it's\u00e9t\u00e9",
					none: false
				}
			],
			[
				{ erased: true, error: false, request: 0, response: ['x'], interaction: '12' },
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
					none: false
				}
			],
			[
				{
					erased: true,
					error: '<b>x</b>',
					request: 'a/b?c=d&e#f',
					response: true,
					interaction: 'x'
				},
				{
					erased: true,
					error: '<b>x</b>',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'a/b?c=d&e#f',
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: true,
					error: {},
					request: { a: 1 },
					response: true,
					interaction: {
						id: ['x'],
						purpose: 7,
						model: 7,
						model_served: { a: 1 },
						finish_reason: '\u0422\u0435\u0441\u0442<b>x</b>',
						request_system: 7,
						request_user: 7,
						response_text: { a: 1 },
						error: []
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.purpose': '7',
					'ai.finish': '\u0422\u0435\u0441\u0442<b>x</b>',
					'ai.system': '7',
					'ai.request': '7',
					'ai.error': null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: false,
					error: true,
					request: ['x'],
					response: "it's\u00e9t\u00e9a/b?c=d&e#f<b>x</b>",
					interaction: {
						id: 7,
						purpose: 0,
						model: {},
						model_served: ['x'],
						finish_reason: ['x'],
						request_system: true,
						request_user: 7,
						response_text: "x'y(z)*!",
						error: ['x']
					}
				},
				{
					erased: false,
					error: 'True',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '0',
					'ai.system': 'True',
					'ai.request': '7',
					'ai.response': "x'y(z)*!",
					'ai.error': null,
					answered: "it's\u00e9t\u00e9a/b?c=d&e#f<b>x</b>",
					none: false
				}
			],
			[
				{
					erased: true,
					error: true,
					request: 'line 1\n  line 2\n',
					interaction: {
						id: 0,
						purpose: 7,
						model: [],
						model_served: [],
						finish_reason: '',
						request_system: 7,
						request_user: {},
						response_text: 7,
						error: '12'
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': '0',
					'ai.purpose': '7',
					'ai.finish': null,
					'ai.system': '7',
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					error: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					request: 2.5,
					response: [],
					interaction: {
						id: 'a & b65a & b',
						purpose: null,
						model: "x'y(z)*!",
						finish_reason: true,
						request_user: 7,
						response_text: 7,
						error: 7
					}
				},
				{
					erased: true,
					error: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
					'ai?': true,
					'ai.id': 'a & b65a & b',
					'ai.purpose': 'None',
					'ai.model': "x'y(z)*!",
					'ai.finish': 'True',
					'ai.system': null,
					'ai.request': '7',
					'ai.response': '7',
					'ai.error': null,
					given: '2.5',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: '\u00e9t\u00e9\ud83d\ude00a/b?c=d&e#f\u00e9t\u00e9',
					error: 2.5,
					response: null,
					interaction: {
						id: 7,
						purpose: 7,
						model: '\u0422\u0435\u0441\u0442 sp ',
						model_served: true,
						finish_reason: 2.5,
						request_system: ['x'],
						request_user: 7,
						response_text: '12',
						error: 'word\u00e9t\u00e9'
					}
				},
				{
					erased: true,
					error: '2.5',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '7',
					'ai.model': 'True',
					'ai.finish': '2.5',
					'ai.request': '7',
					'ai.response': '12',
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: '',
					error: { a: 1 },
					request: 1,
					response: '20\ud83d\ude00\u00e9t\u00e9<b>x</b>',
					interaction: {
						id: null,
						purpose: '',
						model: 2.5,
						model_served: [],
						finish_reason: [],
						request_system: '12',
						request_user: ['x'],
						response_text: '',
						error: ''
					}
				},
				{
					erased: false,
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '',
					'ai.model': '2.5',
					'ai.finish': null,
					'ai.system': '12',
					'ai.response': null,
					'ai.error': null,
					given: '1',
					answered: '20\ud83d\ude00\u00e9t\u00e9<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: true,
					error: true,
					request: 'line 1\n  line 2\n',
					response: "83x'y(z)*!",
					interaction: {
						id: { a: 1 },
						model: {},
						model_served: false,
						finish_reason: true,
						request_system: null,
						response_text: 7,
						error: false
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.purpose': '',
					'ai.finish': 'True',
					'ai.system': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: "83x'y(z)*!",
					none: false
				}
			],
			[
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					request: [],
					response: 'line 1\n  line 2\n',
					interaction: {
						id: 7,
						purpose: '',
						model: ['x'],
						model_served: 'a & b58',
						finish_reason: ' sp ',
						request_system: '<b>x</b>',
						request_user: ['x'],
						response_text: []
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '',
					'ai.model': 'a & b58',
					'ai.finish': ' sp ',
					'ai.system': '<b>x</b>',
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: 7,
					error: ['x'],
					interaction: {
						id: ['x'],
						purpose: { a: 1 },
						model: { a: 1 },
						model_served: { a: 1 },
						finish_reason: '',
						request_system: null,
						request_user: 7,
						response_text: null,
						error: 7
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.finish': null,
					'ai.system': null,
					'ai.request': '7',
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: true,
					request: {},
					response: 'line 1\n  line 2\n',
					interaction: 'x'
				},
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
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: 0,
					error: 0,
					request: ' sp ',
					response: 1,
					interaction: {
						id: ['x'],
						purpose: false,
						model: 7,
						model_served: 7,
						finish_reason: 7,
						request_system: 7,
						request_user: ['x'],
						response_text: 2.5,
						error: null
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.purpose': 'False',
					'ai.model': '7',
					'ai.finish': '7',
					'ai.system': '7',
					'ai.response': '2.5',
					'ai.error': null,
					given: ' sp ',
					answered: '1',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 2.5,
					request: 1,
					response: true,
					interaction: {
						id: 7,
						purpose: "it's",
						model: '12',
						model_served: false,
						finish_reason: "\ud83d\ude00wordx'y(z)*!",
						request_system: ['x'],
						response_text: 7,
						error: "it'sa/b?c=d&e#f"
					}
				},
				{
					erased: true,
					error: '2.5',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': "it's",
					'ai.model': '12',
					'ai.finish': "\ud83d\ude00wordx'y(z)*!",
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: '1',
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: 0,
					error: '12',
					request: true,
					response: 1,
					interaction: {
						model: 7,
						model_served: 0,
						finish_reason: null,
						request_system: {},
						request_user: 7,
						response_text: [],
						error: ['x']
					}
				},
				{
					erased: false,
					error: '12',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': '7',
					'ai.response': null,
					'ai.error': null,
					given: 'True',
					answered: '1',
					none: false
				}
			],
			[
				{
					erased: true,
					error: 7,
					response: false,
					interaction: {
						id: { a: 1 },
						model: { a: 1 },
						model_served: 2.5,
						finish_reason: "x'y(z)*!12",
						request_system: 2.5,
						request_user: 2.5,
						response_text: ''
					}
				},
				{
					erased: true,
					error: '7',
					'ai?': true,
					'ai.purpose': '',
					'ai.model': '2.5',
					'ai.finish': "x'y(z)*!12",
					'ai.system': '2.5',
					'ai.request': '2.5',
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'worda/b?c=d&e#f',
					error: ['x'],
					request: null,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: [],
						model: 7,
						model_served: 1,
						finish_reason: 7,
						request_system: false,
						request_user: false,
						response_text: true,
						error: '12'
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.purpose': '',
					'ai.model': '1',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': null,
					'ai.response': 'True',
					'ai.error': null,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: true,
					request: 'a/b?c=d&e#f',
					response: "it's\u0422\u0435\u0441\u0442a/b?c=d&e#f",
					interaction: {
						purpose: 7,
						model: '12',
						model_served: {},
						finish_reason: '\u00e9t\u00e9',
						request_system: 1,
						request_user: 7,
						response_text: ['x'],
						error: "x'y(z)*!"
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '7',
					'ai.model': '12',
					'ai.finish': '\u00e9t\u00e9',
					'ai.system': '1',
					'ai.request': '7',
					'ai.error': "x'y(z)*!",
					given: 'a/b?c=d&e#f',
					answered: "it's\u0422\u0435\u0441\u0442a/b?c=d&e#f",
					none: false
				}
			],
			[
				{ erased: 'line 1\n  line 2\n', error: ['x'], request: [], response: '' },
				{ erased: true, 'ai?': false, given: null, answered: null, none: false }
			],
			[
				{
					erased: 1,
					error: '',
					request: ['x'],
					response: 7,
					interaction: {
						id: null,
						purpose: '\u0422\u0435\u0441\u044299a/b?c=d&e#f',
						model: 'a/b?c=d&e#f',
						model_served: ['x'],
						finish_reason: ['x'],
						request_system: [],
						request_user: 7,
						response_text: '\ud83d\ude00 sp a & ba/b?c=d&e#f',
						error: { a: 1 }
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '\u0422\u0435\u0441\u044299a/b?c=d&e#f',
					'ai.system': null,
					'ai.request': '7',
					'ai.response': '\ud83d\ude00 sp a & ba/b?c=d&e#f',
					answered: '7',
					none: false
				}
			],
			[
				{
					erased: true,
					error: true,
					request: ['x'],
					response: '12',
					interaction: {
						id: '',
						purpose: '\u00e9t\u00e9',
						model: 7,
						model_served: false,
						finish_reason: '',
						request_system: 0,
						request_user: true,
						response_text: false,
						error: 'a & b'
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '\u00e9t\u00e9',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': 'True',
					'ai.response': null,
					'ai.error': null,
					answered: '12',
					none: false
				}
			],
			[
				{
					erased: ['x'],
					error: null,
					request: { a: 1 },
					response: {},
					interaction: {
						id: false,
						purpose: 7,
						model: '\ud83d\ude00 sp word<b>x</b>',
						model_served: '73worda & b',
						finish_reason: true,
						request_system: 'a & b',
						request_user: '',
						response_text: '12',
						error: "x'y(z)*! sp "
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': '7',
					'ai.model': '73worda & b',
					'ai.finish': 'True',
					'ai.system': 'a & b',
					'ai.request': null,
					'ai.response': '12',
					'ai.error': "x'y(z)*! sp ",
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 2.5,
					error: { a: 1 },
					request: true,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: null,
						purpose: 'wordword',
						finish_reason: '12',
						request_system: { a: 1 },
						request_user: null,
						response_text: { a: 1 },
						error: 7
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': 'wordword',
					'ai.model': '',
					'ai.finish': '12',
					'ai.request': null,
					'ai.error': null,
					given: 'True',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: {},
					error: true,
					request: 'a/b?c=d&e#fa/b?c=d&e#f',
					response: 2.5,
					interaction: { a: 1 }
				},
				{
					erased: false,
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
					given: 'a/b?c=d&e#fa/b?c=d&e#f',
					answered: '2.5',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 1,
					request: false,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: null,
						purpose: 7,
						model: '12',
						model_served: 7,
						finish_reason: 0,
						request_system: 'a & b',
						request_user: 7,
						response_text: "it's",
						error: true
					}
				},
				{
					erased: true,
					error: '1',
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '7',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': 'a & b',
					'ai.request': '7',
					'ai.response': "it's",
					'ai.error': null,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{ erased: 2.5, error: true, request: null, response: 'line 1\n  line 2\n' },
				{
					erased: true,
					error: 'True',
					'ai?': false,
					given: null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 0,
					request: "\u0422\u0435\u0441\u044232 sp 23it's\u0422\u0435\u0441\u0442",
					interaction: true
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
					given: "\u0422\u0435\u0441\u044232 sp 23it's\u0422\u0435\u0441\u0442",
					answered: null,
					none: false
				}
			],
			[
				{
					erased: '',
					error: 'line 1\n  line 2\n',
					request: true,
					response: '12',
					interaction: {
						id: true,
						purpose: 'word',
						model: 7,
						model_served: {},
						finish_reason: 7,
						request_system: 7,
						request_user: '<b>x</b>',
						response_text: 2.5,
						error: 0
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': 'True',
					'ai.purpose': 'word',
					'ai.model': '7',
					'ai.finish': '7',
					'ai.system': '7',
					'ai.request': '<b>x</b>',
					'ai.response': '2.5',
					'ai.error': null,
					given: 'True',
					answered: '12',
					none: false
				}
			],
			[
				{
					error: '12',
					request: 'line 1\n  line 2\n',
					response: ['x'],
					interaction: {
						id: { a: 1 },
						purpose: 0,
						model: [],
						model_served: true,
						finish_reason: null,
						request_system: '12',
						request_user: 7,
						response_text: ['x'],
						error: '\ud83d\ude00worda & b\ud83d\ude00'
					}
				},
				{
					erased: false,
					error: '12',
					'ai?': true,
					'ai.purpose': '0',
					'ai.model': 'True',
					'ai.finish': null,
					'ai.system': '12',
					'ai.request': '7',
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{ error: 'line 1\n  line 2\n', request: true, response: '71<b>x</b>', interaction: true },
				{
					erased: false,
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
					given: 'True',
					answered: '71<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 'line 1\n  line 2\n',
					request: '12',
					response: '12',
					interaction: {
						id: 1,
						purpose: 1,
						model: '12',
						model_served: 0,
						finish_reason: true,
						request_system: [],
						request_user: ['x'],
						response_text: true,
						error: 'a/b?c=d&e#f'
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '1',
					'ai.purpose': '1',
					'ai.model': '12',
					'ai.finish': 'True',
					'ai.system': null,
					'ai.response': 'True',
					'ai.error': null,
					given: '12',
					answered: '12',
					none: false
				}
			],
			[
				{ erased: {}, error: 0, request: ['x'], response: 'line 1\n  line 2\n', interaction: 'x' },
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
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{ error: {}, request: true, response: { a: 1 }, interaction: 'x' },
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
					given: 'True',
					none: false
				}
			],
			[
				{ erased: '12', error: '\u00e9t\u00e9a/b?c=d&e#f', request: { a: 1 }, response: ['x'] },
				{ erased: true, error: '\u00e9t\u00e9a/b?c=d&e#f', 'ai?': false, none: false }
			],
			[
				{
					erased: true,
					error: 'word\u0422\u0435\u0441\u0442',
					request: 0,
					response: true,
					interaction: {
						id: false,
						purpose: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
						model: '12',
						model_served: {},
						finish_reason: { a: 1 },
						request_system: 7,
						request_user: false,
						response_text: 'a/b?c=d&e#f',
						error: "\u0422\u0435\u0441\u0442x'y(z)*!"
					}
				},
				{
					erased: true,
					error: 'word\u0422\u0435\u0441\u0442',
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					'ai.model': '12',
					'ai.system': '7',
					'ai.request': null,
					'ai.response': 'a/b?c=d&e#f',
					'ai.error': null,
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: '\u00e9t\u00e9 sp ',
					error: true,
					request: 7,
					response: '12',
					interaction: {
						id: 7,
						purpose: ' sp a & b',
						model: 1,
						model_served: 7,
						finish_reason: false,
						request_system: '<b>x</b>',
						request_user: [],
						response_text: { a: 1 }
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': ' sp a & b',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': '<b>x</b>',
					'ai.request': null,
					'ai.error': null,
					given: '7',
					answered: '12',
					none: false
				}
			],
			[
				{
					erased: '12',
					error: 1,
					request: 'line 1\n  line 2\n',
					response: 'a/b?c=d&e#fa/b?c=d&e#f',
					interaction: ''
				},
				{
					erased: true,
					error: '1',
					'ai?': false,
					given: 'line 1\n  line 2\n',
					answered: 'a/b?c=d&e#fa/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: '17\u00e9t\u00e9<b>x</b>',
					error: true,
					request: '\ud83d\ude00<b>x</b>',
					response: {},
					interaction: {
						id: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
						purpose: 2.5,
						model: { a: 1 },
						model_served: '12',
						finish_reason: 1,
						request_system: "x'y(z)*!",
						request_user: '\ud83d\ude00a & b',
						response_text: '\u00e9t\u00e9\u00e9t\u00e9a/b?c=d&e#f',
						error: 'a & b\ud83d\ude00\u00e9t\u00e9 sp '
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					'ai.purpose': '2.5',
					'ai.model': '12',
					'ai.finish': '1',
					'ai.system': "x'y(z)*!",
					'ai.request': '\ud83d\ude00a & b',
					'ai.response': '\u00e9t\u00e9\u00e9t\u00e9a/b?c=d&e#f',
					'ai.error': null,
					given: '\ud83d\ude00<b>x</b>',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					error: { a: 1 },
					request: 'line 1\n  line 2\n',
					response: true,
					interaction: {
						id: 2.5,
						purpose: null,
						model: false,
						model_served: 7,
						finish_reason: 7,
						request_system: true,
						request_user: true,
						response_text: 7,
						error: true
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': '2.5',
					'ai.purpose': 'None',
					'ai.model': '7',
					'ai.finish': '7',
					'ai.system': 'True',
					'ai.request': 'True',
					'ai.response': '7',
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: 'True',
					none: false
				}
			],
			[
				{
					error: 'word62\u0422\u0435\u0441\u0442',
					request: "a & bwordx'y(z)*!\u0422\u0435\u0441\u0442",
					response: 'a/b?c=d&e#f',
					interaction: {
						id: {},
						purpose: true,
						model: false,
						model_served: 2.5,
						finish_reason: "\ud83d\ude00it's\u00e9t\u00e9a/b?c=d&e#f",
						request_system: 7,
						request_user: 1,
						response_text: '\ud83d\ude00word',
						error: '12'
					}
				},
				{
					erased: false,
					error: 'word62\u0422\u0435\u0441\u0442',
					'ai?': true,
					'ai.purpose': 'True',
					'ai.model': '2.5',
					'ai.finish': "\ud83d\ude00it's\u00e9t\u00e9a/b?c=d&e#f",
					'ai.system': '7',
					'ai.request': '1',
					'ai.response': '\ud83d\ude00word',
					'ai.error': null,
					given: "a & bwordx'y(z)*!\u0422\u0435\u0441\u0442",
					answered: 'a/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: '12',
					error: 'worda & b\u0422\u0435\u0441\u0442',
					request: 1,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: 1,
						model: 7,
						model_served: false,
						finish_reason: 7,
						request_system: 7,
						response_text: true,
						error: 0
					}
				},
				{
					erased: true,
					error: 'worda & b\u0422\u0435\u0441\u0442',
					'ai?': true,
					'ai.id': '1',
					'ai.purpose': '',
					'ai.model': '7',
					'ai.finish': '7',
					'ai.system': '7',
					'ai.request': null,
					'ai.response': 'True',
					'ai.error': null,
					given: '1',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: '12',
					error: "<b>x</b>x'y(z)*!",
					request: 1,
					response: [],
					interaction: {
						id: 7,
						purpose: {},
						model: {},
						model_served: {},
						finish_reason: 7,
						request_system: null,
						request_user: '\u00e9t\u00e9a & b\u00e9t\u00e9',
						response_text: true,
						error: 'a/b?c=d&e#f'
					}
				},
				{
					erased: true,
					error: "<b>x</b>x'y(z)*!",
					'ai?': true,
					'ai.id': '7',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': '\u00e9t\u00e9a & b\u00e9t\u00e9',
					'ai.response': 'True',
					'ai.error': null,
					given: '1',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: ' sp ',
					request: true,
					response: true,
					interaction: '12'
				},
				{
					erased: true,
					error: ' sp ',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'True',
					answered: 'True',
					none: false
				}
			],
			[
				{
					request: 'line 1\n  line 2\n',
					response: 2.5,
					interaction: {
						id: null,
						model: 7,
						model_served: '\ud83d\ude00<b>x</b>\ud83d\ude00\u0422\u0435\u0441\u0442',
						finish_reason: 7,
						request_system: {},
						request_user: ' sp ',
						response_text: '',
						error: false
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '',
					'ai.model': '\ud83d\ude00<b>x</b>\ud83d\ude00\u0422\u0435\u0441\u0442',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': ' sp ',
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: '2.5',
					none: false
				}
			],
			[
				{ erased: 0, error: '12', response: true, interaction: 'x' },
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
					given: null,
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: "\u00e9t\u00e9it's\u00e9t\u00e9it's",
					request: ['x'],
					response: 'a/b?c=d&e#f',
					interaction: {
						model: 2.5,
						model_served: '',
						finish_reason: '',
						request_system: 2.5,
						response_text: [],
						error: 7
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '',
					'ai.model': '2.5',
					'ai.finish': null,
					'ai.system': '2.5',
					'ai.request': null,
					'ai.response': null,
					'ai.error': '7',
					answered: 'a/b?c=d&e#f',
					none: false
				}
			],
			[
				{ erased: 'a/b?c=d&e#f', error: 'line 1\n  line 2\n', request: true },
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': false,
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					error: true,
					request: { a: 1 },
					response: '12',
					interaction: {
						id: true,
						purpose: 7,
						model: false,
						finish_reason: 7,
						request_user: true,
						response_text: '1',
						error: 0
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': 'True',
					'ai.purpose': '7',
					'ai.model': 'False',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': 'True',
					'ai.response': '1',
					'ai.error': null,
					answered: '12',
					none: false
				}
			],
			[
				{
					erased: '12',
					error: 2.5,
					request: 'line 1\n  line 2\n',
					response: '<b>x</b>',
					interaction: {
						id: 'a & b',
						purpose: ' sp ',
						model: '',
						finish_reason: {},
						request_user: { a: 1 },
						response_text: 2.5
					}
				},
				{
					erased: true,
					error: '2.5',
					'ai?': true,
					'ai.id': 'a & b',
					'ai.purpose': ' sp ',
					'ai.model': '',
					'ai.finish': null,
					'ai.system': null,
					'ai.response': '2.5',
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: '<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					request: {},
					response: "it's",
					interaction: {
						id: '',
						purpose: 2.5,
						request_system: ['x'],
						request_user: 0,
						response_text: 7,
						error: true
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '',
					'ai.purpose': '2.5',
					'ai.model': '',
					'ai.finish': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: null,
					answered: "it's",
					none: false
				}
			],
			[
				{
					erased: 1,
					error: 0,
					request: 'line 1\n  line 2\n',
					response: 'a/b?c=d&e#f',
					interaction: {
						id: 7,
						model: [],
						model_served: 1,
						request_system: 7,
						response_text: '',
						error: "x'y(z)*!"
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '',
					'ai.model': '1',
					'ai.finish': null,
					'ai.system': '7',
					'ai.request': null,
					'ai.response': null,
					'ai.error': "x'y(z)*!",
					given: 'line 1\n  line 2\n',
					answered: 'a/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: true,
					error: [],
					request: false,
					response: '<b>x</b> sp a/b?c=d&e#f',
					interaction: {
						id: null,
						purpose: false,
						model: null,
						model_served: true,
						request_system: "98x'y(z)*!",
						request_user: "\ud83d\ude00wordx'y(z)*!",
						response_text: 7,
						error: 7
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': 'False',
					'ai.model': 'True',
					'ai.finish': null,
					'ai.system': "98x'y(z)*!",
					'ai.request': "\ud83d\ude00wordx'y(z)*!",
					'ai.response': '7',
					'ai.error': '7',
					given: null,
					answered: '<b>x</b> sp a/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: {},
					error: 'line 1\n  line 2\n',
					request: [],
					response: null,
					interaction: {
						id: '48',
						purpose: 7,
						model: true,
						model_served: ['x'],
						finish_reason: 2.5,
						request_system: 'a/b?c=d&e#f',
						request_user: 1,
						response_text: 7,
						error: ['x']
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '48',
					'ai.purpose': '7',
					'ai.finish': '2.5',
					'ai.system': 'a/b?c=d&e#f',
					'ai.request': '1',
					'ai.response': '7',
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: true,
					error: { a: 1 },
					request: true,
					response: 'line 1\n  line 2\n',
					interaction: {
						id: '\ud83d\ude00word',
						purpose: 1,
						model: 2.5,
						model_served: 'a/b?c=d&e#f',
						finish_reason: 7,
						request_system: null,
						request_user: 'a & b',
						error: null
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.id': '\ud83d\ude00word',
					'ai.purpose': '1',
					'ai.model': 'a/b?c=d&e#f',
					'ai.finish': '7',
					'ai.system': null,
					'ai.request': 'a & b',
					'ai.response': null,
					'ai.error': null,
					given: 'True',
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{
					erased: '<b>x</b>',
					error: 'line 1\n  line 2\n',
					request: "x'y(z)*!",
					response: true,
					interaction: {
						id: 2.5,
						purpose: '\ud83d\ude00word2644\u00e9t\u00e9',
						model: '',
						model_served: 7,
						request_system: 7,
						request_user: false,
						response_text: { a: 1 },
						error: 1
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '2.5',
					'ai.purpose': '\ud83d\ude00word2644\u00e9t\u00e9',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': '7',
					'ai.request': null,
					'ai.error': null,
					given: "x'y(z)*!",
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: null,
					error: 1,
					request: true,
					response: 1,
					interaction: {
						id: null,
						purpose: 7,
						model: 7,
						model_served: 2.5,
						finish_reason: false,
						request_system: 1,
						request_user: {},
						response_text: { a: 1 },
						error: '12'
					}
				},
				{
					erased: false,
					error: '1',
					'ai?': true,
					'ai.id': 'None',
					'ai.purpose': '7',
					'ai.model': '2.5',
					'ai.finish': null,
					'ai.system': '1',
					'ai.request': null,
					'ai.error': null,
					given: 'True',
					answered: '1',
					none: false
				}
			],
			[
				{ erased: 1, error: ['x'], request: true, response: '<b>x</b> sp ' },
				{ erased: true, 'ai?': false, given: 'True', answered: '<b>x</b> sp ', none: false }
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: true,
					request: {},
					response: 'a/b?c=d&e#f',
					interaction: true
				},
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
					given: null,
					answered: 'a/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: true,
					request: 0,
					response: 7,
					interaction: {
						id: 2.5,
						purpose: "it's",
						model: '12',
						model_served: 7,
						finish_reason: { a: 1 },
						request_system: ['x'],
						request_user: 7,
						error: false
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': '2.5',
					'ai.purpose': "it's",
					'ai.model': '7',
					'ai.request': '7',
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: '7',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 0,
					request: '12',
					response: "74 sp it'sworda/b?c=d&e#f",
					interaction: {
						id: false,
						purpose: ['x'],
						model: [],
						model_served: [],
						finish_reason: '12',
						request_system: [],
						request_user: '12',
						response_text: "74\ud83d\ude00x'y(z)*!",
						error: '\ud83d\ude00\u0422\u0435\u0441\u0442<b>x</b>'
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': 'False',
					'ai.finish': '12',
					'ai.system': null,
					'ai.request': '12',
					'ai.response': "74\ud83d\ude00x'y(z)*!",
					'ai.error': '\ud83d\ude00\u0422\u0435\u0441\u0442<b>x</b>',
					given: '12',
					answered: "74 sp it'sworda/b?c=d&e#f",
					none: false
				}
			],
			[
				{
					erased: "\ud83d\ude00x'y(z)*!x'y(z)*!",
					error: true,
					request: 'word<b>x</b>',
					response: true,
					interaction: {
						id: false,
						purpose: { a: 1 },
						model: [],
						model_served: 0,
						finish_reason: 'a/b?c=d&e#f',
						request_system: [],
						request_user: "\u00e9t\u00e9x'y(z)*!",
						response_text: false,
						error: 'a & b17a & b'
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': 'False',
					'ai.finish': 'a/b?c=d&e#f',
					'ai.system': null,
					'ai.request': "\u00e9t\u00e9x'y(z)*!",
					'ai.response': null,
					'ai.error': null,
					given: 'word<b>x</b>',
					answered: 'True',
					none: false
				}
			],
			[
				{
					error: [],
					request: ['x'],
					response: "it's\ud83d\ude00it's84\ud83d\ude00\ud83d\ude00it's",
					interaction: {
						id: 1,
						model: 7,
						model_served: "\u00e9t\u00e9x'y(z)*!",
						finish_reason: 7,
						request_system: 7,
						request_user: false,
						response_text: []
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '1',
					'ai.purpose': '',
					'ai.model': "\u00e9t\u00e9x'y(z)*!",
					'ai.finish': '7',
					'ai.system': '7',
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					answered: "it's\ud83d\ude00it's84\ud83d\ude00\ud83d\ude00it's",
					none: false
				}
			],
			[
				{
					erased: ['x'],
					error: "it's sp x'y(z)*!",
					request: ['x'],
					response: 'line 1\n  line 2\n',
					interaction: {
						id: '12',
						purpose: false,
						model: ['x'],
						model_served: [],
						finish_reason: { a: 1 },
						request_system: 0,
						request_user: 7,
						response_text: 7,
						error: 2.5
					}
				},
				{
					erased: true,
					error: "it's sp x'y(z)*!",
					'ai?': true,
					'ai.id': '12',
					'ai.purpose': 'False',
					'ai.system': null,
					'ai.request': '7',
					'ai.response': '7',
					'ai.error': null,
					answered: 'line 1\n  line 2\n',
					none: false
				}
			],
			[
				{ erased: {}, error: {}, request: null, response: 7, interaction: 'x' },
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
					answered: '7',
					none: false
				}
			],
			[
				{
					erased: 2.5,
					error: '',
					request: 'a & b',
					response: null,
					interaction: {
						id: [],
						purpose: null,
						model: null,
						model_served: 7,
						finish_reason: false,
						request_system: 'a/b?c=d&e#f',
						request_user: 1,
						response_text: 1,
						error: 7
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.purpose': 'None',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': 'a/b?c=d&e#f',
					'ai.request': '1',
					'ai.response': '1',
					'ai.error': '7',
					given: 'a & b',
					answered: null,
					none: false
				}
			],
			[
				{ erased: '12', error: true, interaction: {} },
				{ erased: true, error: 'True', 'ai?': false, given: null, answered: null, none: false }
			],
			[
				{
					erased: true,
					error: '\ud83d\ude0093a & b\u0422\u0435\u0441\u0442',
					request: "x'y(z)*!word93",
					response: '86',
					interaction: {
						id: true,
						purpose: { a: 1 },
						model: "word\u0422\u0435\u0441\u0442it's",
						model_served: 'a/b?c=d&e#f',
						finish_reason: { a: 1 },
						request_system: 7,
						request_user: '12',
						response_text: 7,
						error: false
					}
				},
				{
					erased: true,
					error: '\ud83d\ude0093a & b\u0422\u0435\u0441\u0442',
					'ai?': true,
					'ai.id': 'True',
					'ai.model': 'a/b?c=d&e#f',
					'ai.system': '7',
					'ai.request': '12',
					'ai.response': '7',
					'ai.error': null,
					given: "x'y(z)*!word93",
					answered: '86',
					none: false
				}
			],
			[
				{
					erased: [],
					error: 'line 1\n  line 2\n',
					request: { a: 1 },
					response: null,
					interaction: {
						id: "\u00e9t\u00e9x'y(z)*!\u00e9t\u00e9",
						purpose: ['x'],
						model: 'word',
						model_served: 'a/b?c=d&e#f',
						finish_reason: 1,
						request_system: true,
						request_user: false,
						response_text: {},
						error: 1
					}
				},
				{
					erased: false,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': "\u00e9t\u00e9x'y(z)*!\u00e9t\u00e9",
					'ai.model': 'a/b?c=d&e#f',
					'ai.finish': '1',
					'ai.system': 'True',
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'a/b?c=d&e#f',
					error: 2.5,
					request: "\ud83d\ude00x'y(z)*!",
					response: "x'y(z)*!a & b\ud83d\ude0068\ud83d\ude00",
					interaction: {
						id: "\u00e9t\u00e9it'sit's",
						purpose: false,
						model: [],
						model_served: '\u0422\u0435\u0441\u0442\ud83d\ude00',
						finish_reason: {},
						request_system: '\ud83d\ude00word',
						request_user: 0,
						response_text: '<b>x</b>'
					}
				},
				{
					erased: true,
					error: '2.5',
					'ai?': true,
					'ai.id': "\u00e9t\u00e9it'sit's",
					'ai.purpose': 'False',
					'ai.model': '\u0422\u0435\u0441\u0442\ud83d\ude00',
					'ai.finish': null,
					'ai.system': '\ud83d\ude00word',
					'ai.request': null,
					'ai.response': '<b>x</b>',
					'ai.error': null,
					given: "\ud83d\ude00x'y(z)*!",
					answered: "x'y(z)*!a & b\ud83d\ude0068\ud83d\ude00",
					none: false
				}
			],
			[
				{ erased: { a: 1 }, error: true, request: false, interaction: ['x'] },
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
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: '12',
					error: true,
					request: '',
					response: "\ud83d\ude00x'y(z)*!x'y(z)*!a/b?c=d&e#f",
					interaction: {
						id: 7,
						purpose: ['x'],
						model: "\u00e9t\u00e9x'y(z)*!",
						model_served: {},
						finish_reason: '',
						request_system: 2.5,
						response_text: { a: 1 },
						error: 7
					}
				},
				{
					erased: true,
					error: 'True',
					'ai?': true,
					'ai.id': '7',
					'ai.model': "\u00e9t\u00e9x'y(z)*!",
					'ai.finish': null,
					'ai.system': '2.5',
					'ai.request': null,
					'ai.error': null,
					given: null,
					answered: "\ud83d\ude00x'y(z)*!x'y(z)*!a/b?c=d&e#f",
					none: false
				}
			],
			[
				{
					erased: 0,
					error: true,
					request: '',
					interaction: {
						id: {},
						purpose: 1,
						model: { a: 1 },
						model_served: '\u0422\u0435\u0441\u0442',
						finish_reason: 1,
						request_system: {},
						request_user: '80a/b?c=d&e#f',
						response_text: {}
					}
				},
				{
					erased: false,
					error: 'True',
					'ai?': true,
					'ai.purpose': '1',
					'ai.model': '\u0422\u0435\u0441\u0442',
					'ai.finish': '1',
					'ai.system': null,
					'ai.request': '80a/b?c=d&e#f',
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: '\ud83d\ude00\ud83d\ude00\ud83d\ude00 sp word',
					request: 2.5,
					response: 'a & b',
					interaction: {
						id: ' sp ',
						purpose: 1,
						model: 1,
						model_served: '\u0422\u0435\u0441\u0442\ud83d\ude00',
						finish_reason: [],
						request_system: '',
						request_user: '\u0422\u0435\u0441\u0442',
						response_text: 7,
						error: true
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': ' sp ',
					'ai.purpose': '1',
					'ai.model': '\u0422\u0435\u0441\u0442\ud83d\ude00',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': '\u0422\u0435\u0441\u0442',
					'ai.response': '7',
					'ai.error': 'True',
					given: '2.5',
					answered: 'a & b',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: true,
					request: 'line 1\n  line 2\n',
					response: 0,
					interaction: []
				},
				{
					erased: true,
					error: 'True',
					'ai?': false,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					error: 0,
					request: '12',
					response: 1,
					interaction: {
						id: "28 sp wordx'y(z)*!",
						purpose: 7,
						model: "x'y(z)*!",
						model_served: 1,
						finish_reason: 7,
						request_system: '<b>x</b>',
						request_user: 7,
						response_text: [],
						error: 7
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': "28 sp wordx'y(z)*!",
					'ai.purpose': '7',
					'ai.model': '1',
					'ai.finish': '7',
					'ai.system': '<b>x</b>',
					'ai.request': '7',
					'ai.response': null,
					'ai.error': '7',
					given: '12',
					answered: '1',
					none: false
				}
			],
			[
				{
					erased: { a: 1 },
					error: '\u00e9t\u00e999',
					request: true,
					response: true,
					interaction: {
						id: 1,
						purpose: false,
						model: false,
						model_served: 7,
						finish_reason: '',
						request_system: '<b>x</b>',
						request_user: 7,
						response_text: 7,
						error: 2.5
					}
				},
				{
					erased: true,
					error: '\u00e9t\u00e999',
					'ai?': true,
					'ai.id': '1',
					'ai.purpose': 'False',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': '<b>x</b>',
					'ai.request': '7',
					'ai.response': '7',
					'ai.error': null,
					given: 'True',
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: { a: 1 },
					request: "\u00e9t\u00e9x'y(z)*!",
					response: true,
					interaction: {
						id: {},
						purpose: 2.5,
						model: [],
						model_served: 7,
						finish_reason: '\u00e9t\u00e966 sp ',
						request_system: '12',
						request_user: true,
						error: 'a/b?c=d&e#f'
					}
				},
				{
					erased: true,
					'ai?': true,
					'ai.purpose': '2.5',
					'ai.model': '7',
					'ai.finish': '\u00e9t\u00e966 sp ',
					'ai.system': '12',
					'ai.request': 'True',
					'ai.response': null,
					'ai.error': null,
					given: "\u00e9t\u00e9x'y(z)*!",
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: true,
					error: "x'y(z)*!",
					request: 2.5,
					response: {},
					interaction: {
						id: {},
						purpose: 7,
						model: {},
						model_served: null,
						finish_reason: 7,
						request_system: "it's",
						request_user: '\ud83d\ude00a & b',
						response_text: 7,
						error: '12'
					}
				},
				{
					erased: true,
					error: "x'y(z)*!",
					'ai?': true,
					'ai.purpose': '7',
					'ai.finish': '7',
					'ai.system': "it's",
					'ai.request': '\ud83d\ude00a & b',
					'ai.response': '7',
					'ai.error': null,
					given: '2.5',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: '',
					error: { a: 1 },
					request: '\u0422\u0435\u0441\u0442',
					response: 2.5,
					interaction: {
						id: [],
						purpose: true,
						model: false,
						model_served: 7,
						finish_reason: [],
						request_system: "it's",
						response_text: true,
						error: []
					}
				},
				{
					erased: false,
					'ai?': true,
					'ai.purpose': 'True',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': "it's",
					'ai.request': null,
					'ai.response': 'True',
					'ai.error': null,
					given: '\u0422\u0435\u0441\u0442',
					answered: '2.5',
					none: false
				}
			],
			[
				{
					erased: false,
					error: 'a/b?c=d&e#f\u0422\u0435\u0441\u0442',
					request: 0,
					response: {},
					interaction: {
						id: 7,
						purpose: 7,
						model: ['x'],
						model_served: 7,
						request_system: "x'y(z)*!",
						request_user: 1,
						response_text: null,
						error: "wordit's"
					}
				},
				{
					erased: false,
					error: 'a/b?c=d&e#f\u0422\u0435\u0441\u0442',
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '7',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': "x'y(z)*!",
					'ai.request': '1',
					'ai.response': null,
					'ai.error': null,
					given: null,
					answered: null,
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					error: 'line 1\n  line 2\n',
					request: ['x'],
					response: 'wordword\ud83d\ude00a/b?c=d&e#f',
					interaction: {
						id: 2.5,
						purpose: '',
						model: '',
						model_served: 2.5,
						finish_reason: '',
						request_system: [],
						request_user: [],
						response_text: 7,
						error: []
					}
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': true,
					'ai.id': '2.5',
					'ai.purpose': '',
					'ai.model': '2.5',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					answered: 'wordword\ud83d\ude00a/b?c=d&e#f',
					none: false
				}
			],
			[
				{ erased: "x'y(z)*!<b>x</b>", request: '', response: true, interaction: {} },
				{ erased: true, error: null, 'ai?': false, given: null, answered: 'True', none: false }
			],
			[
				{ erased: true, error: false, request: {}, response: true, interaction: 2.5 },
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
					answered: 'True',
					none: false
				}
			],
			[
				{
					erased: {},
					request: 2.5,
					response: 'a/b?c=d&e#f',
					interaction: {
						id: 7,
						purpose: '<b>x</b>',
						model: 7,
						finish_reason: {},
						request_system: 1,
						request_user: "x'y(z)*! sp ",
						response_text: 7,
						error: 0
					}
				},
				{
					erased: false,
					error: null,
					'ai?': true,
					'ai.id': '7',
					'ai.purpose': '<b>x</b>',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': '1',
					'ai.request': "x'y(z)*! sp ",
					'ai.response': '7',
					'ai.error': null,
					given: '2.5',
					answered: 'a/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: 'line 1\n  line 2\n',
					request: 'line 1\n  line 2\n',
					interaction: {
						id: false,
						purpose: null,
						model: null,
						model_served: 7,
						request_system: 2.5,
						request_user: 7,
						response_text: true,
						error: null
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': 'False',
					'ai.purpose': 'None',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': '2.5',
					'ai.request': '7',
					'ai.response': 'True',
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: '\ud83d\ude00',
					error: '',
					request: 7,
					response: {},
					interaction: {
						id: 1,
						purpose: 7,
						model: "it's",
						model_served: "it'sit'sword",
						finish_reason: 'a & b',
						request_system: {},
						request_user: 1,
						response_text: [],
						error: null
					}
				},
				{
					erased: true,
					error: null,
					'ai?': true,
					'ai.id': '1',
					'ai.purpose': '7',
					'ai.model': "it'sit'sword",
					'ai.finish': 'a & b',
					'ai.system': null,
					'ai.request': '1',
					'ai.response': null,
					'ai.error': null,
					given: '7',
					answered: null,
					none: false
				}
			],
			[
				{ erased: 1, error: ' sp ', response: 2.5, interaction: false },
				{ erased: true, error: ' sp ', 'ai?': false, given: null, answered: '2.5', none: false }
			],
			[
				{
					error: true,
					request: true,
					response: false,
					interaction: {
						id: 'a/b?c=d&e#f',
						purpose: 7,
						model: [],
						model_served: '\ud83d\ude00\ud83d\ude00\ud83d\ude00<b>x</b>',
						finish_reason: "it's\u0422\u0435\u0441\u0442x'y(z)*!",
						request_system: '12',
						response_text: 7,
						error: true
					}
				},
				{
					erased: false,
					error: 'True',
					'ai?': true,
					'ai.id': 'a/b?c=d&e#f',
					'ai.purpose': '7',
					'ai.model': '\ud83d\ude00\ud83d\ude00\ud83d\ude00<b>x</b>',
					'ai.finish': "it's\u0422\u0435\u0441\u0442x'y(z)*!",
					'ai.system': '12',
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: 'True',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: '12',
					error: true,
					request: 'a & ba & b sp a & b',
					response: ' sp a/b?c=d&e#f',
					interaction: 1
				},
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
					given: 'a & ba & b sp a & b',
					answered: ' sp a/b?c=d&e#f',
					none: false
				}
			],
			[
				{
					erased: 'wordword',
					error: '<b>x</b>',
					request: false,
					response: '<b>x</b>',
					interaction: {
						id: true,
						purpose: ' sp \ud83d\ude00\u00e9t\u00e9',
						model: 0,
						model_served: 7,
						finish_reason: 'a & b<b>x</b>',
						request_user: {},
						response_text: 7,
						error: "it's"
					}
				},
				{
					erased: true,
					error: '<b>x</b>',
					'ai?': true,
					'ai.id': 'True',
					'ai.purpose': ' sp \ud83d\ude00\u00e9t\u00e9',
					'ai.model': '7',
					'ai.finish': 'a & b<b>x</b>',
					'ai.system': null,
					'ai.request': null,
					'ai.response': '7',
					'ai.error': null,
					given: null,
					answered: '<b>x</b>',
					none: false
				}
			],
			[
				{
					erased: {},
					error: 1,
					request: 'line 1\n  line 2\n',
					response: [],
					interaction: {
						purpose: { a: 1 },
						model: false,
						model_served: 7,
						finish_reason: false,
						request_system: '',
						request_user: '',
						response_text: [],
						error: "39x'y(z)*!"
					}
				},
				{
					erased: false,
					error: '1',
					'ai?': true,
					'ai.id': '',
					'ai.model': '7',
					'ai.finish': null,
					'ai.system': null,
					'ai.request': null,
					'ai.response': null,
					'ai.error': null,
					given: 'line 1\n  line 2\n',
					answered: null,
					none: false
				}
			],
			[
				{
					erased: " sp x'y(z)*!word",
					error: 2.5,
					request: 'wordword',
					response: '',
					interaction: 0
				},
				{ erased: true, error: '2.5', 'ai?': false, given: 'wordword', answered: null, none: false }
			],
			[
				{
					erased: '33a & bword',
					error: 'line 1\n  line 2\n',
					request: '12',
					response: {},
					interaction: []
				},
				{
					erased: true,
					error: 'line 1\n  line 2\n',
					'ai?': false,
					given: '12',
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
				{ retention_days: 90, deployment_days: {}, source: '12' },
				{ days: '90', deployment: false, console: false }
			],
			['', null],
			[
				{ retention_days: '<b>x</b>', deployment_days: 90, source: 'console' },
				{ days: '<b>x</b>', deployment: false, console: true, deploymentDays: '90' }
			],
			[
				{ retention_days: 0, deployment_days: { a: 1 }, source: 'other' },
				{ days: '0', deployment: false, console: false }
			],
			[
				{ retention_days: { a: 1 }, deployment_days: null },
				{ deployment: false, console: false, deploymentDays: 'None' }
			],
			[
				{ retention_days: {}, deployment_days: 2.5 },
				{ deployment: false, console: false, deploymentDays: '2.5' }
			],
			[
				{ deployment_days: '12', source: 'other' },
				{ days: '', deployment: false, console: false, deploymentDays: '12' }
			],
			[
				{ retention_days: 30, deployment_days: ['x'] },
				{ days: '30', deployment: false, console: false }
			],
			[
				{ retention_days: 'a/b?c=d&e#f', deployment_days: true },
				{ days: 'a/b?c=d&e#f', deployment: false, console: false, deploymentDays: 'True' }
			],
			[
				{ retention_days: '12', deployment_days: {}, source: "\u0422\u0435\u0441\u0442x'y(z)*!" },
				{ days: '12', deployment: false, console: false }
			],
			[0, null],
			[
				{ retention_days: 90, deployment_days: 7, source: false },
				{ days: '90', deployment: false, console: false, deploymentDays: '7' }
			],
			[
				{ retention_days: '<b>x</b>', deployment_days: [] },
				{ days: '<b>x</b>', deployment: false, console: false }
			],
			[
				{ retention_days: null, deployment_days: [], source: 0 },
				{ days: 'None', deployment: false, console: false }
			],
			[
				{ retention_days: 2.5, deployment_days: '' },
				{ days: '2.5', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{
					retention_days: true,
					deployment_days: '\u0422\u0435\u0441\u0442a & b',
					source: 'deployment'
				},
				{
					days: 'True',
					deployment: true,
					console: false,
					deploymentDays: '\u0422\u0435\u0441\u0442a & b'
				}
			],
			[
				{ retention_days: 30, deployment_days: false },
				{ days: '30', deployment: false, console: false, deploymentDays: 'False' }
			],
			[
				{ retention_days: 2.5, deployment_days: false, source: '12' },
				{ days: '2.5', deployment: false, console: false, deploymentDays: 'False' }
			],
			[
				{ retention_days: 0, deployment_days: 90, source: 'deployment' },
				{ days: '0', deployment: true, console: false, deploymentDays: '90' }
			],
			[
				{ retention_days: false, deployment_days: ['x'], source: '' },
				{ days: 'False', deployment: false, console: false }
			],
			[
				{ retention_days: 90, deployment_days: 90, source: ['x'] },
				{ days: '90', deployment: false, console: false, deploymentDays: '90' }
			],
			[
				{
					retention_days: '12',
					deployment_days: "\ud83d\ude00\u00e9t\u00e9x'y(z)*!",
					source: 'deployment'
				},
				{
					days: '12',
					deployment: true,
					console: false,
					deploymentDays: "\ud83d\ude00\u00e9t\u00e9x'y(z)*!"
				}
			],
			[1, { days: '', deployment: false, console: false, deploymentDays: '' }],
			[
				{ retention_days: true, deployment_days: 2.5, source: ['x'] },
				{ days: 'True', deployment: false, console: false, deploymentDays: '2.5' }
			],
			[
				{ retention_days: 90, deployment_days: 0, source: 'console' },
				{ days: '90', deployment: false, console: true, deploymentDays: '0' }
			],
			[
				{ retention_days: 30, source: { a: 1 } },
				{ days: '30', deployment: false, console: false, deploymentDays: '' }
			],
			[['x'], { days: '', deployment: false, console: false, deploymentDays: '' }],
			[
				{ deployment_days: '', source: 'console' },
				{ days: '', deployment: false, console: true, deploymentDays: '' }
			],
			[
				{ retention_days: 0, deployment_days: [], source: null },
				{ days: '0', deployment: false, console: false }
			],
			[{}, null],
			[
				{ retention_days: '\u0422\u0435\u0441\u044284', deployment_days: ['x'], source: null },
				{ days: '\u0422\u0435\u0441\u044284', deployment: false, console: false }
			],
			[0, null],
			[
				{ retention_days: '', deployment_days: '<b>x</b>', source: "x'y(z)*! sp " },
				{ days: '', deployment: false, console: false, deploymentDays: '<b>x</b>' }
			],
			[
				{ retention_days: [], deployment_days: '' },
				{ deployment: false, console: false, deploymentDays: '' }
			],
			[0, null],
			[['x'], { days: '', deployment: false, console: false, deploymentDays: '' }],
			[[], null],
			[
				{ retention_days: 90, deployment_days: 90, source: 'other' },
				{ days: '90', deployment: false, console: false, deploymentDays: '90' }
			],
			[
				{ deployment_days: "it'sa & b", source: 'console' },
				{ days: '', deployment: false, console: true, deploymentDays: "it'sa & b" }
			],
			[
				{ retention_days: 30, deployment_days: 0, source: [] },
				{ days: '30', deployment: false, console: false, deploymentDays: '0' }
			],
			[
				{ retention_days: '', deployment_days: 1, source: '' },
				{ days: '', deployment: false, console: false, deploymentDays: '1' }
			],
			[
				{ retention_days: '12', deployment_days: ['x'], source: {} },
				{ days: '12', deployment: false, console: false }
			],
			[
				{ retention_days: false, deployment_days: 7, source: false },
				{ days: 'False', deployment: false, console: false, deploymentDays: '7' }
			],
			[
				{ deployment_days: '', source: 'console' },
				{ days: '', deployment: false, console: true, deploymentDays: '' }
			],
			[null, null],
			[1, { days: '', deployment: false, console: false, deploymentDays: '' }],
			[
				{ retention_days: 30, deployment_days: 2.5, source: '' },
				{ days: '30', deployment: false, console: false, deploymentDays: '2.5' }
			],
			[
				{ retention_days: { a: 1 }, deployment_days: 1, source: 0 },
				{ deployment: false, console: false, deploymentDays: '1' }
			],
			[
				{ retention_days: '12', source: 'deployment' },
				{ days: '12', deployment: true, console: false, deploymentDays: '' }
			],
			[
				{ deployment_days: ['x'], source: true },
				{ days: '', deployment: false, console: false }
			],
			[
				{ retention_days: ['x'], deployment_days: 7, source: 'other' },
				{ deployment: false, console: false, deploymentDays: '7' }
			],
			[
				{ retention_days: 90, deployment_days: 1, source: {} },
				{ days: '90', deployment: false, console: false, deploymentDays: '1' }
			],
			[
				{ retention_days: { a: 1 }, deployment_days: ['x'] },
				{ deployment: false, console: false }
			],
			[
				{ retention_days: 90, deployment_days: false },
				{ days: '90', deployment: false, console: false, deploymentDays: 'False' }
			],
			[{}, null],
			[
				{ retention_days: 30, deployment_days: '12', source: ['x'] },
				{ days: '30', deployment: false, console: false, deploymentDays: '12' }
			],
			['', null],
			[
				{ retention_days: '12', source: '12' },
				{ days: '12', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: 90, deployment_days: ['x'], source: '' },
				{ days: '90', deployment: false, console: false }
			],
			['x', { days: '', deployment: false, console: false, deploymentDays: '' }],
			[[], null],
			[
				{ retention_days: {}, deployment_days: null, source: 'other' },
				{ deployment: false, console: false, deploymentDays: 'None' }
			],
			[
				{ retention_days: {}, deployment_days: {}, source: { a: 1 } },
				{ deployment: false, console: false }
			],
			[
				{ retention_days: 30, deployment_days: {}, source: '\u00e9t\u00e9<b>x</b>' },
				{ days: '30', deployment: false, console: false }
			],
			[
				{ retention_days: 90, deployment_days: 2.5, source: 'other' },
				{ days: '90', deployment: false, console: false, deploymentDays: '2.5' }
			],
			[
				{ retention_days: '', deployment_days: '', source: ['x'] },
				{ days: '', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: 7, deployment_days: ['x'], source: '12' },
				{ days: '7', deployment: false, console: false }
			],
			[
				{ retention_days: { a: 1 }, deployment_days: 1, source: 1 },
				{ deployment: false, console: false, deploymentDays: '1' }
			],
			[
				{
					retention_days: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
					deployment_days: { a: 1 },
					source: null
				},
				{ days: '\u0422\u0435\u0441\u0442a/b?c=d&e#f', deployment: false, console: false }
			],
			[
				{ retention_days: 'a/b?c=d&e#f', deployment_days: '', source: { a: 1 } },
				{ days: 'a/b?c=d&e#f', deployment: false, console: false, deploymentDays: '' }
			],
			['x', { days: '', deployment: false, console: false, deploymentDays: '' }],
			[
				{ retention_days: 30, deployment_days: 0, source: 'console' },
				{ days: '30', deployment: false, console: true, deploymentDays: '0' }
			],
			[['x'], { days: '', deployment: false, console: false, deploymentDays: '' }],
			[
				{ retention_days: 30, deployment_days: "31x'y(z)*!", source: 'console' },
				{ days: '30', deployment: false, console: true, deploymentDays: "31x'y(z)*!" }
			],
			[
				{ retention_days: true, deployment_days: '12', source: '' },
				{ days: 'True', deployment: false, console: false, deploymentDays: '12' }
			],
			['', null],
			[
				{ retention_days: 90, deployment_days: 1 },
				{ days: '90', deployment: false, console: false, deploymentDays: '1' }
			],
			[
				{ retention_days: '12', deployment_days: 90, source: 1 },
				{ days: '12', deployment: false, console: false, deploymentDays: '90' }
			],
			[
				{ retention_days: 90, source: false },
				{ days: '90', deployment: false, console: false, deploymentDays: '' }
			],
			[
				{ retention_days: 2.5, deployment_days: ['x'], source: 0 },
				{ days: '2.5', deployment: false, console: false }
			]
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
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				49n,
				50,
				101,
				[
					'Showing 50\u201399 of 101',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=0',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=99'
				]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: 0n },
				51n,
				50,
				200,
				[
					'Showing 52\u2013101 of 200',
					'/activity?interaction_id=0&offset=1',
					'/activity?interaction_id=0&offset=101'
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
				50n,
				7,
				1,
				['Showing 51\u201357 of 1', '/activity?words=a%20b%26c&interaction_id=7&offset=0', null]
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
				150n,
				1,
				true,
				[
					'Showing 151\u2013151 of True',
					'/activity?status=ok&words=a%20b%26c&interaction_id=0&offset=100',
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
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				1n,
				0,
				120.5,
				[
					'Showing 0\u20131 of 120.5',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&offset=0',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&offset=51'
				]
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
				1n,
				50,
				120.5,
				[
					'Showing 2\u201351 of 120.5',
					'/activity?kind=ingest&words=a%20b%26c&agent=x&interaction_id=7&offset=0',
					'/activity?kind=ingest&words=a%20b%26c&agent=x&interaction_id=7&offset=51'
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
					interaction_id: 0n
				},
				49n,
				0,
				100,
				[
					'Showing 0\u201349 of 100',
					'/activity?words=a%20b%26c&interaction_id=0&offset=0',
					'/activity?words=a%20b%26c&interaction_id=0&offset=99'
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
				1n,
				50,
				150,
				[
					'Showing 2\u201351 of 150',
					'/activity?status=ok&words=a%20b%26c&agent=x&interaction_id=7&offset=0',
					'/activity?status=ok&words=a%20b%26c&agent=x&interaction_id=7&offset=51'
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
				51n,
				7,
				true,
				['Showing 52\u201358 of True', '/activity?status=ok&agent=x&offset=1', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				150n,
				7,
				51,
				[
					'Showing 151\u2013157 of 51',
					'/activity?status=ok&words=a%20b%26c&agent=x&offset=100',
					null
				]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: 'x', doc_id: '', interaction_id: 7n },
				150n,
				50,
				150,
				['Showing 151\u2013200 of 150', '/activity?agent=x&interaction_id=7&offset=100', null]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 7n
				},
				1n,
				1,
				51,
				[
					'Showing 2\u20132 of 51',
					'/activity?kind=ingest&status=ok&agent=x&interaction_id=7&offset=0',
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
				7,
				150,
				['Showing 1\u20137 of 150', null, '/activity?words=a%20b%26c&agent=x&offset=50']
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				0n,
				0,
				101,
				[
					'Showing 0\u20130 of 101',
					null,
					'/activity?kind=ingest&status=ok&words=a%20b%26c&agent=x&offset=50'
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
					interaction_id: 0n
				},
				51n,
				0,
				true,
				[
					'Showing 0\u201351 of True',
					'/activity?words=a%20b%26c&agent=x&interaction_id=0&offset=1',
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
					interaction_id: null
				},
				1n,
				1,
				false,
				['Showing 2\u20132 of False', '/activity?kind=ingest&status=ok&offset=0', null]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				49n,
				0,
				200,
				[
					'Showing 0\u201349 of 200',
					'/activity?kind=ingest&words=a%20b%26c&offset=0',
					'/activity?kind=ingest&words=a%20b%26c&offset=99'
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
				100n,
				50,
				1,
				['Showing 101\u2013150 of 1', '/activity?status=ok&agent=x&offset=50', null]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: 'x', doc_id: '', interaction_id: 0n },
				100n,
				50,
				false,
				['Showing 101\u2013150 of False', '/activity?agent=x&interaction_id=0&offset=50', null]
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
				49n,
				0,
				50,
				['Showing 0\u201349 of 50', '/activity?agent=x&offset=0', null]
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
				49n,
				1,
				120.5,
				[
					'Showing 50\u201350 of 120.5',
					'/activity?words=a%20b%26c&offset=0',
					'/activity?words=a%20b%26c&offset=99'
				]
			],
			[
				{ kind: '', status: 'ok', words: '', actor: '', agent: '', doc_id: '', interaction_id: 7n },
				50n,
				0,
				100,
				['Showing 0\u201350 of 100', '/activity?status=ok&interaction_id=7&offset=0', null]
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
				100n,
				0,
				120.5,
				[
					'Showing 0\u2013100 of 120.5',
					'/activity?status=ok&words=a%20b%26c&interaction_id=7&offset=50',
					null
				]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: null
				},
				0n,
				0,
				51,
				['Showing 0\u20130 of 51', null, '/activity?kind=ingest&words=a%20b%26c&offset=50']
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
				1,
				[
					'Showing 52\u201358 of 1',
					'/activity?status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=1',
					null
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
				1n,
				0,
				51,
				['Showing 0\u20131 of 51', '/activity?kind=ingest&offset=0', null]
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
				50n,
				7,
				false,
				['Showing 51\u201357 of False', '/activity?kind=ingest&offset=0', null]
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
				50n,
				50,
				120.5,
				[
					'Showing 51\u2013100 of 120.5',
					'/activity?kind=ingest&words=a%20b%26c&interaction_id=7&offset=0',
					'/activity?kind=ingest&words=a%20b%26c&interaction_id=7&offset=100'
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
					interaction_id: 7n
				},
				50n,
				0,
				0,
				[
					'Showing 0\u201350 of 0',
					'/activity?words=a%20b%26c&agent=x&interaction_id=7&offset=0',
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
				150n,
				0,
				150,
				['Showing 0\u2013150 of 150', '/activity?kind=ingest&status=ok&agent=x&offset=100', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 7n
				},
				150n,
				50,
				1,
				[
					'Showing 151\u2013200 of 1',
					'/activity?status=ok&agent=x&interaction_id=7&offset=100',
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
				50n,
				1,
				1,
				['Showing 51\u201351 of 1', '/activity?status=ok&agent=x&offset=0', null]
			],
			[
				{
					kind: '',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				0n,
				0,
				51,
				[
					'Showing 0\u20130 of 51',
					null,
					'/activity?words=a%20b%26c&agent=x&interaction_id=0&offset=50'
				]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				0n,
				1,
				120.5,
				['Showing 1\u20131 of 120.5', null, '/activity?kind=ingest&agent=x&offset=50']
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
				0n,
				50,
				200,
				[
					'Showing 1\u201350 of 200',
					null,
					'/activity?words=a%20b%26c&agent=x&interaction_id=7&offset=50'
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
					interaction_id: null
				},
				51n,
				50,
				100,
				['Showing 52\u2013101 of 100', '/activity?words=a%20b%26c&offset=1', null]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: 'x', doc_id: '', interaction_id: 7n },
				0n,
				1,
				1,
				['Showing 1\u20131 of 1', null, null]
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
				150n,
				0,
				150,
				['Showing 0\u2013150 of 150', '/activity?words=a%20b%26c&interaction_id=0&offset=100', null]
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
				50n,
				0,
				101,
				[
					'Showing 0\u201350 of 101',
					'/activity?kind=ingest&words=a%20b%26c&agent=x&interaction_id=7&offset=0',
					'/activity?kind=ingest&words=a%20b%26c&agent=x&interaction_id=7&offset=100'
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
				51n,
				50,
				0,
				[
					'Showing 52\u2013101 of 0',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&offset=1',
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
					interaction_id: 7n
				},
				0n,
				50,
				200,
				[
					'Showing 1\u201350 of 200',
					null,
					'/activity?words=a%20b%26c&agent=x&interaction_id=7&offset=50'
				]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: null },
				1n,
				1,
				200,
				['Showing 2\u20132 of 200', '/activity?offset=0', '/activity?offset=51']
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
				51n,
				7,
				120.5,
				[
					'Showing 52\u201358 of 120.5',
					'/activity?kind=ingest&offset=1',
					'/activity?kind=ingest&offset=101'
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
					interaction_id: 0n
				},
				0n,
				50,
				51,
				[
					'Showing 1\u201350 of 51',
					null,
					'/activity?kind=ingest&status=ok&words=a%20b%26c&interaction_id=0&offset=50'
				]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: null },
				49n,
				7,
				0,
				['Showing 50\u201356 of 0', '/activity?offset=0', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				0n,
				1,
				200,
				['Showing 1\u20131 of 200', null, '/activity?status=ok&words=a%20b%26c&agent=x&offset=50']
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				50n,
				1,
				100,
				['Showing 51\u201351 of 100', '/activity?status=ok&words=a%20b%26c&agent=x&offset=0', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				49n,
				50,
				50,
				['Showing 50\u201399 of 50', '/activity?status=ok&words=a%20b%26c&agent=x&offset=0', null]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: 'x', doc_id: '', interaction_id: 0n },
				100n,
				50,
				101,
				['Showing 101\u2013150 of 101', '/activity?agent=x&interaction_id=0&offset=50', null]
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
				49n,
				7,
				100,
				[
					'Showing 50\u201356 of 100',
					'/activity?status=ok&offset=0',
					'/activity?status=ok&offset=99'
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
				49n,
				7,
				50,
				['Showing 50\u201356 of 50', '/activity?words=a%20b%26c&agent=x&offset=0', null]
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
				1n,
				1,
				50,
				['Showing 2\u20132 of 50', '/activity?kind=ingest&words=a%20b%26c&agent=x&offset=0', null]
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
				50n,
				50,
				false,
				[
					'Showing 51\u2013100 of False',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=0',
					null
				]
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
				100n,
				0,
				200,
				[
					'Showing 0\u2013100 of 200',
					'/activity?kind=ingest&words=a%20b%26c&interaction_id=7&offset=50',
					'/activity?kind=ingest&words=a%20b%26c&interaction_id=7&offset=150'
				]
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
				1,
				150,
				[
					'Showing 1\u20131 of 150',
					null,
					'/activity?kind=ingest&words=a%20b%26c&interaction_id=7&offset=50'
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
				100n,
				1,
				150,
				[
					'Showing 101\u2013101 of 150',
					'/activity?words=a%20b%26c&interaction_id=7&offset=50',
					null
				]
			],
			[
				{ kind: '', status: 'ok', words: '', actor: '', agent: '', doc_id: '', interaction_id: 7n },
				50n,
				0,
				1,
				['Showing 0\u201350 of 1', '/activity?status=ok&interaction_id=7&offset=0', null]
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
				0,
				101,
				[
					'Showing 0\u201350 of 101',
					'/activity?status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=0',
					'/activity?status=ok&words=a%20b%26c&agent=x&interaction_id=0&offset=100'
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
					interaction_id: null
				},
				49n,
				50,
				200,
				[
					'Showing 50\u201399 of 200',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&agent=x&offset=0',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&agent=x&offset=99'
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
					interaction_id: null
				},
				50n,
				1,
				100,
				['Showing 51\u201351 of 100', '/activity?status=ok&words=a%20b%26c&agent=x&offset=0', null]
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
				50n,
				7,
				0,
				['Showing 51\u201357 of 0', '/activity?kind=ingest&agent=x&interaction_id=0&offset=0', null]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: 'x', doc_id: '', interaction_id: 7n },
				0n,
				7,
				false,
				['Showing 1\u20137 of False', null, null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				150n,
				1,
				50,
				[
					'Showing 151\u2013151 of 50',
					'/activity?status=ok&words=a%20b%26c&agent=x&offset=100',
					null
				]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 0n
				},
				50n,
				50,
				150,
				[
					'Showing 51\u2013100 of 150',
					'/activity?kind=ingest&words=a%20b%26c&interaction_id=0&offset=0',
					'/activity?kind=ingest&words=a%20b%26c&interaction_id=0&offset=100'
				]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				1n,
				1,
				101,
				[
					'Showing 2\u20132 of 101',
					'/activity?kind=ingest&words=a%20b%26c&agent=x&interaction_id=0&offset=0',
					'/activity?kind=ingest&words=a%20b%26c&agent=x&interaction_id=0&offset=51'
				]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				1n,
				7,
				150,
				[
					'Showing 2\u20138 of 150',
					'/activity?kind=ingest&agent=x&offset=0',
					'/activity?kind=ingest&agent=x&offset=51'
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
					interaction_id: null
				},
				51n,
				0,
				51,
				[
					'Showing 0\u201351 of 51',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&agent=x&offset=1',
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
				1n,
				1,
				120.5,
				[
					'Showing 2\u20132 of 120.5',
					'/activity?words=a%20b%26c&agent=x&offset=0',
					'/activity?words=a%20b%26c&agent=x&offset=51'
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
				150,
				['Showing 1\u201350 of 150', null, '/activity?status=ok&offset=50']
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
				0n,
				50,
				101,
				[
					'Showing 1\u201350 of 101',
					null,
					'/activity?kind=ingest&status=ok&words=a%20b%26c&interaction_id=7&offset=50'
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
				51n,
				50,
				100,
				['Showing 52\u2013101 of 100', '/activity?kind=ingest&status=ok&agent=x&offset=1', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				100n,
				0,
				1,
				['Showing 0\u2013100 of 1', '/activity?status=ok&words=a%20b%26c&agent=x&offset=50', null]
			],
			[
				{ kind: '', status: 'ok', words: '', actor: '', agent: '', doc_id: '', interaction_id: 7n },
				0n,
				50,
				51,
				['Showing 1\u201350 of 51', null, '/activity?status=ok&interaction_id=7&offset=50']
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: 'x', doc_id: '', interaction_id: 7n },
				50n,
				1,
				1,
				['Showing 51\u201351 of 1', '/activity?agent=x&interaction_id=7&offset=0', null]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: 0n },
				0n,
				1,
				101,
				['Showing 1\u20131 of 101', null, '/activity?interaction_id=0&offset=50']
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
				50n,
				0,
				true,
				[
					'Showing 0\u201350 of True',
					'/activity?kind=ingest&status=ok&agent=x&interaction_id=0&offset=0',
					null
				]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: 0n },
				0n,
				7,
				51,
				['Showing 1\u20137 of 51', null, '/activity?interaction_id=0&offset=50']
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
				1,
				0,
				[
					'Showing 50\u201350 of 0',
					'/activity?kind=ingest&status=ok&interaction_id=7&offset=0',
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
				1,
				100,
				['Showing 101\u2013101 of 100', '/activity?status=ok&words=a%20b%26c&offset=50', null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				49n,
				50,
				0,
				['Showing 50\u201399 of 0', '/activity?status=ok&agent=x&interaction_id=0&offset=0', null]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 0n
				},
				51n,
				1,
				100,
				[
					'Showing 52\u201352 of 100',
					'/activity?kind=ingest&words=a%20b%26c&interaction_id=0&offset=1',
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
				1n,
				0,
				100,
				['Showing 0\u20131 of 100', '/activity?status=ok&offset=0', '/activity?status=ok&offset=51']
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
				0n,
				50,
				0,
				['Showing 1\u201350 of 0', null, null]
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
				1n,
				50,
				false,
				['Showing 2\u201351 of False', '/activity?agent=x&offset=0', null]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 7n
				},
				100n,
				0,
				100,
				[
					'Showing 0\u2013100 of 100',
					'/activity?kind=ingest&status=ok&agent=x&interaction_id=7&offset=50',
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
					interaction_id: null
				},
				50n,
				7,
				120.5,
				[
					'Showing 51\u201357 of 120.5',
					'/activity?words=a%20b%26c&offset=0',
					'/activity?words=a%20b%26c&offset=100'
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
				0n,
				7,
				1,
				['Showing 1\u20137 of 1', null, null]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: 7n },
				0n,
				1,
				120.5,
				['Showing 1\u20131 of 120.5', null, '/activity?interaction_id=7&offset=50']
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
				51n,
				50,
				1,
				['Showing 52\u2013101 of 1', '/activity?status=ok&offset=1', null]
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
				7,
				1,
				['Showing 101\u2013107 of 1', '/activity?agent=x&offset=50', null]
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
				50,
				0,
				['Showing 51\u2013100 of 0', '/activity?agent=x&offset=0', null]
			],
			[
				{ kind: '', status: 'ok', words: '', actor: '', agent: '', doc_id: '', interaction_id: 7n },
				1n,
				1,
				51,
				['Showing 2\u20132 of 51', '/activity?status=ok&interaction_id=7&offset=0', null]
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
				1,
				50,
				['Showing 1\u20131 of 50', null, null]
			],
			[
				{
					kind: '',
					status: 'ok',
					words: '',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 7n
				},
				150n,
				50,
				150,
				[
					'Showing 151\u2013200 of 150',
					'/activity?status=ok&agent=x&interaction_id=7&offset=100',
					null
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
				7,
				50,
				['Showing 1\u20137 of 50', null, null]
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
				1n,
				7,
				200,
				['Showing 2\u20138 of 200', '/activity?status=ok&offset=0', '/activity?status=ok&offset=51']
			],
			[
				{ kind: '', status: 'ok', words: '', actor: '', agent: '', doc_id: '', interaction_id: 0n },
				50n,
				0,
				200,
				[
					'Showing 0\u201350 of 200',
					'/activity?status=ok&interaction_id=0&offset=0',
					'/activity?status=ok&interaction_id=0&offset=100'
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
				150n,
				50,
				true,
				['Showing 151\u2013200 of True', '/activity?status=ok&offset=100', null]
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
				50,
				200,
				[
					'Showing 51\u2013100 of 200',
					'/activity?kind=ingest&interaction_id=0&offset=0',
					'/activity?kind=ingest&interaction_id=0&offset=100'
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
					interaction_id: null
				},
				1n,
				1,
				1,
				['Showing 2\u20132 of 1', '/activity?kind=ingest&status=ok&offset=0', null]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: null
				},
				1n,
				7,
				1,
				[
					'Showing 2\u20138 of 1',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&agent=x&offset=0',
					null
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
				0n,
				50,
				1,
				['Showing 1\u201350 of 1', null, null]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: 0n },
				49n,
				50,
				101,
				[
					'Showing 50\u201399 of 101',
					'/activity?interaction_id=0&offset=0',
					'/activity?interaction_id=0&offset=99'
				]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: 'x', doc_id: '', interaction_id: 7n },
				49n,
				7,
				120.5,
				[
					'Showing 50\u201356 of 120.5',
					'/activity?agent=x&interaction_id=7&offset=0',
					'/activity?agent=x&interaction_id=7&offset=99'
				]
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
				7,
				51,
				['Showing 101\u2013107 of 51', '/activity?agent=x&offset=50', null]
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
					interaction_id: 7n
				},
				0n,
				50,
				true,
				['Showing 1\u201350 of True', null, null]
			],
			[
				{
					kind: 'ingest',
					status: 'ok',
					words: '',
					actor: '',
					agent: '',
					doc_id: '',
					interaction_id: 0n
				},
				50n,
				1,
				false,
				[
					'Showing 51\u201351 of False',
					'/activity?kind=ingest&status=ok&interaction_id=0&offset=0',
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
				50n,
				7,
				false,
				['Showing 51\u201357 of False', '/activity?status=ok&words=a%20b%26c&offset=0', null]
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
				0n,
				50,
				false,
				['Showing 1\u201350 of False', null, null]
			],
			[
				{
					kind: 'ingest',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				1n,
				50,
				100,
				[
					'Showing 2\u201351 of 100',
					'/activity?kind=ingest&words=a%20b%26c&agent=x&interaction_id=0&offset=0',
					'/activity?kind=ingest&words=a%20b%26c&agent=x&interaction_id=0&offset=51'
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
				1n,
				7,
				false,
				['Showing 2\u20138 of False', '/activity?words=a%20b%26c&agent=x&offset=0', null]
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
				0n,
				50,
				100,
				[
					'Showing 1\u201350 of 100',
					null,
					'/activity?kind=ingest&agent=x&interaction_id=0&offset=50'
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
				51n,
				1,
				false,
				['Showing 52\u201352 of False', '/activity?status=ok&words=a%20b%26c&offset=1', null]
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
				51n,
				50,
				100,
				['Showing 52\u2013101 of 100', '/activity?status=ok&offset=1', null]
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
				0,
				1,
				[
					'Showing 0\u2013150 of 1',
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
					interaction_id: 0n
				},
				0n,
				1,
				101,
				[
					'Showing 1\u20131 of 101',
					null,
					'/activity?kind=ingest&status=ok&agent=x&interaction_id=0&offset=50'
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
				50n,
				0,
				200,
				[
					'Showing 0\u201350 of 200',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&offset=0',
					'/activity?kind=ingest&status=ok&words=a%20b%26c&offset=100'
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
				0n,
				0,
				false,
				['Showing 0\u20130 of False', null, null]
			],
			[
				{ kind: '', status: '', words: '', actor: '', agent: '', doc_id: '', interaction_id: null },
				0n,
				7,
				100,
				['Showing 1\u20137 of 100', null, '/activity?offset=50']
			],
			[
				{
					kind: '',
					status: '',
					words: 'a b&c',
					actor: '',
					agent: 'x',
					doc_id: '',
					interaction_id: 0n
				},
				49n,
				50,
				50,
				[
					'Showing 50\u201399 of 50',
					'/activity?words=a%20b%26c&agent=x&interaction_id=0&offset=0',
					null
				]
			]
		];
		for (const [filters, offset, count, total, [shown, newer, older]] of cases)
			expect(
				activity.pagingOf(filters, offset, count, total),
				JSON.stringify([String(offset), count, total])
			).toEqual({ shown, newer, older });
	});
});
