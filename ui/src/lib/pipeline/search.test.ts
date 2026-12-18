// Python's answers (generated): what FastAPI made of the Search form's Top K, and what the
// results partial (_query_results.html) made of the pipeline's answer.
import { describe, expect, it } from 'vitest';
import { cardOf, foundOf, resultsOf, topKOf } from './search.ts';

describe('the Search form, as FastAPI read it', () => {
	it('reads Top K as `top_k: int = Form(5)` did: nothing is 5, else pydantic’s int, else a 422', () => {
		// [what the form sent, the int FastAPI read, or null for its 422]
		const cases: [string, string | null][] = [
			['', '5'],
			['5', '5'],
			[' 5 ', '5'],
			['5.0', '5'],
			['-0', '0'],
			['0', '0'],
			['51', '51'],
			['111111111111111111111111111111', '111111111111111111111111111111'],
			['5_0', '50'],
			['abc', null],
			[' ', null],
			['5.', null],
			['\u00a05', '5'],
			['\u001c5', null],
			['20', '20'],
			['1e1', null],
			['\u0665', null]
		];
		for (const [given, read] of cases)
			expect(topKOf(given)?.toString() ?? null, JSON.stringify(given)).toBe(read);
	});
});

describe('the results partial', () => {
	it('reads the answer’s results as .get("results", []) did, and draws them as the partial did', () => {
		// [the answer, what was drawn: "none", "empty" or the items iterated, as JSON]
		const cases: [Record<string, unknown>, unknown][] = [
			[{}, 'empty'],
			[{ results: null }, 'none'],
			[{ results: [] }, 'empty'],
			[{ results: '' }, 'empty'],
			[{ results: 0 }, 'empty'],
			[{ results: false }, 'empty'],
			[{ results: {} }, 'empty'],
			[{ results: 'ab' }, ['a', 'b']],
			[{ results: 'a\u{1F600}' }, ['a', '\u{1F600}']],
			[{ results: { a: 1, b: 2 } }, ['a', 'b']],
			[{ results: [1, 'x', null] }, [1, 'x', null]],
			[{ results: [{ score: 1 }] }, [{ score: 1 }]],
			[{ reranked: true }, 'empty'],
			[{ results: 0.0 }, 'empty']
		];
		for (const [answer, drawn] of cases) {
			const found = foundOf(resultsOf(answer));
			expect(found.kind === 'items' ? found.items : found.kind, JSON.stringify(answer)).toEqual(
				drawn
			);
		}
	});

	it('draws each result’s card as the partial did', () => {
		// [the result, [trail, tone, title, badge, text, source, bytes]] (those Python could draw)
		const cases: [Record<string, unknown>, string[]][] = [
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: 0.375,
					text: true,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.3750',
					'True',
					'3f2a9c1e7b4d5a6c',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: '\u00e9t\u00e9',
					rerank_score: 348707538627,
					score: 154520803848,
					text: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null
				},
				[
					'\u00e9 \u203a t \u203a \u00e9',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 348707538627.00',
					'None',
					'3f2a9c1e7b4d5a6c',
					'None\u2013'
				]
			],
			[
				{
					heading_path: '\t\ud800xxxxxxxxxxxxxxxxxxxx',
					rerank_score: null,
					score: 316.447265625,
					text: null,
					source_id: '\u00e9t\u00e9quote "q"quote "q" sp \u00e9t\u00e9',
					byte_start: null,
					byte_end: null
				},
				[
					'\t \u203a \ud800 \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 316.4473',
					'None',
					'\u00e9t\u00e9quote "q"quot',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 9202.5,
					score: 0.5142149988086774,
					source_id: 'abc',
					byte_start: '12',
					byte_end: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 9202.50',
					'',
					'abc',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: [' sp ', false, 3.75],
					rerank_score: null,
					score: 0.2697558072257358,
					text: 7,
					source_id: 'abc',
					byte_end: null
				},
				[
					' sp  \u203a False \u203a 3.75',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.2698',
					'7',
					'abc',
					'\u2013None'
				]
			],
			[
				{
					heading_path: [1.5, 1.5, null],
					rerank_score: null,
					score: 1e21,
					source_id: 'abc',
					byte_start: null
				},
				[
					'1.5 \u203a 1.5 \u203a None',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1000000000000000000000.0000',
					'',
					'abc',
					'None\u2013'
				]
			],
			[
				{
					heading_path: [
						'a & b\t sp ',
						'<b>x</b>',
						'\ud83d\ude00a & b70quote "q"',
						'\u00e9t\u00e9\ud83d\ude00{{ 7*7 }}'
					],
					rerank_score: 51502.375,
					score: '0.5',
					text: 1.5e-5,
					source_id: 'abc',
					byte_end: 512152
				},
				[
					'a & b\t sp  \u203a <b>x</b> \u203a \ud83d\ude00a & b70quote "q" \u203a \u00e9t\u00e9\ud83d\ude00{{ 7*7 }}',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 51502.38',
					'1.5e-05',
					'abc',
					'\u2013512152'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 0.6875879710249971,
					text: null,
					source_id: 'abc',
					byte_end: 339377
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.6876',
					'None',
					'abc',
					'\u2013339377'
				]
			],
			[
				{
					rerank_score: null,
					score: true,
					text: 1.5e-5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: 2.5
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1.0000',
					'1.5e-05',
					'3f2a9c1e7b4d5a6c',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: '39',
					rerank_score: null,
					score: 804216720663,
					text: 4,
					source_id: '\ud800quote "q"',
					byte_start: 299652,
					byte_end: 2.5
				},
				[
					'3 \u203a 9',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 804216720663.0000',
					'4',
					'\ud800quote "q"',
					'299652\u20132.5'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 309529181603,
					score: 306734862001,
					text: true,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 309529181603.00',
					'True',
					'3f2a9c1e7b4d5a6c',
					'None\u2013'
				]
			],
			[
				{
					rerank_score: 0.6382018891605482,
					score: null,
					text: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.64',
					'None',
					'3f2a9c1e7b4d5a6c',
					'None\u2013'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 30502.5,
					text: true,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: 785477
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 30502.5000',
					'True',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013785477'
				]
			],
			[
				{
					heading_path: 'xxxxxxxxxxxxxxxxxxxx',
					score: 540967128977,
					text: null,
					source_id: 'abc',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 540967128977.0000',
					'None',
					'abc',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: 700871806979,
					text: 1.5e-5,
					source_id: '\ud800quote "q"\u0422\u0435\u0441\u0442<b>x</b>',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 700871806979.0000',
					'1.5e-05',
					'\ud800quote "q"\u0422\u0435\u0441\u0442<b',
					'12\u20132.5'
				]
			],
			[
				{
					rerank_score: null,
					score: 0.5787745586014515,
					text: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.5788',
					'None',
					'3f2a9c1e7b4d5a6c',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: 766787154527,
					text: 'xxxxxxxxxxxxxxxxxxxxquote "q"\ud800\u00e9t\u00e9\ud800\u0422\u0435\u0441\u0442 sp ',
					source_id: 'abc',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 766787154527.0000',
					'xxxxxxxxxxxxxxxxxxxxquote "q"\ud800\u00e9t\u00e9\ud800\u0422\u0435\u0441\u0442 sp ',
					'abc',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: 0.5258094622714202,
					text: '87quote "q"it\'sa & b<b>x</b>word\u00e9t\u00e9xxxxxxxxxxxxxxxxxxxx',
					source_id: 'abc',
					byte_start: '12',
					byte_end: null
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.5258',
					'87quote "q"it\'sa & b<b>x</b>word\u00e9t\u00e9xxxxxxxxxxxxxxxxxxxx',
					'abc',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: [50, 'a & b sp \u00e9t\u00e9'],
					rerank_score: 0.99995,
					score: null,
					text: 1.5e-5,
					source_id: 'abc',
					byte_start: null,
					byte_end: 594208
				},
				[
					'50 \u203a a & b sp \u00e9t\u00e9',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 1.00',
					'1.5e-05',
					'abc',
					'None\u2013594208'
				]
			],
			[
				{
					heading_path: [
						' sp ',
						'a & b',
						'\u00e9t\u00e9a & b',
						'\u0422\u0435\u0441\u044253\t<b>x</b>'
					],
					rerank_score: 2357.8515625,
					score: null,
					text: true,
					source_id: 'abc',
					byte_end: 2.5
				},
				[
					' sp  \u203a a & b \u203a \u00e9t\u00e9a & b \u203a \u0422\u0435\u0441\u044253\t<b>x</b>',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 2357.85',
					'True',
					'abc',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: ['quote "q"', "it's\t\tit's", '\u0422\u0435\u0441\u0442', '\t6'],
					rerank_score: 491.853515625,
					score: '0.5',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: 2.5
				},
				[
					'quote "q" \u203a it\'s\t\tit\'s \u203a \u0422\u0435\u0441\u0442 \u203a \t6',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 491.85',
					'',
					'3f2a9c1e7b4d5a6c',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: [
						'\u00e9t\u00e9\t\ud83d\ude00quote "q"',
						'\u0422\u0435\u0441\u0442xxxxxxxxxxxxxxxxxxxx',
						'word',
						'<b>x</b>'
					],
					rerank_score: null,
					score: 0.125,
					text: 1.5e-5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: 767698
				},
				[
					'\u00e9t\u00e9\t\ud83d\ude00quote "q" \u203a \u0422\u0435\u0441\u0442xxxxxxxxxxxxxxxxxxxx \u203a word \u203a <b>x</b>',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.1250',
					'1.5e-05',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013767698'
				]
			],
			[
				{
					heading_path: [null, 'a & bxxxxxxxxxxxxxxxxxxxx'],
					rerank_score: 135223.5,
					score: null,
					text: 7,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 824449,
					byte_end: null
				},
				[
					'None \u203a a & bxxxxxxxxxxxxxxxxxxxx',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 135223.50',
					'7',
					'3f2a9c1e7b4d5a6c',
					'824449\u2013None'
				]
			],
			[
				{ heading_path: { Intro: 1, Part: 2 }, score: 1e21, source_id: 'abc', byte_start: '12' },
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1000000000000000000000.0000',
					'',
					'abc',
					'12\u2013'
				]
			],
			[
				{
					heading_path: '\ud800<b>x</b>',
					rerank_score: null,
					score: 911315711647,
					text: '\ud800quote "q"it\'s\ud83d\ude00\t<b>x</b>wordxxxxxxxxxxxxxxxxxxxx',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: null
				},
				[
					'\ud800 \u203a < \u203a b \u203a > \u203a x \u203a < \u203a / \u203a b \u203a >',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 911315711647.0000',
					'\ud800quote "q"it\'s\ud83d\ude00\t<b>x</b>wordxxxxxxxxxxxxxxxxxxxx',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013None'
				]
			],
			[
				{
					score: 15.333251953125,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: '12',
					byte_end: 170995
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 15.3333',
					'',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'12\u2013170995'
				]
			],
			[
				{
					heading_path: [],
					score: 5e-5,
					text: null,
					source_id: '97\ud800\ud800wordquote "q"quote "q"',
					byte_start: 216739,
					byte_end: 789765
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0001',
					'None',
					'97\ud800\ud800wordquote "q',
					'216739\u2013789765'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 1,
					text: true,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 366904
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1.0000',
					'True',
					'3f2a9c1e7b4d5a6c',
					'366904\u2013'
				]
			],
			[
				{
					heading_path: "it's\u00e9t\u00e9",
					rerank_score: 251.65234375,
					score: true,
					text: true,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 382967,
					byte_end: 2.5
				},
				[
					"i \u203a t \u203a ' \u203a s \u203a \u00e9 \u203a t \u203a \u00e9",
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 251.65',
					'True',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'382967\u20132.5'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: 1e21,
					text: 1.5e-5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: null
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1000000000000000000000.0000',
					'1.5e-05',
					'3f2a9c1e7b4d5a6c',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: ' sp ',
					rerank_score: 1050.962890625,
					score: '0.5',
					text: null,
					source_id: '\u0422\u0435\u0441\u0442\ud800 sp {{ 7*7 }}',
					byte_start: null,
					byte_end: 444773
				},
				[
					'  \u203a s \u203a p \u203a  ',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 1050.96',
					'None',
					'\u0422\u0435\u0441\u0442\ud800 sp {{ 7*7 ',
					'None\u2013444773'
				]
			],
			[
				{
					heading_path: [1.5],
					score: 241923.0,
					text: '\t\ta & b\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442a & b\ud83d\ude00\u0422\u0435\u0441\u0442\ud83d\ude00',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 807558,
					byte_end: null
				},
				[
					'1.5',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 241923.0000',
					'\t\ta & b\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442a & b\ud83d\ude00\u0422\u0435\u0441\u0442\ud83d\ude00',
					'3f2a9c1e7b4d5a6c',
					'807558\u2013None'
				]
			],
			[
				{ score: 975873613935, text: true, source_id: 'abc', byte_end: 483796 },
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 975873613935.0000',
					'True',
					'abc',
					'\u2013483796'
				]
			],
			[
				{
					heading_path: 'xxxxxxxxxxxxxxxxxxxx',
					rerank_score: 0.91331659417375,
					score: 990660006008,
					text: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 453976,
					byte_end: null
				},
				[
					'x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.91',
					'None',
					'3f2a9c1e7b4d5a6c',
					'453976\u2013None'
				]
			],
			[
				{
					heading_path: [
						'\ud83d\ude00',
						'\u00e9t\u00e9\u0422\u0435\u0441\u0442',
						'xxxxxxxxxxxxxxxxxxxx',
						'\ud83d\ude00{{ 7*7 }}'
					],
					score: 0.8729650228421494,
					text: 2,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: '12',
					byte_end: 519818
				},
				[
					'\ud83d\ude00 \u203a \u00e9t\u00e9\u0422\u0435\u0441\u0442 \u203a xxxxxxxxxxxxxxxxxxxx \u203a \ud83d\ude00{{ 7*7 }}',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.8730',
					'2',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'12\u2013519818'
				]
			],
			[
				{
					heading_path: [18, true],
					score: 8441.859375,
					text: '\ud83d\ude00quote "q"\t sp a & b\u0422\u0435\u0441\u0442\u00e9t\u00e9 sp  sp \ud800a & b1word\ud83d\ude00\u0422\u0435\u0441\u0442it\'s\ud800',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: 2.5
				},
				[
					'18 \u203a True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 8441.8594',
					'\ud83d\ude00quote "q"\t sp a & b\u0422\u0435\u0441\u0442\u00e9t\u00e9 sp  sp \ud800a & b1word\ud83d\ude00\u0422\u0435\u0441\u0442it\'s\ud800',
					'3f2a9c1e7b4d5a6c',
					'\u20132.5'
				]
			],
			[
				{ score: 3016.25, text: true, source_id: 'abc', byte_start: 562082, byte_end: 556431 },
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 3016.2500',
					'True',
					'abc',
					'562082\u2013556431'
				]
			],
			[
				{
					heading_path: '\u00e9t\u00e9\ud83d\ude00',
					score: 30822.53125,
					text: "\u0422\u0435\u0441\u0442\ud83d\ude00\u0422\u0435\u0441\u0442word18it's\t sp 31\u00e9t\u00e9\ud83d\ude00it's49<b>x</b>",
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null
				},
				[
					'\u00e9 \u203a t \u203a \u00e9 \u203a \ud83d\ude00',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 30822.5312',
					"\u0422\u0435\u0441\u0442\ud83d\ude00\u0422\u0435\u0441\u0442word18it's\t sp 31\u00e9t\u00e9\ud83d\ude00it's49<b>x</b>",
					'3f2a9c1e7b4d5a6c',
					'None\u2013'
				]
			],
			[
				{
					rerank_score: 0.13223072169315564,
					score: 231981.5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: 172584
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.13',
					'',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013172584'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 686908094153,
					score: '0.5',
					text: 1.5e-5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 686908094153.00',
					'1.5e-05',
					'3f2a9c1e7b4d5a6c',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 179.466064453125,
					text: true,
					source_id: 'abc',
					byte_start: 579644
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 179.47',
					'True',
					'abc',
					'579644\u2013'
				]
			],
			[
				{
					heading_path: '\t20',
					score: 3455.11328125,
					text: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: 805126
				},
				[
					'\t \u203a 2 \u203a 0',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 3455.1133',
					'None',
					'3f2a9c1e7b4d5a6c',
					'\u2013805126'
				]
			],
			[
				{
					heading_path: ['\u00e9t\u00e9{{ 7*7 }}', '\ud80091'],
					rerank_score: null,
					score: 0.7802918546631583,
					text: null,
					source_id: '\u00e9t\u00e9\ud800word',
					byte_end: 666758
				},
				[
					'\u00e9t\u00e9{{ 7*7 }} \u203a \ud80091',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.7803',
					'None',
					'\u00e9t\u00e9\ud800word',
					'\u2013666758'
				]
			],
			[
				{
					heading_path: 'xxxxxxxxxxxxxxxxxxxx',
					rerank_score: null,
					score: 790497344868,
					text: 4,
					source_id: '\u00e9t\u00e913\u0422\u0435\u0441\u0442',
					byte_end: 2.5
				},
				[
					'x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 790497344868.0000',
					'4',
					'\u00e9t\u00e913\u0422\u0435\u0441\u0442',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: '\t\ud83d\ude00',
					rerank_score: null,
					score: 719.6484375,
					text: true,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: null
				},
				[
					'\t \u203a \ud83d\ude00',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 719.6484',
					'True',
					'3f2a9c1e7b4d5a6c',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: [true, 90, false],
					rerank_score: null,
					score: 0.744180440896526,
					text: 'wordit\'s\u00e9t\u00e9quote "q"it\'s40\ud83d\ude00xxxxxxxxxxxxxxxxxxxx',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'True \u203a 90 \u203a False',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.7442',
					'wordit\'s\u00e9t\u00e9quote "q"it\'s40\ud83d\ude00xxxxxxxxxxxxxxxxxxxx',
					'3f2a9c1e7b4d5a6c',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: ['\u0422\u0435\u0441\u0442', '79'],
					rerank_score: 980.5,
					score: 231483.5,
					text: true,
					source_id: "it's\u00e9t\u00e9wordit'sxxxxxxxxxxxxxxxxxxxx",
					byte_start: null,
					byte_end: 2.5
				},
				[
					'\u0422\u0435\u0441\u0442 \u203a 79',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 980.50',
					'True',
					"it's\u00e9t\u00e9wordit'sx",
					'None\u20132.5'
				]
			],
			[
				{
					heading_path: [true],
					score: 25652.125,
					text: "\ud83d\ude00\ud83d\ude00it's",
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 706682,
					byte_end: 239526
				},
				[
					'True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 25652.1250',
					"\ud83d\ude00\ud83d\ude00it's",
					'3f2a9c1e7b4d5a6c',
					'706682\u2013239526'
				]
			],
			[
				{
					heading_path: [null],
					rerank_score: 0.1672940885737021,
					score: 477105945381,
					text: 'quote "q"',
					source_id: 'abc',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'None',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.17',
					'quote "q"',
					'abc',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: '\ud800\u00e9t\u00e9',
					score: 0.28141558198994543,
					text: '{{ 7*7 }}\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442quote "q"\u0422\u0435\u0441\u0442word sp \t87quote "q"',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 792305,
					byte_end: 2.5
				},
				[
					'\ud800 \u203a \u00e9 \u203a t \u203a \u00e9',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.2814',
					'{{ 7*7 }}\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442quote "q"\u0422\u0435\u0441\u0442word sp \t87quote "q"',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'792305\u20132.5'
				]
			],
			[
				{
					score: 1059893075027,
					text: 8,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: 2.5
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1059893075027.0000',
					'8',
					'3f2a9c1e7b4d5a6c',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: [],
					score: 9939.96875,
					source_id: '27a & bword\u0422\u0435\u0441\u0442\u00e9t\u00e9',
					byte_start: null
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 9939.9688',
					'',
					'27a & bword\u0422\u0435\u0441\u0442\u00e9',
					'None\u2013'
				]
			],
			[
				{
					heading_path: ['<b>x</b>{{ 7*7 }}'],
					rerank_score: 524.8515625,
					score: null,
					source_id: 'quote "q"',
					byte_end: null
				},
				[
					'<b>x</b>{{ 7*7 }}',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 524.85',
					'',
					'quote "q"',
					'\u2013None'
				]
			],
			[
				{
					heading_path: '\t\ud800a & b',
					rerank_score: null,
					score: 17093.0,
					text: 1.5e-5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: null
				},
				[
					'\t \u203a \ud800 \u203a a \u203a   \u203a & \u203a   \u203a b',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 17093.0000',
					'1.5e-05',
					'3f2a9c1e7b4d5a6c',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: [],
					score: 100770.0,
					text: true,
					source_id:
						'\ud83d\ude00\u0422\u0435\u0441\u0442{{ 7*7 }}\u00e9t\u00e9\u0422\u0435\u0441\u0442\t sp ',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 100770.0000',
					'True',
					'\ud83d\ude00\u0422\u0435\u0441\u0442{{ 7*7 }}\u00e9t',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 237203.25,
					score: null,
					text: 1,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 237203.25',
					'1',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: 'quote "q"',
					score: 2698.4765625,
					text: true,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
				},
				[
					'q \u203a u \u203a o \u203a t \u203a e \u203a   \u203a " \u203a q \u203a "',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 2698.4766',
					'True',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 0.9616164897625947,
					text: '<b>x</b>',
					source_id: '\ud83d\ude00\u00e9t\u00e9<b>x</b>{{ 7*7 }}quote "q"',
					byte_start: 883704,
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.9616',
					'<b>x</b>',
					'\ud83d\ude00\u00e9t\u00e9<b>x</b>{{ 7',
					'883704\u20132.5'
				]
			],
			[
				{
					heading_path: ['', 17, null],
					rerank_score: 103583132911,
					score: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12'
				},
				[
					' \u203a 17 \u203a None',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 103583132911.00',
					'',
					'3f2a9c1e7b4d5a6c',
					'12\u2013'
				]
			],
			[
				{
					heading_path: [true],
					rerank_score: 432874145984,
					score: null,
					text: ' sp \txxxxxxxxxxxxxxxxxxxx',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: '12',
					byte_end: 732889
				},
				[
					'True',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 432874145984.00',
					' sp \txxxxxxxxxxxxxxxxxxxx',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'12\u2013732889'
				]
			],
			[
				{
					heading_path: [true],
					rerank_score: null,
					score: 457.8369140625,
					text: 6,
					source_id: ' sp word',
					byte_start: '12',
					byte_end: 572411
				},
				[
					'True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 457.8369',
					'6',
					' sp word',
					'12\u2013572411'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 887979057227,
					text: true,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 780877,
					byte_end: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 887979057227.00',
					'True',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'780877\u2013None'
				]
			],
			[
				{
					heading_path: [false, '\u0422\u0435\u0441\u0442'],
					rerank_score: null,
					score: 0.180614560678501,
					text: 1.5e-5,
					source_id: 'abc',
					byte_end: null
				},
				[
					'False \u203a \u0422\u0435\u0441\u0442',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.1806',
					'1.5e-05',
					'abc',
					'\u2013None'
				]
			],
			[
				{
					heading_path: '<b>x</b>',
					score: 2.5,
					text: 'quote "q"a & b{{ 7*7 }}{{ 7*7 }}quote "q"{{ 7*7 }}\u00e9t\u00e9\u0422\u0435\u0441\u044295<b>x</b>',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f'
				},
				[
					'< \u203a b \u203a > \u203a x \u203a < \u203a / \u203a b \u203a >',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 2.5000',
					'quote "q"a & b{{ 7*7 }}{{ 7*7 }}quote "q"{{ 7*7 }}\u00e9t\u00e9\u0422\u0435\u0441\u044295<b>x</b>',
					'3f2a9c1e7b4d5a6c',
					'\u2013'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 5e-5,
					source_id: 'abc',
					byte_end: null
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.00',
					'',
					'abc',
					'\u2013None'
				]
			],
			[
				{
					heading_path: ['quote "q"', 'it\'squote "q"', '\ud800word'],
					score: 740476869391,
					text: "a & b\t7<b>x</b>{{ 7*7 }}\ud83d\ude00\ud80084\ud800<b>x</b>\ud800\ud83d\ude00\u0422\u0435\u0441\u0442\t\tit's sp ",
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 72680,
					byte_end: 1505
				},
				[
					'quote "q" \u203a it\'squote "q" \u203a \ud800word',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 740476869391.0000',
					"a & b\t7<b>x</b>{{ 7*7 }}\ud83d\ude00\ud80084\ud800<b>x</b>\ud800\ud83d\ude00\u0422\u0435\u0441\u0442\t\tit's sp ",
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'72680\u20131505'
				]
			],
			[
				{
					heading_path: [null],
					rerank_score: null,
					score: 391488487174,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 551738,
					byte_end: 613709
				},
				[
					'None',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 391488487174.0000',
					'',
					'3f2a9c1e7b4d5a6c',
					'551738\u2013613709'
				]
			],
			[
				{
					heading_path: [null, true],
					score: 655422936232,
					source_id: 'abc',
					byte_start: null,
					byte_end: 2.5
				},
				[
					'None \u203a True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 655422936232.0000',
					'',
					'abc',
					'None\u20132.5'
				]
			],
			[
				{
					heading_path: '<b>x</b>',
					rerank_score: 853317817176,
					score: '0.5',
					text: 2,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: null
				},
				[
					'< \u203a b \u203a > \u203a x \u203a < \u203a / \u203a b \u203a >',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 853317817176.00',
					'2',
					'3f2a9c1e7b4d5a6c',
					'\u2013None'
				]
			],
			[
				{
					heading_path: '\ud83d\ude00a & b',
					score: 224.830078125,
					text: true,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 754604,
					byte_end: 2.5
				},
				[
					'\ud83d\ude00 \u203a a \u203a   \u203a & \u203a   \u203a b',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 224.8301',
					'True',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'754604\u20132.5'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 5e-5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 115389
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.00',
					'',
					'3f2a9c1e7b4d5a6c',
					'115389\u2013'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 2.5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 723335
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 2.50',
					'',
					'3f2a9c1e7b4d5a6c',
					'None\u2013723335'
				]
			],
			[
				{
					heading_path: [
						'word\ud800',
						'<b>x</b>',
						'\t\ud83d\ude00xxxxxxxxxxxxxxxxxxxx',
						'\t sp \u0422\u0435\u0441\u0442'
					],
					rerank_score: -0.0,
					score: 0,
					text: '30\u00e9t\u00e9<b>x</b>xxxxxxxxxxxxxxxxxxxx\ud83d\ude00xxxxxxxxxxxxxxxxxxxx',
					source_id: 'xxxxxxxxxxxxxxxxxxxx',
					byte_end: 2.5
				},
				[
					'word\ud800 \u203a <b>x</b> \u203a \t\ud83d\ude00xxxxxxxxxxxxxxxxxxxx \u203a \t sp \u0422\u0435\u0441\u0442',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance -0.00',
					'30\u00e9t\u00e9<b>x</b>xxxxxxxxxxxxxxxxxxxx\ud83d\ude00xxxxxxxxxxxxxxxxxxxx',
					'xxxxxxxxxxxxxxxx',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: ['xxxxxxxxxxxxxxxxxxxx', 'word{{ 7*7 }}', null],
					rerank_score: 0.125,
					score: 3.6484375,
					text: 1.5e-5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'xxxxxxxxxxxxxxxxxxxx \u203a word{{ 7*7 }} \u203a None',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.12',
					'1.5e-05',
					'3f2a9c1e7b4d5a6c',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 0.21018433281399473,
					score: 155062824802,
					text: "word<b>x</b>\ud800\ud80030word\u0422\u0435\u0441\u0442\u00e9t\u00e9\u00e9t\u00e9\u0422\u0435\u0441\u0442it's{{ 7*7 }}",
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.21',
					"word<b>x</b>\ud800\ud80030word\u0422\u0435\u0441\u0442\u00e9t\u00e9\u00e9t\u00e9\u0422\u0435\u0441\u0442it's{{ 7*7 }}",
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013'
				]
			],
			[
				{
					rerank_score: 0.125,
					text: '52',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.12',
					'52',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013'
				]
			],
			[
				{
					score: 812691237479,
					text: "it's{{ 7*7 }}",
					source_id: '\u00e9t\u00e9 sp \ud83d\ude00\ud800quote "q"',
					byte_end: 641673
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 812691237479.0000',
					"it's{{ 7*7 }}",
					'\u00e9t\u00e9 sp \ud83d\ude00\ud800quote "',
					'\u2013641673'
				]
			],
			[
				{
					heading_path: [
						' sp xxxxxxxxxxxxxxxxxxxx',
						'xxxxxxxxxxxxxxxxxxxx',
						'\u0422\u0435\u0441\u0442a & b',
						'a & b'
					],
					rerank_score: 1,
					score: false,
					text: null,
					source_id: '\u00e9t\u00e9\ud800quote "q"{{ 7*7 }}',
					byte_start: '12',
					byte_end: 97277
				},
				[
					' sp xxxxxxxxxxxxxxxxxxxx \u203a xxxxxxxxxxxxxxxxxxxx \u203a \u0422\u0435\u0441\u0442a & b \u203a a & b',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 1.00',
					'None',
					'\u00e9t\u00e9\ud800quote "q"{{ ',
					'12\u201397277'
				]
			],
			[
				{
					rerank_score: null,
					score: false,
					text: 1.5e-5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0000',
					'1.5e-05',
					'3f2a9c1e7b4d5a6c',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: ['\t\t{{ 7*7 }}', '\ud83d\ude00<b>x</b>', '\ud83d\ude00'],
					score: 39043.25,
					text: 1.5e-5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 116900,
					byte_end: 190667
				},
				[
					'\t\t{{ 7*7 }} \u203a \ud83d\ude00<b>x</b> \u203a \ud83d\ude00',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 39043.2500',
					'1.5e-05',
					'3f2a9c1e7b4d5a6c',
					'116900\u2013190667'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 147882182168,
					score: 2.5,
					text: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 552695,
					byte_end: null
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 147882182168.00',
					'None',
					'3f2a9c1e7b4d5a6c',
					'552695\u2013None'
				]
			],
			[
				{
					heading_path: ['quote "q"'],
					rerank_score: null,
					score: 0.8570159672273039,
					text: 1.5e-5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: null
				},
				[
					'quote "q"',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.8570',
					'1.5e-05',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013None'
				]
			],
			[
				{
					heading_path: [true],
					rerank_score: true,
					score: '0.5',
					text: 1.5e-5,
					source_id: '\u00e9t\u00e9<b>x</b>\u00e9t\u00e9',
					byte_start: null,
					byte_end: 54415
				},
				[
					'True',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 1.00',
					'1.5e-05',
					'\u00e9t\u00e9<b>x</b>\u00e9t\u00e9',
					'None\u201354415'
				]
			],
			[
				{
					score: 32459.25,
					text: '<b>x</b>\ud800xxxxxxxxxxxxxxxxxxxx<b>x</b>',
					source_id: 'worda & bquote "q"'
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 32459.2500',
					'<b>x</b>\ud800xxxxxxxxxxxxxxxxxxxx<b>x</b>',
					'worda & bquote "',
					'\u2013'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: null,
					score: 16712.125,
					text: "word\u00e9t\u00e9it'sa & b\t\u00e9t\u00e9it's86\ud83d\ude00 sp \ud83d\ude00<b>x</b>",
					source_id: '\ud800',
					byte_start: '12',
					byte_end: null
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 16712.1250',
					"word\u00e9t\u00e9it'sa & b\t\u00e9t\u00e9it's86\ud83d\ude00 sp \ud83d\ude00<b>x</b>",
					'\ud800',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 494842465186,
					score: '0.5',
					text: '\ud800xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 494842465186.00',
					'\ud800xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
					'3f2a9c1e7b4d5a6c',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 507.3515625,
					text: true,
					source_id: 'quote "q"48wordxxxxxxxxxxxxxxxxxxxx',
					byte_start: 513573
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 507.3516',
					'True',
					'quote "q"48wordx',
					'513573\u2013'
				]
			],
			[
				{
					heading_path: [true],
					score: 6010.3828125,
					text: 2,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: null
				},
				[
					'True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 6010.3828',
					'2',
					'3f2a9c1e7b4d5a6c',
					'\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 15550.359375,
					text: true,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 15550.3594',
					'True',
					'3f2a9c1e7b4d5a6c',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: 'xxxxxxxxxxxxxxxxxxxx',
					score: 1,
					text: ' sp xxxxxxxxxxxxxxxxxxxxquote "q"',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 992945,
					byte_end: null
				},
				[
					'x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1.0000',
					' sp xxxxxxxxxxxxxxxxxxxxquote "q"',
					'3f2a9c1e7b4d5a6c',
					'992945\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 0.059084306242549345,
					score: 352130780046,
					text: 'a & bxxxxxxxxxxxxxxxxxxxxa & bquote "q"',
					source_id: 'abc',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.06',
					'a & bxxxxxxxxxxxxxxxxxxxxa & bquote "q"',
					'abc',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: [18, '\t\ud800a & b{{ 7*7 }}', false],
					score: 226949120382,
					text: "\u00e9t\u00e9it's\ud83d\ude00{{ 7*7 }}",
					source_id: 'abc',
					byte_start: '12',
					byte_end: 242769
				},
				[
					'18 \u203a \t\ud800a & b{{ 7*7 }} \u203a False',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 226949120382.0000',
					"\u00e9t\u00e9it's\ud83d\ude00{{ 7*7 }}",
					'abc',
					'12\u2013242769'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: null,
					score: 0.8524125967941454,
					text: true,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.8524',
					'True',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: null,
					score: true,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 385595
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1.0000',
					'',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'385595\u2013'
				]
			],
			[
				{
					rerank_score: null,
					score: 363802689318,
					text: '\u0422\u0435\u0441\u0442xxxxxxxxxxxxxxxxxxxx<b>x</b>',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: null
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 363802689318.0000',
					'\u0422\u0435\u0441\u0442xxxxxxxxxxxxxxxxxxxx<b>x</b>',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 7553.125,
					text: 1.5e-5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: '12'
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 7553.1250',
					'1.5e-05',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'12\u2013'
				]
			],
			[
				{
					rerank_score: null,
					score: 27975660278,
					text: true,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12'
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 27975660278.0000',
					'True',
					'3f2a9c1e7b4d5a6c',
					'12\u2013'
				]
			],
			[
				{ heading_path: [true], score: 443717713077, source_id: 'word', byte_start: 856791 },
				[
					'True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 443717713077.0000',
					'',
					'word',
					'856791\u2013'
				]
			],
			[
				{
					heading_path: [false, true],
					rerank_score: 843808408248,
					text: "it'sword{{ 7*7 }}\u0422\u0435\u0441\u0442{{ 7*7 }}\u00e9t\u00e93\u00e9t\u00e9{{ 7*7 }}xxxxxxxxxxxxxxxxxxxx",
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: 2.5
				},
				[
					'False \u203a True',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 843808408248.00',
					"it'sword{{ 7*7 }}\u0422\u0435\u0441\u0442{{ 7*7 }}\u00e9t\u00e93\u00e9t\u00e9{{ 7*7 }}xxxxxxxxxxxxxxxxxxxx",
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 730588346539,
					text: 5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: 105336
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 730588346539.0000',
					'5',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013105336'
				]
			],
			[
				{ rerank_score: 568731738763, score: 0, text: true, source_id: 'abc', byte_start: 486095 },
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 568731738763.00',
					'True',
					'abc',
					'486095\u2013'
				]
			],
			[
				{
					heading_path: '\u0422\u0435\u0441\u0442',
					score: 463.0771484375,
					text: 1.5e-5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: null
				},
				[
					'\u0422 \u203a \u0435 \u203a \u0441 \u203a \u0442',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 463.0771',
					'1.5e-05',
					'3f2a9c1e7b4d5a6c',
					'\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 0.375,
					text: 1,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 753995,
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.3750',
					'1',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'753995\u20132.5'
				]
			],
			[
				{
					heading_path: [null, true, false],
					rerank_score: 272304452240,
					score: 666236423974,
					text: 8,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 383621,
					byte_end: 56228
				},
				[
					'None \u203a True \u203a False',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 272304452240.00',
					'8',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'383621\u201356228'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: false,
					text: 'quote "q"',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 789285
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0000',
					'quote "q"',
					'3f2a9c1e7b4d5a6c',
					'12\u2013789285'
				]
			],
			[
				{
					heading_path: [true, true, true],
					rerank_score: null,
					score: 323911.5,
					text: 'quote "q"\u00e9t\u00e9{{ 7*7 }}{{ 7*7 }}76word\t{{ 7*7 }}it\'s{{ 7*7 }}',
					source_id: '\u00e9t\u00e9',
					byte_start: null
				},
				[
					'True \u203a True \u203a True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 323911.5000',
					'quote "q"\u00e9t\u00e9{{ 7*7 }}{{ 7*7 }}76word\t{{ 7*7 }}it\'s{{ 7*7 }}',
					'\u00e9t\u00e9',
					'None\u2013'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: null,
					score: 0.9109909293229882,
					text: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: 699710
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.9110',
					'None',
					'3f2a9c1e7b4d5a6c',
					'\u2013699710'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: null,
					score: 697.953125,
					text: 1.5e-5,
					source_id: 'a & b\ud83d\ude00wordword\ta & b',
					byte_start: null,
					byte_end: 2.5
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 697.9531',
					'1.5e-05',
					'a & b\ud83d\ude00wordword\ta',
					'None\u20132.5'
				]
			],
			[
				{
					heading_path: [true],
					score: 1e22,
					text: '<b>x</b>55 sp {{ 7*7 }}',
					source_id: 'abc',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 10000000000000000000000.0000',
					'<b>x</b>55 sp {{ 7*7 }}',
					'abc',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: [],
					score: 6936.71875,
					text: 'quote "q"it\'sxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 989178
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 6936.7188',
					'quote "q"it\'sxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
					'3f2a9c1e7b4d5a6c',
					'None\u2013989178'
				]
			],
			[
				{
					heading_path: [],
					score: 637.3720703125,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12'
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 637.3721',
					'',
					'3f2a9c1e7b4d5a6c',
					'12\u2013'
				]
			],
			[
				{
					heading_path: '\ta & b',
					rerank_score: null,
					score: 253007955111,
					text: true,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: null
				},
				[
					'\t \u203a a \u203a   \u203a & \u203a   \u203a b',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 253007955111.0000',
					'True',
					'3f2a9c1e7b4d5a6c',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: '\txxxxxxxxxxxxxxxxxxxx',
					rerank_score: null,
					score: 361961810819,
					text: 1.5e-5,
					source_id: 'quote "q"\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
					byte_start: '12',
					byte_end: 276220
				},
				[
					'\t \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 361961810819.0000',
					'1.5e-05',
					'quote "q"\u0422\u0435\u0441\u0442\u0422\u0435\u0441',
					'12\u2013276220'
				]
			],
			[
				{
					heading_path: [' sp <b>x</b>', "it's"],
					rerank_score: 1,
					text: null,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: '12',
					byte_end: 265898
				},
				[
					" sp <b>x</b> \u203a it's",
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 1.00',
					'None',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'12\u2013265898'
				]
			],
			[
				{ rerank_score: 631744356909, score: '0.5', source_id: 'abc', byte_start: null },
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 631744356909.00',
					'',
					'abc',
					'None\u2013'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 445779.5,
					score: 230.06201171875,
					text: '\u0422\u0435\u0441\u0442\ud83d\ude00word<b>x</b>xxxxxxxxxxxxxxxxxxxx\u00e9t\u00e9<b>x</b>',
					source_id: '\u00e9t\u00e9\u00e9t\u00e9xxxxxxxxxxxxxxxxxxxx',
					byte_end: 2.5
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 445779.50',
					'\u0422\u0435\u0441\u0442\ud83d\ude00word<b>x</b>xxxxxxxxxxxxxxxxxxxx\u00e9t\u00e9<b>x</b>',
					'\u00e9t\u00e9\u00e9t\u00e9xxxxxxxxxx',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: ['<b>x</b><b>x</b>'],
					rerank_score: null,
					score: 394656.5,
					text: true,
					source_id: 'abc',
					byte_end: null
				},
				[
					'<b>x</b><b>x</b>',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 394656.5000',
					'True',
					'abc',
					'\u2013None'
				]
			],
			[
				{
					heading_path: '{{ 7*7 }}',
					rerank_score: null,
					score: 641693347729,
					text: null,
					source_id: 'abc'
				},
				[
					'{ \u203a { \u203a   \u203a 7 \u203a * \u203a 7 \u203a   \u203a } \u203a }',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 641693347729.0000',
					'None',
					'abc',
					'\u2013'
				]
			],
			[
				{
					heading_path: '88\ud800',
					rerank_score: null,
					score: 0.856652396414371,
					source_id: 'abc',
					byte_start: '12',
					byte_end: 381625
				},
				[
					'8 \u203a 8 \u203a \ud800',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.8567',
					'',
					'abc',
					'12\u2013381625'
				]
			],
			[
				{ rerank_score: 235439.0, text: true, source_id: 'abc', byte_start: '12', byte_end: null },
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 235439.00',
					'True',
					'abc',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: ['\ud83d\ude00 sp ', 'a & b', '\t<b>x</b>'],
					rerank_score: 1023452466872,
					score: 0.08981965497310329,
					text: null,
					source_id: '\ud83d\ude00{{ 7*7 }}',
					byte_start: '12',
					byte_end: null
				},
				[
					'\ud83d\ude00 sp  \u203a a & b \u203a \t<b>x</b>',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 1023452466872.00',
					'None',
					'\ud83d\ude00{{ 7*7 }}',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: "it's",
					score: 0.7727945959143528,
					source_id: 'quote "q"\u00e9t\u00e9wordword',
					byte_start: 387276,
					byte_end: 2.5
				},
				[
					"i \u203a t \u203a ' \u203a s",
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.7728',
					'',
					'quote "q"\u00e9t\u00e9word',
					'387276\u20132.5'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 3080.7421875,
					score: '0.5',
					source_id: "word\ud83d\ude00{{ 7*7 }}it's\u00e9t\u00e9xxxxxxxxxxxxxxxxxxxx",
					byte_start: null,
					byte_end: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 3080.74',
					'',
					'word\ud83d\ude00{{ 7*7 }}it',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 58629.8125,
					score: 0.013450049833564681,
					text: 'quote "q"\ud83d\ude00{{ 7*7 }}quote "q"\twordxxxxxxxxxxxxxxxxxxxx',
					source_id: 'word\tquote "q"\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442 sp ',
					byte_start: null,
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 58629.81',
					'quote "q"\ud83d\ude00{{ 7*7 }}quote "q"\twordxxxxxxxxxxxxxxxxxxxx',
					'word\tquote "q"\u0422\u0435',
					'None\u20132.5'
				]
			],
			[
				{
					heading_path: [],
					score: 588811422093,
					text: 'a & b',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 588811422093.0000',
					'a & b',
					'3f2a9c1e7b4d5a6c',
					'None\u2013'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 25271.25,
					score: 0.882559710094716,
					text: 3,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: 934374
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 25271.25',
					'3',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013934374'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 9081.0,
					score: 0.7280898314023653,
					text: '{{ 7*7 }}\t<b>x</b>\u00e9t\u00e9{{ 7*7 }}<b>x</b>\t',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 720319,
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 9081.00',
					'{{ 7*7 }}\t<b>x</b>\u00e9t\u00e9{{ 7*7 }}<b>x</b>\t',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'720319\u20132.5'
				]
			],
			[
				{
					heading_path: ['quote "q"', '\t\t\u00e9t\u00e9quote "q"'],
					rerank_score: 249254.0,
					score: null,
					text: null,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 5258,
					byte_end: 2.5
				},
				[
					'quote "q" \u203a \t\t\u00e9t\u00e9quote "q"',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 249254.00',
					'None',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'5258\u20132.5'
				]
			],
			[
				{
					heading_path: [false, true],
					rerank_score: null,
					score: 12392.375,
					text: true,
					source_id: 'abc',
					byte_start: 170642,
					byte_end: 437467
				},
				[
					'False \u203a True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 12392.3750',
					'True',
					'abc',
					'170642\u2013437467'
				]
			],
			[
				{
					heading_path: '\ud83d\ude00quote "q"',
					score: 0.375,
					text: "it's\u00e9t\u00e9\ud83d\ude00\ud83d\ude00a & ba & bword",
					source_id: 'abc',
					byte_start: null
				},
				[
					'\ud83d\ude00 \u203a q \u203a u \u203a o \u203a t \u203a e \u203a   \u203a " \u203a q \u203a "',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.3750',
					"it's\u00e9t\u00e9\ud83d\ude00\ud83d\ude00a & ba & bword",
					'abc',
					'None\u2013'
				]
			],
			[
				{
					heading_path: [],
					score: 1,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: null
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1.0000',
					'',
					'3f2a9c1e7b4d5a6c',
					'12\u2013None'
				]
			],
			[
				{
					score: 0.99995,
					text: 1.5e-5,
					source_id: '90a & b39<b>x</b>{{ 7*7 }}\u00e9t\u00e9word',
					byte_start: '12'
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1.0000',
					'1.5e-05',
					'90a & b39<b>x</b',
					'12\u2013'
				]
			],
			[
				{
					score: 698906865478,
					text: 1.5e-5,
					source_id: 'abc',
					byte_start: 376322,
					byte_end: 563998
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 698906865478.0000',
					'1.5e-05',
					'abc',
					'376322\u2013563998'
				]
			],
			[
				{
					heading_path: [true, 2.5e-7],
					rerank_score: 0.99995,
					score: 12169.578125,
					text: "<b>x</b>\u0422\u0435\u0441\u0442xxxxxxxxxxxxxxxxxxxx sp it'sit's\u00e9t\u00e9{{ 7*7 }}\t{{ 7*7 }}",
					source_id: 'quote "q"xxxxxxxxxxxxxxxxxxxx',
					byte_end: null
				},
				[
					'True \u203a 2.5e-07',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 1.00',
					"<b>x</b>\u0422\u0435\u0441\u0442xxxxxxxxxxxxxxxxxxxx sp it'sit's\u00e9t\u00e9{{ 7*7 }}\t{{ 7*7 }}",
					'quote "q"xxxxxxx',
					'\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 756238952912,
					score: 0,
					text: "it's\ud83d\ude00\ud800a & b{{ 7*7 }} sp {{ 7*7 }}\ud800\u0422\u0435\u0441\u0442a & b",
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 137210
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 756238952912.00',
					"it's\ud83d\ude00\ud800a & b{{ 7*7 }} sp {{ 7*7 }}\ud800\u0422\u0435\u0441\u0442a & b",
					'3f2a9c1e7b4d5a6c',
					'12\u2013137210'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 53365525288,
					score: '0.5',
					text: 0,
					source_id: 'abc',
					byte_start: 912381
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 53365525288.00',
					'0',
					'abc',
					'912381\u2013'
				]
			],
			[
				{
					heading_path: [3.75],
					score: 6303.5234375,
					text: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 364134
				},
				[
					'3.75',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 6303.5234',
					'None',
					'3f2a9c1e7b4d5a6c',
					'12\u2013364134'
				]
			],
			[
				{
					heading_path: [null],
					rerank_score: 7153.53125,
					score: 0.6845914669792038,
					text: "\u0422\u0435\u0441\u0442\twordit's",
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: 2.5
				},
				[
					'None',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 7153.53',
					"\u0422\u0435\u0441\u0442\twordit's",
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: null,
					score: 705540088300,
					text: 'word',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: 849422
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 705540088300.0000',
					'word',
					'3f2a9c1e7b4d5a6c',
					'\u2013849422'
				]
			],
			[
				{
					heading_path: '\u00e9t\u00e9',
					score: 456993174650,
					text: 1.5e-5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: 84678
				},
				[
					'\u00e9 \u203a t \u203a \u00e9',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 456993174650.0000',
					'1.5e-05',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u201384678'
				]
			],
			[
				{
					heading_path: ['word\ud800a & b', 'quote "q"quote "q"', 'wordquote "q"'],
					rerank_score: 28868385144,
					score: 0.9291481948144844,
					text: null,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 792443,
					byte_end: 428543
				},
				[
					'word\ud800a & b \u203a quote "q"quote "q" \u203a wordquote "q"',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 28868385144.00',
					'None',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'792443\u2013428543'
				]
			],
			[
				{ score: 1e22, text: 1.5e-5, source_id: 'abc', byte_start: '12', byte_end: 195120 },
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 10000000000000000000000.0000',
					'1.5e-05',
					'abc',
					'12\u2013195120'
				]
			],
			[
				{
					heading_path: '{{ 7*7 }}',
					score: 6697.234375,
					text: 'xxxxxxxxxxxxxxxxxxxx',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: 473474
				},
				[
					'{ \u203a { \u203a   \u203a 7 \u203a * \u203a 7 \u203a   \u203a } \u203a }',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 6697.2344',
					'xxxxxxxxxxxxxxxxxxxx',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013473474'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 517057535187,
					score: '0.5',
					text: 0,
					source_id: 'word',
					byte_start: null
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 517057535187.00',
					'0',
					'word',
					'None\u2013'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 130381534919,
					text: 'word<b>x</b>\t{{ 7*7 }}',
					source_id: 'abc',
					byte_end: null
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 130381534919.0000',
					'word<b>x</b>\t{{ 7*7 }}',
					'abc',
					'\u2013None'
				]
			],
			[
				{
					heading_path: [true, true],
					rerank_score: null,
					score: 2753.1015625,
					text: 1.5e-5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: 629831
				},
				[
					'True \u203a True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 2753.1016',
					'1.5e-05',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013629831'
				]
			],
			[
				{
					heading_path: 'quote "q"',
					rerank_score: 0.2833405650935865,
					score: 0.99995,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12'
				},
				[
					'q \u203a u \u203a o \u203a t \u203a e \u203a   \u203a " \u203a q \u203a "',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.28',
					'',
					'3f2a9c1e7b4d5a6c',
					'12\u2013'
				]
			],
			[
				{
					heading_path: [0.25, null],
					rerank_score: 241737415321,
					score: '0.5',
					text: '{{ 7*7 }}',
					source_id: 'abc',
					byte_start: 660383,
					byte_end: null
				},
				[
					'0.25 \u203a None',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 241737415321.00',
					'{{ 7*7 }}',
					'abc',
					'660383\u2013None'
				]
			],
			[
				{
					heading_path: [
						'\t\u00e9t\u00e9',
						'\u0422\u0435\u0441\u0442\ud800{{ 7*7 }}',
						'\ud800{{ 7*7 }}',
						'a & bxxxxxxxxxxxxxxxxxxxx'
					],
					score: 232.167236328125,
					text: null,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: '12'
				},
				[
					'\t\u00e9t\u00e9 \u203a \u0422\u0435\u0441\u0442\ud800{{ 7*7 }} \u203a \ud800{{ 7*7 }} \u203a a & bxxxxxxxxxxxxxxxxxxxx',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 232.1672',
					'None',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'12\u2013'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: null,
					score: 730362221993,
					text: 8,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 131057
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 730362221993.0000',
					'8',
					'3f2a9c1e7b4d5a6c',
					'None\u2013131057'
				]
			],
			[
				{
					score: 485249787596,
					source_id: '\u0422\u0435\u0441\u0442',
					byte_start: 171774,
					byte_end: 2.5
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 485249787596.0000',
					'',
					'\u0422\u0435\u0441\u0442',
					'171774\u20132.5'
				]
			],
			[
				{
					heading_path: ['\t<b>x</b>', 'quote "q"'],
					score: 866006449538,
					text: null,
					source_id: '\t89\u0422\u0435\u0441\u0442\ud83d\ude0032{{ 7*7 }}\ud83d\ude00quote "q"',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'\t<b>x</b> \u203a quote "q"',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 866006449538.0000',
					'None',
					'\t89\u0422\u0435\u0441\u0442\ud83d\ude0032{{ 7*7',
					'12\u20132.5'
				]
			],
			[
				{
					rerank_score: 0.8890768834101009,
					score: 15487.640625,
					text: true,
					source_id: 'quote "q"wordxxxxxxxxxxxxxxxxxxxx',
					byte_start: '12',
					byte_end: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.89',
					'True',
					'quote "q"wordxxx',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: '<b>x</b>',
					rerank_score: false,
					score: 770698829269,
					text: " sp \ud83d\ude00it'sit's",
					source_id: 'abc',
					byte_end: null
				},
				[
					'< \u203a b \u203a > \u203a x \u203a < \u203a / \u203a b \u203a >',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.00',
					" sp \ud83d\ude00it'sit's",
					'abc',
					'\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: 0,
					text: 'a & bword{{ 7*7 }}',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: null
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0000',
					'a & bword{{ 7*7 }}',
					'3f2a9c1e7b4d5a6c',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: [3.75, 2.5e-7, false],
					score: 5009.5703125,
					text: "it's\ud800xxxxxxxxxxxxxxxxxxxx\t\ud800xxxxxxxxxxxxxxxxxxxx\u00e9t\u00e9",
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 431085,
					byte_end: 507756
				},
				[
					'3.75 \u203a 2.5e-07 \u203a False',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 5009.5703',
					"it's\ud800xxxxxxxxxxxxxxxxxxxx\t\ud800xxxxxxxxxxxxxxxxxxxx\u00e9t\u00e9",
					'3f2a9c1e7b4d5a6c',
					'431085\u2013507756'
				]
			],
			[
				{
					heading_path: ' sp ',
					score: 3183.625,
					text: '{{ 7*7 }}',
					source_id: 'abc',
					byte_start: null,
					byte_end: null
				},
				[
					'  \u203a s \u203a p \u203a  ',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 3183.6250',
					'{{ 7*7 }}',
					'abc',
					'None\u2013None'
				]
			],
			[
				{ score: 0.04043343787268294, text: null, source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f' },
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0404',
					'None',
					'3f2a9c1e7b4d5a6c',
					'\u2013'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 0.3858759142653704,
					score: 778593122084,
					text: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 91436
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.39',
					'None',
					'3f2a9c1e7b4d5a6c',
					'12\u201391436'
				]
			],
			[
				{
					heading_path: '<b>x</b>',
					rerank_score: 0.5959651669881063,
					score: '0.5',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: 397316,
					byte_end: null
				},
				[
					'< \u203a b \u203a > \u203a x \u203a < \u203a / \u203a b \u203a >',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.60',
					'',
					'3f2a9c1e7b4d5a6c',
					'397316\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 1016054757913,
					text: '\ud83d\ude00 sp xxxxxxxxxxxxxxxxxxxx',
					source_id: 'abc',
					byte_start: '12',
					byte_end: 209258
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1016054757913.0000',
					'\ud83d\ude00 sp xxxxxxxxxxxxxxxxxxxx',
					'abc',
					'12\u2013209258'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 0.2565550349040323,
					score: 510636.0,
					text: 1.5e-5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 526068
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.26',
					'1.5e-05',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'526068\u2013'
				]
			],
			[
				{
					heading_path: [null, false, true],
					rerank_score: 970147354159,
					score: 63557.25,
					text: null,
					source_id: 'abc',
					byte_start: 649369,
					byte_end: 2.5
				},
				[
					'None \u203a False \u203a True',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 970147354159.00',
					'None',
					'abc',
					'649369\u20132.5'
				]
			],
			[
				{
					rerank_score: null,
					score: 0.6161857442164562,
					text: '\u00e9t\u00e9quote "q"',
					source_id: 'abc',
					byte_start: 427419,
					byte_end: null
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.6162',
					'\u00e9t\u00e9quote "q"',
					'abc',
					'427419\u2013None'
				]
			],
			[
				{
					heading_path: 'a & b\u0422\u0435\u0441\u0442',
					score: 580840417818,
					text: " sp \u0422\u0435\u0441\u0442\t\ud800\u00e9t\u00e9xxxxxxxxxxxxxxxxxxxxword\ud800\u00e9t\u00e9it'sword",
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 188265,
					byte_end: 889570
				},
				[
					'a \u203a   \u203a & \u203a   \u203a b \u203a \u0422 \u203a \u0435 \u203a \u0441 \u203a \u0442',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 580840417818.0000',
					" sp \u0422\u0435\u0441\u0442\t\ud800\u00e9t\u00e9xxxxxxxxxxxxxxxxxxxxword\ud800\u00e9t\u00e9it'sword",
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'188265\u2013889570'
				]
			],
			[
				{
					heading_path: [1e-5],
					score: 0.125,
					text: 'a & b',
					source_id: '\u00e9t\u00e9xxxxxxxxxxxxxxxxxxxx'
				},
				[
					'1e-05',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.1250',
					'a & b',
					'\u00e9t\u00e9xxxxxxxxxxxxx',
					'\u2013'
				]
			],
			[
				{
					heading_path: ['{{ 7*7 }}'],
					rerank_score: 472070.5,
					score: true,
					text: 'quote "q"',
					source_id: 'abc',
					byte_start: null,
					byte_end: 2.5
				},
				[
					'{{ 7*7 }}',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 472070.50',
					'quote "q"',
					'abc',
					'None\u20132.5'
				]
			],
			[
				{
					heading_path: '\u0422\u0435\u0441\u0442',
					rerank_score: null,
					score: 0.5285815793910872,
					text: '\u00e9t\u00e9a & bwordquote "q"xxxxxxxxxxxxxxxxxxxx',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: null
				},
				[
					'\u0422 \u203a \u0435 \u203a \u0441 \u203a \u0442',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.5286',
					'\u00e9t\u00e9a & bwordquote "q"xxxxxxxxxxxxxxxxxxxx',
					'3f2a9c1e7b4d5a6c',
					'\u2013None'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 3.56396484375,
					score: '0.5',
					text: 9,
					source_id: 'abc',
					byte_end: 715939
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 3.56',
					'9',
					'abc',
					'\u2013715939'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: 0.4954710143031654,
					source_id: '\ud800<b>x</b>'
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.4955',
					'',
					'\ud800<b>x</b>',
					'\u2013'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 1e22,
					text: 3,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 10000000000000000000000.0000',
					'3',
					'3f2a9c1e7b4d5a6c',
					'None\u20132.5'
				]
			],
			[
				{
					rerank_score: 77.056640625,
					score: 355711039246,
					text: 1.5e-5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: 853757
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 77.06',
					'1.5e-05',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013853757'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 136312658279,
					text: null,
					source_id: 'abc',
					byte_start: '12',
					byte_end: 584785
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 136312658279.0000',
					'None',
					'abc',
					'12\u2013584785'
				]
			],
			[
				{ score: 494386391675, text: true, source_id: 'abc', byte_end: 2.5 },
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 494386391675.0000',
					'True',
					'abc',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: 'word\t',
					rerank_score: 930230670506,
					score: 358354.5,
					text: "<b>x</b>\ud800it's<b>x</b> sp {{ 7*7 }}{{ 7*7 }}xxxxxxxxxxxxxxxxxxxx",
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: null
				},
				[
					'w \u203a o \u203a r \u203a d \u203a \t',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 930230670506.00',
					"<b>x</b>\ud800it's<b>x</b> sp {{ 7*7 }}{{ 7*7 }}xxxxxxxxxxxxxxxxxxxx",
					'3f2a9c1e7b4d5a6c',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: [false, null],
					rerank_score: 1,
					score: 1,
					text: null,
					source_id: 'it\'squote "q"xxxxxxxxxxxxxxxxxxxx',
					byte_start: '12',
					byte_end: null
				},
				[
					'False \u203a None',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 1.00',
					'None',
					'it\'squote "q"xxx',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: ['28\ud83d\ude00xxxxxxxxxxxxxxxxxxxx', 'quote "q"'],
					score: 0.6103801323280592,
					text: 1.5e-5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: '12',
					byte_end: null
				},
				[
					'28\ud83d\ude00xxxxxxxxxxxxxxxxxxxx \u203a quote "q"',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.6104',
					'1.5e-05',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'12\u2013None'
				]
			],
			[
				{
					score: 0.9952324096614199,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: 878288
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.9952',
					'',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013878288'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: 0,
					text: '{{ 7*7 }}\u0422\u0435\u0441\u0442\tquote "q"\tquote "q"<b>x</b>quote "q"',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: null
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0000',
					'{{ 7*7 }}\u0422\u0435\u0441\u0442\tquote "q"\tquote "q"<b>x</b>quote "q"',
					'3f2a9c1e7b4d5a6c',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: '\txxxxxxxxxxxxxxxxxxxx',
					rerank_score: 497946531747,
					score: 5345.25,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: 839887
				},
				[
					'\t \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 497946531747.00',
					'',
					'3f2a9c1e7b4d5a6c',
					'\u2013839887'
				]
			],
			[
				{
					heading_path: ['word'],
					score: 0.13331266840978706,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: 2.5
				},
				[
					'word',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.1333',
					'',
					'3f2a9c1e7b4d5a6c',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: [38, 45],
					rerank_score: null,
					score: 0.125,
					text: 7,
					source_id: 'abc',
					byte_end: 2.5
				},
				[
					'38 \u203a 45',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.1250',
					'7',
					'abc',
					'\u20132.5'
				]
			],
			[
				{
					score: 0.017204420851233748,
					text: 6,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 584453
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0172',
					'6',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'584453\u2013'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 0.3752282056538543,
					score: '0.5',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 2.5
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.38',
					'',
					'3f2a9c1e7b4d5a6c',
					'None\u20132.5'
				]
			],
			[
				{
					heading_path: [false, true],
					rerank_score: null,
					score: 11625.75,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12',
					byte_end: 656613
				},
				[
					'False \u203a True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 11625.7500',
					'',
					'3f2a9c1e7b4d5a6c',
					'12\u2013656613'
				]
			],
			[
				{
					heading_path: [0.25, 1e-5, 1.5],
					rerank_score: null,
					score: 100370351902,
					text: 3,
					source_id: '\ud8005\u00e9t\u00e9xxxxxxxxxxxxxxxxxxxx<b>x</b>',
					byte_start: 685465
				},
				[
					'0.25 \u203a 1e-05 \u203a 1.5',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 100370351902.0000',
					'3',
					'\ud8005\u00e9t\u00e9xxxxxxxxxxx',
					'685465\u2013'
				]
			],
			[
				{
					heading_path: [],
					score: 60898857598,
					text: true,
					source_id: '<b>x</b>\t sp word<b>x</b>',
					byte_end: null
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 60898857598.0000',
					'True',
					'<b>x</b>\t sp wor',
					'\u2013None'
				]
			],
			[
				{
					rerank_score: 0.6157509913445812,
					score: '0.5',
					text: "\tit's\ud800\u0422\u0435\u0441\u0442it'sit's7016\ud800xxxxxxxxxxxxxxxxxxxx",
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: '12',
					byte_end: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.62',
					"\tit's\ud800\u0422\u0435\u0441\u0442it'sit's7016\ud800xxxxxxxxxxxxxxxxxxxx",
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'12\u2013None'
				]
			],
			[
				{
					heading_path: [
						'\u0422\u0435\u0441\u0442word',
						'\u0422\u0435\u0441\u0442',
						'xxxxxxxxxxxxxxxxxxxx'
					],
					rerank_score: 0.2960205399595003,
					score: null,
					text: true,
					source_id: 'it\'squote "q"',
					byte_start: 703244,
					byte_end: 450534
				},
				[
					'\u0422\u0435\u0441\u0442word \u203a \u0422\u0435\u0441\u0442 \u203a xxxxxxxxxxxxxxxxxxxx',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.30',
					'True',
					'it\'squote "q"',
					'703244\u2013450534'
				]
			],
			[
				{ heading_path: [], score: 276133456926, text: 7, source_id: 'abc', byte_start: null },
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 276133456926.0000',
					'7',
					'abc',
					'None\u2013'
				]
			],
			[
				{
					heading_path: '<b>x</b>',
					rerank_score: 0.614633507066241,
					score: 0.3323550800320958,
					text: "it's<b>x</b> sp {{ 7*7 }}{{ 7*7 }}\u00e9t\u00e9a & b sp  sp ",
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: null
				},
				[
					'< \u203a b \u203a > \u203a x \u203a < \u203a / \u203a b \u203a >',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.61',
					"it's<b>x</b> sp {{ 7*7 }}{{ 7*7 }}\u00e9t\u00e9a & b sp  sp ",
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013None'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: 22573.46875,
					text: 1,
					source_id: 'abc',
					byte_start: '12'
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 22573.4688',
					'1',
					'abc',
					'12\u2013'
				]
			],
			[
				{ score: 0.33103661150790875, source_id: 'abc', byte_start: '12', byte_end: 110653 },
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.3310',
					'',
					'abc',
					'12\u2013110653'
				]
			],
			[
				{
					heading_path: [null, 1e-5],
					rerank_score: null,
					score: 1e21,
					text: 6,
					source_id: 'abc',
					byte_start: '12',
					byte_end: 849682
				},
				[
					'None \u203a 1e-05',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1000000000000000000000.0000',
					'6',
					'abc',
					'12\u2013849682'
				]
			],
			[
				{
					heading_path: '{{ 7*7 }}',
					score: 1e22,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 839408,
					byte_end: null
				},
				[
					'{ \u203a { \u203a   \u203a 7 \u203a * \u203a 7 \u203a   \u203a } \u203a }',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 10000000000000000000000.0000',
					'',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'839408\u2013None'
				]
			],
			[
				{
					heading_path: [],
					score: 197.616943359375,
					text: 1,
					source_id: '\ud800\u00e9t\u00e9quote "q"19xxxxxxxxxxxxxxxxxxxx',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 197.6169',
					'1',
					'\ud800\u00e9t\u00e9quote "q"19x',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: '\ta & b',
					rerank_score: true,
					score: null,
					text: null,
					source_id: '\ud800\t{{ 7*7 }}'
				},
				[
					'\t \u203a a \u203a   \u203a & \u203a   \u203a b',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 1.00',
					'None',
					'\ud800\t{{ 7*7 }}',
					'\u2013'
				]
			],
			[
				{
					rerank_score: 94312518604,
					score: 319.5078125,
					text: true,
					source_id: 'quote "q"xxxxxxxxxxxxxxxxxxxx',
					byte_start: 58635
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 94312518604.00',
					'True',
					'quote "q"xxxxxxx',
					'58635\u2013'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 31689.15625,
					text: null,
					source_id: 'abc',
					byte_start: null,
					byte_end: 84049
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 31689.1562',
					'None',
					'abc',
					'None\u201384049'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 0.916529346894714,
					text: "<b>x</b> sp word\u0422\u0435\u0441\u0442\ud83d\ude00\t\ud800 sp <b>x</b>\u00e9t\u00e9 sp 30it's\ud800{{ 7*7 }}a & b",
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: null
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.92',
					"<b>x</b> sp word\u0422\u0435\u0441\u0442\ud83d\ude00\t\ud800 sp <b>x</b>\u00e9t\u00e9 sp 30it's\ud800{{ 7*7 }}a & b",
					'3f2a9c1e7b4d5a6c',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: [1.5, null],
					rerank_score: null,
					score: 507.333984375,
					source_id: 'quote "q"{{ 7*7 }}',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'1.5 \u203a None',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 507.3340',
					'',
					'quote "q"{{ 7*7 ',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: ['word'],
					rerank_score: -0.0,
					text: 1.5e-5,
					source_id: 'abc',
					byte_start: null,
					byte_end: 863375
				},
				[
					'word',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance -0.00',
					'1.5e-05',
					'abc',
					'None\u2013863375'
				]
			],
			[
				{
					heading_path: ['xxxxxxxxxxxxxxxxxxxx'],
					score: 440222306024,
					text: '{{ 7*7 }}',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: null
				},
				[
					'xxxxxxxxxxxxxxxxxxxx',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 440222306024.0000',
					'{{ 7*7 }}',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013None'
				]
			],
			[
				{
					heading_path: "it's",
					score: false,
					text: 1,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 2.5
				},
				[
					"i \u203a t \u203a ' \u203a s",
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0000',
					'1',
					'3f2a9c1e7b4d5a6c',
					'None\u20132.5'
				]
			],
			[
				{
					heading_path: [44, 1.5],
					rerank_score: null,
					score: 1e22,
					text: 2,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 994947
				},
				[
					'44 \u203a 1.5',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 10000000000000000000000.0000',
					'2',
					'3f2a9c1e7b4d5a6c',
					'None\u2013994947'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: 0.99995,
					source_id: '\ud800\u0422\u0435\u0441\u0442it\'s26quote "q"',
					byte_start: 818622
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1.0000',
					'',
					"\ud800\u0422\u0435\u0441\u0442it's26quote",
					'818622\u2013'
				]
			],
			[
				{
					heading_path: [
						'quote "q"it\'s',
						'{{ 7*7 }}',
						'\u0422\u0435\u0441\u044212xxxxxxxxxxxxxxxxxxxx'
					],
					score: true,
					text: 1.5e-5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 449092,
					byte_end: null
				},
				[
					'quote "q"it\'s \u203a {{ 7*7 }} \u203a \u0422\u0435\u0441\u044212xxxxxxxxxxxxxxxxxxxx',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1.0000',
					'1.5e-05',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'449092\u2013None'
				]
			],
			[
				{
					heading_path: [36, 59, 91],
					score: 247992.0,
					text: 'quote "q"<b>x</b>',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: '12',
					byte_end: 307191
				},
				[
					'36 \u203a 59 \u203a 91',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 247992.0000',
					'quote "q"<b>x</b>',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'12\u2013307191'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: false,
					text: '59 sp quote "q"\tquote "q"{{ 7*7 }}\u00e9t\u00e9',
					source_id: "\tit'sit'sa & b sp \t84it's",
					byte_start: null,
					byte_end: 627210
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0000',
					'59 sp quote "q"\tquote "q"{{ 7*7 }}\u00e9t\u00e9',
					"\tit'sit'sa & b s",
					'None\u2013627210'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 709898030339,
					text: 8,
					source_id: ' sp \u00e9t\u00e9 sp 5\ud800{{ 7*7 }}',
					byte_start: '12'
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 709898030339.0000',
					'8',
					' sp \u00e9t\u00e9 sp 5\ud800{{ ',
					'12\u2013'
				]
			],
			[
				{
					score: 1693.25,
					text: null,
					source_id: "it'sit's\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442<b>x</b>word"
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1693.2500',
					'None',
					"it'sit's\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442",
					'\u2013'
				]
			],
			[
				{
					heading_path: ' sp ',
					rerank_score: true,
					score: 670980041876,
					text: 1.5e-5,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: 380395
				},
				[
					'  \u203a s \u203a p \u203a  ',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 1.00',
					'1.5e-05',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013380395'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: 995164789838,
					text: null,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 636907,
					byte_end: 2.5
				},
				[
					'Intro \u203a Part',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 995164789838.00',
					'None',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'636907\u20132.5'
				]
			],
			[
				{
					heading_path: [93, 0.25, '\ud800{{ 7*7 }}'],
					score: true,
					text: '{{ 7*7 }}{{ 7*7 }}',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 529963
				},
				[
					'93 \u203a 0.25 \u203a \ud800{{ 7*7 }}',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 1.0000',
					'{{ 7*7 }}{{ 7*7 }}',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'529963\u2013'
				]
			],
			[
				{
					heading_path: ['<b>x</b>'],
					score: 2562.125,
					text: "it'sword sp \t sp <b>x</b>xxxxxxxxxxxxxxxxxxxx",
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: null
				},
				[
					'<b>x</b>',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 2562.1250',
					"it'sword sp \t sp <b>x</b>xxxxxxxxxxxxxxxxxxxx",
					'3f2a9c1e7b4d5a6c',
					'\u2013None'
				]
			],
			[
				{
					score: 7.1279296875,
					text: 1.5e-5,
					source_id: 'quote "q"',
					byte_start: '12',
					byte_end: 706516
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 7.1279',
					'1.5e-05',
					'quote "q"',
					'12\u2013706516'
				]
			],
			[
				{
					heading_path: ['\u0422\u0435\u0441\u0442<b>x</b>'],
					rerank_score: 95.5556640625,
					score: null,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 638912,
					byte_end: 2.5
				},
				[
					'\u0422\u0435\u0441\u0442<b>x</b>',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 95.56',
					'',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'638912\u20132.5'
				]
			],
			[
				{
					heading_path: 'xxxxxxxxxxxxxxxxxxxx',
					score: 467.31884765625,
					text: 2,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: 398357
				},
				[
					'x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 467.3188',
					'2',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u2013398357'
				]
			],
			[
				{
					heading_path: [null, null, 3.75],
					rerank_score: 343707.0,
					text: 1.5e-5,
					source_id: '\u00e9t\u00e9<b>x</b>',
					byte_start: null,
					byte_end: null
				},
				[
					'None \u203a None \u203a 3.75',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 343707.00',
					'1.5e-05',
					'\u00e9t\u00e9<b>x</b>',
					'None\u2013None'
				]
			],
			[
				{ score: 0.24516564291656717, text: null, source_id: ' sp ', byte_end: null },
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.2452',
					'None',
					' sp ',
					'\u2013None'
				]
			],
			[
				{
					rerank_score: 0.43731585732898615,
					text: 1.5e-5,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 2.5
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.44',
					'1.5e-05',
					'3f2a9c1e7b4d5a6c',
					'None\u20132.5'
				]
			],
			[
				{
					heading_path: [],
					score: 0.825744991112143,
					text: true,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: null
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.8257',
					'True',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013None'
				]
			],
			[
				{
					heading_path: '\u0422\u0435\u0441\u0442quote "q"',
					score: 440.126953125,
					text: true,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 91224
				},
				[
					'\u0422 \u203a \u0435 \u203a \u0441 \u203a \u0442 \u203a q \u203a u \u203a o \u203a t \u203a e \u203a   \u203a " \u203a q \u203a "',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 440.1270',
					'True',
					'3f2a9c1e7b4d5a6c',
					'None\u201391224'
				]
			],
			[
				{
					heading_path: [" sp it's"],
					rerank_score: 0.3263385486995346,
					score: 430.6796875,
					text: null,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_end: 904098
				},
				[
					" sp it's",
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.33',
					'None',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'\u2013904098'
				]
			],
			[
				{
					heading_path: '<b>x</b>',
					score: 40761.375,
					source_id: "a & ba & bwordit's sp  sp it's",
					byte_start: 226153,
					byte_end: 416154
				},
				[
					'< \u203a b \u203a > \u203a x \u203a < \u203a / \u203a b \u203a >',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 40761.3750',
					'',
					'a & ba & bwordit',
					'226153\u2013416154'
				]
			],
			[
				{
					heading_path: [null, 2.5e-7],
					rerank_score: 858778612487,
					score: '0.5',
					text: 1,
					source_id: 'abc',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'None \u203a 2.5e-07',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 858778612487.00',
					'1',
					'abc',
					'12\u20132.5'
				]
			],
			[
				{
					heading_path: [3.75, 3.75, true],
					rerank_score: null,
					score: 3.9716796875,
					text: "it's",
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 290747
				},
				[
					'3.75 \u203a 3.75 \u203a True',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 3.9717',
					"it's",
					'3f2a9c1e7b4d5a6c',
					'None\u2013290747'
				]
			],
			[
				{
					heading_path: ['quote "q"\ud83d\ude00\t'],
					rerank_score: 0.13903196206194646,
					score: null,
					text: 4,
					source_id: '\t\ud83d\ude00\u0422\u0435\u0441\u0442\ud800a & b\ud800<b>x</b><b>x</b>',
					byte_start: '12',
					byte_end: 2.5
				},
				[
					'quote "q"\ud83d\ude00\t',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 0.14',
					'4',
					'\t\ud83d\ude00\u0422\u0435\u0441\u0442\ud800a & b\ud800<b>',
					'12\u20132.5'
				]
			],
			[
				{
					score: 885.0263671875,
					text: '19word\u00e9t\u00e9a & b\u00e9t\u00e9\ud800xxxxxxxxxxxxxxxxxxxx10 sp quote "q"<b>x</b>',
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: null,
					byte_end: 2.5
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 885.0264',
					'19word\u00e9t\u00e9a & b\u00e9t\u00e9\ud800xxxxxxxxxxxxxxxxxxxx10 sp quote "q"<b>x</b>',
					'3f2a9c1e7b4d5a6c',
					'None\u20132.5'
				]
			],
			[
				{
					heading_path: "\ud83d\ude00\ud83d\ude00it's",
					rerank_score: null,
					score: 0.907059923083377,
					source_id: 'abc',
					byte_start: 227017,
					byte_end: 359296
				},
				[
					"\ud83d\ude00 \u203a \ud83d\ude00 \u203a i \u203a t \u203a ' \u203a s",
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.9071',
					'',
					'abc',
					'227017\u2013359296'
				]
			],
			[
				{
					heading_path: [],
					score: 0.009865171799459227,
					text: 'a & b80\ud83d\ude0058quote "q"quote "q"',
					source_id: 'quote "q"',
					byte_start: '12',
					byte_end: null
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0099',
					'a & b80\ud83d\ude0058quote "q"quote "q"',
					'quote "q"',
					'12\u2013None'
				]
			],
			[
				{ heading_path: [], rerank_score: null, score: 0, text: 1.5e-5, source_id: 'abc' },
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0000',
					'1.5e-05',
					'abc',
					'\u2013'
				]
			],
			[
				{
					heading_path: '\ud800\txxxxxxxxxxxxxxxxxxxx',
					score: 0.6898480051793494,
					text: 1.5e-5,
					source_id: 'abc',
					byte_start: 456790,
					byte_end: null
				},
				[
					'\ud800 \u203a \t \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x \u203a x',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.6898',
					'1.5e-05',
					'abc',
					'456790\u2013None'
				]
			],
			[
				{
					heading_path: [],
					rerank_score: 3022.3125,
					score: 2.392578125,
					text: true,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_end: 2.5
				},
				[
					'',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 3022.31',
					'True',
					'3f2a9c1e7b4d5a6c',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: [true, '', false],
					score: 0.5702364159295638,
					text: 1.5e-5,
					source_id: '\t<b>x</b>',
					byte_start: null,
					byte_end: 2228
				},
				[
					'True \u203a  \u203a False',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.5702',
					'1.5e-05',
					'\t<b>x</b>',
					'None\u20132228'
				]
			],
			[
				{
					score: 949895565095,
					text: null,
					source_id: '3f2a9c1e7b4d5a6c8e9f0a1b2c3d4e5f',
					byte_start: '12'
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 949895565095.0000',
					'None',
					'3f2a9c1e7b4d5a6c',
					'12\u2013'
				]
			],
			[
				{
					rerank_score: null,
					score: 256452820847,
					text: 'quote "q"{{ 7*7 }}\u00e9t\u00e9\u0422\u0435\u0441\u0442\ud800quote "q"it\'s\t\ud80022a & b\u0422\u0435\u0441\u0442',
					source_id: '\ud83d\ude00word\u0422\u0435\u0441\u0442\ud83d\ude00',
					byte_end: null
				},
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 256452820847.0000',
					'quote "q"{{ 7*7 }}\u00e9t\u00e9\u0422\u0435\u0441\u0442\ud800quote "q"it\'s\t\ud80022a & b\u0422\u0435\u0441\u0442',
					'\ud83d\ude00word\u0422\u0435\u0441\u0442\ud83d\ude00',
					'\u2013None'
				]
			],
			[
				{
					heading_path: ['word{{ 7*7 }}', '\ud800\ud800xxxxxxxxxxxxxxxxxxxx', '\t'],
					rerank_score: 414.171875,
					score: '0.5',
					text: '\ud800wordit\'s<b>x</b>{{ 7*7 }}quote "q"\tquote "q"',
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 916565
				},
				[
					'word{{ 7*7 }} \u203a \ud800\ud800xxxxxxxxxxxxxxxxxxxx \u203a \t',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 414.17',
					'\ud800wordit\'s<b>x</b>{{ 7*7 }}quote "q"\tquote "q"',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'916565\u2013'
				]
			],
			[
				{ heading_path: [], score: 122732646983, text: true, source_id: 'abc', byte_end: 2.5 },
				[
					'',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 122732646983.0000',
					'True',
					'abc',
					'\u20132.5'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					score: 0,
					text: 8,
					source_id: 'quote "q"\ud83d\ude00a & b\u00e9t\u00e9{{ 7*7 }}it\'s',
					byte_start: 325643
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0000',
					'8',
					'quote "q"\ud83d\ude00a & b\u00e9',
					'325643\u2013'
				]
			],
			[
				{
					heading_path: ['xxxxxxxxxxxxxxxxxxxx', '1291xxxxxxxxxxxxxxxxxxxx'],
					rerank_score: 240.611572265625,
					score: null,
					text: null,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: null,
					byte_end: 2.5
				},
				[
					'xxxxxxxxxxxxxxxxxxxx \u203a 1291xxxxxxxxxxxxxxxxxxxx',
					'info',
					'cross-encoder relevance, 0\u20131',
					'relevance 240.61',
					'None',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'None\u20132.5'
				]
			],
			[
				{
					heading_path: { Intro: 1, Part: 2 },
					rerank_score: null,
					score: false,
					text: null,
					source_id:
						'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					byte_start: 121873,
					byte_end: null
				},
				[
					'Intro \u203a Part',
					'neutral',
					'reciprocal rank fusion score (relative, not a probability)',
					'RRF 0.0000',
					'None',
					'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					'121873\u2013None'
				]
			]
		];
		// 242 drawn; 258 more that Python could not draw (no score, a score that is no
		// number, a source that is none) are left out.
		for (const [r, [trail, tone, title, badge, text, source, bytes]] of cases)
			expect(cardOf(r), JSON.stringify(r)).toEqual({
				trail,
				badge: { tone, title, text: badge },
				text,
				source,
				bytes
			});
	});

	it('draws what Python could not (its 500) with a dash for a score and nothing for the rest', () => {
		const empty = { trail: '', text: '', source: '', bytes: '–' };
		const rrf = { tone: 'neutral', text: 'RRF —' };
		// An item that is no dict: a string's character, a number, an empty dict.
		for (const r of [5, 'a', {}])
			expect(cardOf(r), JSON.stringify(r)).toMatchObject({ ...empty, badge: rrf });
		expect(cardOf({ score: '0.5' }).badge).toMatchObject(rrf);
		expect(cardOf({ score: null }).badge).toMatchObject(rrf);
		expect(cardOf({ rerank_score: 'x', score: 1 }).badge).toMatchObject({
			tone: 'info',
			text: 'relevance —'
		});
		expect(cardOf({ source_id: 7 }).source).toBe('');
		expect(cardOf({ source_id: null }).source).toBe('');
	});
});
