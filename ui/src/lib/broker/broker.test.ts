// Python's answers (generated): web/routers/broker.py's config_body and _error_detail, FastAPI's
// reading of the search's address and what the route sent, the catalogue route's filter, and the
// Broker templates' expressions part by part (Jinja's own rendering).
import { describe, expect, it } from 'vitest';
import * as broker from './broker.ts';
import { gatewayRefusal, lastOf } from '#lib/pipeline/ai.ts';

const pairs = (given: [string, string][]) => {
	const form = new FormData();
	for (const [key, value] of given) form.append(key, value);
	return form;
};

describe('the connection’s form, as the router read it', () => {
	it('makes the PUT body as config_body did (nan and inf refused where they would go)', () => {
		const cases: [[string, string][], unknown, string | null][] = [
			[[], {}, null],
			[
				[
					['url', ' http://broker:8060// '],
					['url_current', 'http://broker:8060']
				],
				{},
				null
			],
			[
				[
					['url', 'http://broker:8060'],
					['url_current', ' http://broker:8060/// ']
				],
				{},
				null
			],
			[
				[
					['url', '/'],
					['url_current', '']
				],
				{},
				null
			],
			[
				[
					['url_deployment', '0'],
					['url', 'x']
				],
				{ url: null },
				null
			],
			[
				[
					['timeout_seconds', 'inf'],
					['timeout_current', 'inf']
				],
				{},
				null
			],
			[
				[
					['timeout_seconds', 'nan'],
					['timeout_current', 'nan']
				],
				null,
				'The timeout must be a number of seconds.'
			],
			[
				[
					['timeout_seconds', '-inf'],
					['timeout_current', '5']
				],
				null,
				'The timeout must be a number of seconds.'
			],
			[
				[
					['timeout_seconds', '1e400'],
					['timeout_current', '']
				],
				null,
				'The timeout must be a number of seconds.'
			],
			[
				[
					['timeout_seconds', '-0'],
					['timeout_current', '0.0']
				],
				{},
				null
			],
			[
				[
					['timeout_seconds', '5'],
					['timeout_current', 'None']
				],
				{ timeout_seconds: 5.0 },
				null
			],
			[
				[
					['timeout_seconds', ' \u0663\u0660 '],
					['timeout_current', '30']
				],
				{},
				null
			],
			[
				[
					['timeout_seconds', 'abc'],
					['token_action', 'set']
				],
				{},
				'The timeout must be a number of seconds.'
			],
			[
				[
					['token_action', 'set'],
					['token', '  ']
				],
				{},
				'Enter the token, or choose another option.'
			],
			[
				[
					['token_action', 'set'],
					['token', '\u00a0pidt_x\u3000']
				],
				{ token: 'pidt_x' },
				null
			],
			[
				[
					['token_action', 'set'],
					['token_action', 'keep'],
					['token', 'pidt_y']
				],
				{},
				null
			],
			[[['token_action', 'open']], { token: '' }, null],
			[[['token_action', 'deployment']], { token: null }, null],
			[[['token_action', 'Open']], {}, null],
			[
				[
					['timeout_deployment', '1'],
					['timeout_seconds', 'abc']
				],
				{ timeout_seconds: null },
				null
			],
			[
				[
					['url', '\u001chttp://b:8060\u001f'],
					['url_current', 'http://b:8060']
				],
				{},
				null
			],
			[
				[
					['url', '\ufeffhttp://b:8060'],
					['url_current', 'http://b:8060']
				],
				{ url: '\ufeffhttp://b:8060' },
				null
			],
			[
				[
					['url', 'http://b:8060'],
					['url_current', '\u001dhttp://b:8060\u001e']
				],
				{},
				null
			],
			[[['timeout_seconds', '\u001c']], {}, null],
			[
				[
					['timeout_seconds', '\ufeff5'],
					['timeout_current', '5']
				],
				{},
				'The timeout must be a number of seconds.'
			],
			[
				[
					['token_action', 'set'],
					['token', '\u001cpidt_z\u001f']
				],
				{ token: 'pidt_z' },
				null
			],
			[
				[
					['token_action', 'set'],
					['token', '\ufeff']
				],
				{ token: '\ufeff' },
				null
			],
			[
				[
					['timeout_current', '  pidt_2 '],
					['timeout_deployment', 'pidt_1'],
					['url', '1e400'],
					['timeout_seconds', 'deployment'],
					['url', 'http://broker:8060/'],
					['url_current', 'nan'],
					['token', '5'],
					['token_action', 'keep'],
					['url_current', 'set'],
					['token_action', 'SET'],
					['timeout_seconds', 'inf'],
					['timeout_current', '0.0']
				],
				{ url: 'http://broker:8060/', timeout_seconds: null },
				null
			],
			[
				[
					['url_deployment', '\u00a0pidt_3\u2003'],
					['url_current', 'http://broker:8060'],
					['token', 'http://broker:8060'],
					['url_deployment', ''],
					['url', ' http://broker:8060// '],
					['timeout_seconds', 'http://broker:8060/'],
					['timeout_seconds', '5.0'],
					['timeout_current', '0.0'],
					['url', ' http://broker:8060/// '],
					['url_current', '']
				],
				{ url: 'http://broker:8060///', timeout_seconds: 5.0 },
				null
			],
			[
				[
					['url', 'nan'],
					['token_action', 'http://broker:8060/'],
					['url_deployment', '5.0'],
					['url_current', '1_0'],
					['token_action', 'x']
				],
				{ url: null },
				null
			],
			[
				[
					['url_current', ' 7.5 '],
					['timeout_deployment', ' 7.5 '],
					['token', 'pidt_1'],
					['timeout_deployment', 'http://broker:8060/'],
					['token', 'abc'],
					['timeout_seconds', '5'],
					['timeout_current', '']
				],
				{ url: '', timeout_seconds: null },
				null
			],
			[[], {}, null],
			[
				[
					['token_action', 'SET'],
					['timeout_seconds', '5.0'],
					['timeout_current', '5.0']
				],
				{},
				null
			],
			[
				[
					['timeout_deployment', '\u0663\u0660'],
					['timeout_deployment', '\u0663\u0660'],
					['timeout_current', '\u00a0pidt_3\u2003'],
					['token', '0'],
					['timeout_deployment', ' 7.5 '],
					['url', '-inf'],
					['url_current', ' http://broker:8060// '],
					['token_action', 'x'],
					['timeout_seconds', '5.0'],
					['timeout_current', ''],
					['url', 'http://broker:8060//'],
					['url_current', 'http://other:8060']
				],
				{ url: 'http://broker:8060//', timeout_seconds: null },
				null
			],
			[
				[
					['timeout_deployment', ' 7.5 '],
					['url_deployment', '1'],
					['url_deployment', '  pidt_2 '],
					['timeout_current', 'abc'],
					['url_deployment', '  pidt_2 '],
					['url', '1'],
					['token_action', ' '],
					['timeout_seconds', '  pidt_2 '],
					['timeout_deployment', '5.0'],
					['token', 'deployment'],
					['token_action', 'keep']
				],
				{ url: null, timeout_seconds: null },
				null
			],
			[
				[
					['timeout_deployment', ' http://broker:8060// '],
					['url_deployment', '  pidt_2 '],
					['url_deployment', 'deployment'],
					['token_action', '0'],
					['url_deployment', '-inf'],
					['timeout_deployment', 'http://broker:8060'],
					['url', '-inf'],
					['token_action', 'deployment']
				],
				{ url: null, timeout_seconds: null, token: null },
				null
			],
			[
				[
					['token', 'abc'],
					['timeout_deployment', 'abc'],
					['token_action', 'deployment'],
					['url', ''],
					['url_current', ' http://broker:8060// ']
				],
				{ url: '', timeout_seconds: null, token: null },
				null
			],
			[
				[
					['token', '1_0'],
					['url_deployment', '1'],
					['token', '5.0'],
					['timeout_deployment', '1'],
					['timeout_deployment', 'pidt_1'],
					['url', '\u00a0pidt_3\u2003'],
					['timeout_current', 'nan'],
					['timeout_current', 'abc'],
					['timeout_current', '\u00a0pidt_3\u2003'],
					['timeout_current', '1_0'],
					['url', 'http://broker:8060'],
					['url_current', 'http://other:8060']
				],
				{ url: null, timeout_seconds: null },
				null
			],
			[
				[
					['timeout_current', '1e400'],
					['timeout_current', '\u0663\u0660'],
					['timeout_deployment', 'nan'],
					['timeout_current', 'deployment'],
					['timeout_deployment', '  pidt_2 '],
					['token_action', 'nan'],
					['url_deployment', 'pidt_1'],
					['token', 'nan'],
					['timeout_deployment', '\u0663\u0660'],
					['url_deployment', '\u0663\u0660'],
					['timeout_seconds', 'inf'],
					['timeout_current', 'None'],
					['url', 'http://broker:8060//'],
					['url_current', '']
				],
				{ url: null, timeout_seconds: null },
				null
			],
			[
				[
					['token_action', ' 7.5 '],
					['timeout_current', '  pidt_2 '],
					['timeout_seconds', ' 30 '],
					['timeout_current', 'None']
				],
				{ timeout_seconds: 30.0 },
				null
			],
			[
				[
					['timeout_seconds', '\u00a0pidt_3\u2003'],
					['url_deployment', 'deployment']
				],
				{ url: null },
				'The timeout must be a number of seconds.'
			],
			[
				[
					['url', 'http://broker:8060'],
					['url_current', '1_0']
				],
				{ url: 'http://broker:8060' },
				null
			],
			[
				[
					['token', 'nan'],
					['token_action', 'other'],
					['url_current', 'set'],
					['timeout_seconds', '5'],
					['timeout_deployment', ''],
					['timeout_deployment', 'inf']
				],
				{ url: '', timeout_seconds: null },
				null
			],
			[
				[
					['timeout_deployment', ' '],
					['timeout_current', '0'],
					['timeout_current', 'keep'],
					['timeout_deployment', 'set'],
					['timeout_current', 'nan'],
					['url_deployment', '-inf'],
					['token_action', 'set'],
					['timeout_deployment', '1e400'],
					['token_action', 'x'],
					['timeout_seconds', 'nan'],
					['timeout_current', '0.0']
				],
				{ url: null, timeout_seconds: null },
				null
			],
			[
				[
					['url_current', 'nan'],
					['url', 'inf'],
					['url_current', '1_0'],
					['url_deployment', '1_0'],
					['token_action', '-inf'],
					['token_action', '5'],
					['token', ' 7.5 '],
					['token', 'pidt_1'],
					['token_action', 'inf']
				],
				{ url: null },
				null
			],
			[
				[
					['timeout_current', 'abc'],
					['timeout_current', '-inf'],
					['url', '1_0'],
					['timeout_current', 'abc'],
					['timeout_seconds', '5'],
					['timeout_current', '5']
				],
				{ url: '1_0' },
				null
			],
			[
				[
					['timeout_seconds', ' 7.5 '],
					['url', 'http://broker:8060'],
					['token_action', ''],
					['token', 'keep'],
					['timeout_current', '5'],
					['token', ' '],
					['timeout_seconds', 'abc'],
					['token_action', 'set'],
					['url', ''],
					['url_current', '']
				],
				{},
				'The timeout must be a number of seconds.'
			],
			[
				[
					['url_current', ''],
					['url_deployment', ' 7.5 '],
					['timeout_current', 'keep'],
					['timeout_deployment', 'open'],
					['timeout_current', '  pidt_2 '],
					['url', '1e400'],
					['timeout_deployment', 'nan'],
					['url_deployment', ' '],
					['token_action', 'x']
				],
				{ url: null, timeout_seconds: null },
				null
			],
			[
				[
					['timeout_seconds', ''],
					['token_action', '\u00a0pidt_3\u2003'],
					['token_action', 'open'],
					['token', 'inf'],
					['token', 'inf'],
					['timeout_seconds', ' 7.5 '],
					['token', '\u00a0pidt_3\u2003'],
					['url_current', ' 7.5 '],
					['url', 'pidt_1'],
					['token_action', 'set'],
					['token_action', 'deployment'],
					['url', ''],
					['url_current', '']
				],
				{ timeout_seconds: 7.5, token: null },
				null
			],
			[
				[
					['url_deployment', '-inf'],
					['url', '1'],
					['timeout_seconds', '5.0'],
					['url_current', '1'],
					['url', '1_0']
				],
				{ url: null, timeout_seconds: 5.0 },
				null
			]
		];
		for (const [form, body, error] of cases) {
			const made = broker.brokerBody(lastOf(pairs(form)));
			expect(made.error, JSON.stringify(form)).toBe(error);
			if (body !== null) expect(made.body, JSON.stringify(form)).toEqual(body);
		}
	});

	it('says a refused save as _error_detail did', () => {
		const cases: [unknown, number, string][] = [
			[{ detail: null }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: null }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: null }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: null }, 503, 'The pipeline refused the change (HTTP 503).'],
			[{ detail: 'x' }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: 'x' }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: 'x' }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: 'x' }, 503, 'The pipeline refused the change (HTTP 503).'],
			[{ detail: 5 }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: 5 }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: 5 }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: 5 }, 503, 'The pipeline refused the change (HTTP 503).'],
			[{ detail: [] }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: [] }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: [] }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: [] }, 503, 'The pipeline refused the change (HTTP 503).'],
			[{ detail: ['a'] }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: ['a'] }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: ['a'] }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: ['a'] }, 503, 'The pipeline refused the change (HTTP 503).'],
			[{ detail: {} }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: {} }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: {} }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: {} }, 503, 'The pipeline refused the change (HTTP 503).'],
			[{ detail: { message: 'm' } }, 400, 'm'],
			[{ detail: { message: 'm' } }, 409, 'm'],
			[{ detail: { message: 'm' } }, 422, 'm'],
			[{ detail: { message: 'm' } }, 503, 'm'],
			[{ detail: { code: 'c' } }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: { code: 'c' } }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: { code: 'c' } }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: { code: 'c' } }, 503, 'The pipeline refused the change (HTTP 503).'],
			[{ detail: { message: '', code: 'c' } }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: { message: '', code: 'c' } }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: { message: '', code: 'c' } }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: { message: '', code: 'c' } }, 503, 'The pipeline refused the change (HTTP 503).'],
			[{ detail: { message: null } }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: { message: null } }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: { message: null } }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: { message: null } }, 503, 'The pipeline refused the change (HTTP 503).'],
			[{ detail: { message: 0 } }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: { message: 0 } }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: { message: 0 } }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: { message: 0 } }, 503, 'The pipeline refused the change (HTTP 503).'],
			[{ detail: { message: true } }, 400, 'True'],
			[{ detail: { message: true } }, 409, 'True'],
			[{ detail: { message: true } }, 422, 'True'],
			[{ detail: { message: true } }, 503, 'True'],
			[{ detail: { message: 1.5 } }, 400, '1.5'],
			[{ detail: { message: 1.5 } }, 409, '1.5'],
			[{ detail: { message: 1.5 } }, 422, '1.5'],
			[{ detail: { message: 1.5 } }, 503, '1.5'],
			[{ detail: { message: '<b>x</b>' } }, 400, '<b>x</b>'],
			[{ detail: { message: '<b>x</b>' } }, 409, '<b>x</b>'],
			[{ detail: { message: '<b>x</b>' } }, 422, '<b>x</b>'],
			[{ detail: { message: '<b>x</b>' } }, 503, '<b>x</b>'],
			[
				{ detail: { message: '\u0422\u0435\u0441\u0442\ud83d\ude00' } },
				400,
				'\u0422\u0435\u0441\u0442\ud83d\ude00'
			],
			[
				{ detail: { message: '\u0422\u0435\u0441\u0442\ud83d\ude00' } },
				409,
				'\u0422\u0435\u0441\u0442\ud83d\ude00'
			],
			[
				{ detail: { message: '\u0422\u0435\u0441\u0442\ud83d\ude00' } },
				422,
				'\u0422\u0435\u0441\u0442\ud83d\ude00'
			],
			[
				{ detail: { message: '\u0422\u0435\u0441\u0442\ud83d\ude00' } },
				503,
				'\u0422\u0435\u0441\u0442\ud83d\ude00'
			],
			[{ detail: { message: 'm', code: 'c' } }, 400, 'm'],
			[{ detail: { message: 'm', code: 'c' } }, 409, 'm'],
			[{ detail: { message: 'm', code: 'c' } }, 422, 'm'],
			[{ detail: { message: 'm', code: 'c' } }, 503, 'm'],
			[[], 400, 'The pipeline refused the change (HTTP 400).'],
			['x', 400, 'The pipeline refused the change (HTTP 400).'],
			[5, 400, 'The pipeline refused the change (HTTP 400).'],
			[null, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: { message: 'm' }, x: 1 }, 400, 'm'],
			[undefined, 502, 'The pipeline refused the change (HTTP 502).']
		];
		for (const [body, status, said] of cases)
			expect(gatewayRefusal(body, status), JSON.stringify(body)).toBe(said);
	});
});

describe('the search’s address, as FastAPI read it', () => {
	it('reads the last of each, refuses what FastAPI refused, and sends what the route sent', () => {
		const cases: [string, unknown][] = [
			['', { q: '', kind: '', searched: false, sent: null }],
			['q=', { q: '', kind: '', searched: false, sent: null }],
			['q=%20%20', { q: '  ', kind: '', searched: false, sent: null }],
			[
				'q=legal+german',
				{ q: 'legal german', kind: '', searched: true, sent: { q: 'legal german' } }
			],
			['q=a&q=b', { q: 'b', kind: '', searched: true, sent: { q: 'b' } }],
			['q=a&q=', { q: '', kind: '', searched: false, sent: null }],
			['kind=model', { q: '', kind: 'model', searched: true, sent: { q: '', kind: 'model' } }],
			[
				'kind=mcp_server',
				{ q: '', kind: 'mcp_server', searched: true, sent: { q: '', kind: 'mcp_server' } }
			],
			['kind=Model', { q: '', kind: 'Model', searched: false, sent: null }],
			['kind=x&q=', { q: '', kind: 'x', searched: false, sent: null }],
			['kind=model&kind=', { q: '', kind: '', searched: false, sent: null }],
			['kind=&kind=tool', { q: '', kind: 'tool', searched: true, sent: { q: '', kind: 'tool' } }],
			[
				'q=x&kind=dataset',
				{ q: 'x', kind: 'dataset', searched: true, sent: { q: 'x', kind: 'dataset' } }
			],
			['q=%E2%80%83', { q: '\u2003', kind: '', searched: false, sent: null }],
			['q=%C2%A0x', { q: '\u00a0x', kind: '', searched: true, sent: { q: '\u00a0x' } }],
			['q=%FF', { q: '\ufffd', kind: '', searched: true, sent: { q: '\ufffd' } }],
			['q=%ZZ', { q: '%ZZ', kind: '', searched: true, sent: { q: '%ZZ' } }],
			[
				'q=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
				{
					q: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
					kind: '',
					searched: true,
					sent: {
						q: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
					}
				}
			],
			[
				'q=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
				null
			],
			[
				'q=%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80',
				{
					q: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					kind: '',
					searched: true,
					sent: {
						q: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
					}
				}
			],
			[
				'q=%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80',
				null
			],
			[
				'kind=kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
				{ q: '', kind: 'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', searched: false, sent: null }
			],
			['kind=kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', null],
			[
				'kind=%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80',
				{
					q: '',
					kind: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					searched: false,
					sent: null
				}
			],
			[
				'kind=%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80%F0%9F%98%80',
				null
			],
			[
				'q=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&q=ok',
				{ q: 'ok', kind: '', searched: true, sent: { q: 'ok' } }
			],
			[
				'q=ok&q=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
				null
			],
			['other=1&q=a', { q: 'a', kind: '', searched: true, sent: { q: 'a' } }],
			[
				'q=%3Cb%3E&kind=agent',
				{ q: '<b>', kind: 'agent', searched: true, sent: { q: '<b>', kind: 'agent' } }
			],
			[
				'q=+x+&kind=compute',
				{ q: ' x ', kind: 'compute', searched: true, sent: { q: ' x ', kind: 'compute' } }
			],
			[
				'kind=embedding',
				{ q: '', kind: 'embedding', searched: true, sent: { q: '', kind: 'embedding' } }
			],
			['Q=a', { q: '', kind: '', searched: false, sent: null }],
			['q=%0A', { q: '\n', kind: '', searched: false, sent: null }],
			['q=%1C', { q: '\u001c', kind: '', searched: false, sent: null }],
			['q=%EF%BB%BF', { q: '\ufeff', kind: '', searched: true, sent: { q: '\ufeff' } }],
			['q=%E2%80%8B', { q: '\u200b', kind: '', searched: true, sent: { q: '\u200b' } }],
			[
				'q=%1C%1D%1E%1F%85',
				{
					q: '\u001c\u001d\u001e\u001f\ufffd',
					kind: '',
					searched: true,
					sent: { q: '\u001c\u001d\u001e\u001f\ufffd' }
				}
			]
		];
		for (const [query, read] of cases) {
			const asked = broker.searchQueryOf(new URLSearchParams(query));
			if (read === null) {
				expect(asked.refused, query).toBe(broker.UNREADABLE);
				expect(asked.searched, query).toBe(false);
				continue;
			}
			const { q, kind, searched, refused } = asked;
			expect(refused, query).toBe(null);
			expect(
				{ q, kind, searched, sent: searched ? broker.searchParams(asked) : null },
				query
			).toEqual(read);
		}
	});
});

const badge = (s: unknown) => `${broker.sourceBadge(s).tone}:${broker.sourceBadge(s).text}`;
const facts = (f: broker.FactsView) =>
	[
		f.reputation === null
			? '\x00'
			: `${f.reputation.score}\x04${f.reputation.label}\x04${f.reputation.providers ? 'p' : ''}`,
		f.price ?? '\x00',
		f.status === null ? '\x00' : `${f.status.tone}\x04${f.status.text}`
	].join('\x03');

describe('what the page drew of the pipeline’s answers (Jinja’s own, part by part, where it did not raise)', () => {
	it('draws the connection as _connection.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			on: (m) => m.on,
			shown: (m) => m.shown,
			configured: (m) => m.configured,
			editable: (m) => m.editable,
			'url.value': (m) => m.url.value,
			'url.source': (m) => badge(m.url.source),
			'url.deployment': (m) => m.url.deployment,
			'url.ownSet': (m) => m.url.ownSet,
			'timeout.value': (m) => m.timeout.value,
			'timeout.source': (m) => badge(m.timeout.source),
			'timeout.deployment': (m) => m.timeout.deployment,
			'timeout.bounds': (m) => `${m.timeout.min} to ${m.timeout.max}`,
			'timeout.ownSet': (m) => m.timeout.ownSet,
			'token.source': (m) => badge(m.token.source),
			'token.unreadable': (m) => m.token.unreadable,
			'token.hint': (m) =>
				m.token.configured
					? `in use${m.token.last4 !== null ? ` (${m.token.last4})` : ''}, ${m.token.whose}`
					: m.token.unreadable
						? '\x00'
						: 'none',
			'token.deploymentOpen': (m) => m.token.deploymentOpen
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[{}],
				{
					on: null,
					shown: false,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[{ configured: 1, editable: 0 }],
				{
					on: true,
					shown: true,
					configured: true,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[{ configured: [], editable: {} }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[{ configured: '0' }],
				{
					on: true,
					shown: true,
					configured: true,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[{ url: { value: '\ud83d\ude00x', source: true, default: 0 } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '\ud83d\ude00x',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[{ url: { value: null, source: 1 } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': 'None',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[{ timeout_seconds: { value: 7.5, default: 2.5, source: 'console' } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '7.5',
					'timeout.source': 'info:set here',
					'timeout.deployment': '2.5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': true,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[{ timeout_seconds: { value: true, default: null } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': 'True',
					'timeout.source': 'neutral:none',
					'timeout.deployment': 'None',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[{ bounds: { timeout_seconds: { min: 0.5, max: 60.0 } } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '0.5 to 60.0',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[{ token: { configured: true, last4: 'abcd', source: 'deployment' } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:deployment',
					'token.unreadable': false,
					'token.hint': "in use (abcd), the deployment's",
					'token.deploymentOpen': false
				}
			],
			[
				[{ token: { configured: 1, last4: 0, source: 'console' } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'info:set here',
					'token.unreadable': false,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': true
				}
			],
			[
				[{ token: { configured: false, unreadable: true, source: 'none' } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': '\u0000',
					'token.deploymentOpen': true
				}
			],
			[
				[{ token: { configured: false, unreadable: 0, source: null } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[{ token: { configured: true, last4: '\ud83d\ude00\ud83d\ude00', source: 1 } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use (\ud83d\ude00\ud83d\ude00), saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: 0,
						editable: 7,
						url: { value: '', source: '', default: ['x'] },
						bounds: { timeout_seconds: null },
						token: { configured: 7, source: 1, last4: null, unreadable: '12' }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						editable: '12',
						timeout_seconds: { value: '', source: 'deployment', default: 1.5 },
						bounds: {}
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:deployment',
					'timeout.deployment': '1.5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: 2.5,
						editable: false,
						timeout_seconds: { value: 30.0, source: 'console', default: true },
						bounds: {},
						token: { configured: true, source: 1, last4: true, unreadable: false }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '30.0',
					'timeout.source': 'info:set here',
					'timeout.deployment': 'True',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': true,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use (True), saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: '12',
						editable: false,
						url: { value: [], source: 'console', default: false },
						timeout_seconds: { value: true, source: 'none' }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: false,
					'url.source': 'info:set here',
					'url.deployment': '\u2014',
					'url.ownSet': true,
					'timeout.value': 'True',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: true,
						editable: ['x'],
						url: null,
						timeout_seconds: { value: 'x', default: 2.5 },
						bounds: {},
						token: { configured: '12', source: 1, last4: [], unreadable: 7 }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: true,
					'timeout.value': 'x',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '2.5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: ['x'],
						editable: true,
						url: {
							value: 'http://broker:8060',
							source: 'none',
							default: 'http://pacod-broker:8060'
						},
						timeout_seconds: { value: true, source: 'console', default: 1.5 },
						bounds: { timeout_seconds: { min: '', max: null } },
						token: { configured: "x'y(z)*!", source: null, last4: "x'y(z)*!", unreadable: false }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: true,
					'url.value': 'http://broker:8060',
					'url.source': 'neutral:none',
					'url.deployment': 'http://pacod-broker:8060',
					'url.ownSet': false,
					'timeout.value': 'True',
					'timeout.source': 'info:set here',
					'timeout.deployment': '1.5',
					'timeout.bounds': ' to None',
					'timeout.ownSet': true,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': "in use (x'y(z)*!), saved here",
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: true,
						editable: true,
						url: {},
						timeout_seconds: { value: true, source: null, default: 5.0 },
						bounds: {},
						token: { configured: true, source: true, last4: 1, unreadable: false }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': 'True',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5.0',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use (1), saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: true,
						editable: {},
						timeout_seconds: { value: 5.0, source: 1, default: 5.0 },
						bounds: { timeout_seconds: { max: 1.5 } }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '5.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5.0',
					'timeout.bounds': '1 to 1.5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: 7,
						editable: true,
						url: { value: {}, source: true, default: 1 },
						timeout_seconds: { value: 30.0, source: 'console', default: 5.0 },
						bounds: { timeout_seconds: null },
						token: { configured: true, source: 'console', last4: { a: 1 }, unreadable: false }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: true,
					'url.source': 'neutral:none',
					'url.deployment': '1',
					'url.ownSet': false,
					'timeout.value': '30.0',
					'timeout.source': 'info:set here',
					'timeout.deployment': '5.0',
					'timeout.ownSet': true,
					'token.source': 'info:set here',
					'token.unreadable': false,
					'token.deploymentOpen': true
				}
			],
			[
				[
					{
						configured: '12',
						editable: { a: 1 },
						timeout_seconds: { value: 'x', source: 'deployment', default: 'x' },
						bounds: {},
						token: { configured: 7, source: '', last4: false, unreadable: false }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': 'x',
					'timeout.source': 'neutral:deployment',
					'timeout.deployment': 'x',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: 0,
						editable: [],
						url: {},
						bounds: { timeout_seconds: null },
						token: { configured: true, source: null, last4: '', unreadable: true }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: false,
						editable: true,
						timeout_seconds: { value: 5.0, source: 1, default: 2.5 },
						bounds: { timeout_seconds: { min: 0.5 } },
						token: { configured: 2.5, source: 'deployment', last4: true, unreadable: 1 }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '5.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '2.5',
					'timeout.bounds': '0.5 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:deployment',
					'token.unreadable': true,
					'token.hint': "in use (True), the deployment's",
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: true,
						editable: '\u00e9t\u00e9word',
						url: {},
						token: { configured: false, source: true, last4: '12', unreadable: true }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': '\u0000',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: false,
						editable: 1,
						bounds: { timeout_seconds: null },
						token: { configured: { a: 1 }, source: null, last4: 0, unreadable: '12' }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: false,
						editable: 2.5,
						url: null,
						timeout_seconds: { value: null, source: null },
						bounds: { timeout_seconds: { min: 'x', max: 1.5 } },
						token: { configured: {}, source: 'deployment', last4: 0, unreadable: null }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'timeout.value': 'None',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': 'x to 1.5',
					'timeout.ownSet': false,
					'token.source': 'neutral:deployment',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: false,
						editable: false,
						url: null,
						timeout_seconds: { value: true, source: 'console', default: 5.0 },
						bounds: { timeout_seconds: { min: 'x', max: '' } },
						token: { source: 'console', last4: true, unreadable: '' }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'timeout.value': 'True',
					'timeout.source': 'info:set here',
					'timeout.deployment': '5.0',
					'timeout.bounds': 'x to ',
					'timeout.ownSet': true,
					'token.source': 'info:set here',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': true
				}
			],
			[
				[
					{
						configured: false,
						editable: {},
						url: null,
						timeout_seconds: { value: 30.0, source: null, default: 2.5 },
						bounds: {},
						token: { configured: false, source: 'none', last4: '', unreadable: { a: 1 } }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'timeout.value': '30.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '2.5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': '\u0000',
					'token.deploymentOpen': true
				}
			],
			[
				[
					{
						configured: '',
						editable: false,
						url: null,
						timeout_seconds: { value: 'x', source: '', default: 1.5 },
						bounds: { timeout_seconds: null },
						token: { source: '', last4: null, unreadable: 0 }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'timeout.value': 'x',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '1.5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: ['x'],
						editable: true,
						url: null,
						timeout_seconds: { value: null, default: 1.5 },
						bounds: { timeout_seconds: null },
						token: { configured: true, source: null, last4: 0, unreadable: null }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: true,
					'timeout.value': 'None',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '1.5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: null,
						timeout_seconds: { value: 30.0, source: 'console', default: null },
						token: { last4: true, unreadable: true }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '30.0',
					'timeout.source': 'info:set here',
					'timeout.deployment': 'None',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': true,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': '\u0000',
					'token.deploymentOpen': false
				}
			],
			[
				[{ configured: '', editable: 7, url: {}, bounds: { timeout_seconds: { max: true } } }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to True',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[[[]], { shown: false }],
			[
				[
					{
						configured: false,
						editable: '12',
						url: {},
						timeout_seconds: { value: 7.5, default: null },
						bounds: {},
						token: { configured: true, source: true, last4: 0, unreadable: false }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '7.5',
					'timeout.source': 'neutral:none',
					'timeout.deployment': 'None',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: '',
						editable: {},
						timeout_seconds: { value: 7.5, source: '', default: 5.0 },
						bounds: {},
						token: {
							configured: '\ud83d\ude00\u0391\u03a3 sp ',
							source: 'console',
							last4: '',
							unreadable: false
						}
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '7.5',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5.0',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'info:set here',
					'token.unreadable': false,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': true
				}
			],
			[
				[
					{
						configured: null,
						editable: null,
						url: { value: true, source: null, default: '' },
						bounds: {},
						token: { configured: false, last4: { a: 1 }, unreadable: ['x'] }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': 'True',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': '\u0000',
					'token.deploymentOpen': false
				}
			],
			[[''], { shown: false }],
			[[[]], { shown: false }],
			[
				[{}],
				{
					on: null,
					shown: false,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: true,
						editable: true,
						url: null,
						timeout_seconds: { source: true, default: 2.5 },
						bounds: { timeout_seconds: { min: true, max: 30.0 } }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: true,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '2.5',
					'timeout.bounds': 'True to 30.0',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: ['x'],
						editable: 1,
						timeout_seconds: { value: 30.0, source: 'console', default: 5.0 },
						bounds: { timeout_seconds: { min: 1.0, max: 60.0 } }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '30.0',
					'timeout.source': 'info:set here',
					'timeout.deployment': '5.0',
					'timeout.bounds': '1.0 to 60.0',
					'timeout.ownSet': true,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: false,
						editable: 0,
						url: {},
						timeout_seconds: { value: 7.5, source: true, default: 2.5 },
						bounds: { timeout_seconds: null },
						token: { configured: true, source: true, last4: 0, unreadable: 2.5 }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '7.5',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '2.5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: [],
						editable: 2.5,
						url: null,
						timeout_seconds: { source: null, default: null },
						bounds: {},
						token: { configured: ['x'], source: 'console', last4: 'abcd', unreadable: 2.5 }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': 'None',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'info:set here',
					'token.unreadable': true,
					'token.hint': 'in use (abcd), saved here',
					'token.deploymentOpen': true
				}
			],
			[
				[
					{
						configured: false,
						editable: false,
						url: {},
						bounds: {},
						token: { configured: null, source: 1, last4: '' }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						editable: false,
						url: null,
						timeout_seconds: { value: 30.0, default: '' },
						bounds: {},
						token: { configured: 1, last4: 0, unreadable: '' }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'timeout.value': '30.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: false,
						url: { value: true, source: 'deployment', default: true },
						bounds: { timeout_seconds: null },
						token: { configured: [], source: 'deployment', last4: 'abcd', unreadable: { a: 1 } }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': 'True',
					'url.source': 'neutral:deployment',
					'url.deployment': 'True',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.ownSet': false,
					'token.source': 'neutral:deployment',
					'token.unreadable': true,
					'token.hint': '\u0000',
					'token.deploymentOpen': false
				}
			],
			[[null], { shown: false }],
			[
				[
					{
						configured: {},
						editable: 7,
						url: null,
						timeout_seconds: { value: 30.0, source: 'none', default: '' },
						bounds: { timeout_seconds: { min: 0.5, max: 60.0 } },
						token: { source: 'console', last4: 'abcd', unreadable: true }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'timeout.value': '30.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '',
					'timeout.bounds': '0.5 to 60.0',
					'timeout.ownSet': false,
					'token.source': 'info:set here',
					'token.unreadable': true,
					'token.hint': '\u0000',
					'token.deploymentOpen': true
				}
			],
			[
				[
					{
						configured: false,
						editable: true,
						timeout_seconds: { value: 30.0, source: 'none', default: 5.0 },
						bounds: { timeout_seconds: { min: true, max: '' } },
						token: { configured: '', source: 'none', last4: "x'y(z)*!", unreadable: [] }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '30.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5.0',
					'timeout.bounds': 'True to ',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': true
				}
			],
			[
				[
					{
						configured: true,
						timeout_seconds: { value: 7.5, source: '', default: 2.5 },
						bounds: { timeout_seconds: null },
						token: { configured: { a: 1 }, source: '', last4: 'abcd', unreadable: true }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '7.5',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '2.5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': 'in use (abcd), saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: false,
						editable: { a: 1 },
						url: null,
						timeout_seconds: { value: 30.0, source: '', default: 2.5 },
						bounds: { timeout_seconds: { max: 1.5 } },
						token: { configured: { a: 1 }, source: null, last4: '' }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'timeout.value': '30.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '2.5',
					'timeout.bounds': '1 to 1.5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: 2.5,
						editable: false,
						timeout_seconds: { value: 1.5, default: 2.5 },
						bounds: { timeout_seconds: { min: 0.5 } },
						token: { configured: 1, source: 1, last4: null, unreadable: '12' }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '1.5',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '2.5',
					'timeout.bounds': '0.5 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: [],
						url: {},
						bounds: { timeout_seconds: null },
						token: { configured: '12', last4: true, unreadable: false }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: false,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use (True), saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: 2.5,
						editable: false,
						url: { value: [], source: true, default: [] },
						timeout_seconds: { value: 30.0, source: 1, default: 5.0 },
						token: { configured: 0, source: 'deployment', last4: ' sp ', unreadable: {} }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: false,
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '30.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5.0',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:deployment',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: false,
						editable: true,
						timeout_seconds: { value: 5.0, source: 'none', default: 2.5 },
						bounds: { timeout_seconds: { min: 1.0, max: 30.0 } },
						token: { configured: [], source: null }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '5.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '2.5',
					'timeout.bounds': '1.0 to 30.0',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: true,
						editable: '',
						url: null,
						bounds: { timeout_seconds: { min: 1.5, max: true } },
						token: { configured: 2.5, unreadable: {} }
					}
				],
				{
					on: true,
					shown: true,
					configured: true,
					editable: false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1.5 to True',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						editable: 1,
						timeout_seconds: { value: 5.0 },
						bounds: { timeout_seconds: null },
						token: { configured: 1, source: 'console', last4: '', unreadable: ['x'] }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '5.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.ownSet': false,
					'token.source': 'info:set here',
					'token.unreadable': true,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': true
				}
			],
			[
				[
					{
						configured: false,
						editable: { a: 1 },
						bounds: { timeout_seconds: null },
						token: { configured: 1, source: null, last4: '0000' }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'in use (0000), saved here',
					'token.deploymentOpen': false
				}
			],
			[
				[{ configured: false, editable: true, url: null }],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'timeout.value': '',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': false,
					'token.hint': 'none',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: false,
						editable: 2.5,
						url: null,
						timeout_seconds: { value: 5.0, source: 1, default: 5.0 },
						bounds: {},
						token: { configured: null, source: 'deployment', last4: { a: 1 }, unreadable: 7 }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'timeout.value': '5.0',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '5.0',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:deployment',
					'token.unreadable': true,
					'token.hint': '\u0000',
					'token.deploymentOpen': false
				}
			],
			[
				[
					{
						configured: [],
						editable: true,
						timeout_seconds: { value: true, source: null, default: 2.5 },
						token: { configured: true, source: 1, last4: '', unreadable: ['x'] }
					}
				],
				{
					on: false,
					shown: true,
					configured: false,
					editable: true,
					'url.value': '',
					'url.source': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'timeout.value': 'True',
					'timeout.source': 'neutral:none',
					'timeout.deployment': '2.5',
					'timeout.bounds': '1 to 30',
					'timeout.ownSet': false,
					'token.source': 'neutral:none',
					'token.unreadable': true,
					'token.hint': 'in use, saved here',
					'token.deploymentOpen': false
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = broker.connectionOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});

	it('says a test\u2019s outcome as _connection.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			outcome: (m) => (m === null ? null : m.accepted ? 'accepted' : 'failed'),
			client: (m) => m.client,
			error: (m) => m.error,
			facts: (m) =>
				`reachable ${m.reachable ? 'yes' : 'no'} · ready ${m.ready ? 'yes' : 'no'} · credentials ${m.refused ? 'refused' : 'not checked'}`,
			hint: (m) => m.hint
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[{ accepted: 0 }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials refused',
					hint: null
				}
			],
			[
				[{ accepted: false }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials refused',
					hint: null
				}
			],
			[
				[{ accepted: null }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials not checked',
					hint: null
				}
			],
			[
				[{ accepted: [] }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials not checked',
					hint: null
				}
			],
			[
				[{ accepted: '' }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials not checked',
					hint: null
				}
			],
			[
				[{ accepted: 0.0 }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials refused',
					hint: null
				}
			],
			[[{ accepted: 1, client: 0 }], { outcome: 'accepted', client: null }],
			[
				[{ accepted: true, client: '\ud83d\ude00' }],
				{ outcome: 'accepted', client: '\ud83d\ude00' }
			],
			[
				[{ reachable: 1, ready: [], error: 0, hint: {} }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable yes \u00b7 ready no \u00b7 credentials not checked',
					hint: null
				}
			],
			[
				[{ error: '<b>x</b>', hint: 'a & b' }],
				{
					outcome: 'failed',
					error: '<b>x</b>',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials not checked',
					hint: 'a & b'
				}
			],
			[
				[{ accepted: false, client: [], error: 0, reachable: false, ready: 0, hint: '' }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials refused',
					hint: null
				}
			],
			[
				[{ accepted: false, client: 0, error: { a: 1 }, reachable: {}, ready: false, hint: 1 }],
				{
					outcome: 'failed',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials refused',
					hint: '1'
				}
			],
			[
				[{ accepted: true, client: 'pacod-kb', error: '', reachable: '12', ready: 7, hint: [] }],
				{ outcome: 'accepted', client: 'pacod-kb' }
			],
			[
				[
					{
						accepted: false,
						client: '12',
						error: 'refused: 401',
						reachable: false,
						ready: '',
						hint: { a: 1 }
					}
				],
				{
					outcome: 'failed',
					error: 'refused: 401',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials refused'
				}
			],
			[
				[{ accepted: 1, client: 'pacod-kb', error: null, reachable: true, ready: false, hint: '' }],
				{ outcome: 'accepted', client: 'pacod-kb' }
			],
			[
				[{ accepted: false, client: ['x'], error: '', reachable: false, ready: 7 }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready yes \u00b7 credentials refused',
					hint: null
				}
			],
			[
				[{ accepted: true, client: '', error: '', reachable: '12', hint: null }],
				{ outcome: 'accepted', client: null }
			],
			[
				[{ accepted: [], client: 1, reachable: false, ready: '' }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials not checked',
					hint: null
				}
			],
			[
				[
					{
						accepted: null,
						client: 'pacod-kb',
						error: 'refused: 401',
						reachable: false,
						ready: false,
						hint: 2.5
					}
				],
				{
					outcome: 'failed',
					error: 'refused: 401',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials not checked',
					hint: '2.5'
				}
			],
			[
				[{ accepted: true, client: { a: 1 }, error: '12', reachable: 0, ready: 7, hint: { a: 1 } }],
				{ outcome: 'accepted' }
			],
			[
				[{ accepted: 7, client: 2.5, reachable: { a: 1 }, ready: false }],
				{ outcome: 'accepted', client: '2.5' }
			],
			[
				[
					{
						accepted: ['x'],
						error: [],
						reachable: '\u0422\u0435\u0441\u0442',
						ready: true,
						hint: 'check the token'
					}
				],
				{ outcome: 'accepted', client: null }
			],
			[
				[{ accepted: false, client: false, reachable: false, ready: false, hint: 1 }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials refused',
					hint: '1'
				}
			],
			[
				[{ accepted: true, client: null, error: 0, reachable: false }],
				{ outcome: 'accepted', client: null }
			],
			[
				[{ accepted: '12', client: 1, reachable: 1, ready: true }],
				{ outcome: 'accepted', client: '1' }
			],
			[
				[{ accepted: '', client: '\u0422\u0435\u0441\u0442', reachable: '', ready: 1, hint: [] }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready yes \u00b7 credentials not checked',
					hint: null
				}
			],
			[
				[{ accepted: true, client: '', error: '', ready: null, hint: '12' }],
				{ outcome: 'accepted', client: null }
			],
			[
				[
					{
						accepted: '93',
						client: '12',
						error: null,
						reachable: { a: 1 },
						ready: 1,
						hint: { a: 1 }
					}
				],
				{ outcome: 'accepted', client: '12' }
			],
			[
				[{ accepted: null, client: { a: 1 }, reachable: true, ready: true, hint: 7 }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable yes \u00b7 ready yes \u00b7 credentials not checked',
					hint: '7'
				}
			],
			[
				[{ accepted: true, client: 'pacod-kb', reachable: { a: 1 }, ready: '', hint: '12' }],
				{ outcome: 'accepted', client: 'pacod-kb' }
			],
			[
				[{ accepted: null, client: 'pacod-kb', error: 'refused: 401', reachable: true }],
				{
					outcome: 'failed',
					error: 'refused: 401',
					facts: 'reachable yes \u00b7 ready no \u00b7 credentials not checked',
					hint: null
				}
			],
			[
				[{ accepted: 0, client: false, error: '12', reachable: {}, ready: false, hint: '' }],
				{
					outcome: 'failed',
					error: '12',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials refused',
					hint: null
				}
			],
			[
				[{ accepted: null, client: '', error: 'refused: 401', reachable: 1, ready: false }],
				{
					outcome: 'failed',
					error: 'refused: 401',
					facts: 'reachable yes \u00b7 ready no \u00b7 credentials not checked',
					hint: null
				}
			],
			[[''], { outcome: null }],
			[
				[{ accepted: 1, client: false, error: {}, reachable: 0, ready: false, hint: '' }],
				{ outcome: 'accepted', client: null }
			],
			[
				[{ accepted: null, client: true, reachable: true, ready: 2.5, hint: '' }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable yes \u00b7 ready yes \u00b7 credentials not checked',
					hint: null
				}
			],
			[
				[{ accepted: false, client: null, error: 2.5, ready: ['x'], hint: '' }],
				{
					outcome: 'failed',
					error: '2.5',
					facts: 'reachable no \u00b7 ready yes \u00b7 credentials refused',
					hint: null
				}
			],
			[
				[{ client: 'pacod-kb', error: { a: 1 }, reachable: 7, ready: true, hint: 2.5 }],
				{
					outcome: 'failed',
					facts: 'reachable yes \u00b7 ready yes \u00b7 credentials not checked',
					hint: '2.5'
				}
			],
			[
				[{ client: 'pacod-kb', error: 7, ready: false, hint: 0 }],
				{
					outcome: 'failed',
					error: '7',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials not checked',
					hint: null
				}
			],
			[
				[{ accepted: '12', client: 'pacod-kb', error: 2.5, reachable: false, ready: false }],
				{ outcome: 'accepted', client: 'pacod-kb' }
			],
			[
				[{ accepted: ['x'], client: '', error: '', reachable: null, ready: {}, hint: null }],
				{ outcome: 'accepted', client: null }
			],
			[
				[{ accepted: null, error: false, hint: '12' }],
				{
					outcome: 'failed',
					error: 'The test failed.',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials not checked',
					hint: '12'
				}
			],
			[
				[{ accepted: 7, client: null, error: '', reachable: {}, hint: '\u0130a/b?c=d&e#f' }],
				{ outcome: 'accepted', client: null }
			],
			[
				[{ accepted: false, client: null, error: 2.5, reachable: {}, ready: '', hint: {} }],
				{
					outcome: 'failed',
					error: '2.5',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials refused',
					hint: null
				}
			],
			[
				[
					{
						accepted: null,
						client: 'pacod-kb',
						error: 'refused: 401',
						ready: '',
						hint: 'check the token'
					}
				],
				{
					outcome: 'failed',
					error: 'refused: 401',
					facts: 'reachable no \u00b7 ready no \u00b7 credentials not checked',
					hint: 'check the token'
				}
			],
			[
				[{ client: 'pacod-kb', error: true, reachable: ['x'], ready: '', hint: 2.5 }],
				{
					outcome: 'failed',
					error: 'True',
					facts: 'reachable yes \u00b7 ready no \u00b7 credentials not checked',
					hint: '2.5'
				}
			],
			[
				[{ accepted: null, error: 1, reachable: 7, ready: { a: 1 }, hint: 1 }],
				{
					outcome: 'failed',
					error: '1',
					facts: 'reachable yes \u00b7 ready yes \u00b7 credentials not checked',
					hint: '1'
				}
			],
			[
				[{ accepted: true, client: 'pacod-kb', error: {}, reachable: '12', ready: 2.5, hint: 2.5 }],
				{ outcome: 'accepted', client: 'pacod-kb' }
			],
			[
				[{ accepted: true, client: 7, error: { a: 1 }, reachable: 2.5, ready: false, hint: 2.5 }],
				{ outcome: 'accepted', client: '7' }
			],
			[[{}], { outcome: null }],
			[[''], { outcome: null }],
			[[null], { outcome: null }],
			[
				[{ accepted: true, client: {}, error: [], reachable: {}, hint: null }],
				{ outcome: 'accepted', client: null }
			],
			[[''], { outcome: null }],
			[
				[
					{
						accepted: 2.5,
						client: { a: 1 },
						error: '\u00e9t\u00e9\u0130\u00e9t\u00e9',
						reachable: true,
						ready: true,
						hint: ''
					}
				],
				{ outcome: 'accepted' }
			],
			[
				[{ accepted: null, error: 'refused: 401', reachable: null, ready: ['x'], hint: 0 }],
				{
					outcome: 'failed',
					error: 'refused: 401',
					facts: 'reachable no \u00b7 ready yes \u00b7 credentials not checked',
					hint: null
				}
			],
			[
				[{ accepted: 1, client: '', error: 0, reachable: 1, ready: 2.5 }],
				{ outcome: 'accepted', client: null }
			],
			[
				[{ accepted: '<b>x</b>', client: 7, error: 1, reachable: '', ready: false, hint: '' }],
				{ outcome: 'accepted', client: '7' }
			],
			[
				[{ accepted: true, client: 0, error: 7, hint: 'check the token' }],
				{ outcome: 'accepted', client: null }
			],
			[[''], { outcome: null }]
		];
		for (const [given, parts] of cases) {
			const made = broker.probeOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});

	it('draws a resource\u2019s reputation, price and status as _macros.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			facts: (m) => facts(m)
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[{ reputation: { score: 0.125 } }],
				{ facts: '0.12\u0004None\u0004\u0003\u0000\u0003\u0000' }
			],
			[
				[{ reputation: { score: 0.375, of: 'provider' } }],
				{ facts: '0.38\u0004None\u0004p\u0003\u0000\u0003\u0000' }
			],
			[
				[{ reputation: { score: true, label: null } }],
				{ facts: '1.00\u0004None\u0004\u0003\u0000\u0003\u0000' }
			],
			[
				[{ reputation: { score: 2.675 } }],
				{ facts: '2.67\u0004None\u0004\u0003\u0000\u0003\u0000' }
			],
			[
				[{ reputation: { score: 1e20, label: 'x' } }],
				{ facts: '100000000000000000000.00\u0004x\u0004\u0003\u0000\u0003\u0000' }
			],
			[[{ status: 1 }], { facts: '\u0000\u0003\u0000\u0003warn\u00041' }],
			[[{ status: 'Active' }], { facts: '\u0000\u0003\u0000\u0003warn\u0004Active' }],
			[[{ status: true }], { facts: '\u0000\u0003\u0000\u0003warn\u0004True' }],
			[[{ price: 0 }], { facts: '\u0000\u0003\u0000\u0003\u0000' }],
			[[{ price: 1.5 }], { facts: '\u0000\u00031.5\u0003\u0000' }],
			[[{ price: '\ud83d\ude00' }], { facts: '\u0000\u0003\ud83d\ude00\u0003\u0000' }],
			[
				[
					{
						reputation: { score: 0.875, label: 0, of: true },
						price: false,
						status: true,
						name: false,
						provider: {}
					}
				],
				{ facts: '0.88\u00040\u0004\u0003\u0000\u0003warn\u0004True' }
			],
			[
				[
					{
						reputation: null,
						price: 'EUR input 0.25, output 0.5',
						status: 'degraded',
						provider: ''
					}
				],
				{ facts: '\u0000\u0003EUR input 0.25, output 0.5\u0003warn\u0004degraded' }
			],
			[[{ reputation: 0, price: 7, status: '', name: '' }], { facts: '\u0000\u00037\u0003\u0000' }],
			[
				[{ reputation: { label: 'x' }, name: 'Model One', provider: ['x'] }],
				{ facts: '0.00\u0004x\u0004\u0003\u0000\u0003\u0000' }
			],
			[
				[{ price: 7, status: '', name: 'Model One', provider: true }],
				{ facts: '\u0000\u00037\u0003\u0000' }
			],
			[
				[{ reputation: null, price: '', provider: true }],
				{ facts: '\u0000\u0003\u0000\u0003\u0000' }
			],
			[
				[{ reputation: {}, price: 'EUR input 0.25, output 0.5', name: {}, provider: '12' }],
				{ facts: '\u0000\u0003EUR input 0.25, output 0.5\u0003\u0000' }
			],
			[
				[{ price: [], status: true, name: '', provider: 7 }],
				{ facts: '\u0000\u0003\u0000\u0003warn\u0004True' }
			],
			[[null], { facts: '\u0000\u0003\u0000\u0003\u0000' }],
			[
				[{ reputation: { label: 'x' }, price: 7, name: [], provider: 0 }],
				{ facts: '0.00\u0004x\u0004\u00037\u0003\u0000' }
			],
			[
				[{ reputation: 0, price: [], status: 'active', provider: '12' }],
				{ facts: '\u0000\u0003\u0000\u0003good\u0004active' }
			],
			[
				[{ reputation: null, price: false, status: true, name: { a: 1 } }],
				{ facts: '\u0000\u0003\u0000\u0003warn\u0004True' }
			],
			[
				[
					{
						reputation: { label: 'x' },
						price: 7,
						status: 'active',
						name: "\u0391\u03a3\u0391\u03a3it's44",
						provider: false
					}
				],
				{ facts: '0.00\u0004x\u0004\u00037\u0003good\u0004active' }
			],
			[
				[{ reputation: { label: 'x' }, price: [], status: false, name: true }],
				{ facts: '0.00\u0004x\u0004\u0003\u0000\u0003\u0000' }
			],
			[[{}], { facts: '\u0000\u0003\u0000\u0003\u0000' }],
			[[{ reputation: 0, status: '', provider: '' }], { facts: '\u0000\u0003\u0000\u0003\u0000' }],
			[
				[{ reputation: { label: 'x' }, price: '', status: 1, name: ['x'], provider: '' }],
				{ facts: '0.00\u0004x\u0004\u0003\u0000\u0003warn\u00041' }
			],
			[
				[
					{
						reputation: { score: 0.875, label: '12', of: null },
						price: null,
						name: '12',
						provider: 0
					}
				],
				{ facts: '0.88\u000412\u0004\u0003\u0000\u0003\u0000' }
			],
			[
				[{ reputation: {}, status: {}, name: ['x'], provider: true }],
				{ facts: '\u0000\u0003\u0000\u0003\u0000' }
			],
			[[[]], { facts: '\u0000\u0003\u0000\u0003\u0000' }],
			[
				[{ reputation: {}, price: "it'sit's", status: 'active', name: ' sp ', provider: '' }],
				{ facts: "\u0000\u0003it'sit's\u0003good\u0004active" }
			],
			[
				[{ reputation: 0, price: false, status: {}, name: '' }],
				{ facts: '\u0000\u0003\u0000\u0003\u0000' }
			],
			[
				[
					{
						reputation: { score: 2.675, label: 'fair', of: 'provider' },
						price: 0,
						status: '',
						name: null,
						provider: ['x']
					}
				],
				{ facts: '2.67\u0004fair\u0004p\u0003\u0000\u0003\u0000' }
			],
			[[''], { facts: '\u0000\u0003\u0000\u0003\u0000' }],
			[
				[{ reputation: 0, price: true, name: 2.5, provider: '' }],
				{ facts: '\u0000\u0003True\u0003\u0000' }
			],
			[
				[{ reputation: {}, price: 'EUR input 0.25, output 0.5', name: 'word', provider: { a: 1 } }],
				{ facts: '\u0000\u0003EUR input 0.25, output 0.5\u0003\u0000' }
			],
			[
				[
					{
						reputation: { label: 'x' },
						price: 'free',
						status: 'active',
						name: {},
						provider: 'Acme AI'
					}
				],
				{ facts: '0.00\u0004x\u0004\u0003free\u0003good\u0004active' }
			],
			[
				[{ reputation: null, price: 'word\u0422\u0435\u0441\u0442', status: '', name: 0 }],
				{ facts: '\u0000\u0003word\u0422\u0435\u0441\u0442\u0003\u0000' }
			],
			[[{ price: {}, name: "it's", provider: 0 }], { facts: '\u0000\u0003\u0000\u0003\u0000' }],
			[
				[{ reputation: null, price: 1, status: 0, provider: "x'y(z)*!" }],
				{ facts: '\u0000\u00031\u0003\u0000' }
			],
			[
				[{ price: 1, status: '<b>x</b>', name: '', provider: 'Acme AI' }],
				{ facts: '\u0000\u00031\u0003warn\u0004<b>x</b>' }
			],
			[
				[{ reputation: 0, price: 'free', status: 'degraded', name: [], provider: [] }],
				{ facts: '\u0000\u0003free\u0003warn\u0004degraded' }
			],
			[
				[{ reputation: {}, price: false, status: '', name: { a: 1 }, provider: true }],
				{ facts: '\u0000\u0003\u0000\u0003\u0000' }
			],
			[
				[{ reputation: { label: 'x' }, price: true, status: 0 }],
				{ facts: '0.00\u0004x\u0004\u0003True\u0003\u0000' }
			],
			[[[]], { facts: '\u0000\u0003\u0000\u0003\u0000' }],
			[
				[{ reputation: 0, price: 0, status: '', name: '', provider: { a: 1 } }],
				{ facts: '\u0000\u0003\u0000\u0003\u0000' }
			],
			[
				[{ reputation: null, status: false, name: 'Model One', provider: 1 }],
				{ facts: '\u0000\u0003\u0000\u0003\u0000' }
			],
			[
				[{ reputation: { label: 'x' }, price: 1, status: 'active', name: 7, provider: {} }],
				{ facts: '0.00\u0004x\u0004\u00031\u0003good\u0004active' }
			],
			[
				[{ reputation: { label: 'x' }, status: 'active', provider: 0 }],
				{ facts: '0.00\u0004x\u0004\u0003\u0000\u0003good\u0004active' }
			],
			[[null], { facts: '\u0000\u0003\u0000\u0003\u0000' }],
			[
				[
					{
						reputation: { score: 2.675, label: 'fair', of: null },
						price: [],
						status: 'degraded',
						provider: 2.5
					}
				],
				{ facts: '2.67\u0004fair\u0004\u0003\u0000\u0003warn\u0004degraded' }
			]
		];
		for (const [given, parts] of cases) {
			const made = broker.factsOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('lists an item\u2019s interfaces as text, as _macros.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			interfaces: (m) => m.map((i: any) => `${i.protocol}\x02${i.url}\x01`).join('')
		};
		const cases: [any[], Record<string, unknown>][] = [
			[[{ interfaces: [] }], { interfaces: '' }],
			[
				[{ interfaces: [{ protocol: 'mcp', url: 'javascript:alert(1)' }] }],
				{ interfaces: 'mcp\u0002javascript:alert(1)\u0001' }
			],
			[[{}], { interfaces: '' }],
			[
				[
					{
						interfaces: [
							{ protocol: 2.5, url: '<b>x</b>' },
							{ protocol: 2.5, url: '74\u0422\u0435\u0441\u0442' },
							{ protocol: 'mcp', url: "x'y(z)*!" }
						]
					}
				],
				{
					interfaces:
						"2.5\u0002<b>x</b>\u00012.5\u000274\u0422\u0435\u0441\u0442\u0001mcp\u0002x'y(z)*!\u0001"
				}
			],
			[
				[{ interfaces: [{ protocol: 'mcp', url: 'javascript:alert(1)' }] }],
				{ interfaces: 'mcp\u0002javascript:alert(1)\u0001' }
			],
			[
				[
					{
						interfaces: [
							{ protocol: false, url: 1 },
							{ protocol: 2.5, url: 'javascript:alert(1)' },
							{ protocol: '\u0391\u03a3a & b', url: 'https://x.example/mcp' }
						]
					}
				],
				{
					interfaces:
						'False\u00021\u00012.5\u0002javascript:alert(1)\u0001\u0391\u03a3a & b\u0002https://x.example/mcp\u0001'
				}
			],
			[[{ interfaces: [] }], { interfaces: '' }],
			[
				[{ interfaces: [{ protocol: 1, url: '\u0422\u0435\u0441\u0442a & b' }] }],
				{ interfaces: '1\u0002\u0422\u0435\u0441\u0442a & b\u0001' }
			],
			[
				[
					{
						interfaces: [
							{ protocol: 'http', url: false },
							{ protocol: 1, url: '<b>x</b>' }
						]
					}
				],
				{ interfaces: 'http\u0002False\u00011\u0002<b>x</b>\u0001' }
			],
			[
				[{ interfaces: [{ protocol: 'mcp', url: '\u00e9t\u00e9' }] }],
				{ interfaces: 'mcp\u0002\u00e9t\u00e9\u0001' }
			],
			[
				[
					{
						interfaces: [
							{ protocol: '', url: 0 },
							{ protocol: false, url: '<b>x</b>' },
							{ protocol: 'mcp', url: 1 }
						]
					}
				],
				{ interfaces: '\u00020\u0001False\u0002<b>x</b>\u0001mcp\u00021\u0001' }
			],
			[[{ interfaces: [{ protocol: 'http', url: 1 }] }], { interfaces: 'http\u00021\u0001' }],
			[
				[
					{
						interfaces: [
							{ protocol: 0, url: ' sp ' },
							{ protocol: 1, url: null },
							{ protocol: ' sp ', url: null }
						]
					}
				],
				{ interfaces: '0\u0002 sp \u00011\u0002None\u0001 sp \u0002None\u0001' }
			],
			[
				[
					{
						interfaces: [
							{ protocol: '', url: 'javascript:alert(1)' },
							{ protocol: 'http', url: '<b>x</b>' },
							{ protocol: 'mcp', url: '<b>x</b>' }
						]
					}
				],
				{
					interfaces:
						'\u0002javascript:alert(1)\u0001http\u0002<b>x</b>\u0001mcp\u0002<b>x</b>\u0001'
				}
			],
			[
				[{ interfaces: [{ protocol: 'mcp', url: "87x'y(z)*!" }] }],
				{ interfaces: "mcp\u000287x'y(z)*!\u0001" }
			],
			[
				[
					{
						interfaces: [
							{ protocol: false, url: 'https://x.example/mcp' },
							{ protocol: 'mcp', url: '<b>x</b>' }
						]
					}
				],
				{ interfaces: 'False\u0002https://x.example/mcp\u0001mcp\u0002<b>x</b>\u0001' }
			],
			[
				[
					{
						interfaces: [
							{ protocol: false, url: 'https://x.example/mcp' },
							{ protocol: " sp it's", url: null },
							{ protocol: 'mcp', url: false }
						]
					}
				],
				{
					interfaces:
						"False\u0002https://x.example/mcp\u0001 sp it's\u0002None\u0001mcp\u0002False\u0001"
				}
			],
			[[{ interfaces: [] }], { interfaces: '' }],
			[[{ interfaces: [] }], { interfaces: '' }],
			[[{ interfaces: [{ protocol: 2.5, url: null }] }], { interfaces: '2.5\u0002None\u0001' }],
			[[{ interfaces: [{}] }], { interfaces: 'None\u0002None\u0001' }],
			[[{ interfaces: [] }], { interfaces: '' }],
			[[{ interfaces: [] }], { interfaces: '' }],
			[
				[
					{
						interfaces: [
							{ protocol: 0, url: 'javascript:alert(1)' },
							{ protocol: 'mcp', url: 'a/b?c=d&e#f' },
							{ protocol: 2.5, url: 'javascript:alert(1)' }
						]
					}
				],
				{
					interfaces:
						'0\u0002javascript:alert(1)\u0001mcp\u0002a/b?c=d&e#f\u00012.5\u0002javascript:alert(1)\u0001'
				}
			],
			[[{ interfaces: [] }], { interfaces: '' }],
			[
				[
					{
						interfaces: [
							{ protocol: 'mcp', url: '' },
							{ protocol: null, url: 1 }
						]
					}
				],
				{ interfaces: 'mcp\u0002\u0001None\u00021\u0001' }
			],
			[[{ interfaces: [] }], { interfaces: '' }],
			[[{ interfaces: [] }], { interfaces: '' }],
			[
				[{ interfaces: [{ protocol: 'http', url: 'https://x.example/mcp' }] }],
				{ interfaces: 'http\u0002https://x.example/mcp\u0001' }
			],
			[[{ interfaces: [] }], { interfaces: '' }],
			[[{ interfaces: [] }], { interfaces: '' }],
			[
				[
					{
						interfaces: [
							{ protocol: null, url: '<b>x</b>' },
							{ protocol: 'mcp', url: "\u0130x'y(z)*!" },
							{ protocol: 1, url: null }
						]
					}
				],
				{ interfaces: "None\u0002<b>x</b>\u0001mcp\u0002\u0130x'y(z)*!\u00011\u0002None\u0001" }
			],
			[
				[
					{
						interfaces: [
							{ protocol: 'http', url: '' },
							{ protocol: "\u00e9t\u00e9it's\u00e9t\u00e9", url: 'javascript:alert(1)' }
						]
					}
				],
				{
					interfaces:
						"http\u0002\u0001\u00e9t\u00e9it's\u00e9t\u00e9\u0002javascript:alert(1)\u0001"
				}
			],
			[
				[
					{
						interfaces: [
							{ protocol: 'http', url: false },
							{ protocol: 'a/b?c=d&e#f', url: 1 },
							{ protocol: 2.5, url: '<b>x</b>' }
						]
					}
				],
				{ interfaces: 'http\u0002False\u0001a/b?c=d&e#f\u00021\u00012.5\u0002<b>x</b>\u0001' }
			],
			[[{ interfaces: [{ protocol: 'mcp', url: 2.5 }] }], { interfaces: 'mcp\u00022.5\u0001' }],
			[
				[
					{
						interfaces: [
							{ protocol: 'http', url: 'javascript:alert(1)' },
							{ protocol: '38', url: 0 },
							{ protocol: 0, url: 'https://x.example/mcp' }
						]
					}
				],
				{
					interfaces:
						'http\u0002javascript:alert(1)\u000138\u00020\u00010\u0002https://x.example/mcp\u0001'
				}
			],
			[
				[{ interfaces: [{ protocol: 2.5, url: "\u0422\u0435\u0441\u0442 sp it's" }] }],
				{ interfaces: "2.5\u0002\u0422\u0435\u0441\u0442 sp it's\u0001" }
			],
			[[{ interfaces: [] }], { interfaces: '' }],
			[
				[{ interfaces: [{ protocol: 1, url: '<b>x</b>' }] }],
				{ interfaces: '1\u0002<b>x</b>\u0001' }
			],
			[[{ interfaces: [{ protocol: 'mcp', url: null }] }], { interfaces: 'mcp\u0002None\u0001' }],
			[
				[
					{
						interfaces: [
							{ protocol: 'http', url: '\u00e9t\u00e9' },
							{ protocol: null, url: 'https://x.example/mcp' }
						]
					}
				],
				{ interfaces: 'http\u0002\u00e9t\u00e9\u0001None\u0002https://x.example/mcp\u0001' }
			],
			[
				[{ interfaces: [{ protocol: 'mcp', url: true }, {}, { protocol: false, url: null }] }],
				{ interfaces: 'mcp\u0002True\u0001None\u0002None\u0001False\u0002None\u0001' }
			],
			[
				[
					{
						interfaces: [
							{ protocol: 'mcp', url: 'javascript:alert(1)' },
							{ protocol: 'mcp', url: null },
							{ protocol: 1, url: '<b>x</b>' }
						]
					}
				],
				{ interfaces: 'mcp\u0002javascript:alert(1)\u0001mcp\u0002None\u00011\u0002<b>x</b>\u0001' }
			],
			[
				[
					{
						interfaces: [
							{ protocol: '\u0391\u03a3', url: '<b>x</b>' },
							{ protocol: 'mcp', url: 'javascript:alert(1)' }
						]
					}
				],
				{ interfaces: '\u0391\u03a3\u0002<b>x</b>\u0001mcp\u0002javascript:alert(1)\u0001' }
			],
			[
				[{ interfaces: [{ protocol: 'mcp', url: 'https://x.example/mcp' }] }],
				{ interfaces: 'mcp\u0002https://x.example/mcp\u0001' }
			],
			[[{ interfaces: [{ protocol: 'mcp', url: null }] }], { interfaces: 'mcp\u0002None\u0001' }],
			[
				[
					{
						interfaces: [
							{ protocol: true, url: 'https://x.example/mcp' },
							{ protocol: 'mcp', url: 'https://x.example/mcp' },
							{ protocol: '', url: 'javascript:alert(1)' }
						]
					}
				],
				{
					interfaces:
						'True\u0002https://x.example/mcp\u0001mcp\u0002https://x.example/mcp\u0001\u0002javascript:alert(1)\u0001'
				}
			],
			[
				[
					{
						interfaces: [
							{ protocol: 0, url: '<b>x</b>' },
							{ protocol: 'http', url: '<b>x</b>' },
							{ protocol: 'mcp', url: '<b>x</b>' }
						]
					}
				],
				{ interfaces: '0\u0002<b>x</b>\u0001http\u0002<b>x</b>\u0001mcp\u0002<b>x</b>\u0001' }
			],
			[[{ interfaces: [] }], { interfaces: '' }],
			[
				[{ interfaces: [{ protocol: 0, url: 'javascript:alert(1)' }] }],
				{ interfaces: '0\u0002javascript:alert(1)\u0001' }
			]
		];
		for (const [given, parts] of cases) {
			const made = broker.interfacesOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});

	it('draws the overview as _overview.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			unconfigured: (m) => m.unconfigured,
			brokerError: (m) => m.brokerError,
			gatewayError: (m) => m.gatewayError,
			inUse: (m) =>
				m.inUse === null
					? null
					: m.inUse
							.map(
								(u: any) =>
									[
										u.use,
										u.name,
										u.uses ?? '\x00',
										u.mark ?? '\x00',
										u.resource ?? '\x00',
										facts(u.facts)
									].join('\x02') + '\x01'
							)
							.join(''),
			linked: (m) =>
				m.linked === null
					? null
					: m.linked
							.map(
								(r: any) =>
									[
										r.id,
										r.usedAs.map((x: string) => x + ',').join(''),
										r.resource,
										r.known === null
											? '\x00'
											: r.known === 'unknown'
												? 'unknown'
												: `name:${r.known.name}`,
										r.provider,
										facts(r.facts)
									].join('\x02') + '\x01'
							)
							.join('')
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{
						configured: true,
						in_use: [
							{ role: 'converter', name: 'a', enabled: 0 },
							{ role: 'security', name: 'b', enabled: [], listed: 0 }
						]
					}
				],
				{
					unconfigured: false,
					brokerError: null,
					gatewayError: null,
					inUse:
						'Document conversion\u0002a\u0002\u0000\u0002off\u0002\u0000\u0002\u0000\u0003\u0000\u0003\u0000\u0001Content-security second opinion\u0002b\u0002\u0000\u0002unlisted\u0002\u0000\u0002\u0000\u0003\u0000\u0003\u0000\u0001',
					linked: null
				}
			],
			[
				[{ configured: 1, gateway_error: 'x', in_use: [{ role: true, name: 1, listed: false }] }],
				{
					unconfigured: false,
					brokerError: null,
					gatewayError: 'x',
					inUse:
						'True\u00021\u0002\u0000\u0002\u0000\u0002\u0000\u0002\u0000\u0003\u0000\u0003\u0000\u0001',
					linked: null
				}
			],
			[
				[
					{
						configured: 0,
						broker_error: 'down',
						linked: [{ id: 'a', broker_resource_id: 'r', facts: null }]
					}
				],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: null,
					inUse: null,
					linked: 'a\u0002\u0002r\u0002\u0000\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0001'
				}
			],
			[
				[
					{
						configured: true,
						broker_error: '',
						linked: [{ id: 'a', broker_resource_id: 'r', facts: {}, used_as: ['converter', 0] }]
					}
				],
				{
					unconfigured: false,
					brokerError: null,
					gatewayError: null,
					inUse: null,
					linked:
						'a\u0002conversion,security,\u0002r\u0002unknown\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0001'
				}
			],
			[
				[
					{
						configured: true,
						broker_error: 'down',
						linked: [
							{ id: '\ud83d\ude00', broker_resource_id: 'r', facts: { name: 'N', provider: '' } }
						]
					}
				],
				{
					unconfigured: false,
					brokerError: 'down',
					gatewayError: null,
					inUse: null,
					linked:
						'\ud83d\ude00\u0002\u0002r\u0002name:N\u0002\u0002\u0000\u0003\u0000\u0003\u0000\u0001'
				}
			],
			[
				[{ configured: [], in_use: [{ role: '', name: 'x', uses: 0, broker_resource_id: 0 }] }],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: null,
					inUse:
						'\u0002x\u0002\u0000\u0002unlisted\u0002\u0000\u0002\u0000\u0003\u0000\u0003\u0000\u0001',
					linked: null
				}
			],
			[
				[
					{
						configured: false,
						broker_error: null,
						linked: [{ id: 'a', broker_resource_id: 'r', facts: null }]
					}
				],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: null,
					inUse: null,
					linked: 'a\u0002\u0002r\u0002\u0000\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0001'
				}
			],
			[
				[
					{
						configured: true,
						broker_error: null,
						linked: [{ id: 'a', broker_resource_id: 'r', facts: { name: 'N' } }]
					}
				],
				{
					unconfigured: false,
					brokerError: null,
					gatewayError: null,
					inUse: null,
					linked: 'a\u0002\u0002r\u0002name:N\u0002None\u0002\u0000\u0003\u0000\u0003\u0000\u0001'
				}
			],
			[
				[
					{
						configured: '12',
						broker_error: 'timed out',
						gateway_error: '',
						in_use: {},
						linked: null
					}
				],
				{
					unconfigured: false,
					brokerError: 'timed out',
					gatewayError: null,
					inUse: null,
					linked: null
				}
			],
			[
				[
					{
						configured: true,
						broker_error: 'timed out',
						gateway_error: 0,
						in_use: null,
						linked: ''
					}
				],
				{
					unconfigured: false,
					brokerError: 'timed out',
					gatewayError: null,
					inUse: null,
					linked: null
				}
			],
			[
				[{ configured: true, broker_error: null, in_use: {}, linked: '' }],
				{ unconfigured: false, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[{ configured: {}, gateway_error: 'refused', in_use: {}, linked: null }],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: 'refused',
					inUse: null,
					linked: null
				}
			],
			[
				[
					{
						configured: 1,
						broker_error: '',
						linked: [
							{
								used_as: 'ab',
								broker_resource_id: '',
								facts: {
									reputation: { label: 'x' },
									price: 2.5,
									status: ' sp ',
									name: false,
									provider: false
								}
							},
							{
								id: '',
								used_as: ['x', true],
								broker_resource_id: 'res_1',
								facts: { reputation: {}, price: 'free', name: 0, provider: 'Acme AI' }
							}
						]
					}
				],
				{
					unconfigured: false,
					brokerError: null,
					gatewayError: null,
					inUse: null,
					linked:
						'None\u0002security,security,\u0002\u0002name:False\u0002False\u00020.00\u0004x\u0004\u00032.5\u0003warn\u0004 sp \u0001\u0002security,security,\u0002res_1\u0002name:0\u0002Acme AI\u0002\u0000\u0003free\u0003\u0000\u0001'
				}
			],
			[
				[{ gateway_error: "x'y(z)*!\u0130" }],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: "x'y(z)*!\u0130",
					inUse: null,
					linked: null
				}
			],
			[
				[
					{
						configured: ['x'],
						broker_error: '<b>x</b>',
						gateway_error: 1,
						in_use: {},
						linked: [
							{
								id: 1,
								broker_resource_id: 'res_1',
								facts: { reputation: 0, price: [], status: '', name: '' }
							},
							{ id: '12', used_as: [], broker_resource_id: '12' },
							{
								id: {},
								used_as: ['converter', 'security'],
								broker_resource_id: 1,
								facts: { reputation: null, status: null, name: '', provider: '' }
							}
						]
					}
				],
				{ unconfigured: false, brokerError: '<b>x</b>', gatewayError: '1', inUse: null }
			],
			[
				[{ configured: 0, broker_error: null, gateway_error: '12', linked: null }],
				{ unconfigured: true, brokerError: null, gatewayError: '12', inUse: null, linked: null }
			],
			[
				[
					{
						configured: true,
						gateway_error: '',
						in_use: [
							{ enabled: null, facts: { price: '', status: [], name: "x'y(z)*!", provider: [] } }
						],
						linked: ''
					}
				],
				{
					unconfigured: false,
					brokerError: null,
					gatewayError: null,
					inUse:
						'None\u0002None\u0002\u0000\u0002unlisted\u0002\u0000\u0002\u0000\u0003\u0000\u0003\u0000\u0001',
					linked: null
				}
			],
			[
				[
					{
						configured: '',
						gateway_error: '\u0422\u0435\u0441\u0442',
						in_use: {},
						linked: [
							{
								used_as: ['security'],
								broker_resource_id: true,
								facts: { reputation: 0, price: 1, provider: null }
							},
							{
								id: '',
								used_as: ['converter', 'security'],
								broker_resource_id: 2.5,
								facts: { price: 'free', status: ['x'], provider: 'Acme AI' }
							}
						]
					}
				],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: '\u0422\u0435\u0441\u0442',
					inUse: null
				}
			],
			[
				[
					{
						configured: false,
						broker_error: '',
						gateway_error: null,
						in_use: {},
						linked: [
							{
								id: ['x'],
								used_as: ['converter'],
								broker_resource_id: '12',
								facts: { reputation: 0, price: '', name: '', provider: '' }
							},
							{
								id: '\ud83d\ude00<b>x</b>',
								used_as: ['converter'],
								broker_resource_id: 2.5,
								facts: []
							},
							{
								id: {},
								broker_resource_id: 'res_1',
								facts: { reputation: 0, price: 2.5, status: '', name: 7, provider: "x'y(z)*!" }
							}
						]
					}
				],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null }
			],
			[
				[{ configured: 7, broker_error: { a: 1 }, in_use: {}, linked: null }],
				{ unconfigured: false, gatewayError: null, inUse: null, linked: null }
			],
			[
				[
					{
						configured: null,
						broker_error: '',
						gateway_error: '12',
						in_use: [
							{
								role: 'extract',
								name: 2.5,
								uses: false,
								enabled: true,
								listed: { a: 1 },
								broker_resource_id: 2.5,
								facts: {
									reputation: { score: 0, label: 7, of: 'resource' },
									price: '',
									status: false,
									name: null,
									provider: 2.5
								}
							},
							{
								role: '',
								name: 'azure/gpt-5.4',
								uses: 7,
								enabled: 2.5,
								listed: false,
								broker_resource_id: ''
							}
						],
						linked: []
					}
				],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: '12',
					inUse:
						'extract\u00022.5\u0002\u0000\u0002\u0000\u00022.5\u00020.00\u00047\u0004\u0003\u0000\u0003\u0000\u0001\u0002azure/gpt-5.4\u00027\u0002\u0000\u0002\u0000\u0002\u0000\u0003\u0000\u0003\u0000\u0001',
					linked: null
				}
			],
			[
				[
					{
						configured: '',
						broker_error: 'timed out',
						gateway_error: ['x'],
						in_use: [
							{
								uses: '12',
								enabled: true,
								broker_resource_id: true,
								facts: { price: false, status: true, name: { a: 1 } }
							},
							null
						],
						linked: [
							{
								id: '',
								used_as: null,
								broker_resource_id: { a: 1 },
								facts: { reputation: 0, price: true, name: '', provider: '' }
							}
						]
					}
				],
				{ unconfigured: true, brokerError: null }
			],
			[
				[
					{
						configured: ' sp ',
						broker_error: 1,
						linked: [
							{
								id: ['x'],
								used_as: ['security'],
								broker_resource_id: 0,
								facts: {
									reputation: { label: 'x' },
									price: 'EUR input 0.25, output 0.5',
									status: false,
									name: '',
									provider: ''
								}
							}
						]
					}
				],
				{ unconfigured: false, brokerError: '1', gatewayError: null, inUse: null }
			],
			[
				[{ configured: null, broker_error: 'timed out', gateway_error: '', linked: '' }],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[{ configured: false, gateway_error: 'refused', in_use: [] }],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: 'refused',
					inUse: null,
					linked: null
				}
			],
			[
				[{ configured: false, gateway_error: '', in_use: '' }],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[
					{
						configured: true,
						broker_error: 'timed out',
						in_use: '',
						linked: [
							{
								id: ['x'],
								broker_resource_id: 'a/b?c=d&e#f',
								facts: { price: { a: 1 }, status: [], provider: '' }
							}
						]
					}
				],
				{ unconfigured: false, brokerError: 'timed out', gatewayError: null, inUse: null }
			],
			[
				[{ configured: true, broker_error: 'timed out', gateway_error: 0, in_use: null }],
				{
					unconfigured: false,
					brokerError: 'timed out',
					gatewayError: null,
					inUse: null,
					linked: null
				}
			],
			[
				[{ configured: '', broker_error: null, gateway_error: ['x'], in_use: null, linked: null }],
				{ unconfigured: true, brokerError: null, inUse: null, linked: null }
			],
			[
				[{ configured: 0, broker_error: 'timed out', gateway_error: 7, in_use: null, linked: '' }],
				{ unconfigured: true, brokerError: null, gatewayError: '7', inUse: null, linked: null }
			],
			[
				[{ configured: { a: 1 }, broker_error: 0, gateway_error: false, in_use: {}, linked: null }],
				{ unconfigured: false, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[{ configured: true }],
				{ unconfigured: false, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[{ configured: ['x'], broker_error: '12', in_use: [], linked: null }],
				{ unconfigured: false, brokerError: '12', gatewayError: null, inUse: null, linked: null }
			],
			[
				[
					{
						broker_error: 2.5,
						in_use: [
							null,
							{
								role: true,
								name: 0,
								uses: '',
								enabled: true,
								listed: 7,
								broker_resource_id: 'res_1',
								facts: {
									reputation: 0,
									price: true,
									status: 'degraded',
									name: 'Model One',
									provider: 1
								}
							}
						]
					}
				],
				{ unconfigured: true, brokerError: null, gatewayError: null, linked: null }
			],
			[
				[{ configured: 2.5, broker_error: 1, in_use: null, linked: '' }],
				{ unconfigured: false, brokerError: '1', gatewayError: null, inUse: null, linked: null }
			],
			[
				[{ configured: true, broker_error: null, gateway_error: 2.5, in_use: '' }],
				{ unconfigured: false, brokerError: null, gatewayError: '2.5', inUse: null, linked: null }
			],
			[
				[
					{
						configured: 7,
						broker_error: '',
						gateway_error: null,
						in_use: {},
						linked: [
							{
								id: '12',
								used_as: ['converter'],
								broker_resource_id: { a: 1 },
								facts: { reputation: null, price: 7, status: 1, name: {} }
							}
						]
					}
				],
				{ unconfigured: false, brokerError: null, gatewayError: null, inUse: null }
			],
			[
				[
					{
						configured: false,
						broker_error: '',
						gateway_error: 0,
						in_use: '',
						linked: [
							{
								id: true,
								used_as: ['x', true],
								broker_resource_id: true,
								facts: {
									reputation: 0,
									price: 'EUR input 0.25, output 0.5',
									status: 'active',
									name: 0,
									provider: '12'
								}
							}
						]
					}
				],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: null,
					inUse: null,
					linked:
						'True\u0002security,security,\u0002True\u0002name:0\u000212\u0002\u0000\u0003EUR input 0.25, output 0.5\u0003good\u0004active\u0001'
				}
			],
			[
				[
					{
						configured: false,
						broker_error: null,
						in_use: [
							{ uses: 2.5, enabled: 1, listed: '12', broker_resource_id: { a: 1 }, facts: 'x' }
						]
					}
				],
				{ unconfigured: true, brokerError: null, gatewayError: null, linked: null }
			],
			[
				[{ configured: { a: 1 }, gateway_error: 1, in_use: {} }],
				{ unconfigured: false, brokerError: null, gatewayError: '1', inUse: null, linked: null }
			],
			[
				[{ broker_error: 'timed out', gateway_error: null, in_use: null, linked: null }],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[
					{
						configured: '12',
						broker_error: {},
						gateway_error: {},
						in_use: [
							{
								role: 1,
								name: 'azure/gpt-5.4',
								uses: [],
								enabled: 7,
								broker_resource_id: {},
								facts: { price: 'EUR input 0.25, output 0.5', name: '12', provider: false }
							}
						],
						linked: ''
					}
				],
				{
					unconfigured: false,
					brokerError: null,
					gatewayError: null,
					inUse:
						'1\u0002azure/gpt-5.4\u0002\u0000\u0002unlisted\u0002\u0000\u0002\u0000\u0003EUR input 0.25, output 0.5\u0003\u0000\u0001',
					linked: null
				}
			],
			[
				[
					{
						configured: false,
						broker_error: null,
						gateway_error: false,
						in_use: null,
						linked: null
					}
				],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[
					{
						configured: [],
						broker_error: '',
						in_use: [
							{
								role: '',
								name: 2.5,
								listed: '12',
								broker_resource_id: 2.5,
								facts: {
									reputation: { score: 0.005, label: 'fair', of: true },
									price: 2.5,
									status: 'active',
									name: 7,
									provider: { a: 1 }
								}
							},
							{
								role: 'converter',
								name: false,
								uses: true,
								listed: false,
								broker_resource_id: 2.5,
								facts: { reputation: {}, price: 2.5, status: '', name: 'Model One' }
							},
							{
								role: true,
								name: 0,
								uses: '12',
								enabled: '\u00e9t\u00e9word',
								listed: 2.5,
								broker_resource_id: { a: 1 },
								facts: {
									reputation: { label: 'x' },
									price: 'free',
									status: 'worda/b?c=d&e#f',
									name: 'word17a/b?c=d&e#f',
									provider: 'Acme AI'
								}
							}
						],
						linked: [
							{
								id: 0,
								used_as: ['x', true],
								broker_resource_id: 7,
								facts: {
									reputation: { score: 2.675, label: '', of: true },
									price: 0,
									status: [],
									name: { a: 1 },
									provider: ''
								}
							}
						]
					}
				],
				{ unconfigured: true, brokerError: null, gatewayError: null }
			],
			[
				[{ configured: false, broker_error: 0, gateway_error: {}, in_use: '', linked: '' }],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[{ configured: true, broker_error: 'timed out', in_use: {}, linked: null }],
				{
					unconfigured: false,
					brokerError: 'timed out',
					gatewayError: null,
					inUse: null,
					linked: null
				}
			],
			[
				[
					{
						broker_error: 2.5,
						gateway_error: { a: 1 },
						in_use: [
							{
								role: 1,
								name: 'azure/gpt-5.4',
								uses: { a: 1 },
								enabled: 1,
								listed: null,
								broker_resource_id: '12',
								facts: { reputation: { label: 'x' }, price: 7, status: '', name: '', provider: 7 }
							},
							{
								role: 'extract',
								name: 'azure/gpt-5.4',
								uses: '12',
								enabled: "\u0391\u03a3x'y(z)*!",
								listed: false,
								broker_resource_id: ['x'],
								facts: { reputation: null, price: '12', status: '', name: 0, provider: null }
							}
						],
						linked: ''
					}
				],
				{ unconfigured: true, brokerError: null, linked: null }
			],
			[
				[{ configured: false, gateway_error: '', in_use: null, linked: null }],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[{ broker_error: { a: 1 }, gateway_error: 'refused', in_use: null, linked: '' }],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: 'refused',
					inUse: null,
					linked: null
				}
			],
			[
				[
					{
						configured: true,
						broker_error: null,
						gateway_error: 7,
						in_use: {},
						linked: [
							{
								id: true,
								used_as: ['security'],
								facts: {
									reputation: { score: true, label: true, of: true },
									price: { a: 1 },
									provider: { a: 1 }
								}
							},
							{
								id: false,
								used_as: [],
								facts: {
									reputation: { score: 0.875, label: [], of: 'resource' },
									price: '',
									status: 'active',
									name: '',
									provider: ''
								}
							}
						]
					}
				],
				{ unconfigured: false, brokerError: null, gatewayError: '7', inUse: null }
			],
			[
				[
					{
						configured: [],
						broker_error: 2.5,
						gateway_error: true,
						in_use: '',
						linked: [
							{ id: { a: 1 }, used_as: null, broker_resource_id: ['x'] },
							{
								id: '12',
								used_as: ['converter', 'security'],
								broker_resource_id: {},
								facts: {
									reputation: {},
									price: 'EUR input 0.25, output 0.5',
									name: {},
									provider: 'Acme AI'
								}
							}
						]
					}
				],
				{ unconfigured: true, brokerError: null, gatewayError: 'True', inUse: null }
			],
			[
				[
					{
						broker_error: {},
						gateway_error: '',
						linked: [
							{
								id: 'azure/gpt-5.4',
								used_as: 'ab',
								broker_resource_id: 7,
								facts: {
									reputation: { score: 0.875, label: {}, of: true },
									price: '',
									status: 'active',
									name: ''
								}
							},
							{ id: 0, used_as: ['converter'], broker_resource_id: {}, facts: [] }
						]
					}
				],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null }
			],
			[
				[{ configured: [], broker_error: [], gateway_error: 2.5, in_use: '', linked: [] }],
				{ unconfigured: true, brokerError: null, gatewayError: '2.5', inUse: null, linked: null }
			],
			[
				[{ broker_error: null, gateway_error: null, in_use: [], linked: null }],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[{ configured: '', broker_error: 7, gateway_error: '', in_use: '', linked: null }],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[{ configured: false, broker_error: '', gateway_error: ['x'], in_use: {}, linked: null }],
				{ unconfigured: true, brokerError: null, inUse: null, linked: null }
			],
			[
				[{ broker_error: '12', in_use: '', linked: [] }],
				{ unconfigured: true, brokerError: null, gatewayError: null, inUse: null, linked: null }
			],
			[
				[{ configured: false, gateway_error: 'refused', in_use: null, linked: '' }],
				{
					unconfigured: true,
					brokerError: null,
					gatewayError: 'refused',
					inUse: null,
					linked: null
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = broker.overviewOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});

	it('filters the catalogue as broker_catalogue did, and draws it as _catalogue.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			brokerError: (m) => m.brokerError,
			gatewayError: (m) => m.gatewayError,
			count: (m) => `${m.shown} of ${m.total}`,
			truncated: (m) => m.truncated,
			rows: (m) =>
				m.rows
					.map(
						(r: any) =>
							[r.name, r.id, r.kind, r.provider, facts(r.facts), r.call ?? '\x00'].join('\x02') +
							'\x01'
					)
					.join('')
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{
						items: [
							{ id: 'a', name: '\u039f\u0394\u03a5\u03a3\u03a3\u0395\u03a5\u03a3' },
							{ id: 'b', tags: ['\u0391\u03a3'] }
						]
					},
					'\u03bf\u03b4\u03c5\u03c3\u03c3\u03b5\u03c5\u03c2',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 2',
					truncated: false,
					rows: '\u039f\u0394\u03a5\u03a3\u03a3\u0395\u03a5\u03a3\u0002a\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', name: '\u039f\u0394\u03a5\u03a3\u03a3\u0395\u03a5\u03a3' },
							{ id: 'b', tags: ['\u0391\u03a3'] }
						]
					},
					'\u03b1\u03c2',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 2',
					truncated: false,
					rows: 'b\u0002b\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{ items: [{ id: 'a', name: '\u039f\u0394\u03a5\u03a3\u03a3\u0395\u03a5\u03a3' }] },
					'\u03c3',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 1',
					truncated: false,
					rows: '\u039f\u0394\u03a5\u03a3\u03a3\u0395\u03a5\u03a3\u0002a\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[{ items: [{ id: '\u0130x' }] }, 'i\u0307x', '', false],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 1',
					truncated: false,
					rows: '\u0130x\u0002\u0130x\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', provider: true },
							{ id: 'b', name: 0, summary: 1 }
						]
					},
					'true',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 2',
					truncated: false,
					rows: 'a\u0002a\u0002None\u0002True\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', tags: 'ab' },
							{ id: 'b', tags: { k1: 1 } }
						]
					},
					'b',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '2 of 2',
					truncated: false,
					rows: 'a\u0002a\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001b\u0002b\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', tags: 'ab' },
							{ id: 'b', tags: { k1: 1 } }
						]
					},
					'k1',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 2',
					truncated: false,
					rows: 'b\u0002b\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', kind: 'model', usage: { state: 'usable', call: 'x' } },
							{ id: 'b', kind: 'embedding', usage: null }
						]
					},
					'',
					'model',
					true
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 2',
					truncated: false,
					rows: 'a\u0002a\u0002model\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002x\u0001'
				}
			],
			[
				[{ items: [{ id: 'a', kind: 'tool' }] }, '', 'tool', false],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 1',
					truncated: false,
					rows: 'a\u0002a\u0002tool\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[{ items: [{ id: '\ud83d\ude00a' }, { id: 'b\ud83d\ude00' }] }, '\ud83d\ude00', '', false],
				{
					brokerError: null,
					gatewayError: null,
					count: '2 of 2',
					truncated: false,
					rows: '\ud83d\ude00a\u0002\ud83d\ude00a\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001b\ud83d\ude00\u0002b\ud83d\ude00\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[{ items: [{ id: 'a', usage: { state: 'usable' } }], broker_error: 'down' }, '', '', true],
				{
					brokerError: 'down',
					gatewayError: null,
					count: '1 of 1',
					truncated: false,
					rows: 'a\u0002a\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002None\u0001'
				}
			],
			[
				[{ items: [], truncated: 1 }, '', '', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: true, rows: '' }
			],
			[
				[{ items: [{ id: 'a' }, 'x', null, 5] }, 'zz', '', false],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{ name: '', id: 0 },
							{ name: null, id: null }
						]
					},
					'',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '2 of 2',
					truncated: false,
					rows: '0\u00020\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001None\u0002None\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', name: '\ua7cb' },
							{ id: 'b', name: '\u0264' }
						]
					},
					'\u0264',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 2',
					truncated: false,
					rows: '\u0264\u0002b\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', name: '\ua7cb' },
							{ id: 'b', name: '\u0264' }
						]
					},
					'\ua7cb',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 2',
					truncated: false,
					rows: '\ua7cb\u0002a\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', name: 'legal de' },
							{ id: 'b', name: 'legal' }
						]
					},
					'legal\u2003de',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 2',
					truncated: false,
					rows: 'legal de\u0002a\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', name: 'legal de' },
							{ id: 'b', name: 'legal' }
						]
					},
					'legal\u00a0de\u001c',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 2',
					truncated: false,
					rows: 'legal de\u0002a\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[{ items: [{ id: 'a' }, ['a'], [{ id: 'b' }]] }, '', '', false],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 1',
					truncated: false,
					rows: 'a\u0002a\u0002None\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', kind: 'model' },
							{ id: 'b', kind: 'embedding' },
							{ id: 'c', kind: 'tool' }
						]
					},
					'',
					'embedding',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 3',
					truncated: false,
					rows: 'b\u0002b\u0002embedding\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{ id: 'a', usage: { state: 'not_in_gateway' } },
							{ id: 'b', usage: { state: 'other' } }
						]
					},
					'',
					'',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 2', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{ id: 'a', name: 0 },
							{ id: 'b', provider: false },
							{ id: 'c', summary: 0.0 }
						]
					},
					'0',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{ id: 'a', name: 0 },
							{ id: 'b', provider: false },
							{ id: 'c', summary: 0.0 }
						]
					},
					'false',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: false, rows: '' }
			],
			[
				[{ items: [], truncated: [] }, '\u0130', 'tool', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[{ items: 'ab' }, '\u0422\u0435\u0441\u0442', 'tool', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 2.5,
								name: 0,
								upstream_id: 1,
								tags: [],
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								price: 7,
								status: { a: 1 },
								reputation: null
							},
							{
								id: false,
								name: 'One Model',
								provider: 2.5,
								summary: 2.5,
								upstream_id: false,
								tags: { k: 1 },
								kind: '',
								status: '',
								reputation: null
							}
						],
						truncated: {},
						broker_error: 2.5,
						gateway_error: ''
					},
					'true',
					'model',
					false
				],
				{ brokerError: '2.5', gatewayError: null, count: '0 of 2', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 1,
								name: true,
								provider: '',
								summary: 'a/b?c=d&e#f',
								upstream_id: 0,
								tags: 'ab',
								kind: null,
								usage: { state: 'not_in_gateway', call: null },
								price: 1,
								status: 'active',
								reputation: null
							},
							{
								name: 'One Model',
								provider: '',
								summary: true,
								upstream_id: 1,
								tags: [],
								kind: '',
								usage: { state: 'not_in_gateway', call: null },
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: null,
								name: 'One Model',
								provider: 2.5,
								summary: 0,
								upstream_id: 0,
								tags: [],
								kind: 'tool',
								usage: { state: 'not_in_gateway', call: null },
								status: '46a/b?c=d&e#f',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: '',
								name: 1,
								provider: null,
								summary: 'German legal texts',
								upstream_id: 0,
								tags: { k: 1 },
								kind: 'model',
								usage: { state: 'usable' },
								price: true,
								status: null,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: false,
								provider: "it's",
								summary: 2.5,
								upstream_id: 0,
								tags: 'ab',
								kind: 'tool',
								usage: {},
								price: '12',
								status: true
							}
						]
					},
					'\u03b1\u03c2',
					'x',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: false,
								provider: '',
								summary: '<b>x</b>',
								upstream_id: true,
								tags: ['legal', 'de'],
								kind: '',
								usage: { state: 'not_in_gateway', call: null },
								price: '',
								status: true,
								reputation: null
							}
						],
						truncated: 1,
						broker_error: '',
						gateway_error: 7
					},
					"x'y",
					'x',
					true
				],
				{ brokerError: null, gatewayError: '7', count: '0 of 1', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: true,
								name: false,
								provider: true,
								summary: '',
								upstream_id: null,
								tags: [],
								kind: 'tool',
								usage: { state: 'usable' },
								price: false,
								status: { a: 1 },
								reputation: null
							},
							{
								id: false,
								name: 'One Model',
								provider: 'Acme AI',
								summary: '',
								upstream_id: 2.5,
								tags: 'ab',
								kind: 'model',
								usage: { state: 'usable' },
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 0,
								tags: ['word'],
								usage: { state: 'not_in_gateway', call: null },
								price: { a: 1 },
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 1,
								name: null,
								provider: 0,
								summary: 0,
								upstream_id: true,
								tags: 'ab',
								kind: '',
								usage: { state: 'usable' },
								price: '',
								status: 1,
								reputation: null
							},
							{
								id: false,
								name: 1,
								summary: 'German legal texts',
								upstream_id: 'acme/one',
								tags: [],
								kind: '',
								usage: { state: 'usable', call: 'acme/one' },
								price: '',
								status: ['x'],
								reputation: null
							},
							{
								id: 0,
								provider: true,
								tags: ["x'y(z)*!"],
								kind: 'tool',
								usage: null,
								price: [],
								status: {},
								reputation: null
							}
						],
						truncated: []
					},
					'model:',
					'x',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 6', truncated: false, rows: '' }
			],
			[
				[{ items: { a: 1 } }, '  ', 'embedding', true],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: '',
								name: 1,
								provider: 'Acme AI',
								summary: 2.5,
								tags: { k: 1 },
								kind: null,
								price: 7,
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 1,
								provider: 1,
								summary: 2.5,
								upstream_id: null,
								tags: [],
								kind: 'embedding',
								usage: { state: 'usable', call: 'acme/one' },
								price: '',
								status: { a: 1 },
								reputation: null
							},
							{
								id: false,
								name: 2.5,
								provider: null,
								summary: 'German legal texts',
								upstream_id: 0,
								tags: ['\u0391\u03a3'],
								usage: null,
								status: false
							},
							{
								id: 2.5,
								provider: true,
								summary: 2.5,
								upstream_id: null,
								tags: [],
								kind: null,
								usage: null,
								price: false,
								status: 'active',
								reputation: null
							},
							{
								id: 1,
								name: 2.5,
								provider: 'Acme AI',
								summary: false,
								upstream_id: null,
								tags: ['legal', 'de'],
								kind: null,
								usage: null,
								price: '',
								status: []
							}
						],
						truncated: 2.5
					},
					'\u0422\u0435\u0441\u0442',
					'model',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: 0,
								provider: 'word',
								summary: null,
								upstream_id: '',
								tags: ['\u0391\u03a3'],
								price: 2.5,
								status: '12',
								reputation: null
							},
							{
								id: true,
								name: 'One Model',
								provider: false,
								summary: 0,
								upstream_id: '\u0130a & b\u0422\u0435\u0441\u0442',
								tags: 'ab',
								kind: 'tool',
								usage: { state: 'usable' },
								price: ['x'],
								status: 0,
								reputation: null
							},
							'x',
							null,
							{
								id: 'model:acme/one',
								name: 0,
								provider: 2.5,
								kind: 'embedding',
								usage: {},
								price: '',
								status: 0,
								reputation: { score: 0.5, label: 'fair' }
							},
							5
						],
						truncated: [],
						gateway_error: 2.5
					},
					'a/b?c=d&e#f',
					'x',
					true
				],
				{ brokerError: null, gatewayError: '2.5', count: '0 of 3', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: '',
								name: true,
								provider: 0,
								summary: 0,
								upstream_id: 'acme/one',
								tags: ["x'y(z)*!"],
								kind: 'embedding',
								price: "it's",
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: true,
								name: 'One Model',
								provider: '',
								summary: "29it's",
								upstream_id: true,
								tags: [],
								kind: null,
								usage: { state: 'usable', call: 'acme/one' },
								price: {},
								status: 7,
								reputation: null
							},
							{
								id: 0,
								name: '\u00e9t\u00e9a/b?c=d&e#f',
								provider: 0,
								summary: true,
								upstream_id: 1,
								tags: [],
								kind: '',
								usage: { state: 'not_in_gateway', call: null },
								status: 1,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 0,
								provider: true,
								upstream_id: '',
								tags: ['\u0391\u03a3'],
								kind: null,
								usage: { state: 'usable' },
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: 2.5,
						broker_error: ['x']
					},
					'\u0422\u0435\u0441\u0442',
					'',
					false
				],
				{ gatewayError: null, count: '0 of 4', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							null,
							{
								id: '',
								name: true,
								provider: 1,
								summary: false,
								tags: 'ab',
								kind: 'model',
								status: '',
								reputation: null
							}
						],
						truncated: true
					},
					'\u00df',
					'tool',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 1,
								provider: '',
								upstream_id: null,
								tags: null,
								kind: 'tool',
								price: ' sp ',
								status: '',
								reputation: null
							},
							{
								id: 'model:acme/one',
								name: 1,
								summary: "x'y(z)*!\u0391\u03a3",
								tags: [],
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								price: '12',
								reputation: null
							}
						]
					},
					'ONE',
					'x',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 2', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: 'One Model',
								provider: '\u0391\u03a3\u00e9t\u00e9',
								summary: 2.5,
								upstream_id: false,
								kind: 'embedding',
								usage: {},
								price: true,
								status: 2.5,
								reputation: null
							},
							{
								id: false,
								name: null,
								summary: null,
								upstream_id: 'acme/one',
								tags: [],
								kind: 'tool',
								usage: { state: 'not_in_gateway', call: null },
								price: 0,
								status: 7
							},
							{
								id: 'model:acme/one',
								name: 'a/b?c=d&e#f',
								provider: 0,
								tags: 'ab',
								kind: 'tool',
								usage: { state: 'usable' },
								price: { a: 1 },
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: "x'y(z)*!",
								name: null,
								provider: false,
								summary: null,
								upstream_id: 'acme/one',
								tags: ['\u0391\u03a3'],
								kind: 'tool',
								usage: null,
								price: '',
								status: null,
								reputation: null
							},
							{
								provider: 2.5,
								summary: "\u00e9t\u00e9it'sa/b?c=d&e#f",
								upstream_id: 0,
								tags: 'ab',
								kind: '',
								usage: { state: 'usable' },
								price: 'EUR 1',
								status: '12',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: ['x']
					},
					'acme ai',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: true, rows: '' }
			],
			[
				[{ items: { a: 1 } }, "\u0130x'y(z)*!", 'x', true],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: null,
								name: false,
								provider: 'Acme AI',
								summary: "\u00e9t\u00e9x'y(z)*!",
								upstream_id: 'acme/one',
								kind: 'model',
								usage: null,
								price: 'EUR 1',
								status: ['x'],
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 2.5,
								provider: false,
								summary: true,
								upstream_id: 'acme/one',
								tags: ['legal', 'de'],
								usage: { state: 'not_in_gateway', call: null },
								price: 'EUR 1',
								status: { a: 1 },
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: null,
								name: 0,
								provider: '',
								upstream_id: 1,
								tags: 'ab',
								kind: null,
								usage: null,
								price: '',
								status: '<b>x</b>',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: 2.5,
								provider: 'Acme AI',
								tags: { k: 1 },
								kind: 'tool',
								usage: { state: 'usable' },
								price: null,
								status: 1,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: 7,
						broker_error: {}
					},
					'\u03c3',
					'embedding',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 4', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 0,
								provider: true,
								summary: false,
								upstream_id: null,
								tags: { k: 1 },
								kind: 'embedding',
								usage: { state: 'usable' },
								status: true,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: "it'sit's",
								name: 'One Model',
								provider: 1,
								summary: 2.5,
								upstream_id: 'acme/one',
								tags: { k: 1 },
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								price: '10<b>x</b>',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: null,
								provider: false,
								upstream_id: 2.5,
								tags: ['\u0391\u03a3'],
								usage: { state: 'usable', call: false },
								price: '',
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 0,
								provider: '',
								summary: 1,
								upstream_id: 1,
								usage: { state: 'not_in_gateway', call: null },
								price: 'EUR 1',
								status: false,
								reputation: null
							},
							{
								id: true,
								summary: null,
								upstream_id: 0,
								tags: ["\ud83d\ude00it's"],
								kind: 'model',
								reputation: null
							},
							{
								name: 'a/b?c=d&e#f',
								provider: 'Acme AI',
								summary: 'German legal texts',
								upstream_id: '',
								tags: [],
								kind: 'tool',
								usage: { state: 'usable' },
								price: { a: 1 },
								status: 'active',
								reputation: null
							}
						],
						truncated: 0
					},
					'acme ai',
					'model',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 6', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: 'One Model',
								provider: '\u0422\u0435\u0441\u0442 sp 42',
								summary: 'German legal texts',
								upstream_id: true,
								tags: 'ab',
								kind: null,
								usage: { state: 'usable' },
								price: 7,
								reputation: null
							},
							{
								id: 0,
								name: true,
								provider: false,
								summary: 0,
								upstream_id: '',
								tags: ['legal', 'de'],
								kind: 'embedding',
								usage: null,
								price: null,
								status: null,
								reputation: null
							},
							{
								id: '',
								name: '',
								provider: 'Acme AI',
								summary: true,
								upstream_id: 'acme/one',
								tags: { k: 1 },
								kind: 'tool',
								usage: { state: 'not_in_gateway', call: null },
								price: { a: 1 },
								status: false,
								reputation: { score: 0.5, label: 'fair' }
							},
							null
						],
						truncated: '12'
					},
					'ONE',
					'embedding',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								provider: 'Acme AI',
								summary: '',
								tags: { k: 1 },
								kind: 'tool',
								usage: { state: 'usable', call: 1 },
								price: { a: 1 },
								status: {}
							},
							{
								id: false,
								name: 'One Model',
								provider: '',
								summary: null,
								upstream_id: true,
								kind: '',
								usage: { state: 'usable', call: null },
								status: false,
								reputation: null
							},
							{
								name: 'One Model',
								provider: 'Acme AI',
								summary: 'German legal texts',
								upstream_id: 1,
								tags: null,
								kind: '',
								price: 2.5,
								status: false,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: " sp x'y(z)*!",
								name: true,
								provider: 'a & b',
								summary: '',
								upstream_id: 0,
								tags: ['<b>x</b>'],
								kind: '',
								usage: { state: 'usable' },
								price: 'EUR 1',
								status: ''
							}
						],
						truncated: true
					},
					"x'y",
					'embedding',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 4', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: '\ud83d\ude0034',
								name: true,
								provider: 'Acme AI',
								summary: 0,
								upstream_id: true,
								kind: null,
								usage: { state: 'usable' },
								price: 'a/b?c=d&e#f',
								status: 1,
								reputation: null
							},
							{
								provider: 2.5,
								summary: false,
								upstream_id: 1,
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								price: [],
								status: false,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 2.5,
								name: 'One Model',
								provider: null,
								summary: 0,
								upstream_id: 1,
								kind: '',
								usage: {},
								price: '\u00e9t\u00e9<b>x</b>',
								status: 'active'
							},
							{
								id: true,
								name: false,
								summary: 1,
								tags: ['legal', 'de'],
								kind: '',
								price: true,
								status: 'active',
								reputation: null
							}
						],
						truncated: { a: 1 },
						broker_error: 0
					},
					'a b',
					'',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 4', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 'a/b?c=d&e#f',
								name: 'One Model',
								provider: 0,
								summary: true,
								tags: ['\u0391\u03a3'],
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								price: {},
								status: '',
								reputation: null
							},
							{
								id: false,
								name: 'One Model',
								provider: 'word',
								summary: true,
								upstream_id: 2.5,
								tags: 'ab',
								kind: '',
								usage: { state: 'usable' },
								price: 0,
								reputation: null
							}
						],
						truncated: true
					},
					"x'y",
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 2', truncated: true, rows: '' }
			],
			[
				[{ items: [], truncated: true, broker_error: false }, 'one', 'tool', true],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: '',
								provider: 1,
								summary: true,
								tags: { k: 1 },
								usage: { state: 'usable' },
								status: ['x'],
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: true,
								name: '\ud83d\ude00',
								summary: '\u0130\ud83d\ude00\u0130<b>x</b>',
								upstream_id: null,
								tags: ['\u0391\u03a3'],
								usage: {},
								price: false,
								status: 1,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: "x'y(z)*!",
								provider: 0,
								summary: null,
								upstream_id: 2.5,
								tags: ["it's9"],
								kind: null,
								usage: {},
								price: false,
								status: ' sp \ud83d\ude00\u0422\u0435\u0441\u0442',
								reputation: null
							},
							'x',
							{
								name: 'One Model',
								provider: 'Acme AI',
								summary: '',
								upstream_id: 1,
								tags: { k: 1 },
								kind: 'tool',
								price: true,
								status: true,
								reputation: null
							}
						],
						truncated: '12',
						broker_error: '\u0130a/b?c=d&e#f'
					},
					'legal de',
					'',
					false
				],
				{
					brokerError: '\u0130a/b?c=d&e#f',
					gatewayError: null,
					count: '0 of 4',
					truncated: true,
					rows: ''
				}
			],
			[
				[
					{
						items: [
							{
								id: 2.5,
								name: '',
								provider: 2.5,
								summary: 0,
								tags: ['\u0391\u03a3'],
								kind: 'embedding',
								usage: {},
								price: 0,
								status: '',
								reputation: null
							},
							{
								id: 2.5,
								name: true,
								provider: '',
								summary: '',
								upstream_id: true,
								tags: null,
								kind: 'model',
								usage: null,
								price: 'EUR 1',
								status: '12',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 1,
								name: false,
								provider: '',
								summary: 2.5,
								upstream_id: 'acme/one',
								tags: [' sp a/b?c=d&e#f'],
								kind: '',
								usage: { state: 'usable', call: [] },
								price: 1,
								status: {},
								reputation: null
							},
							{
								id: 0,
								name: '\ud83d\ude00\u00e9t\u00e9',
								provider: 'Acme AI',
								summary: 1,
								tags: 'ab',
								usage: { state: 'not_in_gateway', call: null },
								price: '12',
								status: {}
							},
							null
						],
						truncated: null
					},
					'one',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '1 of 4', truncated: false }
			],
			[
				[{ items: [], truncated: '\u00e9t\u00e9word' }, '\ud83d\ude00', 'model', true],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							['a'],
							{
								id: true,
								name: 'a & b',
								provider: 'Acme AI',
								summary: '',
								upstream_id: '\ud83d\ude00\ud83d\ude00a/b?c=d&e#f',
								kind: '',
								price: '',
								status: ['x'],
								reputation: null
							}
						],
						truncated: 2.5
					},
					'\u00e9t\u00e9a & b',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 1,
								provider: 0,
								upstream_id: false,
								tags: ["\u0422\u0435\u0441\u0442x'y(z)*!"],
								usage: { state: 'usable', call: 2.5 },
								price: '',
								status: '12',
								reputation: null
							}
						],
						truncated: null,
						broker_error: true
					},
					'model:',
					'',
					false
				],
				{ brokerError: 'True', gatewayError: null, count: '0 of 1', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: '',
								name: false,
								provider: true,
								tags: 'ab',
								usage: { state: 'not_in_gateway', call: null },
								price: 'EUR 1',
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: '',
								summary: 2.5,
								upstream_id: null,
								tags: ["it's"],
								kind: '',
								price: 2.5,
								status: '12',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: true,
						gateway_error: ''
					},
					'\u0130',
					'tool',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 2', truncated: true, rows: '' }
			],
			[
				[{ items: 'ab' }, 'one', 'x', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								provider: 1,
								summary: 2.5,
								upstream_id: null,
								tags: ['\u0391\u03a3'],
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								status: 1,
								reputation: null
							},
							{
								id: "it'sa/b?c=d&e#f",
								name: 0,
								provider: false,
								summary: 1,
								upstream_id: 'acme/one',
								kind: 'model',
								usage: null,
								price: '',
								status: 7,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: 1
					},
					'2.5',
					'',
					false
				],
				{
					brokerError: null,
					gatewayError: null,
					count: '1 of 2',
					truncated: true,
					rows: 'None\u0002None\u0002embedding\u00021\u0002\u0000\u0003\u0000\u0003warn\u00041\u0002\u0000\u0001'
				}
			],
			[
				[
					{
						items: [
							{
								id: true,
								name: true,
								provider: 2.5,
								summary: true,
								upstream_id: false,
								tags: ['a/b?c=d&e#f'],
								kind: 'tool',
								usage: null,
								price: '',
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: null,
								name: 0,
								provider: '\u0422\u0435\u0441\u0442',
								summary: '',
								tags: null,
								usage: { state: 'not_in_gateway', call: null },
								price: [],
								status: {},
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 0,
								name: false,
								provider: true,
								summary: false,
								upstream_id: 'acme/one',
								tags: ['legal', 'de'],
								usage: { state: 'usable', call: 'acme/one' },
								price: '',
								status: false,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						broker_error: []
					},
					'\u0130',
					'x',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 2.5,
								name: 'One Model',
								summary: 2.5,
								tags: [],
								kind: 'tool',
								usage: { state: 'usable', call: true },
								price: ' sp \u0422\u0435\u0441\u0442',
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							null,
							{
								name: '\ud83d\ude00\ud83d\ude00a/b?c=d&e#f',
								provider: null,
								upstream_id: null,
								tags: { k: 1 },
								kind: 'model',
								usage: null,
								price: 0,
								status: 'active'
							}
						],
						truncated: 1,
						broker_error: '',
						gateway_error: {}
					},
					'model:',
					'',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 2', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: true,
								upstream_id: 1,
								tags: ['legal', 'de'],
								kind: 'model',
								usage: null,
								status: ''
							},
							{
								id: null,
								name: 0,
								provider: '',
								upstream_id: '\ud83d\ude00a & b',
								tags: null,
								kind: 'embedding',
								usage: { state: 'usable', call: 0 },
								price: 'EUR 1'
							}
						],
						truncated: { a: 1 }
					},
					'true',
					'embedding',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 2', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: true,
								name: false,
								summary: 2.5,
								upstream_id: null,
								tags: ['legal', 'de'],
								kind: '',
								usage: null,
								price: '',
								status: '12'
							},
							{
								id: 1,
								name: 'a & b',
								provider: 'Acme AI',
								summary: 'a/b?c=d&e#f',
								upstream_id: 'acme/one',
								tags: ['\u0391\u03a3'],
								kind: 'model',
								usage: null,
								price: '',
								status: '<b>x</b>',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 2.5,
								name: 'One Model',
								summary: 0,
								upstream_id: '70\u0422\u0435\u0441\u0442 sp ',
								kind: 'model',
								usage: {},
								price: {},
								status: 'active'
							},
							{
								id: null,
								name: null,
								provider: 0,
								summary: 0,
								upstream_id: 2.5,
								tags: null,
								kind: '',
								usage: null,
								price: { a: 1 },
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							['a'],
							{
								id: false,
								name: 'a & b\u0391\u03a3',
								provider: 0,
								summary: null,
								upstream_id: '',
								tags: ['\u0391\u03a3'],
								kind: null,
								usage: { state: 'usable' },
								price: 7,
								status: true,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: false,
						broker_error: []
					},
					'',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '5 of 5', truncated: false }
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: 2.5,
								provider: 'Acme AI',
								summary: 0,
								upstream_id: 'acme/one',
								tags: [],
								kind: 'model',
								usage: {},
								price: 'EUR 1',
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 1,
								provider: 'Acme AI',
								summary: '',
								upstream_id: false,
								tags: null,
								kind: 'tool',
								usage: { state: 'usable' },
								price: {},
								status: ['x']
							},
							{
								id: null,
								name: null,
								provider: true,
								summary: '\u0422\u0435\u0441\u044297',
								upstream_id: 'acme/one',
								tags: { k: 1 },
								kind: 'tool',
								usage: { state: 'usable' },
								price: {},
								status: 7,
								reputation: null
							},
							{
								id: 2.5,
								name: 1,
								provider: null,
								summary: "it's",
								upstream_id: 'acme/one',
								tags: ['\u0422\u0435\u0441\u0442'],
								usage: null,
								status: null,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 1,
								summary: true,
								upstream_id: null,
								tags: [],
								kind: 'tool',
								usage: { state: 'not_in_gateway', call: null },
								price: '',
								status: 0,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								provider: '',
								summary: false,
								upstream_id: 'acme/one',
								tags: ['legal', 'de'],
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								price: 'EUR 1',
								status: null,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: ''
					},
					'model:',
					'embedding',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 6', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: 0,
								provider: '',
								summary: 0,
								upstream_id: 'acme/one',
								tags: 'ab',
								kind: null,
								status: 7,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: true,
								name: 'One Model',
								provider: '',
								summary: true,
								upstream_id: false,
								tags: ['legal', 'de'],
								usage: {},
								price: {},
								status: 1
							},
							{
								id: true,
								name: null,
								provider: null,
								summary: 2.5,
								upstream_id: 2.5,
								tags: ['legal', 'de'],
								kind: 'model',
								usage: { state: 'usable', call: 2.5 },
								price: 0,
								status: { a: 1 },
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: false,
								name: 'One Model',
								provider: 2.5,
								summary: 2.5,
								upstream_id: 1,
								tags: ['legal', 'de'],
								kind: 'model',
								usage: { state: 'usable', call: 1 },
								price: true,
								status: 2.5,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: false,
								summary: false,
								upstream_id: true,
								kind: 'tool',
								usage: { state: 'usable', call: 'acme/one' },
								price: '',
								status: 2.5,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: 1,
								provider: false,
								summary: 0,
								upstream_id: true,
								tags: { k: 1 },
								kind: '',
								usage: { state: 'usable' },
								price: '12',
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: false
					},
					'zz',
					'',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 6', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: true,
								name: null,
								provider: 0,
								summary: 1,
								kind: null,
								usage: { state: 'usable' },
								price: null,
								status: 'active',
								reputation: null
							},
							{
								id: '',
								provider: 0,
								summary: false,
								tags: 'ab',
								kind: 'model',
								usage: {},
								price: { a: 1 },
								status: false,
								reputation: null
							},
							{
								id: 1,
								name: 2.5,
								provider: 2.5,
								summary: null,
								upstream_id: 0,
								tags: ['\u0391\u03a3'],
								kind: null,
								usage: null,
								price: true,
								status: 'active',
								reputation: null
							}
						],
						truncated: '',
						broker_error: '',
						gateway_error: ''
					},
					'<b>',
					'x',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: 2.5,
								provider: 'Acme AI',
								summary: 'a & b sp ',
								usage: null,
								price: '12',
								status: '\u0130\ud83d\ude00word<b>x</b>',
								reputation: null
							},
							{
								id: 'model:acme/one',
								provider: '',
								summary: 1,
								upstream_id: true,
								tags: ['\u0391\u03a3'],
								usage: { state: 'usable' },
								price: true,
								status: null,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: true,
								name: false,
								provider: "\ud83d\ude00it's",
								tags: null,
								kind: 'model',
								usage: { state: 'usable', call: 0 },
								price: 2.5,
								status: '12'
							},
							{
								id: 'model:acme/one',
								provider: '91',
								summary: 1,
								tags: ['\u0391\u03a3'],
								kind: null,
								usage: {},
								price: '',
								status: '',
								reputation: null
							},
							{
								id: 1,
								name: 2.5,
								summary: 'German legal texts',
								upstream_id: 0,
								tags: ['\u0391\u03a3'],
								kind: '',
								price: 'EUR 1',
								status: false,
								reputation: null
							},
							{
								id: 0,
								provider: null,
								tags: { k: 1 },
								kind: null,
								usage: { state: 'usable' },
								status: false,
								reputation: { score: 0.5, label: 'fair' }
							}
						]
					},
					'a b',
					'model',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 6', truncated: false, rows: '' }
			],
			[
				[{ items: [], truncated: '' }, 'ONE', 'x', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 0,
								name: null,
								provider: false,
								summary: 1,
								upstream_id: '',
								tags: ['legal', 'de'],
								kind: 'tool',
								usage: { state: 'not_in_gateway', call: null },
								price: true,
								status: {},
								reputation: null
							},
							{
								id: null,
								name: 2.5,
								provider: 2.5,
								summary: null,
								upstream_id: false,
								tags: [],
								usage: { state: 'usable' },
								price: 1,
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							5,
							{
								id: true,
								name: false,
								summary: "\ud83d\ude001\u0130\u0130it's",
								upstream_id: true,
								tags: { k: 1 },
								kind: 'tool',
								usage: null,
								price: 7,
								status: false,
								reputation: null
							}
						]
					},
					'\ud83d\ude00',
					'tool',
					false
				],
				{ brokerError: null, gatewayError: null, count: '1 of 3', truncated: false }
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: 1,
								provider: '',
								summary: 'German legal texts',
								upstream_id: true,
								tags: ['\u0391\u03a3'],
								usage: { state: 'usable' },
								price: true,
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: '',
								name: 1,
								provider: 0,
								summary: 'German legal texts',
								upstream_id: false,
								tags: ['word'],
								kind: 'model',
								usage: null,
								price: 'EUR 1',
								status: 2.5,
								reputation: null
							},
							5,
							{
								id: null,
								provider: '',
								summary: 'German legal texts',
								upstream_id: true,
								usage: { state: 'usable', call: '' },
								price: [],
								status: { a: 1 }
							}
						],
						truncated: ['x']
					},
					'\u0422\u0435\u0441\u0442',
					'model',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 1,
								name: true,
								provider: 'Acme AI',
								summary: '',
								upstream_id: 1,
								tags: ["x'y(z)*!"],
								kind: '',
								usage: null,
								price: ['x'],
								status: { a: 1 },
								reputation: null
							},
							{
								id: '',
								provider: 1,
								summary: null,
								upstream_id: '',
								tags: 'ab',
								kind: '',
								usage: { state: 'usable' },
								price: '',
								status: false,
								reputation: null
							},
							{
								id: 'model:acme/one',
								name: 1,
								provider: 0,
								summary: '62',
								upstream_id: 'acme/one',
								kind: '',
								usage: {},
								price: {},
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: 2.5
					},
					'2.5',
					'',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: '\ud83d\ude00a/b?c=d&e#f',
								provider: null,
								upstream_id: false,
								tags: ['legal', 'de'],
								kind: 'tool',
								usage: { state: 'usable' },
								price: {},
								status: 7,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: '',
								name: true,
								provider: 2.5,
								summary: false,
								upstream_id: false,
								tags: ['legal', 'de'],
								kind: 'embedding',
								usage: {},
								price: {},
								status: 7,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: null,
								provider: 2.5,
								summary: true,
								upstream_id: null,
								tags: [],
								kind: null,
								usage: {},
								price: '12',
								reputation: null
							},
							{
								id: false,
								name: 1,
								provider: 'Acme AI',
								summary: "\u0130\ud83d\ude00it's\u0422\u0435\u0441\u0442",
								upstream_id: 2.5,
								tags: null,
								kind: null,
								usage: {},
								status: null,
								reputation: null
							}
						],
						truncated: false
					},
					'\u0130',
					'embedding',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 4', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: null,
								name: 2.5,
								provider: 'Acme AI',
								summary: 'German legal texts',
								upstream_id: 1,
								tags: ['\u0130 sp \u0391\u03a3'],
								kind: 'model',
								usage: {},
								price: 1,
								status: '',
								reputation: null
							},
							{
								id: " sp \u0391\u03a3it's",
								name: '',
								provider: 1,
								summary: '',
								upstream_id: '',
								tags: 'ab',
								kind: 'model',
								usage: { state: 'usable' },
								price: '12',
								status: ''
							},
							{
								provider: true,
								summary: '',
								tags: 'ab',
								kind: 'model',
								usage: null,
								price: false,
								status: 'active',
								reputation: null
							}
						],
						truncated: false,
						gateway_error: 'refused'
					},
					'legal de',
					'tool',
					false
				],
				{ brokerError: null, gatewayError: 'refused', count: '0 of 3', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 0,
								name: 'One Model',
								provider: true,
								summary: false,
								upstream_id: 0,
								kind: null,
								usage: { state: 'usable', call: ['x'] },
								price: '',
								status: 0,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: '',
								summary: 0,
								upstream_id: 'acme/one',
								tags: ["wordit's"],
								kind: '',
								usage: {},
								price: 'EUR 1',
								reputation: { score: 0.5, label: 'fair' }
							}
						]
					},
					'\ud83d\ude00',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 2', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: null,
								name: null,
								provider: 2.5,
								summary: ' sp 97 sp ',
								upstream_id: "x'y(z)*!",
								tags: [],
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								price: 'EUR 1',
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: false
					},
					'\u0130',
					'embedding',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: 'One Model',
								provider: 1,
								summary: null,
								upstream_id: 'acme/one',
								tags: { k: 1 },
								kind: null,
								usage: { state: 'not_in_gateway', call: null },
								price: 'EUR 1',
								status: null,
								reputation: null
							},
							{
								name: 0,
								provider: 'Acme AI',
								upstream_id: 0,
								tags: 'ab',
								kind: '',
								usage: { state: 'usable', call: 1 },
								price: 'EUR 1',
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 2.5,
								name: 'One Model',
								provider: 2.5,
								summary: 1,
								upstream_id: 'acme/one',
								tags: 'ab',
								kind: null,
								usage: {},
								price: 2.5,
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: null,
								summary: false,
								upstream_id: null,
								tags: 'ab',
								kind: 'embedding',
								usage: null,
								price: ['x'],
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: true,
								name: 2.5,
								provider: 1,
								summary: 1,
								upstream_id: false,
								tags: 'ab',
								kind: 'tool',
								usage: {},
								price: {},
								reputation: null
							}
						],
						truncated: false
					},
					"63it's",
					'',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: false, rows: '' }
			],
			[
				[{ items: [], truncated: { a: 1 } }, '\u03c3', 'embedding', true],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: true,
								provider: '',
								summary: 'German legal texts',
								upstream_id: 'a & b\u0391\u03a3\ud83d\ude00\u00e9t\u00e9',
								tags: 'ab',
								kind: 'model',
								usage: { state: 'not_in_gateway', call: null },
								price: false,
								status: true,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: "a & bit's\u00e9t\u00e9",
								summary: 'German legal texts',
								upstream_id: 'acme/one',
								tags: [],
								kind: null,
								usage: null,
								price: 1,
								status: 0,
								reputation: null
							}
						],
						truncated: false
					},
					'a/b?c=d&e#f',
					'x',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 2', truncated: false, rows: '' }
			],
			[
				[{ items: { a: 1 } }, 'true', 'embedding', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: null,
								name: 0,
								provider: null,
								summary: null,
								upstream_id: false,
								kind: 'model',
								usage: { state: 'usable', call: false },
								price: null,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: false,
						gateway_error: ''
					},
					'\u0391\u03a3',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: 2.5,
								provider: '<b>x</b>',
								summary: ' sp \u0130<b>x</b>',
								upstream_id: null,
								tags: ['legal', 'de'],
								kind: '',
								usage: {},
								price: 2.5,
								status: 0,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 0,
								provider: 'Acme AI',
								summary: 0,
								upstream_id: true,
								tags: [],
								kind: 'model',
								usage: { state: 'usable', call: 7 },
								price: 'EUR 1',
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: false,
								name: 'One Model',
								provider: 1,
								summary: null,
								upstream_id: 2.5,
								tags: 'ab',
								kind: null,
								usage: { state: 'usable' },
								status: false,
								reputation: null
							},
							{
								name: 0,
								provider: 'Acme AI',
								summary: 1,
								upstream_id: '',
								tags: 'ab',
								kind: 'embedding',
								usage: { state: 'usable' },
								price: { a: 1 },
								status: 'active'
							}
						],
						truncated: '',
						broker_error: {}
					},
					'\u03b1\u03c2',
					'embedding',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 4', truncated: false, rows: '' }
			],
			[
				[
					{ items: [], truncated: true, gateway_error: '' },
					'\u0422\u0435\u0441\u0442\u00e9t\u00e9',
					'embedding',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: null,
								name: 0,
								provider: '',
								summary: null,
								tags: ['legal', 'de'],
								kind: null,
								usage: null,
								status: 7,
								reputation: null
							},
							{
								provider: 'Acme AI',
								summary: null,
								upstream_id: 'acme/one',
								tags: [],
								kind: '',
								usage: { state: 'usable', call: 'a/b?c=d&e#f' },
								price: 2.5,
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: '',
								name: 1,
								provider: 0,
								summary: 1,
								upstream_id: '',
								tags: [' sp a/b?c=d&e#f'],
								kind: 'tool',
								usage: {},
								price: { a: 1 },
								status: { a: 1 },
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 'One Model',
								provider: 2.5,
								summary: false,
								upstream_id: true,
								tags: [],
								kind: null,
								usage: {},
								price: 0,
								status: '58\u0391\u03a3',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: 1
					},
					'zz',
					'embedding',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 4', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							['a'],
							{
								id: 2.5,
								name: false,
								summary: 'German legal texts',
								tags: [],
								kind: null,
								usage: { state: 'usable', call: ['x'] },
								price: 'EUR 1',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 0,
								provider: null,
								summary: true,
								upstream_id: "89x'y(z)*!",
								tags: [],
								kind: 'embedding',
								price: '',
								status: 1,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: true,
						gateway_error: { a: 1 }
					},
					'ONE',
					'',
					false
				],
				{ brokerError: null, count: '0 of 2', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: true,
								provider: 'Acme AI',
								summary: 0,
								tags: ['\u00e9t\u00e9'],
								kind: 'tool',
								usage: { state: 'usable' },
								price: false,
								status: false,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: true,
						gateway_error: 2.5
					},
					'a b',
					'',
					false
				],
				{ brokerError: null, gatewayError: '2.5', count: '0 of 1', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: 'One Model',
								provider: false,
								upstream_id: 'acme/one',
								tags: 'ab',
								usage: { state: 'usable' },
								price: {},
								status: null,
								reputation: null
							},
							{
								id: false,
								name: 1,
								provider: null,
								summary: '',
								upstream_id: 'acme/one',
								kind: 'model',
								usage: {},
								price: 'a & b',
								status: ['x'],
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 0,
								provider: 2.5,
								summary: null,
								upstream_id: '\u0130\u0391\u03a3<b>x</b>',
								tags: ['\u0391\u03a3'],
								kind: null,
								usage: null,
								price: 2.5,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 1,
								name: 'One Model',
								provider: 1,
								tags: ['\ud83d\ude00 sp '],
								kind: 'model',
								usage: { state: 'usable', call: 'acme/one' },
								price: 7,
								reputation: null
							},
							{
								id: 'model:acme/one',
								name: 1,
								provider: 'Acme AI',
								summary: null,
								upstream_id: null,
								kind: '',
								usage: { state: 'not_in_gateway', call: null },
								price: 2.5,
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							}
						]
					},
					'acme ai',
					'model',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 1,
								name: false,
								provider: null,
								upstream_id: 'acme/one',
								kind: 'tool',
								usage: null,
								status: '',
								reputation: null
							},
							{
								id: '',
								name: true,
								provider: 1,
								summary: false,
								upstream_id: null,
								tags: { k: 1 },
								kind: 'embedding',
								usage: null,
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: false,
								name: 1,
								provider: null,
								summary: '',
								upstream_id: true,
								kind: '',
								usage: { state: 'not_in_gateway', call: null },
								price: '12',
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: 1,
								provider: true,
								summary: 'German legal texts',
								upstream_id: 'acme/one',
								tags: [],
								kind: 'tool',
								usage: {},
								price: true,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 1,
								provider: 'Acme AI',
								upstream_id: 'acme/one',
								tags: 'ab',
								kind: 'tool',
								usage: {},
								price: '',
								status: '',
								reputation: null
							},
							{
								id: 0,
								name: null,
								provider: 0,
								summary: 'German legal texts',
								upstream_id: true,
								tags: ['a & ba & b'],
								kind: 'tool',
								usage: {},
								price: ['x'],
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: '',
						broker_error: ''
					},
					'\ud83d\ude00',
					'x',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 6', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: true,
								provider: 0,
								summary: '\u0422\u0435\u0441\u0442\u0391\u03a3a & b',
								upstream_id: 'acme/one',
								tags: ['legal', 'de'],
								usage: null,
								price: 'EUR 1',
								status: 7,
								reputation: { score: 0.5, label: 'fair' }
							}
						]
					},
					'',
					'x',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 1,
								provider: false,
								summary: true,
								upstream_id: 1,
								tags: ['legal', 'de'],
								usage: null,
								status: '',
								reputation: null
							}
						],
						truncated: { a: 1 },
						broker_error: 0
					},
					'zz',
					'embedding',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: null,
								name: true,
								provider: 1,
								summary: 2.5,
								upstream_id: 1,
								tags: ['\u0391\u03a3'],
								kind: 'model',
								usage: null,
								price: ''
							},
							{
								id: false,
								name: '',
								provider: false,
								upstream_id: 'worda & ba/b?c=d&e#f',
								tags: ['\u0391\u03a3'],
								kind: null,
								usage: { state: 'not_in_gateway', call: null },
								price: null,
								status: { a: 1 },
								reputation: { score: 0.5, label: 'fair' }
							},
							null,
							{
								name: '',
								provider: true,
								summary: 2.5,
								upstream_id: false,
								tags: ['\u0391\u03a3'],
								kind: 'model',
								usage: { state: 'not_in_gateway', call: null },
								reputation: null
							},
							{
								name: false,
								provider: '89\ud83d\ude00',
								summary: '',
								upstream_id: null,
								kind: 'model',
								usage: { state: 'usable' },
								price: {},
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: 1
					},
					'i\u0307',
					'tool',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 4', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: null,
								name: 'a & ba/b?c=d&e#f',
								provider: 1,
								summary: 1,
								upstream_id: 'acme/one',
								tags: null,
								price: {},
								status: { a: 1 },
								reputation: null
							},
							{
								id: 0,
								name: 'One Model',
								provider: '',
								summary: false,
								upstream_id: true,
								tags: [],
								kind: 'model',
								price: true,
								status: { a: 1 },
								reputation: null
							},
							{
								name: '\u00e9t\u00e9\u00e9t\u00e9',
								provider: '',
								summary: '',
								tags: [],
								kind: 'tool',
								usage: { state: 'usable', call: '12' },
								price: '12',
								status: 1,
								reputation: null
							},
							{
								name: 'One Model',
								provider: null,
								summary: 'German legal texts',
								upstream_id: false,
								tags: [],
								kind: 'tool',
								usage: {},
								price: 'EUR 1',
								status: '',
								reputation: null
							},
							{
								id: 2.5,
								provider: 'Acme AI',
								summary: 0,
								upstream_id: 2.5,
								tags: { k: 1 },
								kind: 'tool',
								usage: null,
								price: '',
								status: { a: 1 },
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 0,
								name: 2.5,
								provider: 2.5,
								summary: null,
								tags: ['\u0391\u03a32a & b'],
								kind: null,
								usage: null,
								price: [],
								status: 1,
								reputation: null
							}
						],
						truncated: 1
					},
					'<b>',
					'model',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 6', truncated: true, rows: '' }
			],
			[
				[{ items: { a: 1 } }, 'zz', 'embedding', true],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 1,
								name: '23word\u0391\u03a3',
								provider: 1,
								summary: 'German legal texts',
								upstream_id: true,
								tags: { k: 1 },
								usage: { state: 'usable' },
								price: null,
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: false,
						gateway_error: false
					},
					'legal de',
					'model',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: 1,
								provider: 'word',
								summary: 0,
								tags: ['\u0422\u0435\u0441\u0442'],
								kind: null,
								usage: null,
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 1,
								name: null,
								summary: 2.5,
								upstream_id: null,
								tags: ['\u0391\u03a3'],
								kind: '',
								usage: { state: 'usable' },
								status: 'active'
							},
							{
								id: 0,
								name: 1,
								provider: false,
								summary: null,
								upstream_id: 'acme/one',
								tags: [],
								kind: 'model',
								usage: {},
								price: true,
								status: true,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: 0,
								provider: 0,
								summary: 'German legal texts',
								upstream_id: 'acme/one',
								tags: ['a/b?c=d&e#f'],
								kind: '',
								usage: null,
								status: '12',
								reputation: null
							},
							{
								id: 2.5,
								name: false,
								provider: 'Acme AI',
								summary: 'German legal texts',
								upstream_id: 'acme/one',
								kind: 'tool',
								usage: {},
								price: '',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: "\u0130x'y(z)*!"
					},
					'i\u0307',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 2.5,
								provider: 'Acme AI',
								summary: 'German legal texts',
								upstream_id: null,
								tags: ['\u0391\u03a3'],
								kind: '',
								usage: {},
								status: '',
								reputation: null
							},
							{
								id: null,
								name: 1,
								provider: '48word',
								tags: null,
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								price: true,
								status: ['x'],
								reputation: null
							},
							{
								id: 2.5,
								name: 2.5,
								summary: 'German legal texts',
								upstream_id: null,
								tags: 'ab',
								kind: 'tool',
								usage: { state: 'usable' },
								price: 0,
								status: null
							},
							{
								id: '',
								provider: '\u0391\u03a3word\u0422\u0435\u0441\u0442',
								summary: 1,
								upstream_id: false,
								tags: ['legal', 'de'],
								kind: 'embedding',
								usage: { state: 'usable', call: 1 },
								price: 'EUR 1',
								status: { a: 1 },
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								provider: 'Acme AI',
								summary: true,
								upstream_id: null,
								kind: 'tool',
								usage: { state: 'not_in_gateway', call: null },
								price: 0,
								status: { a: 1 },
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: '12'
					},
					'\u00df',
					'model',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 1,
								name: "a & b\u0391\u03a3x'y(z)*!",
								provider: 2.5,
								summary: '',
								upstream_id: '\u0391\u03a354<b>x</b>',
								tags: null,
								kind: null,
								usage: {},
								status: false,
								reputation: null
							},
							{
								id: 'model:acme/one',
								name: null,
								provider: 'Acme AI',
								summary: false,
								upstream_id: true,
								tags: ['<b>x</b>'],
								kind: null,
								usage: { state: 'usable' },
								price: '',
								status: ['x'],
								reputation: null
							}
						],
						truncated: []
					},
					'i\u0307',
					'tool',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 2', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: null,
								provider: 'Acme AI',
								summary: 'German legal texts',
								upstream_id: 0,
								tags: null,
								kind: null,
								usage: null,
								status: true,
								reputation: null
							},
							{
								name: 2.5,
								summary: true,
								upstream_id: 'acme/one',
								tags: { k: 1 },
								kind: 'model',
								usage: { state: 'usable' },
								price: {},
								status: ['x']
							},
							5,
							{
								id: 2.5,
								provider: 'Acme AI',
								summary: 'German legal texts',
								upstream_id: null,
								tags: ['legal', 'de'],
								kind: 'embedding',
								usage: {},
								price: 0,
								status: [],
								reputation: null
							},
							{
								id: false,
								name: '',
								provider: 0,
								summary: 'German legal texts',
								upstream_id: true,
								tags: ['<b>x</b>'],
								kind: 'tool',
								usage: { state: 'usable', call: true },
								price: null,
								status: 0,
								reputation: null
							}
						],
						truncated: true
					},
					'2.5',
					'model',
					false
				],
				{ brokerError: null, gatewayError: null, count: '1 of 4', truncated: true }
			],
			[
				[
					{ items: [], truncated: '12', gateway_error: '\u00e9t\u00e9' },
					'\u0130',
					'embedding',
					true
				],
				{
					brokerError: null,
					gatewayError: '\u00e9t\u00e9',
					count: '0 of 0',
					truncated: true,
					rows: ''
				}
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: true,
								provider: 1,
								summary: 2.5,
								upstream_id: null,
								tags: { k: 1 },
								status: {},
								reputation: null
							},
							{
								id: 2.5,
								summary: 'German legal texts',
								upstream_id: true,
								tags: ['word sp '],
								kind: 'embedding',
								usage: { state: 'usable' },
								price: ['x'],
								status: {},
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 0,
								provider: 2.5,
								summary: false,
								upstream_id: 'a & b sp ',
								tags: 'ab',
								kind: 'model',
								usage: { state: 'usable' },
								price: '',
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 2.5,
								provider: 'Acme AI',
								summary: 'German legal texts',
								upstream_id: '',
								tags: ['\u00e9t\u00e9<b>x</b>'],
								usage: { state: 'not_in_gateway', call: null },
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: null,
								name: 1,
								provider: 'Acme AI',
								summary: 'German legal texts',
								upstream_id: true,
								tags: ['\u00e9t\u00e9'],
								kind: '',
								usage: { state: 'not_in_gateway', call: null },
								price: 'EUR 1',
								status: 7,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: false,
						broker_error: 2.5
					},
					'\u0422\u0435\u0441\u0442',
					'x',
					false
				],
				{ brokerError: '2.5', gatewayError: null, count: '0 of 5', truncated: false, rows: '' }
			],
			[
				[{ items: [], truncated: '327<b>x</b>' }, 'one', '', true],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: true, rows: '' }
			],
			[
				[{ items: [], gateway_error: { a: 1 } }, 'zz', 'model', false],
				{ brokerError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[{ items: { a: 1 } }, "x'y", 'embedding', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[{ items: [], truncated: true }, 'acme ai', 'embedding', true],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 0,
								name: 'One Model',
								provider: 2.5,
								summary: 1,
								upstream_id: 'acme/one',
								tags: { k: 1 },
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								price: ''
							}
						],
						truncated: true
					},
					'model:',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 1,
								name: 'One Model',
								provider: 'Acme AI',
								summary: 2.5,
								upstream_id: null,
								tags: ['legal', 'de'],
								kind: null,
								usage: null,
								price: '',
								status: [],
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 0,
								provider: null,
								summary: 'German legal texts',
								tags: { k: 1 },
								kind: 'tool',
								usage: { state: 'usable', call: 'acme/one' },
								status: ['x'],
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: false,
								name: '<b>x</b>',
								provider: null,
								summary: 'German legal texts',
								upstream_id: null,
								kind: 'model',
								usage: { state: 'usable', call: 1 },
								price: '\u0422\u0435\u0441\u0442\u00e9t\u00e9\u0391\u03a3',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: true,
								provider: 2.5,
								summary: 1,
								upstream_id: 0,
								tags: [],
								kind: '',
								usage: { state: 'usable' },
								price: '',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: 0
					},
					'acme ai',
					'',
					false
				],
				{ brokerError: null, gatewayError: null, count: '1 of 4', truncated: false }
			],
			[
				[
					{
						items: [
							{
								id: false,
								name: 2.5,
								provider: 'Acme AI',
								summary: 1,
								upstream_id: 1,
								tags: ['\u0391\u03a3'],
								usage: { state: 'usable' },
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							null,
							{
								id: 'model:acme/one',
								name: '',
								summary: 'German legal texts',
								upstream_id: true,
								tags: [],
								kind: 'model',
								usage: {},
								price: '12',
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 0,
								provider: 0,
								summary: false,
								upstream_id: null,
								kind: 'tool',
								usage: {},
								price: 'a & b\u00e9t\u00e9\u0422\u0435\u0441\u0442',
								status: null,
								reputation: null
							}
						],
						truncated: true,
						gateway_error: false
					},
					'zz',
					'model',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: null,
								provider: 'Acme AI',
								summary: 0,
								tags: null,
								kind: 'model',
								usage: { state: 'usable', call: { a: 1 } },
								price: [],
								status: 1,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: false,
								provider: true,
								summary: false,
								upstream_id: 'acme/one',
								kind: 'model',
								usage: null,
								price: true,
								status: 0
							},
							{
								id: '',
								name: '',
								provider: 1,
								upstream_id: false,
								tags: [],
								kind: '',
								usage: null,
								price: 'EUR 1',
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: "it's",
								name: '\u00e9t\u00e9\ud83d\ude00\u0391\u03a3',
								summary: '\u0391\u03a3\ud83d\ude00',
								tags: 'ab',
								kind: 'embedding',
								price: 'EUR 1',
								status: '',
								reputation: null
							},
							{
								id: 1,
								name: 1,
								provider: 1,
								summary: 2.5,
								upstream_id: 'acme/one',
								tags: null,
								kind: null,
								usage: { state: 'not_in_gateway', call: null },
								status: null,
								reputation: null
							}
						],
						truncated: true,
						broker_error: {}
					},
					'one',
					'embedding',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: '',
								name: '',
								provider: 'Acme AI',
								summary: 'German legal texts',
								upstream_id: 'acme/one',
								tags: ["x'y(z)*!"],
								kind: '',
								usage: { state: 'usable' },
								price: 'EUR 1',
								status: 'active',
								reputation: null
							},
							{
								name: 2.5,
								provider: false,
								summary: 1,
								upstream_id: '',
								tags: null,
								kind: '',
								usage: null,
								price: [],
								status: '12',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 2.5,
								name: true,
								provider: null,
								summary: '',
								upstream_id: 'acme/one',
								usage: null,
								price: { a: 1 },
								status: 1
							},
							{
								id: null,
								name: true,
								provider: 'Acme AI',
								summary: 0,
								tags: [],
								kind: null,
								usage: { state: 'usable', call: { a: 1 } },
								price: 1,
								reputation: null
							},
							{
								id: 0,
								name: 0,
								provider: '',
								summary: '',
								upstream_id: 0,
								tags: ['legal', 'de'],
								kind: null,
								usage: { state: 'usable' },
								price: '',
								status: {},
								reputation: null
							}
						]
					},
					'a/b?c=d&e#f',
					'x',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: false, rows: '' }
			],
			[
				[{ items: [], truncated: false }, '32word', 'x', true],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: '',
								provider: '',
								upstream_id: false,
								tags: [],
								kind: 'model',
								price: '\u0391\u03a3word'
							}
						],
						truncated: 'a/b?c=d&e#f'
					},
					'a b',
					'x',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: null,
								provider: null,
								summary: 0,
								upstream_id: 'acme/one',
								tags: { k: 1 },
								kind: null,
								usage: { state: 'usable' },
								price: []
							},
							{
								id: 1,
								provider: '\u0422\u0435\u0441\u0442',
								summary: '',
								upstream_id: 1,
								tags: ['legal', 'de'],
								kind: 'tool',
								usage: { state: 'usable', call: '12' },
								price: false,
								status: 'active',
								reputation: null
							},
							{
								id: true,
								name: 0,
								provider: 1,
								summary: 'a/b?c=d&e#f',
								upstream_id: "\ud83d\ude00x'y(z)*!",
								tags: ['a/b?c=d&e#f'],
								kind: 'tool',
								usage: { state: 'usable' },
								price: '12',
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 2.5,
								name: '',
								provider: 1,
								summary: false,
								upstream_id: false,
								tags: ['\u0391\u03a3a/b?c=d&e#f'],
								kind: '',
								usage: { state: 'usable' },
								price: null,
								status: '',
								reputation: null
							},
							{
								id: 'model:acme/one',
								name: 'One Model',
								provider: true,
								summary: '',
								tags: [],
								kind: 'embedding',
								usage: {},
								price: 0,
								status: ['x']
							},
							{
								name: null,
								provider: '',
								summary: '\u0422\u0435\u0441\u0442word',
								upstream_id: 'acme/one',
								tags: { k: 1 },
								kind: '',
								usage: {},
								price: false,
								status: '12',
								reputation: null
							}
						],
						gateway_error: 'refused'
					},
					'\u0391\u03a3',
					'',
					false
				],
				{ brokerError: null, gatewayError: 'refused', count: '0 of 6', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: 0,
								provider: true,
								summary: 1,
								upstream_id: 'acme/one',
								tags: ['legal', 'de'],
								kind: null,
								usage: { state: 'usable' },
								status: { a: 1 },
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 2.5,
								name: '',
								provider: '<b>x</b>a & b',
								tags: [],
								kind: null,
								usage: { state: 'usable', call: 'acme/one' },
								price: 1,
								status: '12'
							}
						],
						truncated: '12'
					},
					'legal de',
					'',
					true
				],
				{ brokerError: null, gatewayError: null, count: '1 of 2', truncated: true }
			],
			[
				[{}, '\ud83d\ude00', 'embedding', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: '',
								provider: null,
								summary: 2.5,
								upstream_id: 'acme/one',
								tags: null,
								kind: null,
								usage: { state: 'usable', call: 7 },
								price: 1,
								status: null,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: []
					},
					'\u03b1\u03c2',
					'x',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: false, rows: '' }
			],
			[
				[{ items: [], truncated: 1 }, '\u0130', 'embedding', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: '\u0130\u0391\u03a3\ud83d\ude00\u00e9t\u00e9',
								name: 2.5,
								provider: true,
								summary: '',
								upstream_id: '',
								tags: null,
								kind: 'tool',
								usage: { state: 'usable' },
								price: { a: 1 },
								status: "x'y(z)*!",
								reputation: null
							},
							{
								id: 2.5,
								name: true,
								provider: '',
								summary: '',
								upstream_id: 1,
								tags: [],
								kind: 'tool',
								usage: { state: 'not_in_gateway', call: null },
								price: '\u0130',
								status: '12',
								reputation: null
							},
							{
								id: true,
								provider: 1,
								summary: null,
								upstream_id: false,
								tags: ['\u0391\u03a3'],
								usage: { state: 'not_in_gateway', call: null },
								price: false,
								status: '',
								reputation: null
							},
							{
								id: null,
								name: true,
								provider: 1,
								upstream_id: true,
								tags: { k: 1 },
								kind: '',
								price: ['x'],
								status: '12',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								name: 2.5,
								provider: 'Acme AI',
								summary: false,
								tags: ['legal', 'de'],
								kind: 'tool',
								usage: {},
								price: 2.5,
								status: { a: 1 },
								reputation: null
							}
						]
					},
					'\u0391\u03a3',
					'model',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: true,
								name: true,
								provider: null,
								summary: '',
								upstream_id: 0,
								tags: ['\u0391\u03a3'],
								usage: { state: 'not_in_gateway', call: null },
								price: {},
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: true
					},
					'\ud83d\ude00',
					'embedding',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: '',
								name: 'One Model',
								summary: false,
								kind: 'tool',
								usage: { state: 'not_in_gateway', call: null },
								price: '',
								status: false,
								reputation: null
							},
							{
								id: 2.5,
								name: 1,
								provider: 0,
								summary: null,
								upstream_id: 'acme/one',
								tags: 'ab',
								kind: 'embedding',
								usage: { state: 'usable', call: [] },
								status: 7,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								provider: '',
								summary: 'German legal texts',
								upstream_id: 'acme/one',
								tags: null,
								usage: { state: 'not_in_gateway', call: null },
								price: 'EUR 1',
								status: 2.5,
								reputation: null
							},
							{
								id: 0,
								name: 1,
								provider: 1,
								summary: 0,
								upstream_id: null,
								tags: ['legal', 'de'],
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								price: '',
								status: 'active',
								reputation: null
							},
							{
								id: 0,
								name: '',
								provider: false,
								upstream_id: '',
								kind: 'tool',
								usage: {},
								status: 'active'
							},
							{
								id: 'model:acme/one',
								name: '\u00e9t\u00e9',
								summary: 2.5,
								tags: 'ab',
								kind: null,
								usage: null,
								price: '<b>x</b>',
								reputation: null
							}
						],
						truncated: false,
						gateway_error: ''
					},
					'i\u0307',
					'tool',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 6', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: 2.5,
								provider: null,
								summary: "it's",
								upstream_id: 'acme/one',
								tags: [],
								kind: null,
								price: "it's9 sp ",
								status: true,
								reputation: null
							},
							{
								id: 1,
								name: null,
								provider: null,
								summary: true,
								tags: [' sp '],
								kind: 'tool',
								usage: {},
								price: 'EUR 1',
								status: {},
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 2.5,
								name: 0,
								provider: null,
								summary: '\ud83d\ude00<b>x</b>',
								upstream_id: '',
								tags: [],
								kind: 'tool',
								usage: { state: 'not_in_gateway', call: null },
								price: 'EUR 1',
								status: 'a/b?c=d&e#f',
								reputation: null
							},
							{
								name: null,
								provider: 0,
								summary: 0,
								tags: [],
								kind: '',
								usage: { state: 'usable', call: true },
								status: '12',
								reputation: null
							},
							{
								id: null,
								name: null,
								upstream_id: 1,
								tags: { k: 1 },
								kind: '',
								reputation: { score: 0.5, label: 'fair' }
							}
						]
					},
					"x'y",
					'tool',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: "\u0391\u03a3it's",
								provider: 2.5,
								summary: null,
								upstream_id: 0,
								tags: [],
								kind: 'tool',
								usage: {},
								price: 2.5,
								status: 'active',
								reputation: null
							},
							{
								name: 0,
								summary: 'German legal texts',
								tags: ['\u0391\u03a3'],
								kind: '',
								usage: { state: 'not_in_gateway', call: null },
								price: { a: 1 },
								status: { a: 1 },
								reputation: null
							},
							['a'],
							{
								id: 1,
								name: true,
								provider: '',
								summary: true,
								upstream_id: 'a & ba & b',
								tags: ['\ud83d\ude00'],
								kind: null,
								usage: {},
								price: 'EUR 1',
								reputation: { score: 0.5, label: 'fair' }
							}
						]
					},
					'1',
					'embedding',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: false, rows: '' }
			],
			[
				[{ items: [], truncated: true }, 'acme ai', 'tool', true],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: true,
								provider: 2.5,
								summary: 'German legal texts',
								upstream_id: 2.5,
								tags: [],
								kind: null,
								price: false,
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: null,
								name: false,
								summary: 'German legal texts',
								upstream_id: 'acme/one',
								tags: ['\u0422\u0435\u0441\u044279'],
								kind: 'tool',
								usage: {},
								price: { a: 1 },
								status: ''
							},
							{
								id: 'model:acme/one',
								name: 2.5,
								provider: 2.5,
								summary: 0,
								upstream_id: '<b>x</b>',
								tags: [],
								kind: 'tool',
								usage: { state: 'usable', call: false },
								price: '',
								status: '',
								reputation: null
							},
							{
								id: 'model:acme/one',
								name: false,
								provider: 2.5,
								summary: 'German legal texts',
								upstream_id: 2.5,
								tags: { k: 1 },
								kind: 'tool',
								usage: { state: 'usable' },
								price: "it'sx'y(z)*!",
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 0,
								provider: 0,
								summary: 0,
								upstream_id: true,
								tags: { k: 1 },
								kind: 'model',
								usage: null,
								price: '12',
								status: false,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: '',
								provider: 0,
								summary: true,
								upstream_id: null,
								tags: 'ab',
								kind: 'embedding',
								usage: { state: 'usable' },
								price: '',
								status: { a: 1 },
								reputation: null
							}
						],
						truncated: 2.5
					},
					'i\u0307',
					'model',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 6', truncated: true, rows: '' }
			],
			[
				[{ items: [], truncated: true }, '', 'x', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: '',
								provider: 'Acme AI',
								summary: false,
								upstream_id: 2.5,
								kind: 'embedding',
								usage: { state: 'usable', call: null },
								price: '\ud83d\ude00\u00e9t\u00e9\ud83d\ude0066',
								status: true,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: true
					},
					'\u03c3',
					'x',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: false,
								provider: 0,
								summary: 'German legal texts',
								upstream_id: null,
								tags: ['\u0391\u03a3'],
								kind: 'model',
								usage: {},
								price: '',
								status: true,
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: 7,
						gateway_error: ''
					},
					'\ud83d\ude00',
					'model',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 1', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 1,
								name: true,
								provider: 0,
								upstream_id: 2.5,
								tags: ['legal', 'de'],
								kind: 'model',
								usage: {},
								price: '',
								status: {},
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: '<b>x</b>\u0130',
								name: 0,
								provider: 2.5,
								summary: false,
								upstream_id: true,
								tags: ['\u0391\u03a3'],
								usage: null,
								price: "it's\u0391\u03a3word",
								status: [],
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: '',
								name: ' sp ',
								provider: true,
								summary: false,
								upstream_id: 'acme/one',
								tags: ['\u0391\u03a3'],
								kind: 'embedding',
								usage: { state: 'not_in_gateway', call: null },
								status: ['x'],
								reputation: { score: 0.5, label: 'fair' }
							},
							['a'],
							{
								id: 2.5,
								name: 1,
								summary: '12',
								tags: ['a/b?c=d&e#f'],
								kind: '',
								price: 'EUR 1',
								status: 7,
								reputation: null
							},
							{
								id: true,
								name: 0,
								provider: true,
								summary: 0,
								upstream_id: 2.5,
								tags: 'ab',
								kind: '',
								usage: {},
								price: 2.5,
								status: '',
								reputation: null
							}
						],
						truncated: ['x']
					},
					'ONE',
					'',
					true
				],
				{ brokerError: null, gatewayError: null, count: '0 of 5', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: 'model:acme/one',
								name: 'One Model',
								provider: 1,
								summary: 1,
								tags: ['\u0391\u03a3'],
								kind: null,
								usage: { state: 'not_in_gateway', call: null },
								price: false,
								status: '',
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: "it's\ud83d\ude0041\u0422\u0435\u0441\u0442",
								name: null,
								provider: '\ud83d\ude00\u0391\u03a3a & b',
								summary: true,
								upstream_id: false,
								tags: 'ab',
								kind: 'embedding',
								usage: null,
								price: '',
								status: 'active'
							},
							{
								id: false,
								name: '',
								provider: 1,
								summary: 'a & b\ud83d\ude00a/b?c=d&e#f',
								upstream_id: 'a & b\ud83d\ude00 sp ',
								tags: 'ab',
								kind: '',
								price: true,
								status: true
							}
						],
						truncated: true
					},
					'\u0130',
					'model',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: true, rows: '' }
			],
			[
				[
					{
						items: [
							{
								name: 2.5,
								provider: '',
								summary: 'German legal texts',
								upstream_id: 1,
								tags: [' sp '],
								usage: { state: 'not_in_gateway', call: null },
								price: 7,
								status: null,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 1,
								name: null,
								provider: 'Acme AI',
								summary: null,
								upstream_id: null,
								tags: null,
								kind: '',
								usage: null,
								status: 2.5,
								reputation: null
							},
							{
								id: 0,
								provider: null,
								summary: null,
								upstream_id: null,
								tags: ['\u0391\u03a3'],
								kind: '',
								usage: { state: 'usable' },
								price: ['x'],
								status: false,
								reputation: { score: 0.5, label: 'fair' }
							},
							{
								id: 'model:acme/one',
								name: 1,
								provider: false,
								summary: true,
								upstream_id: false,
								tags: null,
								usage: null,
								price: '',
								reputation: { score: 0.5, label: 'fair' }
							}
						],
						truncated: true,
						broker_error: { a: 1 }
					},
					'1',
					'',
					true
				],
				{ gatewayError: null, count: '0 of 4', truncated: true, rows: '' }
			],
			[
				[{}, '\u00df', 'tool', false],
				{ brokerError: null, gatewayError: null, count: '0 of 0', truncated: false, rows: '' }
			],
			[
				[
					{
						items: [
							{
								id: true,
								name: '\u0422\u0435\u0441\u0442',
								provider: 2.5,
								summary: 1,
								upstream_id: 0,
								kind: '',
								usage: { state: 'not_in_gateway', call: null },
								status: 'active',
								reputation: null
							},
							{
								id: false,
								name: 2.5,
								provider: 'Acme AI',
								summary: 2.5,
								upstream_id: 2.5,
								tags: null,
								kind: '',
								usage: { state: 'usable', call: 'acme/one' },
								status: '\u00e9t\u00e9 sp ',
								reputation: null
							},
							{
								id: null,
								name: false,
								summary: 0,
								upstream_id: 'acme/one',
								tags: ['legal', 'de'],
								price: '12',
								status: 'active',
								reputation: { score: 0.5, label: 'fair' }
							}
						]
					},
					'i\u0307',
					'tool',
					false
				],
				{ brokerError: null, gatewayError: null, count: '0 of 3', truncated: false, rows: '' }
			]
		];
		for (const [given, parts] of cases) {
			const made = broker.catalogueOf(given[0], { q: given[1], kind: given[2], usable: given[3] });
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});

	it('draws a search\u2019s answer as _search_results.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			state: (m) => (m.error !== null ? 'error' : m.none ? 'none' : m.hits.length ? 'hits' : null),
			error: (m) => m.error,
			count: (m) => String(m.hits.length),
			hits: (m) =>
				m.hits
					.map(
						(h: any) =>
							[
								h.name,
								h.summary ?? '\x00',
								h.id,
								h.kind,
								h.provider,
								facts(h.facts),
								h.interfaces.map((i: any) => `${i.protocol}\x05${i.url}\x06`).join('')
							].join('\x02') + '\x01'
					)
					.join('')
		};
		const cases: [any[], Record<string, unknown>][] = [
			[[{ hits: [] }, true], { state: 'none', error: null }],
			[[{ hits: [] }, false], { state: null, error: null }],
			[[{ hits: [], broker_error: 'down' }, true], { state: 'error', error: 'down' }],
			[
				[
					{
						hits: [
							{
								id: 'a',
								kind: 'mcp_server',
								interfaces: [{ protocol: 'mcp', url: 'javascript:alert(1)' }]
							}
						]
					},
					false
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: 'a\u0002\u0000\u0002a\u0002mcp server\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002mcp\u0005javascript:alert(1)\u0006\u0001'
				}
			],
			[
				[{ hits: [{ id: 0, name: 0, kind: 0 }] }, true],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: '0\u0002\u0000\u00020\u0002\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0001'
				}
			],
			[
				[{ hits: [{ kind: true }] }, true],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: 'None\u0002\u0000\u0002None\u0002True\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0001'
				}
			],
			[[{}, true], { state: 'none', error: null }],
			[
				[
					{
						hits: [
							{
								id: 'model:acme/one',
								name: 'One',
								summary: 'Legal German',
								kind: 'mcp_server',
								provider: "x'y(z)*!",
								status: 'active',
								reputation: { score: 0.125, label: null },
								interfaces: []
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: "One\u0002Legal German\u0002model:acme/one\u0002mcp server\u0002x'y(z)*!\u00020.12\u0004None\u0004\u0003\u0000\u0003good\u0004active\u0002\u0001"
				}
			],
			[
				[
					{
						hits: [
							{
								name: false,
								summary: '',
								kind: 'compute',
								provider: false,
								price: '',
								status: true,
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: []
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: 'None\u0002\u0000\u0002None\u0002compute\u0002\u2014\u00020.50\u0004fair\u0004p\u0003\u0000\u0003warn\u0004True\u0002\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								name: 2.5,
								kind: 'a__b',
								provider: 2.5,
								price: '',
								reputation: { score: 0.125, label: '' },
								interfaces: null
							},
							{ id: 'model:acme/one', name: 'One', summary: '', price: 'EUR 1', interfaces: null }
						]
					},
					true
				],
				{ state: 'hits', error: null, count: '2' }
			],
			[
				[
					{
						hits: [
							{
								id: 1,
								summary: 'Legal German',
								kind: '',
								provider: false,
								price: '',
								status: 'active',
								reputation: null,
								interfaces: null
							}
						],
						broker_error: []
					},
					false
				],
				{ state: 'hits', error: null, count: '1' }
			],
			[
				[
					{
						hits: [
							{
								id: 0,
								name: true,
								summary: 0,
								kind: true,
								provider: 2.5,
								price: '',
								status: 0,
								reputation: null,
								interfaces: null
							},
							{
								id: 2.5,
								name: '',
								summary: '',
								provider: false,
								price: 'EUR 1',
								status: false,
								reputation: null,
								interfaces: []
							},
							{
								id: 2.5,
								name: 0,
								summary: '',
								kind: 'mcp_server',
								provider: 'Acme',
								price: '',
								reputation: null,
								interfaces: [
									{ protocol: 'http', url: 1 },
									{ protocol: 'word', url: 1 }
								]
							}
						]
					},
					true
				],
				{ state: 'hits', error: null, count: '3' }
			],
			[
				[
					{
						hits: [
							{
								id: 'model:acme/one',
								name: 0,
								summary: 'Legal German',
								kind: 'a__b',
								provider: 'Acme',
								price: true,
								status: 'active',
								reputation: null
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: 'model:acme/one\u0002Legal German\u0002model:acme/one\u0002a  b\u0002Acme\u0002\u0000\u0003True\u0003good\u0004active\u0002\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								id: '',
								name: 'One',
								summary: 2.5,
								kind: 'model',
								provider: 'Acme',
								status: 'active',
								reputation: null,
								interfaces: []
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: 'One\u00022.5\u0002\u0002model\u0002Acme\u0002\u0000\u0003\u0000\u0003good\u0004active\u0002\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								id: "it'sword sp ",
								name: 'One',
								summary: 0,
								kind: true,
								provider: false,
								price: '',
								status: 'active',
								reputation: null
							},
							{
								id: 'model:acme/one',
								name: 'One',
								summary: '',
								kind: 'model',
								provider: false,
								price: null,
								status: 1,
								interfaces: []
							},
							{
								id: 0,
								name: 'word',
								summary: '',
								kind: 'compute',
								provider: true,
								status: false,
								reputation: { score: 0.125, label: true },
								interfaces: [{ protocol: null, url: 'javascript:alert(1)' }]
							},
							{
								id: false,
								name: true,
								summary: 0,
								kind: true,
								provider: '',
								price: " sp \ud83d\ude00it's",
								status: 'active',
								reputation: { score: 0.125, label: 'good' },
								interfaces: null
							}
						]
					},
					false
				],
				{ state: 'hits', error: null, count: '4' }
			],
			[
				[
					{
						hits: [
							{
								id: 'model:acme/one',
								name: 'One',
								summary: null,
								kind: 'a__b',
								provider: '\u0391\u03a3 sp <b>x</b>',
								price: 0,
								status: false,
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: [{ protocol: 'http', url: 'https://x.example/mcp' }]
							}
						]
					},
					false
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: 'One\u0002\u0000\u0002model:acme/one\u0002a  b\u0002\u0391\u03a3 sp <b>x</b>\u00020.50\u0004fair\u0004p\u0003\u0000\u0003\u0000\u0002http\u0005https://x.example/mcp\u0006\u0001'
				}
			],
			[[{ hits: [], broker_error: [] }, true], { state: 'none', error: null }],
			[
				[
					{
						hits: [
							{
								id: false,
								name: null,
								summary: null,
								kind: 'compute',
								provider: true,
								price: true,
								status: 2.5,
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: []
							},
							{ id: '', summary: 2.5, provider: '', price: true, reputation: null, interfaces: [] }
						]
					},
					false
				],
				{
					state: 'hits',
					error: null,
					count: '2',
					hits: 'False\u0002\u0000\u0002False\u0002compute\u0002True\u00020.50\u0004fair\u0004p\u0003True\u0003warn\u00042.5\u0002\u0001\u00022.5\u0002\u0002\u0002\u2014\u0002\u0000\u0003True\u0003\u0000\u0002\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								id: null,
								name: 2.5,
								summary: 2.5,
								kind: 'mcp_server',
								price: '',
								status: 'retired',
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: null
							},
							{ id: 1, name: 2.5, price: '\ud83d\ude00<b>x</b>', interfaces: null },
							{
								id: '\u00e9t\u00e9',
								name: null,
								summary: 'a/b?c=d&e#f',
								kind: '',
								provider: '',
								price: 1,
								status: 'active',
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: null
							},
							{
								id: 0,
								name: null,
								summary: 'Legal German',
								kind: '',
								provider: 'Acme',
								status: null,
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: []
							}
						]
					},
					false
				],
				{ state: 'hits', error: null, count: '4' }
			],
			[[{ hits: [] }, true], { state: 'none', error: null }],
			[
				[
					{
						hits: [
							{
								id: 'model:acme/one',
								name: '\u0422\u0435\u0441\u0442',
								kind: 'model',
								provider: 'Acme',
								price: '',
								status: 0,
								interfaces: []
							},
							{
								id: 'model:acme/one',
								name: 'One',
								kind: true,
								provider: 1,
								price: '',
								status: false,
								reputation: { score: 0.125, label: 'good' },
								interfaces: [null, 'x']
							},
							{
								id: 'model:acme/one',
								name: 'One',
								summary: 'Legal German',
								kind: 'mcp_server',
								provider: 'word10 sp ',
								price: '',
								reputation: null,
								interfaces: null
							},
							{
								id: 'model:acme/one',
								name: 'One',
								summary: 1,
								kind: '',
								price: 2.5,
								status: 'retired',
								interfaces: []
							}
						],
						broker_error: '12'
					},
					true
				],
				{ state: 'error', error: '12' }
			],
			[[{ hits: 'ab' }, true], { state: 'hits', error: null, count: '2' }],
			[
				[
					{
						hits: [
							{
								name: 2.5,
								summary: '',
								provider: '',
								price: 2.5,
								status: 'active',
								reputation: { score: 0.125, label: 'good' },
								interfaces: [{ protocol: 'http', url: '<b>x</b>' }]
							},
							{
								id: 'model:acme/one',
								name: null,
								summary: '',
								kind: '',
								provider: '',
								price: '',
								reputation: null,
								interfaces: []
							},
							{
								id: 0,
								name: 'One',
								summary: 1,
								kind: '',
								provider: 'Acme',
								price: false,
								status: null,
								reputation: null,
								interfaces: [{ protocol: true, url: '<b>x</b>' }]
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '3',
					hits: '2.5\u0002\u0000\u0002None\u0002\u0002\u2014\u00020.12\u0004good\u0004\u00032.5\u0003good\u0004active\u0002http\u0005<b>x</b>\u0006\u0001model:acme/one\u0002\u0000\u0002model:acme/one\u0002\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0001One\u00021\u00020\u0002\u0002Acme\u0002\u0000\u0003\u0000\u0003\u0000\u0002True\u0005<b>x</b>\u0006\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								name: 0,
								summary: '',
								kind: 'compute',
								provider: '',
								price: 1,
								status: '',
								interfaces: null
							},
							{
								id: 1,
								kind: null,
								provider: null,
								price: true,
								status: null,
								reputation: null,
								interfaces: null
							},
							{
								id: 2.5,
								name: '',
								summary: false,
								kind: 'a__b',
								price: 1,
								status: 2.5,
								reputation: null,
								interfaces: null
							},
							{
								id: 1,
								summary: 2.5,
								kind: true,
								price: false,
								status: false,
								reputation: { score: 0.125, label: 1 },
								interfaces: [{ protocol: 'mcp', url: 'https://x.example/mcp' }]
							}
						]
					},
					true
				],
				{ state: 'hits', error: null, count: '4' }
			],
			[[{ hits: null }, false], { state: null, error: null }],
			[
				[
					{
						hits: [
							{
								summary: null,
								kind: 0,
								provider: '',
								price: 'a/b?c=d&e#f',
								status: false,
								reputation: { score: 0.125, label: true }
							},
							{
								id: 'model:acme/one',
								name: '',
								summary: '',
								kind: 0,
								provider: 'Acme',
								price: 'EUR 1',
								status: true,
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: [{ protocol: '', url: true }]
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '2',
					hits: 'None\u0002\u0000\u0002None\u0002\u0002\u2014\u00020.12\u0004True\u0004\u0003a/b?c=d&e#f\u0003\u0000\u0002\u0001model:acme/one\u0002\u0000\u0002model:acme/one\u0002\u0002Acme\u00020.50\u0004fair\u0004p\u0003EUR 1\u0003warn\u0004True\u0002\u0005True\u0006\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								id: 'a & b',
								name: 1,
								summary: true,
								kind: 'model',
								provider: null,
								price: null,
								status: 0,
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: [{ protocol: 1, url: 'javascript:alert(1)' }]
							},
							{
								id: true,
								name: 2.5,
								summary: true,
								kind: null,
								provider: 'Acme',
								price: 'EUR 1',
								status: 'active',
								reputation: null,
								interfaces: null
							}
						]
					},
					false
				],
				{ state: 'hits', error: null, count: '2' }
			],
			[
				[
					{
						hits: [
							{
								id: '',
								name: false,
								summary: 'Legal German',
								kind: '',
								provider: 'Acme',
								status: 'retired',
								reputation: { score: 0.125, label: 0 },
								interfaces: null
							},
							{
								id: true,
								name: '',
								summary: 'Legal German',
								kind: 'mcp_server',
								provider: 'Acme',
								price: true,
								status: '<b>x</b>',
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: [{ protocol: 1, url: "it'sit's\u013078" }]
							},
							{
								id: 2.5,
								summary: true,
								kind: 'a__b',
								provider: 'Acme',
								price: null,
								status: 1,
								reputation: { score: 0.125, label: null },
								interfaces: []
							},
							{ id: 1, name: '', provider: 'Acme', price: 1, reputation: null, interfaces: null }
						]
					},
					true
				],
				{ state: 'hits', error: null, count: '4' }
			],
			[
				[
					{
						hits: [
							{
								id: 1,
								name: 'One',
								summary: '',
								kind: 'a__b',
								provider: false,
								price: '',
								status: 'active',
								reputation: { score: 0.5, label: 'fair', of: 'provider' }
							},
							{
								id: 'model:acme/one',
								name: 0,
								summary: '',
								kind: true,
								provider: '',
								price: true,
								status: 'active',
								reputation: null
							},
							{
								id: null,
								name: 0,
								kind: 'mcp_server',
								provider: '',
								price: 'EUR 1',
								status: 2.5,
								reputation: { score: 0.5, label: 'fair', of: 'provider' }
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '3',
					hits: 'One\u0002\u0000\u00021\u0002a  b\u0002\u2014\u00020.50\u0004fair\u0004p\u0003\u0000\u0003good\u0004active\u0002\u0001model:acme/one\u0002\u0000\u0002model:acme/one\u0002True\u0002\u2014\u0002\u0000\u0003True\u0003good\u0004active\u0002\u0001None\u0002\u0000\u0002None\u0002mcp server\u0002\u2014\u00020.50\u0004fair\u0004p\u0003EUR 1\u0003warn\u00042.5\u0002\u0001'
				}
			],
			[[{ hits: [], broker_error: [] }, true], { state: 'none', error: null }],
			[
				[
					{
						hits: [
							{
								name: true,
								summary: 1,
								kind: null,
								provider: 'Acme',
								price: false,
								status: 'active',
								reputation: null,
								interfaces: []
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: 'True\u00021\u0002None\u0002\u0002Acme\u0002\u0000\u0003\u0000\u0003good\u0004active\u0002\u0001'
				}
			],
			[[{ hits: [] }, false], { state: null, error: null }],
			[
				[
					{
						hits: [
							{
								id: null,
								name: '',
								summary: '',
								kind: 0,
								provider: false,
								price: 'EUR 1',
								status: 'retired',
								interfaces: null
							}
						]
					},
					true
				],
				{ state: 'hits', error: null, count: '1' }
			],
			[
				[
					{
						hits: [
							{
								id: null,
								name: '',
								kind: true,
								provider: '\u0130a/b?c=d&e#f',
								price: 'EUR 1',
								status: true,
								reputation: null
							},
							{
								id: 0,
								summary: true,
								kind: '',
								provider: 'Acme',
								price: false,
								status: null,
								reputation: { score: 0.125, label: null },
								interfaces: []
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '2',
					hits: 'None\u0002\u0000\u0002None\u0002True\u0002\u0130a/b?c=d&e#f\u0002\u0000\u0003EUR 1\u0003warn\u0004True\u0002\u00010\u0002True\u00020\u0002\u0002Acme\u00020.12\u0004None\u0004\u0003\u0000\u0003\u0000\u0002\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								id: 'model:acme/one',
								name: false,
								summary: '',
								kind: 'compute',
								provider: 1,
								price: "\u0391\u03a3x'y(z)*!",
								status: '',
								reputation: null,
								interfaces: []
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: "model:acme/one\u0002\u0000\u0002model:acme/one\u0002compute\u00021\u0002\u0000\u0003\u0391\u03a3x'y(z)*!\u0003\u0000\u0002\u0001"
				}
			],
			[
				[
					{
						hits: [
							{
								name: 'One',
								summary: 1,
								kind: true,
								price: 'word',
								status: 1,
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: null
							}
						]
					},
					true
				],
				{ state: 'hits', error: null, count: '1' }
			],
			[
				[
					{
						hits: [
							{
								id: 'model:acme/one',
								name: 2.5,
								summary: false,
								provider: null,
								price: 'EUR 1',
								interfaces: [
									{ protocol: 'http', url: "it's sp " },
									{ protocol: 'http', url: '<b>x</b>' }
								]
							},
							{
								id: false,
								name: '',
								kind: 'model',
								provider: 'Acme',
								price: '',
								status: 0,
								reputation: null
							},
							{
								id: 0,
								name: 2.5,
								summary: 2.5,
								kind: null,
								provider: '',
								price: 'EUR 1',
								status: 'active',
								reputation: null
							},
							{
								id: 2.5,
								name: false,
								kind: 'mcp_server',
								provider: false,
								price: '<b>x</b>\u0391\u03a3',
								status: 'active',
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: []
							}
						]
					},
					false
				],
				{
					state: 'hits',
					error: null,
					count: '4',
					hits: "2.5\u0002\u0000\u0002model:acme/one\u0002\u0002\u2014\u0002\u0000\u0003EUR 1\u0003\u0000\u0002http\u0005it's sp \u0006http\u0005<b>x</b>\u0006\u0001False\u0002\u0000\u0002False\u0002model\u0002Acme\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u00012.5\u00022.5\u00020\u0002\u0002\u2014\u0002\u0000\u0003EUR 1\u0003good\u0004active\u0002\u00012.5\u0002\u0000\u00022.5\u0002mcp server\u0002\u2014\u00020.50\u0004fair\u0004p\u0003<b>x</b>\u0391\u03a3\u0003good\u0004active\u0002\u0001"
				}
			],
			[[{ hits: [], broker_error: '' }, true], { state: 'none', error: null }],
			[
				[
					{
						hits: [
							{
								id: 'model:acme/one',
								name: false,
								summary: '',
								kind: 'compute',
								provider: 'Acme',
								price: 'EUR 1',
								status: 'active',
								interfaces: []
							},
							{
								id: 0,
								name: true,
								kind: '',
								provider: 'Acme',
								price: '',
								status: 'active',
								reputation: null,
								interfaces: []
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '2',
					hits: 'model:acme/one\u0002\u0000\u0002model:acme/one\u0002compute\u0002Acme\u0002\u0000\u0003EUR 1\u0003good\u0004active\u0002\u0001True\u0002\u0000\u00020\u0002\u0002Acme\u0002\u0000\u0003\u0000\u0003good\u0004active\u0002\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								id: 'model:acme/one',
								name: 'One',
								summary: '',
								kind: null,
								provider: 2.5,
								price: '',
								status: 0
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: 'One\u0002\u0000\u0002model:acme/one\u0002\u00022.5\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								name: '',
								summary: false,
								kind: null,
								provider: 'Acme',
								price: 2.5,
								status: true,
								interfaces: null
							},
							{
								id: 'model:acme/one',
								name: '',
								summary: null,
								kind: 'model',
								price: '',
								reputation: null,
								interfaces: []
							}
						]
					},
					true
				],
				{ state: 'hits', error: null, count: '2' }
			],
			[
				[
					{
						hits: [
							{
								id: 'model:acme/one',
								name: 'One',
								summary: 'Legal German',
								kind: 0,
								price: '',
								interfaces: []
							},
							{
								id: 'model:acme/one',
								name: null,
								summary: '',
								kind: '',
								provider: '',
								price: 2.5,
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: []
							},
							{
								id: 'model:acme/one',
								name: 'One',
								summary: 'Legal German',
								kind: 'compute',
								provider: false,
								price: false,
								status: 'active',
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: [{ protocol: false, url: '<b>x</b>' }]
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '3',
					hits: 'One\u0002Legal German\u0002model:acme/one\u0002\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0001model:acme/one\u0002\u0000\u0002model:acme/one\u0002\u0002\u2014\u00020.50\u0004fair\u0004p\u00032.5\u0003\u0000\u0002\u0001One\u0002Legal German\u0002model:acme/one\u0002compute\u0002\u2014\u00020.50\u0004fair\u0004p\u0003\u0000\u0003good\u0004active\u0002False\u0005<b>x</b>\u0006\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								id: '',
								name: 'One',
								summary: false,
								provider: 'Acme',
								price: null,
								status: 2.5,
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: null
							},
							{
								id: 1,
								name: false,
								summary: 'worda & b',
								kind: true,
								provider: 2.5,
								price: 0,
								status: true,
								reputation: { score: 0.125, label: true },
								interfaces: null
							},
							{
								id: false,
								name: 2.5,
								summary: '',
								kind: null,
								status: 'retired',
								reputation: null,
								interfaces: []
							},
							{
								name: '\ud83d\ude00 sp a/b?c=d&e#f',
								summary: 0,
								provider: 'Acme',
								price: false,
								status: 'active',
								reputation: null,
								interfaces: []
							}
						]
					},
					true
				],
				{ state: 'hits', error: null, count: '4' }
			],
			[
				[
					{
						hits: [
							{
								id: false,
								name: 0,
								summary: null,
								kind: true,
								provider: 1,
								price: 'EUR 1',
								status: null,
								interfaces: []
							},
							{
								id: '',
								name: 'One',
								summary: true,
								kind: 'mcp_server',
								provider: '',
								status: 'active',
								reputation: null,
								interfaces: []
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '2',
					hits: 'False\u0002\u0000\u0002False\u0002True\u00021\u0002\u0000\u0003EUR 1\u0003\u0000\u0002\u0001One\u0002True\u0002\u0002mcp server\u0002\u2014\u0002\u0000\u0003\u0000\u0003good\u0004active\u0002\u0001'
				}
			],
			[
				[
					{
						hits: [
							{
								id: 0,
								name: 2.5,
								summary: '',
								kind: '',
								provider: 'Acme',
								price: '',
								reputation: { score: 0.125, label: '20\ud83d\ude00a & b' }
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: '2.5\u0002\u0000\u00020\u0002\u0002Acme\u00020.12\u000420\ud83d\ude00a & b\u0004\u0003\u0000\u0003\u0000\u0002\u0001'
				}
			],
			[[{ hits: [] }, false], { state: null, error: null }],
			[
				[
					{
						hits: [
							{
								name: 0,
								summary: '',
								kind: '',
								price: false,
								status: 'retired',
								reputation: null,
								interfaces: []
							},
							{
								name: false,
								kind: '',
								provider: null,
								price: 1,
								status: null,
								reputation: { score: 0.125, label: 'good' },
								interfaces: null
							},
							{
								id: null,
								name: '',
								summary: false,
								kind: 'mcp_server',
								price: 2.5,
								status: 'retired',
								interfaces: []
							},
							{
								id: false,
								name: false,
								kind: '',
								price: true,
								status: 'retired',
								reputation: { score: 0.125, label: 'good' },
								interfaces: [{ protocol: 0, url: false }]
							}
						]
					},
					true
				],
				{ state: 'hits', error: null, count: '4' }
			],
			[
				[
					{
						hits: [
							{
								id: null,
								name: '',
								summary: 'Legal German',
								kind: null,
								provider: 'Acme',
								price: '',
								status: 1,
								interfaces: []
							},
							{
								id: 'model:acme/one',
								name: true,
								summary: '',
								kind: 0,
								provider: '',
								price: 'EUR 1',
								status: 'retired',
								reputation: null,
								interfaces: null
							}
						]
					},
					true
				],
				{ state: 'hits', error: null, count: '2' }
			],
			[
				[
					{
						hits: [
							{
								id: null,
								name: '\ud83d\ude00<b>x</b>',
								summary: 'Legal German',
								kind: '',
								price: '',
								status: null,
								interfaces: [{ protocol: 0, url: true }]
							}
						]
					},
					false
				],
				{
					state: 'hits',
					error: null,
					count: '1',
					hits: '\ud83d\ude00<b>x</b>\u0002Legal German\u0002None\u0002\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u00020\u0005True\u0006\u0001'
				}
			],
			[[{ hits: null }, true], { state: 'none', error: null }],
			[[{ broker_error: '' }, true], { state: 'none', error: null }],
			[
				[
					{
						hits: [
							{
								id: true,
								name: 0,
								summary: 'Legal German',
								kind: 'compute',
								provider: '',
								reputation: null,
								interfaces: []
							},
							{
								id: 2.5,
								name: '',
								kind: 'a__b',
								provider: false,
								status: 2.5,
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: null
							},
							{
								id: '',
								name: '\u0130<b>x</b> sp ',
								summary: 1,
								kind: 'a__b',
								price: true,
								status: '',
								reputation: { score: 0.5, label: 'fair', of: 'provider' }
							},
							{
								name: false,
								summary: true,
								kind: '',
								provider: '',
								price: '',
								status: 'retired',
								reputation: { score: 0.125, label: 2.5 },
								interfaces: null
							}
						]
					},
					false
				],
				{ state: 'hits', error: null, count: '4' }
			],
			[
				[
					{
						hits: [
							{
								id: null,
								name: '',
								summary: null,
								kind: 'compute',
								provider: '',
								price: null,
								status: false,
								interfaces: []
							},
							{
								id: false,
								summary: '',
								kind: 'model',
								provider: 'Acme',
								price: '',
								status: '',
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: [{ protocol: 'mcp', url: true }, {}]
							}
						]
					},
					false
				],
				{
					state: 'hits',
					error: null,
					count: '2',
					hits: 'None\u0002\u0000\u0002None\u0002compute\u0002\u2014\u0002\u0000\u0003\u0000\u0003\u0000\u0002\u0001False\u0002\u0000\u0002False\u0002model\u0002Acme\u00020.50\u0004fair\u0004p\u0003\u0000\u0003\u0000\u0002mcp\u0005True\u0006None\u0005None\u0006\u0001'
				}
			],
			[[{ hits: [] }, true], { state: 'none', error: null }],
			[
				[
					{
						hits: [
							{
								id: true,
								summary: '',
								kind: true,
								provider: '',
								price: false,
								status: 'retired',
								reputation: null,
								interfaces: []
							},
							{
								id: '\u0422\u0435\u0441\u0442',
								name: true,
								kind: 'compute',
								provider: 'Acme',
								price: null,
								status: 1,
								reputation: null,
								interfaces: []
							},
							{
								id: 'word',
								name: '',
								summary: 2.5,
								kind: 0,
								provider: true,
								price: '',
								reputation: { score: 0.125, label: '\u0422\u0435\u0441\u0442' }
							}
						]
					},
					true
				],
				{
					state: 'hits',
					error: null,
					count: '3',
					hits: 'True\u0002\u0000\u0002True\u0002True\u0002\u2014\u0002\u0000\u0003\u0000\u0003warn\u0004retired\u0002\u0001True\u0002\u0000\u0002\u0422\u0435\u0441\u0442\u0002compute\u0002Acme\u0002\u0000\u0003\u0000\u0003warn\u00041\u0002\u0001word\u00022.5\u0002word\u0002\u0002True\u00020.12\u0004\u0422\u0435\u0441\u0442\u0004\u0003\u0000\u0003\u0000\u0002\u0001'
				}
			],
			[[{ broker_error: '' }, false], { state: null, error: null }],
			[
				[
					{
						hits: [
							{
								id: true,
								summary: 'Legal German',
								kind: 'a__b',
								price: true,
								status: 'retired',
								reputation: { score: 0.5, label: 'fair', of: 'provider' },
								interfaces: [
									{ protocol: 'http', url: 'a & b<b>x</b>' },
									{ protocol: "x'y(z)*!", url: '' }
								]
							},
							{
								id: 0,
								name: 1,
								summary: true,
								kind: true,
								provider: 'Acme',
								status: 'retired',
								reputation: { score: 0.125, label: 2.5 },
								interfaces: [{ protocol: '', url: '<b>x</b>' }]
							},
							{
								id: null,
								name: 'One',
								summary: 'Legal German',
								provider: 0,
								status: "it's",
								reputation: null,
								interfaces: []
							}
						]
					},
					false
				],
				{
					state: 'hits',
					error: null,
					count: '3',
					hits: "True\u0002Legal German\u0002True\u0002a  b\u0002\u2014\u00020.50\u0004fair\u0004p\u0003True\u0003warn\u0004retired\u0002http\u0005a & b<b>x</b>\u0006x'y(z)*!\u0005\u0006\u00011\u0002True\u00020\u0002True\u0002Acme\u00020.12\u00042.5\u0004\u0003\u0000\u0003warn\u0004retired\u0002\u0005<b>x</b>\u0006\u0001One\u0002Legal German\u0002None\u0002\u0002\u2014\u0002\u0000\u0003\u0000\u0003warn\u0004it's\u0002\u0001"
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = broker.searchOf(given[0], given[1]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});

	it('writes a kind as the templates did', () => {
		const read: Record<string, (made: any) => unknown> = {
			kind: (m) => m
		};
		const cases: [any[], Record<string, unknown>][] = [
			[['model'], { kind: 'model' }],
			[['mcp_server'], { kind: 'mcp server' }],
			[['a__b_'], { kind: 'a  b ' }],
			[[''], { kind: '' }],
			[[null], { kind: 'None' }],
			[[true], { kind: 'True' }],
			[[0], { kind: '0' }],
			[[1.5], { kind: '1.5' }],
			[['\ud83d\ude00_x'], { kind: '\ud83d\ude00 x' }]
		];
		for (const [given, parts] of cases) {
			const made = broker.kindText(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
});
