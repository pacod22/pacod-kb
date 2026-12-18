// Python's answers (generated): web/routers/pipeline.py's gateway_config_body, update_llm_config's
// body and refusals, update_llm_prompt's refusal, _refusal, FastAPI's reading of the AI calls' and
// usage's queries, the AI Management templates' expressions part by part (Jinja's own rendering), and
// _usage_costs_panel.html's own script (providerOf, the model select) run in Node.
import { describe, expect, it } from 'vitest';
import * as ai from './ai.ts';

const pairs = (given: [string, string][]) => {
	const form = new FormData();
	for (const [key, value] of given) form.append(key, value);
	return form;
};

describe('the forms, as the router read them', () => {
	it('makes the gateway’s PUT body as gateway_config_body did (nan and inf refused where they would go)', () => {
		const cases: [[string, string][], unknown, string | null][] = [
			[
				[
					['url', ' http://gw:8080// '],
					['url_current', 'http://gw:8080']
				],
				{},
				null
			],
			[
				[
					['url', 'http://gw:8080'],
					['url_current', ' http://gw:8080/// ']
				],
				{},
				null
			],
			[
				[
					['agent_id', ' agt_1 '],
					['agent_id_current', ' agt_1 ']
				],
				{},
				null
			],
			[
				[
					['agent_id', 'agt_1'],
					['agent_id_current', 'agt_1\t']
				],
				{},
				null
			],
			[
				[
					['agent_id_current', '  sk-2 '],
					['agent_id_deployment', 'sk-1'],
					['api_key', 'abc'],
					['url', '-inf'],
					['agent_id', 'deployment'],
					['url', ' http://gw:8080// '],
					['url_current', '1_0'],
					['idle_timeout_current', ' agt_1 '],
					['idle_timeout_seconds', '\u0663\u0660'],
					['key_action', 'set'],
					['idle_timeout_seconds', '120.0'],
					['idle_timeout_current', '120.0'],
					['agent_id', 'agt_1'],
					['agent_id_current', ' agt_1 ']
				],
				{ url: 'http://gw:8080//', agent_id: null, api_key: 'abc' },
				null
			],
			[
				[
					['url_deployment', 'set'],
					['idle_timeout_seconds', '120'],
					['idle_timeout_current', '120'],
					['agent_id', ' agt_1 '],
					['agent_id_current', ' agt_1 ']
				],
				{ url: null },
				null
			],
			[
				[
					['agent_id_current', ' 90 '],
					['agent_id', '\u0663\u0660'],
					['url', 'http://gw:8080'],
					['url_current', 'http://gw:8080']
				],
				{ agent_id: '\u0663\u0660' },
				null
			],
			[
				[
					['agent_id_current', ''],
					['agent_id_deployment', 'inf'],
					['url_deployment', 'http://gw:8080/'],
					['agent_id_current', '1'],
					['agent_id_deployment', '120.0'],
					['key_action', 'keep'],
					['key_action', 'deployment'],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf']
				],
				{ url: null, agent_id: null, api_key: null },
				null
			],
			[
				[
					['url_deployment', '1e400'],
					['idle_timeout_current', 'sk-1'],
					['url_deployment', ' '],
					['agent_id_current', ''],
					['agent_id_deployment', 'nan'],
					['key_action', 'x'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{ url: null, agent_id: null },
				null
			],
			[
				[
					['key_action', 'agt_1'],
					['url_current', ' agt_1 ']
				],
				{ url: '' },
				null
			],
			[
				[
					['agent_id_current', '-inf'],
					['url_current', 'keep'],
					['agent_id_deployment', '120.0'],
					['url', 'inf'],
					['url_current', 'agt_1'],
					['agent_id_deployment', 'abc'],
					['key_action', '1_0'],
					['url_deployment', ' 90 '],
					['key_action', 'keep'],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf']
				],
				{ url: null, agent_id: null },
				null
			],
			[
				[
					['url_deployment', '  sk-2 '],
					['agent_id_current', '1e400'],
					['url_deployment', '  sk-2 '],
					['url', '1'],
					['key_action', '\u0663\u0660'],
					['idle_timeout_seconds', ' '],
					['agent_id', '  sk-2 '],
					['key_action', '1_0'],
					['agent_id_current', '-inf'],
					['api_key', 'inf'],
					['key_action', 'keep'],
					['agent_id', ' agt_1 '],
					['agent_id_current', 'agt_2']
				],
				{ url: null, agent_id: 'agt_1' },
				null
			],
			[
				[
					['url_current', ' http://gw:8080// '],
					['idle_timeout_seconds', '1_0'],
					['url_deployment', ' '],
					['idle_timeout_seconds', '120.0'],
					['url_deployment', '-inf'],
					['key_action', ' http://gw:8080// ']
				],
				{ url: null, idle_timeout_seconds: 120.0 },
				null
			],
			[
				[
					['agent_id_current', '120.0'],
					['idle_timeout_current', 'nan'],
					['url_deployment', 'http://gw:8080'],
					['idle_timeout_seconds', '\u0663\u0660'],
					['url_deployment', 'deployment'],
					['idle_timeout_current', ' 90 '],
					['url_deployment', '1'],
					['key_action', 'deployment'],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf']
				],
				{ url: null, agent_id: '', api_key: null },
				null
			],
			[
				[
					['agent_id_deployment', '\u0663\u0660'],
					['api_key', '120'],
					['idle_timeout_current', '120'],
					['agent_id_current', ' 90 '],
					['url', 'http://gw:8080'],
					['url_current', ' http://gw:8080// ']
				],
				{ agent_id: null },
				null
			],
			[
				[
					['idle_timeout_current', '120.0'],
					['idle_timeout_deployment', 'deployment'],
					['api_key', '1_0'],
					['agent_id_deployment', '120']
				],
				{ agent_id: null, idle_timeout_seconds: null },
				null
			],
			[
				[
					['idle_timeout_current', '1_0'],
					['agent_id_deployment', 'abc'],
					['key_action', 'set'],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf']
				],
				{ agent_id: null },
				'Enter the key, or choose Keep.'
			],
			[
				[
					['api_key', '  sk-2 '],
					['key_action', 'x'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{},
				null
			],
			[
				[
					['key_action', 'x'],
					['url', 'http://gw:8080'],
					['url_current', 'http://gw:8080']
				],
				{},
				null
			],
			[
				[
					['url', 'http://gw:8080//'],
					['url_current', 'http://gw:8080']
				],
				{},
				null
			],
			[
				[
					['idle_timeout_current', 'agt_1'],
					['idle_timeout_deployment', ' '],
					['key_action', 'deployment'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 '],
					['url', 'http://gw:8080//'],
					['url_current', 'http://gw:8080']
				],
				{ idle_timeout_seconds: null, api_key: null },
				null
			],
			[
				[
					['url', '1_0'],
					['idle_timeout_seconds', '120'],
					['idle_timeout_seconds', 'http://gw:8080'],
					['idle_timeout_deployment', '1_0'],
					['url', '\u0663\u0660'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{ url: '\u0663\u0660', idle_timeout_seconds: null },
				null
			],
			[
				[
					['agent_id_deployment', 'http://gw:8080/'],
					['idle_timeout_seconds', 'inf'],
					['key_action', 'deployment'],
					['idle_timeout_deployment', '1_0'],
					['key_action', 'set']
				],
				{ agent_id: null, idle_timeout_seconds: null },
				'Enter the key, or choose Keep.'
			],
			[
				[
					['key_action', '1'],
					['agent_id_deployment', 'other'],
					['key_action', 'keep'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{ agent_id: null },
				null
			],
			[
				[
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_seconds', ' agt_1 '],
					['idle_timeout_current', '120.0'],
					['idle_timeout_current', 'sk-1'],
					['idle_timeout_seconds', 'nan'],
					['url_deployment', 'set'],
					['key_action', '120'],
					['agent_id_current', '1e400'],
					['agent_id_current', 'inf'],
					['key_action', 'deployment'],
					['url', ' http://gw:8080/// '],
					['url_current', 'http://gw:8080'],
					['agent_id', 'agt_1'],
					['agent_id_current', ' agt_1 ']
				],
				null,
				'The idle timeout must be a number of seconds.'
			],
			[
				[
					['url', 'http://gw:8080/'],
					['idle_timeout_seconds', ''],
					['idle_timeout_current', '\u0663\u0660'],
					['idle_timeout_deployment', '120'],
					['key_action', 'x'],
					['url', ' http://gw:8080/// '],
					['url_current', 'http://gw:8080']
				],
				{ idle_timeout_seconds: null },
				null
			],
			[
				[
					['agent_id_current', '1e400'],
					['key_action', '1e400'],
					['idle_timeout_deployment', 'deployment'],
					['key_action', '  sk-2 '],
					['idle_timeout_seconds', '120.0'],
					['idle_timeout_current', '120.0']
				],
				{ agent_id: '', idle_timeout_seconds: null },
				null
			],
			[
				[
					['key_action', '120.0'],
					['idle_timeout_deployment', ''],
					['idle_timeout_current', '1_0'],
					['agent_id_deployment', 'other'],
					['key_action', 'http://gw:8080/'],
					['key_action', 'deployment'],
					['agent_id', ' agt_1 '],
					['agent_id_current', ' agt_1 ']
				],
				{ agent_id: null, api_key: null },
				null
			],
			[
				[
					['idle_timeout_seconds', 'set'],
					['key_action', 'sk-1'],
					['api_key', 'deployment'],
					['idle_timeout_current', 'nan'],
					['idle_timeout_current', 'nan'],
					['api_key', '  sk-2 '],
					['key_action', 'deployment']
				],
				{},
				'The idle timeout must be a number of seconds.'
			],
			[
				[
					['url', ' http://gw:8080/// '],
					['url_current', ' http://gw:8080// '],
					['agent_id', 'agt_1'],
					['agent_id_current', 'agt_2']
				],
				{ agent_id: 'agt_1' },
				null
			],
			[
				[
					['idle_timeout_current', ' 90 '],
					['idle_timeout_deployment', 'http://gw:8080/'],
					['idle_timeout_seconds', 'keep'],
					['idle_timeout_deployment', ' '],
					['url_current', '  sk-2 '],
					['agent_id', '120'],
					['url_current', '1'],
					['api_key', ''],
					['key_action', 'x']
				],
				{ url: '', agent_id: '120', idle_timeout_seconds: null },
				null
			],
			[
				[
					['key_action', 'keep'],
					['idle_timeout_seconds', '120'],
					['idle_timeout_current', '120'],
					['agent_id', 'agt_1'],
					['agent_id_current', 'agt_2']
				],
				{ agent_id: 'agt_1' },
				null
			],
			[
				[
					['url_deployment', ' http://gw:8080// '],
					['key_action', ' http://gw:8080// '],
					['idle_timeout_seconds', ' http://gw:8080// '],
					['url_current', 'set'],
					['agent_id', ' '],
					['idle_timeout_deployment', 'http://gw:8080'],
					['api_key', 'nan'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{ url: null, idle_timeout_seconds: null },
				null
			],
			[
				[
					['url_deployment', ''],
					['idle_timeout_seconds', '1'],
					['agent_id_deployment', 'other'],
					['key_action', '1e400'],
					['idle_timeout_current', '1_0'],
					['api_key', '1_0'],
					['url', 'http://gw:8080/'],
					['agent_id_current', 'http://gw:8080/'],
					['key_action', 'deployment'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 '],
					['agent_id', ' agt_1 '],
					['agent_id_current', 'agt_2']
				],
				{ url: 'http://gw:8080/', agent_id: null, api_key: null },
				null
			],
			[
				[
					['agent_id_current', '120.0'],
					['idle_timeout_deployment', 'http://gw:8080/'],
					['agent_id', '1_0'],
					['key_action', 'x'],
					['idle_timeout_seconds', '120'],
					['idle_timeout_current', '120'],
					['agent_id', ' agt_1 '],
					['agent_id_current', ' agt_1 ']
				],
				{ idle_timeout_seconds: null },
				null
			],
			[
				[
					['idle_timeout_deployment', 'set'],
					['key_action', 'x']
				],
				{ idle_timeout_seconds: null },
				null
			],
			[
				[
					['url', '\u0663\u0660'],
					['idle_timeout_seconds', ' '],
					['url_deployment', 'inf'],
					['api_key', ' agt_1 '],
					['url_current', '1'],
					['api_key', '1e400'],
					['agent_id', 'http://gw:8080/'],
					['key_action', 'nan'],
					['key_action', 'set'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{ url: null, agent_id: 'http://gw:8080/', api_key: '1e400' },
				null
			],
			[
				[
					['url_deployment', '  sk-2 '],
					['agent_id_deployment', 'deployment'],
					['agent_id_current', 'deployment'],
					['idle_timeout_seconds', '1_0'],
					['idle_timeout_deployment', ' '],
					['key_action', 'keep'],
					['key_action', 'set'],
					['idle_timeout_seconds', '120'],
					['idle_timeout_current', '120'],
					['url', 'http://gw:8080//'],
					['url_current', 'http://gw:8080'],
					['agent_id', 'agt_1'],
					['agent_id_current', 'agt_1  ']
				],
				{ url: null, agent_id: null, idle_timeout_seconds: null },
				'Enter the key, or choose Keep.'
			],
			[
				[
					['agent_id_deployment', ''],
					['idle_timeout_seconds', '1e400'],
					['agent_id_current', 'set'],
					['idle_timeout_seconds', ' 90 '],
					['idle_timeout_current', '-inf'],
					['url_current', 'agt_1'],
					['url_deployment', 'deployment'],
					['url_deployment', '1'],
					['agent_id_deployment', 'nan'],
					['idle_timeout_current', 'http://gw:8080/'],
					['idle_timeout_seconds', '120.0'],
					['idle_timeout_current', '120.0']
				],
				{ url: null, agent_id: null },
				null
			],
			[
				[
					['key_action', 'keep'],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf'],
					['agent_id', ' agt_1 '],
					['agent_id_current', 'agt_2']
				],
				{ agent_id: 'agt_1' },
				null
			],
			[
				[
					['idle_timeout_current', 'http://gw:8080/'],
					['url_current', 'other'],
					['agent_id_deployment', '120.0'],
					['idle_timeout_current', 'other'],
					['agent_id', '  sk-2 '],
					['url_deployment', ' '],
					['agent_id', 'sk-1'],
					['key_action', 'set']
				],
				{ url: null, agent_id: null },
				'Enter the key, or choose Keep.'
			],
			[
				[
					['api_key', '120.0'],
					['url_deployment', '-inf'],
					['agent_id_deployment', '120.0'],
					['url_current', '  sk-2 '],
					['idle_timeout_current', ' http://gw:8080// '],
					['idle_timeout_seconds', '120.0'],
					['idle_timeout_current', '120.0']
				],
				{ url: null, agent_id: null },
				null
			],
			[
				[
					['agent_id_current', ''],
					['idle_timeout_current', ' '],
					['idle_timeout_current', 'other'],
					['idle_timeout_seconds', ' http://gw:8080// '],
					['url', ' '],
					['idle_timeout_deployment', 'abc'],
					['agent_id', 'agt_1'],
					['agent_id_current', ' agt_1 ']
				],
				{ idle_timeout_seconds: null },
				null
			],
			[
				[
					['url', 'other'],
					['agent_id', 'deployment'],
					['url', '1e400'],
					['idle_timeout_seconds', ' '],
					['url', '120'],
					['idle_timeout_seconds', '-inf'],
					['agent_id_current', 'deployment'],
					['key_action', 'keep'],
					['url', 'http://gw:8080'],
					['url_current', 'http://gw:8081']
				],
				null,
				'The idle timeout must be a number of seconds.'
			],
			[
				[
					['idle_timeout_deployment', ' agt_1 '],
					['url_current', ' 90 '],
					['url_current', '1']
				],
				{ url: '', idle_timeout_seconds: null },
				null
			],
			[
				[
					['key_action', ''],
					['idle_timeout_current', '\u0663\u0660'],
					['agent_id_deployment', '1e400'],
					['key_action', 'x'],
					['url', 'http://gw:8080//'],
					['url_current', ' http://gw:8080// ']
				],
				{ agent_id: null },
				null
			],
			[
				[
					['idle_timeout_deployment', 'http://gw:8080'],
					['url_deployment', '120.0'],
					['idle_timeout_current', '1'],
					['idle_timeout_seconds', 'nan'],
					['idle_timeout_current', 'nan'],
					['agent_id', ' agt_1 '],
					['agent_id_current', 'agt_1  ']
				],
				{ url: null, idle_timeout_seconds: null },
				null
			],
			[
				[
					['url_current', 'inf'],
					['key_action', 'other'],
					['agent_id', '120'],
					['key_action', 'set'],
					['idle_timeout_seconds', '120.0'],
					['idle_timeout_current', '120.0']
				],
				{ url: '', agent_id: '120' },
				'Enter the key, or choose Keep.'
			],
			[
				[
					['url_current', 'inf'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 '],
					['url', ' http://gw:8080/// '],
					['url_current', 'http://gw:8081']
				],
				{ url: 'http://gw:8080///' },
				null
			],
			[
				[
					['key_action', ''],
					['idle_timeout_current', 'http://gw:8080/']
				],
				{},
				null
			]
		];
		for (const [form, body, error] of cases) {
			const made = ai.gatewayBody(ai.lastOf(pairs(form)));
			expect(made.error, JSON.stringify(form)).toBe(error);
			if (body !== null) expect(made.body, JSON.stringify(form)).toEqual(body);
		}
	});

	it('makes the Models’ PATCH body as update_llm_config did, and what the panel shows of it', () => {
		const cases: [[string, string][], unknown, string | null, unknown][] = [
			[
				[
					['converter_max_tokens', ' @fast '],
					['extract_max_tokens', '1e400'],
					['extract_model', '\u0665'],
					['security_model', '1__0'],
					['extract_model', 'glm/4'],
					['converter_max_tokens', 'inf']
				],
				{ security_model: '1__0', extract_model: 'glm/4', converter_temperature_enabled: false },
				null,
				{ security_model: '1__0', extract_model: 'glm/4', converter_temperature_enabled: false }
			],
			[
				[
					['converter_temperature', '1__0'],
					['converter_model', 'azure/gpt-5.4'],
					['converter_model', ''],
					['security_model', ' '],
					['extract_model', 'TRUE'],
					['converter_temperature', '0.2'],
					['converter_max_tokens', '9007199254740992'],
					['converter_model', ' 64000 '],
					['extract_max_tokens', 'glm/4'],
					['converter_temperature', '5']
				],
				null,
				'Invalid value: model names are provider/model or a template @name.',
				null
			],
			[
				[
					['converter_temperature', ''],
					['extract_model', 'abc'],
					['extract_model', 'true'],
					['security_model', '1_000'],
					['extract_model', '-9007199254740992']
				],
				{
					security_model: '1_000',
					extract_model: '-9007199254740992',
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: '1_000',
					extract_model: '-9007199254740992',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['converter_temperature_enabled', 'yes'],
					['extract_max_tokens', '0']
				],
				{ extract_max_tokens: 0, converter_temperature_enabled: true },
				null,
				{ extract_max_tokens: '0', converter_temperature_enabled: true }
			],
			[
				[
					['security_model', '\u0665'],
					['converter_temperature', 'nan'],
					['assist_model', 'nan'],
					['extract_max_tokens', 'x'],
					['converter_temperature_enabled', ' '],
					['extract_model', '1e400']
				],
				null,
				'The temperature must be a number.',
				null
			],
			[
				[
					['converter_temperature_enabled', '9007199254740992'],
					['converter_model', ' @fast '],
					['extract_model', 'TRUE'],
					['extract_max_tokens', '9007199254740991'],
					['converter_model', '5'],
					['converter_model', ' '],
					['assist_model', 'inf']
				],
				{
					extract_model: 'TRUE',
					assist_model: 'inf',
					extract_max_tokens: 9007199254740991,
					converter_temperature_enabled: false
				},
				null,
				{
					extract_model: 'TRUE',
					assist_model: 'inf',
					extract_max_tokens: '9007199254740991',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['extract_max_tokens', 'nan'],
					['assist_model', '5'],
					['converter_max_tokens', 'TRUE'],
					['assist_model', '1__0'],
					['converter_temperature', 'yes']
				],
				{ assist_model: '1__0', converter_temperature_enabled: false },
				null,
				{ assist_model: '1__0', converter_temperature_enabled: false }
			],
			[
				[
					['converter_temperature', '0x10'],
					['assist_model', 'TRUE'],
					['converter_model', '9007199254740992']
				],
				{
					converter_model: '9007199254740992',
					assist_model: 'TRUE',
					converter_temperature_enabled: false
				},
				null,
				{
					converter_model: '9007199254740992',
					assist_model: 'TRUE',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['extract_max_tokens', '0x10'],
					['extract_model', 'glm/4'],
					['assist_model', 'inf'],
					['extract_max_tokens', ' '],
					['security_model', 'x'],
					['extract_max_tokens', ' @fast '],
					['converter_max_tokens', '-0']
				],
				{
					security_model: 'x',
					extract_model: 'glm/4',
					assist_model: 'inf',
					converter_max_tokens: 0,
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: 'x',
					extract_model: 'glm/4',
					assist_model: 'inf',
					converter_max_tokens: '0',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['converter_temperature', 'inf'],
					['converter_temperature_enabled', '1e3'],
					['security_model', '0']
				],
				null,
				'The temperature must be a number.',
				null
			],
			[
				[
					['extract_max_tokens', 'on'],
					['converter_model', ' @fast '],
					['extract_model', 'TRUE']
				],
				{ converter_model: '@fast', extract_model: 'TRUE', converter_temperature_enabled: false },
				null,
				{ converter_model: '@fast', extract_model: 'TRUE', converter_temperature_enabled: false }
			],
			[
				[
					['converter_model', '\u0665'],
					['converter_model', '9007199254740992'],
					['converter_max_tokens', '-inf'],
					['extract_max_tokens', '-inf'],
					['converter_temperature_enabled', '1e400'],
					['extract_max_tokens', 'nan']
				],
				{ converter_model: '9007199254740992', converter_temperature_enabled: false },
				null,
				{ converter_model: '9007199254740992', converter_temperature_enabled: false }
			],
			[
				[
					['converter_model', '1e400'],
					['extract_model', '0'],
					['extract_max_tokens', '0x10'],
					['converter_model', '9007199254740991'],
					['assist_model', '1__0'],
					['converter_max_tokens', 'azure/gpt-5.4'],
					['converter_model', 'azure/gpt-5.4'],
					['converter_temperature', '9007199254740992'],
					['extract_max_tokens', '1__0']
				],
				{
					converter_model: 'azure/gpt-5.4',
					extract_model: '0',
					assist_model: '1__0',
					converter_temperature: 9007199254740992.0,
					converter_temperature_enabled: false
				},
				null,
				{
					converter_model: 'azure/gpt-5.4',
					extract_model: '0',
					assist_model: '1__0',
					converter_temperature: '9007199254740992.0',
					converter_temperature_enabled: false
				}
			],
			[
				[],
				{ converter_temperature_enabled: false },
				null,
				{ converter_temperature_enabled: false }
			],
			[
				[
					['assist_model', 'azure/gpt-5.4'],
					['converter_model', 'yes'],
					['security_model', '9007199254740991'],
					['converter_max_tokens', '-0']
				],
				{
					converter_model: 'yes',
					security_model: '9007199254740991',
					assist_model: 'azure/gpt-5.4',
					converter_max_tokens: 0,
					converter_temperature_enabled: false
				},
				null,
				{
					converter_model: 'yes',
					security_model: '9007199254740991',
					assist_model: 'azure/gpt-5.4',
					converter_max_tokens: '0',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['assist_model', 'inf'],
					['security_model', '-0'],
					['security_model', ' 64000 '],
					['converter_temperature', '0'],
					['extract_max_tokens', '1.5']
				],
				{
					security_model: '64000',
					assist_model: 'inf',
					converter_temperature: 0.0,
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: '64000',
					assist_model: 'inf',
					converter_temperature: '0.0',
					converter_temperature_enabled: false
				}
			],
			[
				[],
				{ converter_temperature_enabled: false },
				null,
				{ converter_temperature_enabled: false }
			],
			[
				[
					['extract_max_tokens', '1.5'],
					['extract_model', 'yes'],
					['assist_model', '9007199254740991'],
					['converter_temperature', '1.5'],
					['converter_temperature', ' @fast '],
					['converter_temperature', ' 64000 '],
					['security_model', '5'],
					['converter_max_tokens', '1__0'],
					['converter_max_tokens', '0'],
					['security_model', '-0']
				],
				{
					security_model: '-0',
					extract_model: 'yes',
					assist_model: '9007199254740991',
					converter_max_tokens: 0,
					converter_temperature: 64000.0,
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: '-0',
					extract_model: 'yes',
					assist_model: '9007199254740991',
					converter_max_tokens: '0',
					converter_temperature: '64000.0',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['security_model', '-9007199254740992'],
					['extract_max_tokens', 'yes']
				],
				{ security_model: '-9007199254740992', converter_temperature_enabled: false },
				null,
				{ security_model: '-9007199254740992', converter_temperature_enabled: false }
			],
			[
				[
					['assist_model', '-9007199254740992'],
					['security_model', 'abc']
				],
				{
					security_model: 'abc',
					assist_model: '-9007199254740992',
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: 'abc',
					assist_model: '-9007199254740992',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['extract_max_tokens', '0.2'],
					['assist_model', '0.2'],
					['converter_temperature_enabled', '-inf'],
					['assist_model', '1__0'],
					['extract_max_tokens', '1_000'],
					['security_model', '9007199254740992'],
					['converter_temperature', 'x'],
					['extract_max_tokens', ''],
					['extract_model', ' @fast ']
				],
				{
					security_model: '9007199254740992',
					extract_model: '@fast',
					assist_model: '1__0',
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: '9007199254740992',
					extract_model: '@fast',
					assist_model: '1__0',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['extract_model', '0.2'],
					['assist_model', '\u0665'],
					['security_model', '-9007199254740992'],
					['converter_temperature', 'true']
				],
				{
					security_model: '-9007199254740992',
					extract_model: '0.2',
					assist_model: '\u0665',
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: '-9007199254740992',
					extract_model: '0.2',
					assist_model: '\u0665',
					converter_temperature_enabled: false
				}
			],
			[
				[['converter_model', 'inf']],
				{ converter_model: 'inf', converter_temperature_enabled: false },
				null,
				{ converter_model: 'inf', converter_temperature_enabled: false }
			],
			[
				[
					['security_model', '\u0665'],
					['assist_model', '1e3']
				],
				{ security_model: '\u0665', assist_model: '1e3', converter_temperature_enabled: false },
				null,
				{ security_model: '\u0665', assist_model: '1e3', converter_temperature_enabled: false }
			],
			[
				[
					['extract_max_tokens', '-0'],
					['assist_model', '-0'],
					['converter_temperature_enabled', 'TRUE'],
					['security_model', ''],
					['assist_model', '9007199254740991'],
					['extract_model', ' @fast '],
					['security_model', '\u0665']
				],
				{
					security_model: '\u0665',
					extract_model: '@fast',
					assist_model: '9007199254740991',
					extract_max_tokens: 0,
					converter_temperature_enabled: true
				},
				null,
				{
					security_model: '\u0665',
					extract_model: '@fast',
					assist_model: '9007199254740991',
					extract_max_tokens: '0',
					converter_temperature_enabled: true
				}
			],
			[
				[
					['converter_temperature', '9007199254740992'],
					['security_model', 'abc']
				],
				{
					security_model: 'abc',
					converter_temperature: 9007199254740992.0,
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: 'abc',
					converter_temperature: '9007199254740992.0',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['converter_temperature', 'TRUE'],
					['extract_model', 'on'],
					['security_model', '0x10'],
					['security_model', 'TRUE'],
					['security_model', '5'],
					['assist_model', '\u0665'],
					['converter_temperature', 'x']
				],
				{
					security_model: '5',
					extract_model: 'on',
					assist_model: '\u0665',
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: '5',
					extract_model: 'on',
					assist_model: '\u0665',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['security_model', ' 64000 '],
					['extract_max_tokens', '1e400'],
					['converter_temperature_enabled', '1.5'],
					['converter_model', ' @fast '],
					['converter_temperature', 'glm/4'],
					['converter_model', 'inf'],
					['extract_max_tokens', '\u0665']
				],
				{
					converter_model: 'inf',
					security_model: '64000',
					extract_max_tokens: 5,
					converter_temperature_enabled: false
				},
				null,
				{
					converter_model: 'inf',
					security_model: '64000',
					extract_max_tokens: '5',
					converter_temperature_enabled: false
				}
			],
			[
				[['converter_temperature_enabled', 'yes']],
				{ converter_temperature_enabled: true },
				null,
				{ converter_temperature_enabled: true }
			],
			[
				[
					['converter_model', ' @fast '],
					['converter_temperature_enabled', '0x10'],
					['assist_model', '\u0665'],
					['extract_max_tokens', 'glm/4']
				],
				{ converter_model: '@fast', assist_model: '\u0665', converter_temperature_enabled: false },
				null,
				{ converter_model: '@fast', assist_model: '\u0665', converter_temperature_enabled: false }
			],
			[
				[
					['converter_temperature_enabled', '-9007199254740992'],
					['security_model', 'abc'],
					['security_model', '1__0'],
					['extract_max_tokens', '\u0665']
				],
				{ security_model: '1__0', extract_max_tokens: 5, converter_temperature_enabled: false },
				null,
				{ security_model: '1__0', extract_max_tokens: '5', converter_temperature_enabled: false }
			],
			[
				[['extract_max_tokens', ' ']],
				{ converter_temperature_enabled: false },
				null,
				{ converter_temperature_enabled: false }
			],
			[
				[
					['extract_max_tokens', ' 64000 '],
					['converter_max_tokens', '9007199254740991'],
					['security_model', 'glm/4']
				],
				{
					security_model: 'glm/4',
					converter_max_tokens: 9007199254740991,
					extract_max_tokens: 64000,
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: 'glm/4',
					converter_max_tokens: '9007199254740991',
					extract_max_tokens: '64000',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['security_model', '1e400'],
					['converter_temperature_enabled', '0.2'],
					['extract_model', '1e400'],
					['extract_max_tokens', '1e3']
				],
				{ security_model: '1e400', extract_model: '1e400', converter_temperature_enabled: false },
				null,
				{ security_model: '1e400', extract_model: '1e400', converter_temperature_enabled: false }
			],
			[
				[
					['security_model', 'nan'],
					['converter_temperature', 'glm/4'],
					['security_model', '']
				],
				{ converter_temperature_enabled: false },
				null,
				{ converter_temperature_enabled: false }
			],
			[
				[
					['converter_temperature', '0'],
					['converter_model', '']
				],
				{ converter_temperature: 0.0, converter_temperature_enabled: false },
				null,
				{ converter_temperature: '0.0', converter_temperature_enabled: false }
			],
			[
				[
					['converter_temperature_enabled', '1.5'],
					['security_model', ' '],
					['assist_model', '5'],
					['converter_temperature_enabled', '']
				],
				{ assist_model: '5', converter_temperature_enabled: false },
				null,
				{ assist_model: '5', converter_temperature_enabled: false }
			],
			[
				[
					['security_model', '1_000'],
					['converter_temperature_enabled', '-inf'],
					['converter_model', ' '],
					['extract_model', '1.5'],
					['extract_max_tokens', '1e3'],
					['converter_model', '5'],
					['converter_model', '0.2']
				],
				{
					converter_model: '0.2',
					security_model: '1_000',
					extract_model: '1.5',
					converter_temperature_enabled: false
				},
				null,
				{
					converter_model: '0.2',
					security_model: '1_000',
					extract_model: '1.5',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['extract_max_tokens', '-0'],
					['extract_max_tokens', ''],
					['extract_model', '-0'],
					['converter_temperature', 'glm/4'],
					['converter_max_tokens', 'yes'],
					['assist_model', '0.2']
				],
				{ extract_model: '-0', assist_model: '0.2', converter_temperature_enabled: false },
				null,
				{ extract_model: '-0', assist_model: '0.2', converter_temperature_enabled: false }
			],
			[
				[['converter_temperature', '5']],
				{ converter_temperature: 5.0, converter_temperature_enabled: false },
				null,
				{ converter_temperature: '5.0', converter_temperature_enabled: false }
			],
			[
				[
					['extract_max_tokens', '5'],
					['converter_max_tokens', 'glm/4'],
					['converter_temperature_enabled', '0x10'],
					['converter_max_tokens', ''],
					['security_model', 'yes'],
					['extract_model', 'yes']
				],
				{
					security_model: 'yes',
					extract_model: 'yes',
					extract_max_tokens: 5,
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: 'yes',
					extract_model: 'yes',
					extract_max_tokens: '5',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['security_model', 'azure/gpt-5.4'],
					['extract_max_tokens', ' '],
					['extract_max_tokens', '-0'],
					['extract_model', '5'],
					['converter_model', 'true'],
					['converter_temperature_enabled', '\u0665'],
					['converter_temperature_enabled', 'glm/4']
				],
				{
					converter_model: 'true',
					security_model: 'azure/gpt-5.4',
					extract_model: '5',
					extract_max_tokens: 0,
					converter_temperature_enabled: false
				},
				null,
				{
					converter_model: 'true',
					security_model: 'azure/gpt-5.4',
					extract_model: '5',
					extract_max_tokens: '0',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['assist_model', 'azure/gpt-5.4'],
					['converter_temperature', '9007199254740992'],
					['converter_model', ''],
					['extract_model', '0'],
					['extract_max_tokens', 'azure/gpt-5.4'],
					['converter_max_tokens', 'glm/4'],
					['converter_temperature', '\u0665']
				],
				{
					extract_model: '0',
					assist_model: 'azure/gpt-5.4',
					converter_temperature: 5.0,
					converter_temperature_enabled: false
				},
				null,
				{
					extract_model: '0',
					assist_model: 'azure/gpt-5.4',
					converter_temperature: '5.0',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['extract_model', '1__0'],
					['security_model', '1__0'],
					['security_model', ' @fast ']
				],
				{ security_model: '@fast', extract_model: '1__0', converter_temperature_enabled: false },
				null,
				{ security_model: '@fast', extract_model: '1__0', converter_temperature_enabled: false }
			],
			[
				[
					['extract_max_tokens', '0x10'],
					['converter_max_tokens', '0x10'],
					['converter_temperature_enabled', '1e400'],
					['converter_temperature_enabled', '1e3'],
					['assist_model', 'abc'],
					['extract_model', '1_000'],
					['converter_model', '1e400'],
					['converter_model', 'true'],
					['extract_max_tokens', 'glm/4'],
					['assist_model', 'inf']
				],
				{
					converter_model: 'true',
					extract_model: '1_000',
					assist_model: 'inf',
					converter_temperature_enabled: false
				},
				null,
				{
					converter_model: 'true',
					extract_model: '1_000',
					assist_model: 'inf',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['converter_model', ''],
					['converter_model', 'yes'],
					['assist_model', '0.2'],
					['assist_model', '-inf'],
					['assist_model', '0'],
					['converter_max_tokens', ' '],
					['assist_model', ' '],
					['extract_max_tokens', '-0'],
					['converter_temperature', 'yes'],
					['converter_model', '1e400']
				],
				{
					converter_model: '1e400',
					assist_model: '',
					extract_max_tokens: 0,
					converter_temperature_enabled: false
				},
				null,
				{
					converter_model: '1e400',
					assist_model: '',
					extract_max_tokens: '0',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['converter_temperature_enabled', 'nan'],
					['security_model', '-9007199254740992'],
					['security_model', '-0'],
					['converter_temperature', 'abc']
				],
				{ security_model: '-0', converter_temperature_enabled: false },
				null,
				{ security_model: '-0', converter_temperature_enabled: false }
			],
			[
				[
					['converter_max_tokens', 'on'],
					['extract_max_tokens', '1.5'],
					['converter_max_tokens', '1e3'],
					['extract_model', 'abc'],
					['security_model', '-9007199254740992'],
					['converter_temperature_enabled', ' '],
					['assist_model', '-inf'],
					['extract_max_tokens', ' @fast ']
				],
				{
					security_model: '-9007199254740992',
					extract_model: 'abc',
					assist_model: '-inf',
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: '-9007199254740992',
					extract_model: 'abc',
					assist_model: '-inf',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['converter_max_tokens', 'TRUE'],
					['converter_temperature', 'TRUE'],
					['extract_max_tokens', 'glm/4'],
					['converter_temperature_enabled', '0x10'],
					['security_model', 'inf'],
					['converter_model', 'abc'],
					['assist_model', 'abc'],
					['converter_temperature_enabled', ' ']
				],
				{
					converter_model: 'abc',
					security_model: 'inf',
					assist_model: 'abc',
					converter_temperature_enabled: false
				},
				null,
				{
					converter_model: 'abc',
					security_model: 'inf',
					assist_model: 'abc',
					converter_temperature_enabled: false
				}
			],
			[[], { converter_temperature_enabled: false }, null, { converter_temperature_enabled: false }]
		];
		for (const [form, body, refused, typed] of cases) {
			const made = ai.modelsBody(pairs(form));
			expect(made.refused, JSON.stringify(form)).toBe(refused);
			if (body !== null) expect(made.body, JSON.stringify(form)).toEqual(body);
			if (typed !== null) expect(ai.typedOf(pairs(form)), JSON.stringify(form)).toEqual(typed);
		}
	});

	it('says a refused save of the Models as update_llm_config did (409, 422)', () => {
		const cases: [unknown, string][] = [
			[null, 'Invalid value: model names are provider/model or a template @name.'],
			[null, 'Invalid value: model names are provider/model or a template @name.'],
			['x', 'Invalid value: model names are provider/model or a template @name.'],
			['x', 'Invalid value: model names are provider/model or a template @name.'],
			[5, 'Invalid value: model names are provider/model or a template @name.'],
			[5, 'Invalid value: model names are provider/model or a template @name.'],
			[[], 'Invalid value: model names are provider/model or a template @name.'],
			[[], 'Invalid value: model names are provider/model or a template @name.'],
			[['a'], 'Invalid value: model names are provider/model or a template @name.'],
			[['a'], 'Invalid value: model names are provider/model or a template @name.'],
			[{}, 'None'],
			[{}, 'None'],
			[{ message: 'm' }, 'm'],
			[{ message: 'm' }, 'm'],
			[{ code: 'c' }, 'c'],
			[{ code: 'c' }, 'c'],
			[{ message: '', code: 'c' }, 'c'],
			[{ message: '', code: 'c' }, 'c'],
			[{ message: null, code: null }, 'None'],
			[{ message: null, code: null }, 'None'],
			[{ message: 0, code: 7 }, '7'],
			[{ message: 0, code: 7 }, '7'],
			[{ message: true }, 'True'],
			[{ message: true }, 'True'],
			[{ message: 1.5 }, '1.5'],
			[{ message: 1.5 }, '1.5'],
			[{ message: '<b>x</b>' }, '<b>x</b>'],
			[{ message: '<b>x</b>' }, '<b>x</b>'],
			[{ code: '' }, ''],
			[{ code: '' }, ''],
			[{ message: '\u0422\u0435\u0441\u0442\ud83d\ude00' }, '\u0422\u0435\u0441\u0442\ud83d\ude00'],
			[{ message: '\u0422\u0435\u0441\u0442\ud83d\ude00' }, '\u0422\u0435\u0441\u0442\ud83d\ude00']
		];
		for (const [detail, said] of cases)
			expect(ai.modelsRefusal(detail), JSON.stringify(detail)).toBe(said);
	});

	it('says a prompt’s refused save as update_llm_prompt did (409 with a dict; else none of its own)', () => {
		const cases: [unknown, string | null][] = [
			[null, null],
			['x', null],
			[5, null],
			[[], null],
			[['a'], null],
			[{}, 'None'],
			[{ message: 'm' }, 'm'],
			[{ code: 'c' }, 'c'],
			[{ message: '', code: 'c' }, 'c'],
			[{ message: null, code: null }, 'None'],
			[{ message: 0, code: 7 }, '7'],
			[{ message: true }, 'True'],
			[{ message: 1.5 }, '1.5'],
			[{ message: '<b>x</b>' }, '<b>x</b>'],
			[{ code: '' }, ''],
			[{ message: '\u0422\u0435\u0441\u0442\ud83d\ude00' }, '\u0422\u0435\u0441\u0442\ud83d\ude00']
		];
		for (const [detail, said] of cases)
			expect(ai.promptRefusal(detail), JSON.stringify(detail)).toBe(said);
	});

	it('says the gateway’s refused change as _refusal did', () => {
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
			[
				{ detail: { message: null, code: null } },
				400,
				'The pipeline refused the change (HTTP 400).'
			],
			[
				{ detail: { message: null, code: null } },
				409,
				'The pipeline refused the change (HTTP 409).'
			],
			[
				{ detail: { message: null, code: null } },
				422,
				'The pipeline refused the change (HTTP 422).'
			],
			[
				{ detail: { message: null, code: null } },
				503,
				'The pipeline refused the change (HTTP 503).'
			],
			[{ detail: { message: 0, code: 7 } }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: { message: 0, code: 7 } }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: { message: 0, code: 7 } }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: { message: 0, code: 7 } }, 503, 'The pipeline refused the change (HTTP 503).'],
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
			[{ detail: { code: '' } }, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: { code: '' } }, 409, 'The pipeline refused the change (HTTP 409).'],
			[{ detail: { code: '' } }, 422, 'The pipeline refused the change (HTTP 422).'],
			[{ detail: { code: '' } }, 503, 'The pipeline refused the change (HTTP 503).'],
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
			[[], 400, 'The pipeline refused the change (HTTP 400).'],
			['x', 400, 'The pipeline refused the change (HTTP 400).'],
			[5, 400, 'The pipeline refused the change (HTTP 400).'],
			[null, 400, 'The pipeline refused the change (HTTP 400).'],
			[{ detail: { message: 'm' }, x: 1 }, 400, 'm'],
			[undefined, 502, 'The pipeline refused the change (HTTP 502).']
		];
		for (const [body, status, said] of cases)
			expect(ai.gatewayRefusal(body, status), JSON.stringify(body)).toBe(said);
	});
});

describe('the addresses, as FastAPI read them', () => {
	it('reads the AI calls’ filters (the last of each; limit and offset as pydantic read them)', () => {
		const cases: [string, unknown][] = [
			[
				'',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 50, offset: 0 }
			],
			[
				'provider=azure',
				{
					provider: 'azure',
					purpose: '',
					status: '',
					turn_id: '',
					doc_id: '',
					limit: 50,
					offset: 0
				}
			],
			[
				'provider=a&provider=b',
				{ provider: 'b', purpose: '', status: '', turn_id: '', doc_id: '', limit: 50, offset: 0 }
			],
			[
				'purpose=conversion&status=ok',
				{
					provider: '',
					purpose: 'conversion',
					status: 'ok',
					turn_id: '',
					doc_id: '',
					limit: 50,
					offset: 0
				}
			],
			[
				'status=error',
				{
					provider: '',
					purpose: '',
					status: 'error',
					turn_id: '',
					doc_id: '',
					limit: 50,
					offset: 0
				}
			],
			[
				'turn_id=t1&doc_id=d%2F1',
				{
					provider: '',
					purpose: '',
					status: '',
					turn_id: 't1',
					doc_id: 'd/1',
					limit: 50,
					offset: 0
				}
			],
			[
				'limit=10',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 10, offset: 0 }
			],
			[
				'limit=+10',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 10, offset: 0 }
			],
			[
				'limit=%2010%20',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 10, offset: 0 }
			],
			[
				'limit=10.0',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 10, offset: 0 }
			],
			['limit=10.5', null],
			['limit=', null],
			['limit=abc', null],
			[
				'limit=0',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 0, offset: 0 }
			],
			[
				'limit=-5',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: -5, offset: 0 }
			],
			[
				'limit=1_0',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 10, offset: 0 }
			],
			['limit=%EF%BC%91', null],
			[
				'offset=50',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 50, offset: 50 }
			],
			[
				'offset=-1',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 50, offset: -1 }
			],
			['offset=1e2', null],
			[
				'offset=0050',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 50, offset: 50 }
			],
			[
				'limit=5&limit=7',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 7, offset: 0 }
			],
			['offset=9007199254740992', null],
			[
				'limit=9007199254740991',
				{
					provider: '',
					purpose: '',
					status: '',
					turn_id: '',
					doc_id: '',
					limit: 9007199254740991,
					offset: 0
				}
			],
			['limit=-9007199254740992', null],
			[
				'provider=%F0%9F%98%80&purpose=a+b',
				{
					provider: '\ud83d\ude00',
					purpose: 'a b',
					status: '',
					turn_id: '',
					doc_id: '',
					limit: 50,
					offset: 0
				}
			],
			[
				'unknown=1&offset=5',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 50, offset: 5 }
			],
			[
				'offset=50.00',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 50, offset: 50 }
			],
			[
				'doc_id=',
				{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 50, offset: 0 }
			],
			[
				'turn_id=%ZZ',
				{ provider: '', purpose: '', status: '', turn_id: '%ZZ', doc_id: '', limit: 50, offset: 0 }
			]
		];
		for (const [query, read] of cases)
			expect(ai.callFiltersOf(new URLSearchParams(query)), query).toEqual(read);
	});

	it('reads usage’s filters (the last of each, or its default)', () => {
		const cases: [string, unknown][] = [
			[
				'',
				{ bucket: 'day', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
			],
			[
				'bucket=hour',
				{ bucket: 'hour', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
			],
			[
				'bucket=',
				{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
			],
			[
				'bucket=a&bucket=week',
				{ bucket: 'week', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
			],
			[
				'provider=azure&model=azure%2Fgpt-5.4',
				{
					bucket: 'day',
					provider: 'azure',
					model: 'azure/gpt-5.4',
					range_start: '',
					range_end: '',
					metric: 'cost'
				}
			],
			[
				'metric=tokens',
				{ bucket: 'day', provider: '', model: '', range_start: '', range_end: '', metric: 'tokens' }
			],
			[
				'metric=',
				{ bucket: 'day', provider: '', model: '', range_start: '', range_end: '', metric: '' }
			],
			[
				'range_start=2026-01-01T00%3A00%3A00Z&range_end=x',
				{
					bucket: 'day',
					provider: '',
					model: '',
					range_start: '2026-01-01T00:00:00Z',
					range_end: 'x',
					metric: 'cost'
				}
			],
			[
				'unknown=1',
				{ bucket: 'day', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
			],
			[
				'provider=%F0%9F%98%80',
				{
					bucket: 'day',
					provider: '\ud83d\ude00',
					model: '',
					range_start: '',
					range_end: '',
					metric: 'cost'
				}
			],
			[
				'model=a+b',
				{
					bucket: 'day',
					provider: '',
					model: 'a b',
					range_start: '',
					range_end: '',
					metric: 'cost'
				}
			]
		];
		for (const [query, read] of cases)
			expect(ai.usageFiltersOf(new URLSearchParams(query)), query).toEqual(read);
	});
});

const badge = (s: unknown) => `${ai.sourceBadge(s).tone}:${ai.sourceBadge(s).text}`;

describe('what the panels drew of the pipeline’s answers (Jinja’s own, part by part, where it did not raise)', () => {
	it('draws the gateway\u2019s status as _gateway_status_panel.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			configured: (m) => m.configured,
			address: (m) => m.address,
			addressBadge: (m) => m.addressBadge,
			addressSource: (m) => badge(m.addressSource),
			inUse: (m) => m.inUse.map((u: any) => `${u.name}\x02${u.uses ?? '\x00'}`).join('\x01'),
			missing: (m) => (m.missing === null ? null : m.missing.join('\x01'))
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{
						converter_model: 'a',
						converter_model_uses: [],
						security_model_uses: {},
						extract_model_uses: 0
					},
					{}
				],
				{
					configured: false,
					address: '\u2014',
					addressBadge: false,
					inUse: 'a\u0002\u0000\u0001\u2014\u0002\u0000\u0001\u2014\u0002\u0000',
					missing: null
				}
			],
			[
				[{ models_missing: 'a\ud83d\ude00' }, {}],
				{
					configured: false,
					address: '\u2014',
					addressBadge: false,
					inUse: '\u2014\u0002\u0000\u0001\u2014\u0002\u0000\u0001\u2014\u0002\u0000',
					missing: 'a\u0001\ud83d\ude00'
				}
			],
			[
				[
					{
						configured: true,
						url: 1,
						converter_model: false,
						converter_model_uses: '',
						security_model: '@fast',
						security_model_uses: 'azure/gpt-5.4',
						extract_model: 'a/b?c=d&e#f',
						extract_model_uses: {},
						models_missing: false
					},
					''
				],
				{
					configured: true,
					address: '1',
					addressBadge: false,
					inUse: '\u2014\u0002\u0000\u0001@fast\u0002azure/gpt-5.4\u0001a/b?c=d&e#f\u0002\u0000',
					missing: null
				}
			],
			[
				[
					{
						configured: ['x'],
						url: 1,
						converter_model: 7,
						converter_model_uses: null,
						security_model: '\u0422\u0435\u0441\u0442',
						security_model_uses: [],
						extract_model: false,
						extract_model_uses: [],
						models_missing: ['a/b', '@fast']
					},
					{
						url: null,
						agent_id: { value: 'agt_1', source: '', default: 2.5 },
						idle_timeout_seconds: { value: '', source: '', default: 120.0 },
						api_key: { configured: 1, source: '', last4: null },
						editable: true,
						bounds: { idle_timeout_seconds: { max: 'x' } }
					}
				],
				{
					configured: true,
					address: '1',
					addressBadge: false,
					inUse: '7\u0002\u0000\u0001\u0422\u0435\u0441\u0442\u0002\u0000\u0001\u2014\u0002\u0000',
					missing: 'a/b\u0001@fast'
				}
			],
			[
				[
					{
						configured: false,
						url: ['x'],
						converter_model_uses: null,
						security_model: {},
						security_model_uses: '6\ud83d\ude00a/b?c=d&e#f',
						extract_model: [],
						models_missing: '12'
					},
					{
						url: { value: null, source: 'none', default: ['x'] },
						idle_timeout_seconds: { value: 10.0, source: 'none', default: 120.0 },
						api_key: { configured: false, source: '', unreadable: { a: 1 } },
						editable: true
					}
				],
				{
					configured: false,
					addressBadge: true,
					addressSource: 'neutral:none',
					inUse:
						'\u2014\u0002\u0000\u0001\u2014\u00026\ud83d\ude00a/b?c=d&e#f\u0001\u2014\u0002\u0000',
					missing: '1\u00012'
				}
			],
			[
				[
					{
						configured: 0,
						url: 0,
						converter_model: true,
						converter_model_uses: 'azure/gpt-5.4',
						security_model: '@fast',
						extract_model: '\ud83d\ude00a & bword',
						models_missing: [null, 5]
					},
					{
						url: {},
						agent_id: {},
						idle_timeout_seconds: { value: 120.0, source: true, default: true },
						api_key: { source: 1, last4: {}, unreadable: false },
						editable: true
					}
				],
				{
					configured: false,
					address: '\u2014',
					addressBadge: false,
					inUse:
						'True\u0002azure/gpt-5.4\u0001@fast\u0002\u0000\u0001\ud83d\ude00a & bword\u0002\u0000',
					missing: 'None\u00015'
				}
			],
			[
				[
					{
						configured: true,
						url: true,
						security_model: 7,
						security_model_uses: 7,
						extract_model: 2.5,
						extract_model_uses: [],
						models_missing: 7
					},
					{
						url: null,
						agent_id: { value: '', source: '', default: 2.5 },
						api_key: { configured: {}, source: true, last4: 'abcd', unreadable: '12' },
						editable: false,
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					configured: true,
					address: 'True',
					addressBadge: false,
					inUse: '\u2014\u0002\u0000\u00017\u00027\u00012.5\u0002\u0000'
				}
			],
			[
				[
					{
						configured: 7,
						url: '',
						converter_model: {},
						converter_model_uses: '',
						security_model: 1,
						extract_model: '12',
						models_missing: ''
					},
					''
				],
				{
					configured: true,
					address: '\u2014',
					addressBadge: false,
					inUse: '\u2014\u0002\u0000\u00011\u0002\u0000\u000112\u0002\u0000',
					missing: null
				}
			],
			[
				[
					{
						configured: false,
						url: '',
						converter_model: true,
						converter_model_uses: 7,
						security_model: 0,
						security_model_uses: { a: 1 },
						extract_model: true,
						extract_model_uses: '',
						models_missing: ['a/b', '@fast']
					},
					{
						url: 'x',
						agent_id: {},
						idle_timeout_seconds: { value: 10.0, source: 1, default: 1.5 },
						api_key: { configured: null, source: 'console', last4: '', unreadable: { a: 1 } },
						editable: false,
						bounds: {}
					}
				],
				{ configured: false, address: '\u2014', addressBadge: true, missing: 'a/b\u0001@fast' }
			],
			[
				[
					{
						configured: false,
						url: '\ud83d\ude00word',
						converter_model: ['x'],
						security_model: 7,
						security_model_uses: 'azure/gpt-5.4',
						extract_model: '10\ud83d\ude00a & b',
						extract_model_uses: 7,
						models_missing: true
					},
					{
						url: null,
						agent_id: { value: 'agt_1', source: 'none', default: [] },
						idle_timeout_seconds: { value: 30.5, source: null, default: 1.5 },
						api_key: { configured: false, source: 1, last4: 'abcd', unreadable: true },
						editable: 2.5,
						bounds: {}
					}
				],
				{ configured: false, address: '\ud83d\ude00word', addressBadge: false }
			],
			[
				[
					{
						configured: [],
						url: 2.5,
						converter_model_uses: 1,
						security_model: '',
						security_model_uses: [],
						extract_model: 7,
						extract_model_uses: '12',
						models_missing: 2.5
					},
					0
				],
				{
					configured: false,
					address: '2.5',
					addressBadge: false,
					inUse: '\u2014\u00021\u0001\u2014\u0002\u0000\u00017\u000212'
				}
			],
			[
				[
					{
						configured: 7,
						url: '',
						converter_model: false,
						converter_model_uses: '',
						security_model_uses: 'azure/gpt-5.4',
						extract_model: '@fast',
						extract_model_uses: {},
						models_missing: ''
					},
					{
						url: { value: '12', source: 'deployment', default: 'http://pacod-gw:8080' },
						agent_id: { value: '', source: null, default: 1 },
						api_key: { configured: false, source: true, last4: [], unreadable: { a: 1 } },
						bounds: {}
					}
				],
				{
					configured: true,
					address: '\u2014',
					addressBadge: true,
					addressSource: 'neutral:deployment',
					inUse: '\u2014\u0002\u0000\u0001\u2014\u0002azure/gpt-5.4\u0001@fast\u0002\u0000',
					missing: null
				}
			],
			[
				[
					{
						configured: 1,
						url: true,
						converter_model: {},
						converter_model_uses: { a: 1 },
						security_model: '@fast',
						extract_model: true,
						models_missing: 0
					},
					{
						url: { value: 'http://gw:8080', source: '', default: 7 },
						idle_timeout_seconds: { default: 120.0 },
						api_key: { configured: false, source: 1, unreadable: 0 },
						editable: false,
						bounds: {}
					}
				],
				{
					configured: true,
					address: 'True',
					addressBadge: true,
					addressSource: 'neutral:none',
					missing: null
				}
			],
			[
				[
					{
						configured: false,
						url: '',
						converter_model: '',
						converter_model_uses: '\u0422\u0435\u0441\u044297\ud83d\ude00a/b?c=d&e#f',
						security_model: [],
						security_model_uses: '',
						extract_model: 'azure/gpt-5.4',
						extract_model_uses: 1,
						models_missing: 'ab'
					},
					{
						url: 'x',
						agent_id: {},
						idle_timeout_seconds: { value: 10.0, source: null, default: '' },
						api_key: { unreadable: true },
						editable: {},
						bounds: {}
					}
				],
				{
					configured: false,
					address: '\u2014',
					addressBadge: true,
					inUse:
						'\u2014\u0002\u0422\u0435\u0441\u044297\ud83d\ude00a/b?c=d&e#f\u0001\u2014\u0002\u0000\u0001azure/gpt-5.4\u00021',
					missing: 'a\u0001b'
				}
			],
			[
				[
					{
						configured: 7,
						converter_model: 'azure/gpt-5.4',
						converter_model_uses: 7,
						security_model: '@fast',
						security_model_uses: {},
						extract_model: '\u00e9t\u00e9',
						extract_model_uses: null,
						models_missing: {}
					},
					{
						url: 'x',
						idle_timeout_seconds: { value: 10.0, source: '', default: 300.0 },
						api_key: { configured: true, source: null, unreadable: true },
						bounds: { idle_timeout_seconds: { min: 5.0, max: '' } }
					}
				],
				{
					configured: true,
					address: '\u2014',
					addressBadge: true,
					inUse: 'azure/gpt-5.4\u00027\u0001@fast\u0002\u0000\u0001\u00e9t\u00e9\u0002\u0000',
					missing: null
				}
			],
			[
				[
					{
						configured: false,
						url: 'http://pacod-gw:8080',
						converter_model: 'a/b?c=d&e#f',
						security_model: [],
						security_model_uses: {},
						extract_model: 1,
						extract_model_uses: [],
						models_missing: '12'
					},
					{
						agent_id: {},
						idle_timeout_seconds: { value: 120.0, source: 'none', default: 300.0 },
						api_key: { configured: '884word', last4: '<b>x</b>', unreadable: true },
						editable: ['x']
					}
				],
				{
					configured: false,
					address: 'http://pacod-gw:8080',
					addressBadge: false,
					inUse: 'a/b?c=d&e#f\u0002\u0000\u0001\u2014\u0002\u0000\u00011\u0002\u0000',
					missing: '1\u00012'
				}
			],
			[
				[
					{
						configured: 1,
						url: '',
						converter_model_uses: 'azure/gpt-5.4',
						security_model_uses: 'azure/gpt-5.4',
						extract_model: 2.5,
						extract_model_uses: '\u00e9t\u00e9',
						models_missing: [null, 5]
					},
					{ bounds: {} }
				],
				{
					configured: true,
					address: '\u2014',
					addressBadge: false,
					inUse:
						'\u2014\u0002azure/gpt-5.4\u0001\u2014\u0002azure/gpt-5.4\u00012.5\u0002\u00e9t\u00e9',
					missing: 'None\u00015'
				}
			],
			[
				[
					{
						configured: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
						url: false,
						converter_model: 2.5,
						converter_model_uses: { a: 1 },
						security_model: {},
						security_model_uses: 2.5,
						extract_model: 1,
						extract_model_uses: {},
						models_missing: 'ab'
					},
					{
						url: 'x',
						agent_id: { value: {}, source: 'console', default: null },
						idle_timeout_seconds: { value: 1.5, source: 1, default: 300.0 },
						api_key: { configured: ['x'], last4: true, unreadable: { a: 1 } },
						editable: { a: 1 },
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{ configured: true, address: '\u2014', addressBadge: true, missing: 'a\u0001b' }
			],
			[
				[
					{
						configured: 7,
						url: '',
						converter_model: "it's",
						converter_model_uses: '12',
						security_model: 'azure/gpt-5.4',
						security_model_uses: [],
						extract_model: '@fast',
						extract_model_uses: {},
						models_missing: 0
					},
					{
						url: {},
						agent_id: { value: 7, source: null, default: 'agt_0' },
						idle_timeout_seconds: { value: '', source: 'console', default: 120.0 },
						api_key: { configured: ['x'], source: 'none', unreadable: false },
						editable: true,
						bounds: { idle_timeout_seconds: { min: 10.0, max: 900.0 } }
					}
				],
				{
					configured: true,
					address: '\u2014',
					addressBadge: false,
					inUse: "it's\u000212\u0001azure/gpt-5.4\u0002\u0000\u0001@fast\u0002\u0000",
					missing: null
				}
			],
			[
				[
					{
						configured: true,
						url: "it's\u0422\u0435\u0441\u0442",
						converter_model: true,
						converter_model_uses: 7,
						security_model: 1,
						security_model_uses: '\ud83d\ude00word24\u00e9t\u00e9',
						extract_model: 7,
						extract_model_uses: 1,
						models_missing: true
					},
					{
						url: 'x',
						agent_id: { value: null, source: 'deployment', default: 2.5 },
						idle_timeout_seconds: { value: 120.0, source: 'deployment', default: true },
						api_key: { configured: ['x'], source: 1, unreadable: true },
						editable: 0,
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					configured: true,
					address: "it's\u0422\u0435\u0441\u0442",
					addressBadge: true,
					inUse: 'True\u00027\u00011\u0002\ud83d\ude00word24\u00e9t\u00e9\u00017\u00021'
				}
			],
			[
				[
					{
						configured: {},
						url: '',
						converter_model: false,
						converter_model_uses: false,
						security_model_uses: null,
						extract_model: '',
						extract_model_uses: ['x'],
						models_missing: ['a/b', '@fast']
					},
					{
						url: { value: 0, source: 'console', default: '' },
						agent_id: {},
						idle_timeout_seconds: { value: 10.0, source: 'none', default: 'x' },
						editable: true,
						bounds: { idle_timeout_seconds: { min: 5.0, max: 900.0 } }
					}
				],
				{
					configured: false,
					address: '\u2014',
					addressBadge: true,
					addressSource: 'info:set here',
					missing: 'a/b\u0001@fast'
				}
			],
			[
				[
					{
						configured: '',
						url: { a: 1 },
						converter_model: '',
						converter_model_uses: '',
						security_model_uses: [],
						extract_model: ['x'],
						extract_model_uses: ''
					},
					{
						url: 'x',
						agent_id: {},
						idle_timeout_seconds: { value: null, source: 'console', default: 120.0 },
						api_key: { configured: 2.5, source: 'console', last4: [], unreadable: false },
						editable: 1,
						bounds: {}
					}
				],
				{ configured: false, addressBadge: true, missing: null }
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.gatewayOf(given[0], given[1]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('says a test\u2019s outcome as _gateway_status_panel.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			kind: (m) => (m === null ? 'none' : m.ok ? m.mode : 'error'),
			error: (m) => m.error,
			counts: (m) => `${m.latency}\x02${m.models}\x02${m.templates}`,
			names: (m) => m.names.join('\x01'),
			completion: (m) =>
				[
					m.model,
					m.latency,
					m.cost ?? '\x00',
					m.cost === null ? '' : m.currency,
					m.request ?? '\x00'
				].join('\x02')
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[{ ok: true, mode: 'models', models: 'ab', templates: 'cd' }],
				{ kind: 'models', counts: '0\u00022\u00022', names: 'a\u0001b\u0001c\u0001d' }
			],
			[
				[{ ok: true, mode: 'models', models: ['a'], templates: 'cd', latency_ms: 5 }],
				{ kind: 'models', counts: '5\u00021\u00022' }
			],
			[
				[{ ok: true, mode: 'completion', model_served: '' }],
				{ kind: 'completion', completion: 'None\u00020\u0002\u0000\u0002\u0002\u0000' }
			],
			[
				[{ ok: true, mode: 'completion', model: 'm', cost: 0.0078125, currency: '' }],
				{ kind: 'completion', completion: 'm\u00020\u00020.007812\u0002USD\u0002\u0000' }
			],
			[
				[
					{
						ok: true,
						mode: 'completion',
						model_served: 's',
						cost: -0.0,
						currency: null,
						latency_ms: 3
					}
				],
				{ kind: 'completion', completion: 's\u00023\u0002-0.000000\u0002USD\u0002\u0000' }
			],
			[
				[{ ok: true, mode: 'completion', cost: null, currency: 'EUR' }],
				{ kind: 'completion', completion: 'None\u00020\u0002\u0000\u0002\u0002\u0000' }
			],
			[[[]], { kind: 'none' }],
			[[{}], { kind: 'none' }],
			[[''], { kind: 'none' }],
			[[0], { kind: 'none' }],
			[
				[
					{
						ok: true,
						mode: 'completion',
						latency_ms: 12,
						models: ['a/b', 'c'],
						model: { a: 1 },
						currency: 0,
						request_id: { a: 1 },
						error: ''
					}
				],
				{ kind: 'completion' }
			],
			[[null], { kind: 'none' }],
			[
				[
					{
						ok: true,
						mode: 'models',
						models: [],
						templates: 0,
						model: 2.5,
						model_served: 7,
						currency: 7,
						request_id: 2.5
					}
				],
				{ kind: 'models' }
			],
			[
				[
					{
						ok: 'word\u00e9t\u00e9a & b',
						mode: 7,
						latency_ms: {},
						models: 0,
						model: 'azure/gpt-5.4',
						model_served: 'azure/gpt-5.4-mini',
						cost: 1.2e-5,
						currency: '',
						request_id: { a: 1 },
						error: ''
					}
				],
				{ kind: 'completion' }
			],
			[
				[
					{
						ok: true,
						mode: 'models',
						latency_ms: null,
						models: ['x'],
						templates: { a: 1 },
						model: "it's",
						cost: 0.5,
						currency: 'USD',
						request_id: true,
						error: 'The gateway did not answer'
					}
				],
				{ kind: 'models', counts: 'None\u00021\u00021' }
			],
			[
				[
					{
						ok: true,
						mode: 'completion',
						latency_ms: false,
						models: [],
						model: 'azure/gpt-5.4',
						model_served: 'azure/gpt-5.4-mini',
						cost: '\u0422\u0435\u0441\u0442a & b',
						currency: '',
						request_id: ''
					}
				],
				{ kind: 'completion' }
			],
			[
				[
					{
						ok: true,
						mode: 'completion',
						latency_ms: { a: 1 },
						models: 'ab',
						templates: 'cd',
						model: ['x'],
						cost: 0.0078125,
						currency: '12',
						request_id: 1
					}
				],
				{ kind: 'completion' }
			],
			[
				[
					{
						ok: true,
						mode: 'models',
						latency_ms: 0,
						models: "it's",
						model: 'worda & b',
						model_served: false,
						currency: 'a/b?c=d&e#f',
						request_id: 7,
						error: false
					}
				],
				{ kind: 'models', counts: '0\u00024\u00020' }
			],
			[
				[
					{
						ok: true,
						mode: 'models',
						latency_ms: false,
						templates: '',
						model: 2.5,
						cost: {},
						currency: '',
						request_id: { a: 1 },
						error: 1
					}
				],
				{ kind: 'models', counts: 'False\u00020\u00020' }
			],
			[
				[
					{
						mode: true,
						models: ['a/b', 'c'],
						model: 1,
						model_served: 'azure/gpt-5.4-mini',
						cost: 0.0,
						currency: { a: 1 },
						request_id: null,
						error: 'The gateway did not answer'
					}
				],
				{ kind: 'error', error: 'The gateway did not answer' }
			],
			[
				[
					{
						mode: 'completion',
						latency_ms: '',
						models: 'ab',
						templates: 'cd',
						model_served: 'azure/gpt-5.4-mini',
						cost: ' sp ',
						currency: 'USD',
						request_id: 7
					}
				],
				{ kind: 'error', error: 'The test failed.' }
			],
			[
				[
					{
						ok: true,
						templates: '12',
						model: '',
						model_served: 0,
						cost: 0.0,
						currency: 'USD',
						request_id: "x'y(z)*!",
						error: false
					}
				],
				{ kind: 'completion', completion: "\u00020\u00020.000000\u0002USD\u0002x'y(z)*!" }
			],
			[
				[
					{
						ok: {},
						mode: 'models',
						latency_ms: [],
						models: false,
						templates: '52',
						model: {},
						currency: { a: 1 },
						request_id: 0,
						error: "x'y(z)*!"
					}
				],
				{ kind: 'error', error: "x'y(z)*!" }
			],
			[
				[
					{
						ok: true,
						mode: 'models',
						latency_ms: 2.5,
						models: [],
						templates: ['@fast'],
						model_served: 'azure/gpt-5.4-mini',
						cost: [],
						currency: 'USD',
						request_id: null,
						error: ''
					}
				],
				{ kind: 'models', counts: '2.5\u00020\u00021', names: '@fast' }
			],
			[
				[
					{
						ok: {},
						mode: 'models',
						latency_ms: null,
						models: [],
						templates: [],
						model: ['x'],
						model_served: '',
						cost: 1e-7,
						currency: null,
						request_id: {}
					}
				],
				{ kind: 'error', error: 'The test failed.' }
			],
			[
				[
					{
						mode: 'models',
						latency_ms: 2.5,
						models: '',
						templates: "\ud83d\ude00 sp x'y(z)*!",
						model: "x'y(z)*!",
						model_served: 1,
						cost: 2.5,
						currency: '12',
						error: ''
					}
				],
				{ kind: 'error', error: 'The test failed.' }
			],
			[
				[
					{
						latency_ms: {},
						models: ['a/b', 'c'],
						templates: 7,
						model: 0,
						model_served: true,
						cost: 1e-7,
						currency: { a: 1 },
						request_id: 1,
						error: 7
					}
				],
				{ kind: 'error', error: '7' }
			],
			[
				[
					{
						ok: false,
						mode: 'models',
						models: '',
						templates: 'a/b?c=d&e#f',
						model: 7,
						model_served: 2.5,
						currency: 'USD',
						request_id: 7,
						error: 2.5
					}
				],
				{ kind: 'error', error: '2.5' }
			],
			[
				[
					{
						ok: true,
						mode: 'completion',
						latency_ms: 12,
						models: [],
						templates: 0,
						model: 2.5,
						model_served: '',
						cost: 1,
						currency: '',
						error: 'The gateway did not answer'
					}
				],
				{ kind: 'completion', completion: '2.5\u000212\u00021.000000\u0002USD\u0002\u0000' }
			],
			[
				[
					{
						ok: true,
						latency_ms: '\u00e9t\u00e971\u00e9t\u00e9',
						models: ['a/b', 'c'],
						templates: true,
						currency: '',
						request_id: null,
						error: ['x']
					}
				],
				{
					kind: 'completion',
					completion: 'None\u0002\u00e9t\u00e971\u00e9t\u00e9\u0002\u0000\u0002\u0002\u0000'
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.pingOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('draws the connection\u2019s form as _gateway_status_panel.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			present: (m) => m !== null,
			overridden: (m) => m.overridden,
			'url.value': (m) => m.url.value,
			'url.badge': (m) => badge(m.url.source),
			'url.deployment': (m) => m.url.deployment,
			'url.ownSet': (m) => m.url.ownSet,
			'agent.value': (m) => m.agent.value,
			'agent.badge': (m) => badge(m.agent.source),
			'agent.deployment': (m) => m.agent.deployment,
			'agent.ownSet': (m) => m.agent.ownSet,
			'idle.value': (m) => m.idle.value,
			'idle.badge': (m) => badge(m.idle.source),
			'idle.deployment': (m) => m.idle.deployment,
			'idle.ownSet': (m) => m.idle.ownSet,
			'idle.bounds': (m) => `${m.idle.min}\x02${m.idle.max}`,
			'key.badge': (m) => badge(m.key.source),
			'key.line': (m) =>
				m.key.configured
					? `yes\x02${m.key.last4 ?? '\x00'}\x02${m.key.whose}`
					: !m.key.unreadable
						? 'none'
						: 'unreadable',
			'key.ownSet': (m) => m.key.ownSet,
			'key.unreadable': (m) => m.key.unreadable,
			editable: (m) => m.editable
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[{ api_key: { configured: true, last4: [], source: 'console' } }],
				{
					present: true,
					overridden: true,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'info:set here',
					'key.line': 'yes\u0002\u0000\u0002saved here',
					'key.ownSet': true,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[{ api_key: { configured: true, last4: {}, source: 'console' } }],
				{
					present: true,
					overridden: true,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'info:set here',
					'key.line': 'yes\u0002\u0000\u0002saved here',
					'key.ownSet': true,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[{ api_key: { configured: true, last4: true, source: 'console' } }],
				{
					present: true,
					overridden: true,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'info:set here',
					'key.line': 'yes\u0002True\u0002saved here',
					'key.ownSet': true,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[{ api_key: { configured: true, last4: 1234, source: 'console' } }],
				{
					present: true,
					overridden: true,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'info:set here',
					'key.line': 'yes\u00021234\u0002saved here',
					'key.ownSet': true,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[{ api_key: { configured: true, last4: 0, source: 'console' } }],
				{
					present: true,
					overridden: true,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'info:set here',
					'key.line': 'yes\u0002\u0000\u0002saved here',
					'key.ownSet': true,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[{ editable: [] }],
				{
					present: true,
					overridden: false,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'none',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[{ editable: {} }],
				{
					present: true,
					overridden: false,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'none',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[{ editable: '' }],
				{
					present: true,
					overridden: false,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'none',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[{ editable: '0' }],
				{
					present: true,
					overridden: false,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'none',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: true
				}
			],
			[[''], { present: false }],
			[
				[
					{
						url: {},
						idle_timeout_seconds: { value: 30.5, source: true },
						api_key: { configured: 7, source: 'console', last4: true, unreadable: '' },
						editable: false,
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					present: true,
					overridden: true,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '30.5',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'info:set here',
					'key.line': 'yes\u0002True\u0002saved here',
					'key.ownSet': true,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[
					{
						url: 'x',
						agent_id: {},
						idle_timeout_seconds: { value: 30.5, source: null, default: null },
						api_key: { source: true, unreadable: '<b>x</b>' },
						editable: true,
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					present: true,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '30.5',
					'idle.badge': 'neutral:none',
					'idle.deployment': 'None',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'unreadable',
					'key.ownSet': false,
					'key.unreadable': true,
					editable: true
				}
			],
			[[null], { present: false }],
			[
				[
					{
						agent_id: {},
						idle_timeout_seconds: { value: 120.0, source: null, default: 300.0 },
						api_key: { configured: 0, source: '', last4: '12', unreadable: false },
						editable: 7,
						bounds: { idle_timeout_seconds: { min: 'x', max: 900.0 } }
					}
				],
				{
					present: true,
					overridden: false,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '120.0',
					'idle.badge': 'neutral:none',
					'idle.deployment': '300.0',
					'idle.ownSet': false,
					'idle.bounds': 'x\u0002900.0',
					'key.badge': 'neutral:none',
					'key.line': 'none',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: true
				}
			],
			[[null], { present: false }],
			[
				[
					{
						url: { value: [], source: true, default: 7 },
						agent_id: {},
						idle_timeout_seconds: { value: 10.0, source: '' },
						api_key: { configured: { a: 1 }, last4: '', unreadable: false },
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					present: true,
					overridden: false,
					'url.badge': 'neutral:none',
					'url.deployment': '7',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '10.0',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'yes\u0002\u0000\u0002saved here',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: false
				}
			],
			[[null], { present: false }],
			[
				[
					{
						agent_id: {},
						idle_timeout_seconds: { value: 120.0, source: 'deployment', default: 1.5 },
						api_key: { configured: true, source: 'deployment', last4: 'abcd', unreadable: 1 },
						editable: false,
						bounds: { idle_timeout_seconds: { min: 10.0, max: 'x' } }
					}
				],
				{
					present: true,
					overridden: false,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '120.0',
					'idle.badge': 'neutral:deployment',
					'idle.deployment': '1.5',
					'idle.ownSet': false,
					'idle.bounds': '10.0\u0002x',
					'key.badge': 'neutral:deployment',
					'key.line': "yes\u0002abcd\u0002the deployment's",
					'key.ownSet': false,
					'key.unreadable': true,
					editable: false
				}
			],
			[
				[
					{
						url: {},
						agent_id: { value: 'agt_1', source: 'console', default: { a: 1 } },
						idle_timeout_seconds: { source: 'none', default: 300.0 },
						api_key: { configured: '12', source: 1, last4: false, unreadable: false },
						editable: '12',
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					present: true,
					overridden: true,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': 'agt_1',
					'agent.badge': 'info:set here',
					'agent.ownSet': true,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '300.0',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'yes\u0002\u0000\u0002saved here',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: true
				}
			],
			[[''], { present: false }],
			[
				[
					{
						url: { value: 1, source: null, default: [] },
						agent_id: { value: true, source: 'none', default: 7 },
						api_key: { configured: null, source: '', unreadable: true },
						bounds: {}
					}
				],
				{
					present: true,
					overridden: false,
					'url.value': '1',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': 'True',
					'agent.badge': 'neutral:none',
					'agent.deployment': '7',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'unreadable',
					'key.ownSet': false,
					'key.unreadable': true,
					editable: false
				}
			],
			[
				[
					{
						url: 'x',
						agent_id: {},
						idle_timeout_seconds: { value: 10.0, source: true, default: 300.0 },
						api_key: { configured: true, source: 'deployment', last4: 1, unreadable: true },
						editable: false,
						bounds: { idle_timeout_seconds: { min: 10.0, max: 900.0 } }
					}
				],
				{
					present: true,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '10.0',
					'idle.badge': 'neutral:none',
					'idle.deployment': '300.0',
					'idle.ownSet': false,
					'idle.bounds': '10.0\u0002900.0',
					'key.badge': 'neutral:deployment',
					'key.line': "yes\u00021\u0002the deployment's",
					'key.ownSet': false,
					'key.unreadable': true,
					editable: false
				}
			],
			[
				[
					{
						url: {},
						agent_id: {},
						idle_timeout_seconds: { value: 30.5, source: 'console', default: 120.0 },
						api_key: { configured: true, source: 'none', last4: '', unreadable: ['x'] },
						editable: true,
						bounds: {}
					}
				],
				{
					present: true,
					overridden: true,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '30.5',
					'idle.badge': 'info:set here',
					'idle.deployment': '120.0',
					'idle.ownSet': true,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'yes\u0002\u0000\u0002saved here',
					'key.ownSet': false,
					'key.unreadable': true,
					editable: true
				}
			],
			[
				[
					{
						url: {},
						agent_id: { value: 'agt_1', source: 'none', default: '12' },
						idle_timeout_seconds: { value: 'x', source: null, default: null },
						api_key: { configured: true, source: '', last4: null, unreadable: 2.5 },
						editable: "it'sx'y(z)*!",
						bounds: {}
					}
				],
				{
					present: true,
					overridden: false,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': 'agt_1',
					'agent.badge': 'neutral:none',
					'agent.deployment': '12',
					'agent.ownSet': false,
					'idle.value': 'x',
					'idle.badge': 'neutral:none',
					'idle.deployment': 'None',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'yes\u0002\u0000\u0002saved here',
					'key.ownSet': false,
					'key.unreadable': true,
					editable: true
				}
			],
			[
				[
					{
						url: { value: {}, source: '', default: 'http://pacod-gw:8080' },
						agent_id: {},
						idle_timeout_seconds: { default: 120.0 },
						api_key: { configured: false, source: '', last4: false, unreadable: [] },
						editable: true,
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					present: true,
					overridden: false,
					'url.badge': 'neutral:none',
					'url.deployment': 'http://pacod-gw:8080',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120.0',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'none',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: true
				}
			],
			[
				[
					{
						url: 'x',
						agent_id: { value: 2.5, source: 'deployment', default: false },
						idle_timeout_seconds: { value: 120.0, source: '', default: 1.5 },
						editable: 2.5,
						bounds: { idle_timeout_seconds: { min: 10.0, max: 900.0 } }
					}
				],
				{
					present: true,
					'agent.value': '2.5',
					'agent.badge': 'neutral:deployment',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '120.0',
					'idle.badge': 'neutral:none',
					'idle.deployment': '1.5',
					'idle.ownSet': false,
					'idle.bounds': '10.0\u0002900.0',
					'key.badge': 'neutral:none',
					'key.line': 'none',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: true
				}
			],
			[[{}], { present: false }],
			[
				[
					{
						url: {},
						idle_timeout_seconds: { value: 10.0, source: true, default: 'x' },
						api_key: { configured: '\ud83d\ude0050a/b?c=d&e#f', unreadable: ['x'] },
						editable: 0,
						bounds: {}
					}
				],
				{
					present: true,
					overridden: false,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '10.0',
					'idle.badge': 'neutral:none',
					'idle.deployment': 'x',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'yes\u0002\u0000\u0002saved here',
					'key.ownSet': false,
					'key.unreadable': true,
					editable: false
				}
			],
			[
				[
					{
						url: 'x',
						agent_id: {},
						idle_timeout_seconds: { value: true, source: 'console', default: 300.0 },
						api_key: { configured: null, source: 'deployment' },
						editable: false,
						bounds: {}
					}
				],
				{
					present: true,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': 'True',
					'idle.badge': 'info:set here',
					'idle.deployment': '300.0',
					'idle.ownSet': true,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:deployment',
					'key.line': 'none',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: false
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.connOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	const options = (o: any[]) =>
		o.map((x) => `${x.value}\x02${x.label}\x02${x.selected ? '1' : ''}\x01`).join('');
	const select = (s: any) =>
		[
			s.disabled ? '1' : '',
			s.blank ? `\x02${s.blank.label}\x02${s.blank.selected ? '1' : ''}` : '',
			options(s.templates),
			options(s.models),
			s.broker.map((b: string) => `${b}\x01`).join(''),
			s.current ? `${s.current.value}\x02${s.current.label}\x021` : ''
		].join('\x03');
	it('draws the Models panel as _llm_config_panel.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			conversion: (m) => select(m.conversion),
			security: (m) => select(m.security),
			extract: (m) => select(m.extract),
			assist: (m) => select(m.assist),
			brokerError: (m) => m.brokerError,
			defaults: (m) =>
				[
					m.defaults.converter,
					m.defaults.security,
					m.defaults.extract,
					m.defaults.assist ?? '\x00'
				].join('\x02'),
			managed: (m) => `${m.managed.extract ? '1' : ''}\x02${m.managed.extractTokens ? '1' : ''}`,
			extractTokens: (m) => m.extractTokens,
			converterTokens: (m) => m.converterTokens,
			temperature: (m) => m.temperature,
			temperatureOn: (m) => m.temperatureOn
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{
						effective: { assist_model: '' },
						env_default: { assist_model: [] },
						available_models: ['x']
					}
				],
				{
					conversion: '\u0003\u0003\u0003x\u0002x\u0002\u0001\u0003\u0003',
					security: '\u0003\u0003\u0003x\u0002x\u0002\u0001\u0003\u0003',
					extract: '\u0003\u0003\u0003x\u0002x\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003x\u0002x\u0002\u0001\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: { assist_model: null },
						env_default: { assist_model: {}, extract_model: 'e' }
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0003',
					security: '\u0003\u0003\u0003\u0003\u0003',
					extract: '\u0003\u0003\u0003\u0003\u0003e\u0002e (current)\u00021',
					assist: "\u0003\u0002The reading's model (e)\u00021\u0003\u0003\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002e\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[{ effective: { converter_model: 1 }, available_models: [true, 'x'], templates: {} }],
				{
					conversion:
						'\u0003\u0003\u0003True\u0002True\u00021\u0001x\u0002x\u0002\u0001\u0003\u0003',
					security: '\u0003\u0003\u0003True\u0002True\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003',
					extract: '\u0003\u0003\u0003True\u0002True\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003True\u0002True\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[{ effective: { converter_model: true }, available_models: [1, 0] }],
				{
					conversion: '\u0003\u0003\u00031\u00021\u00021\u00010\u00020\u0002\u0001\u0003\u0003',
					security: '\u0003\u0003\u00031\u00021\u0002\u00010\u00020\u0002\u0001\u0003\u0003',
					extract: '\u0003\u0003\u00031\u00021\u0002\u00010\u00020\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003\u00031\u00021\u0002\u00010\u00020\u0002\u0001\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: { converter_model: 0, security_model: false },
						env_default: { converter_model: 0 },
						available_models: [false, 1]
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003False\u0002False\u00021\u00011\u00021\u0002\u0001\u0003\u0003',
					security:
						'\u0003\u0003\u0003False\u0002False\u0002\u00011\u00021\u0002\u0001\u0003\u0003',
					extract: '\u0003\u0003\u0003False\u0002False\u0002\u00011\u00021\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003False\u0002False\u0002\u00011\u00021\u0002\u0001\u0003\u0003",
					brokerError: null,
					defaults: '0\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{ effective: { converter_model: 5 }, available_models: [5, 'x'], templates: { '5': 'y' } }
				],
				{
					conversion: '\u0003\u0003\u00035\u00025\u00021\u0001x\u0002x\u0002\u0001\u0003\u0003',
					security: '\u0003\u0003\u00035\u00025\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003',
					extract: '\u0003\u0003\u00035\u00025\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003\u00035\u00025\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: { converter_model: 'azure/gpt-5.4' },
						available_models: 'azure/gpt-5.4@fast'
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001z\u0002z\u0002\u0001u\u0002u\u0002\u0001r\u0002r\u0002\u0001e\u0002e\u0002\u0001/\u0002/\u0002\u0001g\u0002g\u0002\u0001p\u0002p\u0002\u0001t\u0002t\u0002\u0001-\u0002-\u0002\u00015\u00025\u0002\u0001.\u0002.\u0002\u00014\u00024\u0002\u0001@\u0002@\u0002\u0001f\u0002f\u0002\u0001a\u0002a\u0002\u0001s\u0002s\u0002\u0001t\u0002t\u0002\u0001\u0003\u0003',
					security:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001z\u0002z\u0002\u0001u\u0002u\u0002\u0001r\u0002r\u0002\u0001e\u0002e\u0002\u0001/\u0002/\u0002\u0001g\u0002g\u0002\u0001p\u0002p\u0002\u0001t\u0002t\u0002\u0001-\u0002-\u0002\u00015\u00025\u0002\u0001.\u0002.\u0002\u00014\u00024\u0002\u0001@\u0002@\u0002\u0001f\u0002f\u0002\u0001a\u0002a\u0002\u0001s\u0002s\u0002\u0001t\u0002t\u0002\u0001\u0003\u0003',
					extract:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001z\u0002z\u0002\u0001u\u0002u\u0002\u0001r\u0002r\u0002\u0001e\u0002e\u0002\u0001/\u0002/\u0002\u0001g\u0002g\u0002\u0001p\u0002p\u0002\u0001t\u0002t\u0002\u0001-\u0002-\u0002\u00015\u00025\u0002\u0001.\u0002.\u0002\u00014\u00024\u0002\u0001@\u0002@\u0002\u0001f\u0002f\u0002\u0001a\u0002a\u0002\u0001s\u0002s\u0002\u0001t\u0002t\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003a\u0002a\u0002\u0001z\u0002z\u0002\u0001u\u0002u\u0002\u0001r\u0002r\u0002\u0001e\u0002e\u0002\u0001/\u0002/\u0002\u0001g\u0002g\u0002\u0001p\u0002p\u0002\u0001t\u0002t\u0002\u0001-\u0002-\u0002\u00015\u00025\u0002\u0001.\u0002.\u0002\u00014\u00024\u0002\u0001@\u0002@\u0002\u0001f\u0002f\u0002\u0001a\u0002a\u0002\u0001s\u0002s\u0002\u0001t\u0002t\u0002\u0001\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[{ effective: { converter_model: 1 }, available_models: { '1': 1 } }],
				{
					conversion: '\u0003\u0003\u00031\u00021\u0002\u0001\u0003\u00031\u00021 (current)\u00021',
					security: '\u0003\u0003\u00031\u00021\u0002\u0001\u0003\u0003',
					extract: '\u0003\u0003\u00031\u00021\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003\u00031\u00021\u0002\u0001\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {},
						env_default: {},
						broker_models: [
							{ name: 'a', price: [], usable: false },
							{ name: 'b', price: {}, usable: 0 }
						]
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003a\u0001b\u0001\u0003',
					security: '\u0003\u0003\u0003\u0003a\u0001b\u0001\u0003',
					extract: '\u0003\u0003\u0003\u0003a\u0001b\u0001\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003\u0003a\u0001b\u0001\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[{ effective: { converter_max_tokens: 5 }, env_default: { converter_max_tokens: 6 } }],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0003',
					security: '\u0003\u0003\u0003\u0003\u0003',
					extract: '\u0003\u0003\u0003\u0003\u0003',
					assist: "\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '5',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: { converter_model: -1 },
						available_models: [-1, 1],
						templates: [-1, '@fast']
					}
				],
				{
					conversion:
						'\u0003\u0003-1\u0002-1 \u2014 uses @fast\u00021\u0001\u00031\u00021\u0002\u0001\u0003\u0003',
					security:
						'\u0003\u0003-1\u0002-1 \u2014 uses @fast\u0002\u0001\u00031\u00021\u0002\u0001\u0003\u0003',
					extract:
						'\u0003\u0003-1\u0002-1 \u2014 uses @fast\u0002\u0001\u00031\u00021\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003-1\u0002-1 \u2014 uses @fast\u0002\u0001\u00031\u00021\u0002\u0001\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						env_default: {
							converter_model: 'azure/gpt-5.4',
							security_model: '',
							extract_model: {},
							assist_model: 'azure/gpt-5.4',
							extract_max_tokens: ['x'],
							converter_temperature: 0.2
						},
						templates: {},
						managed: [],
						broker_models: { k: 1 },
						broker_error: '\u00e9t\u00e9a & b<b>x</b>'
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003\u0003\u0001\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0001\u0003',
					extract: '\u0003\u0003\u0003\u0003\u0001\u0003',
					assist:
						'\u0003\u0003\u0003\u0003\u0001\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					brokerError: '\u00e9t\u00e9a & b<b>x</b>',
					managed: '\u0002',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'gemini/flash',
							extract_model: null,
							assist_model: '\u00e9t\u00e977a & b',
							converter_max_tokens: 1500,
							extract_max_tokens: 7,
							converter_temperature: 1.0
						},
						env_default: {
							converter_model: null,
							security_model: null,
							extract_model: {},
							assist_model: 'x',
							converter_max_tokens: 1500,
							extract_max_tokens: 'a/b?c=d&e#f',
							converter_temperature: null,
							converter_temperature_enabled: true
						},
						available_models: [5, null, 'x'],
						managed: ['extract_model'],
						broker_models: [
							{ name: 'deepseek/chat', price: '12', usable: true },
							{ name: 'x', usable: true }
						],
						broker_error: '<b>x</b>'
					}
				],
				{
					conversion:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					security:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u00021\u0001x\u0002x\u0002\u0001\u0003\u0003',
					extract:
						'1\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003',
					assist:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003\u00e9t\u00e977a & b\u0002\u00e9t\u00e977a & b (current)\u00021',
					brokerError: '<b>x</b>',
					managed: '1\u0002',
					extractTokens: '7',
					converterTokens: '1500',
					temperature: '1.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: true,
							extract_model: 'gemini/flash',
							assist_model: 'glm/4',
							converter_max_tokens: "it's",
							extract_max_tokens: 7,
							converter_temperature: 1.0,
							converter_temperature_enabled: true
						},
						env_default: {
							converter_model: '',
							security_model: 'azure/gpt-5.4',
							extract_model: '',
							assist_model: 'x',
							converter_max_tokens: true,
							extract_max_tokens: { a: 1 },
							converter_temperature: 0.0,
							converter_temperature_enabled: true
						},
						available_models: [true, 0, 'x', 1.5],
						templates: { '@fast': 'azure/gpt-5.4' },
						managed: ['extract_model'],
						broker_models: { k: 1 },
						broker_error: 1
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003True\u0002True\u00021\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003',
					security:
						'\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					extract:
						'1\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					assist:
						'\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003glm/4\u0002glm/4 (current)\u00021',
					brokerError: '1',
					defaults: '\u0002azure/gpt-5.4\u0002\u0002x',
					managed: '1\u0002',
					extractTokens: '7',
					converterTokens: "it's",
					temperature: '1.0',
					temperatureOn: true
				}
			],
			[
				[{}],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0003',
					security: '\u0003\u0003\u0003\u0003\u0003',
					extract: '\u0003\u0003\u0003\u0003\u0003',
					assist: "\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 7,
							security_model: '',
							assist_model: 'x',
							converter_max_tokens: 7,
							extract_max_tokens: 32000,
							converter_temperature: 0.0,
							converter_temperature_enabled: []
						},
						env_default: {
							converter_model: [],
							extract_model: '',
							assist_model: {},
							converter_max_tokens: 64000,
							converter_temperature: 0.2,
							converter_temperature_enabled: 2.5
						},
						available_models: {},
						managed: ['extract_model'],
						broker_models: ['s'],
						broker_error: ''
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0001\u00037\u00027 (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0001\u0003',
					extract: '1\u0003\u0003\u0003\u0003\u0001\u0003',
					assist:
						"\u0003\u0002The reading's model ()\u0002\u0003\u0003\u0003\u0001\u0003x\u0002x (current)\u00021",
					brokerError: null,
					managed: '1\u0002',
					extractTokens: '32000',
					converterTokens: '7',
					temperature: '0.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'x',
							security_model: 7,
							extract_model: '@fast',
							assist_model: '\u0422\u0435\u0441\u0442a & ba/b?c=d&e#f',
							converter_max_tokens: [],
							extract_max_tokens: 1,
							converter_temperature: 0.2,
							converter_temperature_enabled: { a: 1 }
						},
						env_default: {
							converter_model: 'gemini/flash',
							security_model: {},
							extract_model: '',
							assist_model: '',
							converter_max_tokens: true,
							extract_max_tokens: '',
							converter_temperature: 0.0,
							converter_temperature_enabled: 7
						},
						available_models: { '1': 1, 'azure/gpt-5.4': 2 },
						managed: ['extract_max_tokens', 'converter_model'],
						broker_models: { k: 1 },
						broker_error: null
					}
				],
				{
					conversion:
						'1\u0003\u0003\u00031\u00021\u0002\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0001\u0003x\u0002x (current)\u00021',
					security:
						'\u0003\u0003\u00031\u00021\u0002\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0001\u00037\u00027 (current)\u00021',
					extract:
						'\u0003\u0003\u00031\u00021\u0002\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0001\u0003@fast\u0002@fast (current)\u00021',
					assist:
						"\u0003\u0002The reading's model (@fast)\u0002\u0003\u00031\u00021\u0002\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0001\u0003\u0422\u0435\u0441\u0442a & ba/b?c=d&e#f\u0002\u0422\u0435\u0441\u0442a & ba/b?c=d&e#f (current)\u00021",
					brokerError: null,
					managed: '\u00021',
					extractTokens: '1',
					temperature: '0.2',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: {
							converter_model: '12',
							extract_model: '12',
							assist_model: 7,
							converter_max_tokens: 1500,
							extract_max_tokens: 0,
							converter_temperature: 1.0,
							converter_temperature_enabled: 0
						},
						available_models: [5, null, 'x'],
						templates: { '@fast': 2.5 },
						managed: ['extract_max_tokens', 'converter_model'],
						broker_models: ['s'],
						broker_error: { a: 1 }
					}
				],
				{
					conversion:
						'1\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u000312\u000212 (current)\u00021',
					security:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u0003',
					extract:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u000312\u000212 (current)\u00021',
					assist:
						"\u0003\u0002The reading's model (12)\u0002\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u00037\u00027 (current)\u00021",
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u00021',
					extractTokens: '0',
					converterTokens: '1500',
					temperature: '1.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {},
						env_default: {
							converter_model: '',
							security_model: 'glm/4',
							assist_model: '@fast',
							converter_max_tokens: {},
							extract_max_tokens: ['x'],
							converter_temperature: 0.0,
							converter_temperature_enabled: false
						},
						available_models: [true, 0, 'x', 1.5],
						templates: [1, '@fast'],
						managed: ['extract_model'],
						broker_error: {}
					}
				],
				{
					conversion:
						'\u0003\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0003',
					security:
						'\u0003\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0003glm/4\u0002glm/4 (current)\u00021',
					extract:
						'1\u0003\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0003',
					assist:
						'\u0003\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0003@fast\u0002@fast (current)\u00021',
					brokerError: null,
					defaults: '\u0002glm/4\u0002\u2014\u0002@fast',
					managed: '1\u0002',
					temperature: '0.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							security_model: [],
							extract_model: 'glm/4',
							assist_model: 1,
							converter_max_tokens: 0,
							extract_max_tokens: 0,
							converter_temperature: 0.0,
							converter_temperature_enabled: true
						},
						env_default: {
							converter_model: '',
							security_model: {},
							extract_model: '',
							assist_model: 'azure/gpt-5.4',
							converter_max_tokens: 2.5,
							extract_max_tokens: { a: 1 },
							converter_temperature: 0.0
						},
						available_models: [true, 0, 'x', 1.5],
						templates: {},
						managed: ['extract_max_tokens', 'converter_model'],
						broker_models: [
							{ name: 'deepseek/chat', price: '$1/M', usable: {} },
							{ name: 'x', usable: true }
						],
						broker_error: ''
					}
				],
				{
					conversion:
						'1\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003deepseek/chat ($1/M)\u0001\u0003',
					security:
						'\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003deepseek/chat ($1/M)\u0001\u0003',
					extract:
						'\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003deepseek/chat ($1/M)\u0001\u0003glm/4\u0002glm/4 (current)\u00021',
					assist:
						'\u0003\u0003\u0003True\u0002True\u00021\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003deepseek/chat ($1/M)\u0001\u0003',
					brokerError: null,
					managed: '\u00021',
					extractTokens: '0',
					converterTokens: '0',
					temperature: '0.0',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: false,
						available_models: [5, null, 'x'],
						templates: { '5': 'x', True: 'y', '1': 'z' },
						managed: [],
						broker_models: [],
						broker_error: { a: 1 }
					}
				],
				{ defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000', managed: '\u0002' }
			],
			[
				[
					{
						effective: false,
						env_default: {
							converter_model: 'x',
							security_model: 'glm/4',
							extract_model: null,
							assist_model: 'x',
							converter_max_tokens: '',
							extract_max_tokens: {},
							converter_temperature_enabled: true
						},
						available_models: [true, 0, 'x', 1.5],
						managed: ['extract_max_tokens', 'converter_model'],
						broker_models: ['s'],
						broker_error: ['x']
					}
				],
				{ defaults: 'x\u0002glm/4\u0002None\u0002x', managed: '\u00021' }
			],
			[
				[
					{
						effective: {
							security_model: 'gemini/flash',
							extract_model: 'gemini/flash',
							converter_max_tokens: 64000,
							extract_max_tokens: {},
							converter_temperature: 1.5,
							converter_temperature_enabled: true
						},
						env_default: {
							converter_model: [],
							security_model: 'glm/4',
							extract_model: 'azure/gpt-5.4',
							extract_max_tokens: 32000,
							converter_temperature: 0.2,
							converter_temperature_enabled: 7
						},
						available_models: [true, 0, 'x', 1.5],
						templates: { '@fast': null },
						managed: { assist_model: 1 },
						broker_models: [
							{ name: 'deepseek/chat', price: [], usable: null },
							{ name: 'x', usable: true }
						],
						broker_error: 7
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003deepseek/chat\u0001\u0003',
					security:
						'\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003deepseek/chat\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					extract:
						'\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003deepseek/chat\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					assist:
						"1\u0003\u0002The reading's model (gemini/flash)\u00021\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003deepseek/chat\u0001\u0003",
					brokerError: '7',
					managed: '\u0002',
					converterTokens: '64000',
					temperature: '1.5',
					temperatureOn: true
				}
			],
			[
				[{}],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0003',
					security: '\u0003\u0003\u0003\u0003\u0003',
					extract: '\u0003\u0003\u0003\u0003\u0003',
					assist: "\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: '@fast',
							security_model: 'x',
							extract_model: ['x'],
							assist_model: 1,
							converter_max_tokens: 1500,
							extract_max_tokens: 32000,
							converter_temperature: 0.0
						},
						env_default: true,
						available_models: {},
						managed: [],
						broker_models: ['s'],
						broker_error: 'broker down'
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0001\u0003@fast\u0002@fast (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0001\u0003x\u0002x (current)\u00021',
					brokerError: 'broker down',
					managed: '\u0002',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 0,
							security_model: 'azure/gpt-5.4',
							assist_model: [],
							converter_max_tokens: 1,
							extract_max_tokens: 32000,
							converter_temperature: 0.0
						},
						env_default: {
							converter_model: {},
							security_model: 'glm/4',
							extract_model: [],
							assist_model: 'gemini/flash',
							extract_max_tokens: 1,
							converter_temperature_enabled: { a: 1 }
						},
						templates: '@fast',
						managed: { assist_model: 1 },
						broker_models: [
							{ name: 'deepseek/chat', price: '$1/M', usable: false },
							{ name: 'x', usable: true }
						],
						broker_error: ''
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003deepseek/chat ($1/M)\u0001\u0003',
					security:
						'\u0003\u0003\u0003\u0003deepseek/chat ($1/M)\u0001\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					extract: '\u0003\u0003\u0003\u0003deepseek/chat ($1/M)\u0001\u0003',
					assist:
						'1\u0003\u0003\u0003\u0003deepseek/chat ($1/M)\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					brokerError: null,
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '1',
					temperature: '0.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							security_model: '\u0422\u0435\u0441\u0442a/b?c=d&e#f',
							extract_model: 'azure/gpt-5.4',
							converter_max_tokens: false,
							extract_max_tokens: '',
							converter_temperature: 'x',
							converter_temperature_enabled: {}
						},
						env_default: {
							converter_model: [],
							security_model: {},
							extract_model: {},
							assist_model: '@fast',
							converter_max_tokens: 1500,
							extract_max_tokens: '',
							converter_temperature: 1.0,
							converter_temperature_enabled: ''
						},
						available_models: {},
						broker_error: true
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0003',
					security:
						'\u0003\u0003\u0003\u0003\u0003\u0422\u0435\u0441\u0442a/b?c=d&e#f\u0002\u0422\u0435\u0441\u0442a/b?c=d&e#f (current)\u00021',
					extract:
						'\u0003\u0003\u0003\u0003\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					assist: '\u0003\u0003\u0003\u0003\u0003@fast\u0002@fast (current)\u00021',
					brokerError: 'True',
					managed: '\u0002',
					extractTokens: '',
					converterTokens: 'False',
					temperature: 'x',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'glm/4',
							security_model: 'glm/4',
							extract_model: 'glm/4',
							converter_max_tokens: 64000,
							converter_temperature: 0.2,
							converter_temperature_enabled: '12'
						},
						available_models: ['x', 'glm/4', 'azure/gpt-5.4', '@fast'],
						templates: { '@fast': 2.5 },
						managed: 'extract_model_x',
						broker_error: ''
					}
				],
				{
					conversion:
						'\u0003\u0003@fast\u0002@fast \u2014 uses 2.5\u0002\u0001\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u00021\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0003',
					security:
						'\u0003\u0003@fast\u0002@fast \u2014 uses 2.5\u0002\u0001\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u00021\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0003',
					extract:
						'1\u0003\u0003@fast\u0002@fast \u2014 uses 2.5\u0002\u0001\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u00021\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (glm/4)\u00021\u0003@fast\u0002@fast \u2014 uses 2.5\u0002\u0001\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u0002\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '1\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: {
							converter_model: [],
							security_model: 7,
							extract_model: 'gemini/flash',
							converter_max_tokens: ['x'],
							extract_max_tokens: 0,
							converter_temperature: '',
							converter_temperature_enabled: { a: 1 }
						},
						available_models: 'ab',
						templates: '@fast',
						managed: { assist_model: 1 },
						broker_models: ['s'],
						broker_error: null
					}
				],
				{
					conversion:
						'\u0003\u0003a\u0002a \u2014 uses \u0002\u0001\u0003b\u0002b\u0002\u0001\u0003\u0001\u0003',
					extract:
						'\u0003\u0003a\u0002a \u2014 uses \u0002\u0001\u0003b\u0002b\u0002\u0001\u0003\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					assist:
						"1\u0003\u0002The reading's model (gemini/flash)\u00021\u0003a\u0002a \u2014 uses \u0002\u0001\u0003b\u0002b\u0002\u0001\u0003\u0001\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '0',
					temperature: '',
					temperatureOn: true
				}
			],
			[
				[
					{
						env_default: {},
						templates: ['@fast'],
						managed: { assist_model: 1 },
						broker_models: [
							{ name: 'deepseek/chat', price: '', usable: 7 },
							{ name: 'x', usable: true }
						],
						broker_error: 'broker down'
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0003',
					security: '\u0003\u0003\u0003\u0003\u0003',
					extract: '\u0003\u0003\u0003\u0003\u0003',
					assist: "1\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003\u0003\u0003",
					brokerError: 'broker down',
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'azure/gpt-5.4',
							security_model: null,
							assist_model: 'azure/gpt-5.4',
							converter_temperature: 1.0,
							converter_temperature_enabled: 0
						},
						env_default: {
							converter_model: [],
							security_model: 'azure/gpt-5.4',
							extract_model: null,
							assist_model: 'azure/gpt-5.4',
							converter_max_tokens: '',
							extract_max_tokens: 7,
							converter_temperature: 1.5,
							converter_temperature_enabled: false
						},
						available_models: 'ab',
						managed: [],
						broker_models: []
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					security:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					extract: '\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0003',
					assist:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					brokerError: null,
					managed: '\u0002',
					extractTokens: '7',
					converterTokens: '',
					temperature: '1.0',
					temperatureOn: false
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.modelsOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('draws a refused save\u2019s values over what is in force, as update_llm_config did', () => {
		const read: Record<string, (made: any) => unknown> = {
			conversion: (m) => select(m.conversion),
			security: (m) => select(m.security),
			extract: (m) => select(m.extract),
			assist: (m) => select(m.assist),
			brokerError: (m) => m.brokerError,
			defaults: (m) =>
				[
					m.defaults.converter,
					m.defaults.security,
					m.defaults.extract,
					m.defaults.assist ?? '\x00'
				].join('\x02'),
			managed: (m) => `${m.managed.extract ? '1' : ''}\x02${m.managed.extractTokens ? '1' : ''}`,
			extractTokens: (m) => m.extractTokens,
			converterTokens: (m) => m.converterTokens,
			temperature: (m) => m.temperature,
			temperatureOn: (m) => m.temperatureOn
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{
						effective: {
							converter_model: 'x',
							extract_max_tokens: 9,
							converter_temperature_enabled: true
						},
						available_models: ['x', 'glm/4']
					},
					{
						converter_model: 'glm/4',
						extract_max_tokens: '7',
						converter_temperature: '1.0',
						converter_temperature_enabled: false
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u00021\u0001\u0003\u0003',
					security:
						'\u0003\u0003\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u0002\u0001\u0003\u0003',
					extract: '\u0003\u0003\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u0002\u0001\u0003\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '7',
					converterTokens: '64000',
					temperature: '1.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: '@fast',
							security_model: {},
							extract_model: 'glm/4',
							assist_model: 2.5,
							converter_max_tokens: 1500,
							extract_max_tokens: 32000,
							converter_temperature: true,
							converter_temperature_enabled: ''
						},
						env_default: {
							converter_model: '@fast',
							security_model: 'azure/gpt-5.4',
							extract_model: 'x',
							assist_model: [],
							extract_max_tokens: 32000,
							converter_temperature_enabled: 0
						},
						available_models: ['x', 'gemini/flash'],
						managed: ['extract_model'],
						broker_models: []
					},
					{
						extract_model: '',
						converter_max_tokens: '5',
						converter_temperature: '1.0',
						converter_temperature_enabled: false
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003x\u0002x\u0002\u0001gemini/flash\u0002gemini/flash\u0002\u0001\u0003\u0003@fast\u0002@fast (current)\u00021',
					security:
						'\u0003\u0003\u0003x\u0002x\u0002\u0001gemini/flash\u0002gemini/flash\u0002\u0001\u0003\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					extract:
						'1\u0003\u0003\u0003x\u0002x\u00021\u0001gemini/flash\u0002gemini/flash\u0002\u0001\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (x)\u0002\u0003\u0003x\u0002x\u0002\u0001gemini/flash\u0002gemini/flash\u0002\u0001\u0003\u00032.5\u00022.5 (current)\u00021",
					brokerError: null,
					defaults: '@fast\u0002azure/gpt-5.4\u0002x\u0002\u0000',
					managed: '1\u0002',
					extractTokens: '32000',
					converterTokens: '5',
					temperature: '1.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: '12',
							security_model: true,
							assist_model: null,
							converter_max_tokens: [],
							extract_max_tokens: 32000,
							converter_temperature: 1.0,
							converter_temperature_enabled: true
						},
						env_default: {
							converter_model: 'gemini/flash',
							security_model: 'gemini/flash',
							extract_model: [],
							extract_max_tokens: null,
							converter_temperature: 0.0,
							converter_temperature_enabled: ['x']
						},
						managed: { assist_model: 1 },
						broker_models: ['s'],
						broker_error: 7
					},
					{
						security_model: '',
						converter_max_tokens: '64000',
						extract_max_tokens: '7',
						converter_temperature: '1.0',
						converter_temperature_enabled: false
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0001\u000312\u000212 (current)\u00021',
					security:
						'\u0003\u0003\u0003\u0003\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					extract: '\u0003\u0003\u0003\u0003\u0001\u0003',
					brokerError: '7',
					managed: '\u0002',
					extractTokens: '7',
					converterTokens: '64000',
					temperature: '1.0',
					temperatureOn: false
				}
			],
			[
				[
					{},
					{
						extract_model: '@fast',
						assist_model: 'gemini/flash',
						converter_max_tokens: '5',
						converter_temperature: '0.0',
						converter_temperature_enabled: false
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0003',
					security: '\u0003\u0003\u0003\u0003\u0003',
					extract: '\u0003\u0003\u0003\u0003\u0003@fast\u0002@fast (current)\u00021',
					assist:
						"\u0003\u0002The reading's model (@fast)\u0002\u0003\u0003\u0003\u0003gemini/flash\u0002gemini/flash (current)\u00021",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '5',
					temperature: '0.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'gemini/flash',
							extract_model: {},
							assist_model: '@fast',
							converter_max_tokens: null,
							extract_max_tokens: [],
							converter_temperature: 0.0
						},
						env_default: {
							converter_model: 'x',
							extract_model: 'x',
							assist_model: {},
							converter_max_tokens: 2.5,
							extract_max_tokens: ['x'],
							converter_temperature: 1.0,
							converter_temperature_enabled: 1
						},
						available_models: [true, 0, 'x', 1.5],
						templates: [1, '@fast'],
						managed: ['extract_model'],
						broker_models: ['s'],
						broker_error: {}
					},
					{ converter_model: 'x', converter_temperature_enabled: false }
				],
				{
					conversion:
						'\u0003\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u00021\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003',
					security:
						'\u0003\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003',
					extract:
						'1\u0003\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u00021\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003',
					assist:
						"\u0003\u0002The reading's model (x)\u0002\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003@fast\u0002@fast (current)\u00021",
					brokerError: null,
					defaults: 'x\u0002\u2014\u0002x\u0002\u0000',
					managed: '1\u0002',
					converterTokens: 'None',
					temperature: '0.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						env_default: {
							security_model: 'azure/gpt-5.4',
							extract_model: {},
							assist_model: [],
							extract_max_tokens: '12',
							converter_temperature_enabled: '12'
						},
						available_models: [5, null, 'x'],
						templates: { '5': 'x', True: 'y', '1': 'z' },
						managed: 'extract_model_x',
						broker_models: [
							{ name: 'deepseek/chat', price: 7, usable: ['x'] },
							{ name: 'x', usable: true }
						],
						broker_error: 7
					},
					{
						security_model: 'x',
						converter_max_tokens: '5',
						extract_max_tokens: '1000',
						converter_temperature_enabled: true
					}
				],
				{
					conversion:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003',
					security:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u00021\u0001\u0003\u0003',
					extract:
						'1\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003',
					brokerError: '7',
					managed: '1\u0002',
					extractTokens: '1000',
					converterTokens: '5',
					temperature: '0.2',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: {},
						env_default: {
							converter_model: 'glm/4',
							security_model: null,
							extract_model: 'x',
							assist_model: '',
							converter_max_tokens: false,
							extract_max_tokens: "x'y(z)*!",
							converter_temperature_enabled: 2.5
						},
						templates: { '@fast': 2.5 },
						managed: ['extract_max_tokens', 'converter_model'],
						broker_error: ''
					},
					{ converter_temperature: '0.0', converter_temperature_enabled: false }
				],
				{
					conversion: '1\u0003\u0003\u0003\u0003\u0003glm/4\u0002glm/4 (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0003',
					extract: '\u0003\u0003\u0003\u0003\u0003x\u0002x (current)\u00021',
					assist: "\u0003\u0002The reading's model (x)\u00021\u0003\u0003\u0003\u0003",
					brokerError: null,
					defaults: 'glm/4\u0002None\u0002x\u0002\u0000',
					managed: '\u00021',
					extractTokens: "x'y(z)*!",
					converterTokens: 'False',
					temperature: '0.0',
					temperatureOn: false
				}
			],
			[
				[
					{},
					{
						converter_model: 'gemini/flash',
						security_model: 'gemini/flash',
						assist_model: 'x',
						converter_temperature: '0.5',
						converter_temperature_enabled: false
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003\u0003\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					extract: '\u0003\u0003\u0003\u0003\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u0002\u0003\u0003\u0003\u0003x\u0002x (current)\u00021",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: '0.5',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: '@fast',
							security_model: 'azure/gpt-5.4',
							extract_model: null,
							assist_model: { a: 1 },
							converter_max_tokens: 64000,
							extract_max_tokens: 32000,
							converter_temperature: 1.5,
							converter_temperature_enabled: 7
						},
						env_default: { a: 1 },
						available_models: 'azure/gpt-5.4@fast',
						managed: { assist_model: 1 },
						broker_models: [],
						broker_error: true
					},
					{
						converter_model: 'azure/gpt-5.4',
						assist_model: 'gemini/flash',
						converter_max_tokens: '64000',
						extract_max_tokens: '1000',
						converter_temperature_enabled: true
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001z\u0002z\u0002\u0001u\u0002u\u0002\u0001r\u0002r\u0002\u0001e\u0002e\u0002\u0001/\u0002/\u0002\u0001g\u0002g\u0002\u0001p\u0002p\u0002\u0001t\u0002t\u0002\u0001-\u0002-\u0002\u00015\u00025\u0002\u0001.\u0002.\u0002\u00014\u00024\u0002\u0001@\u0002@\u0002\u0001f\u0002f\u0002\u0001a\u0002a\u0002\u0001s\u0002s\u0002\u0001t\u0002t\u0002\u0001\u0003\u0003',
					security:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001z\u0002z\u0002\u0001u\u0002u\u0002\u0001r\u0002r\u0002\u0001e\u0002e\u0002\u0001/\u0002/\u0002\u0001g\u0002g\u0002\u0001p\u0002p\u0002\u0001t\u0002t\u0002\u0001-\u0002-\u0002\u00015\u00025\u0002\u0001.\u0002.\u0002\u00014\u00024\u0002\u0001@\u0002@\u0002\u0001f\u0002f\u0002\u0001a\u0002a\u0002\u0001s\u0002s\u0002\u0001t\u0002t\u0002\u0001\u0003\u0003',
					extract:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001z\u0002z\u0002\u0001u\u0002u\u0002\u0001r\u0002r\u0002\u0001e\u0002e\u0002\u0001/\u0002/\u0002\u0001g\u0002g\u0002\u0001p\u0002p\u0002\u0001t\u0002t\u0002\u0001-\u0002-\u0002\u00015\u00025\u0002\u0001.\u0002.\u0002\u00014\u00024\u0002\u0001@\u0002@\u0002\u0001f\u0002f\u0002\u0001a\u0002a\u0002\u0001s\u0002s\u0002\u0001t\u0002t\u0002\u0001\u0003\u0003',
					assist:
						"1\u0003\u0002The reading's model (\u2014)\u0002\u0003\u0003a\u0002a\u0002\u0001z\u0002z\u0002\u0001u\u0002u\u0002\u0001r\u0002r\u0002\u0001e\u0002e\u0002\u0001/\u0002/\u0002\u0001g\u0002g\u0002\u0001p\u0002p\u0002\u0001t\u0002t\u0002\u0001-\u0002-\u0002\u00015\u00025\u0002\u0001.\u0002.\u0002\u00014\u00024\u0002\u0001@\u0002@\u0002\u0001f\u0002f\u0002\u0001a\u0002a\u0002\u0001s\u0002s\u0002\u0001t\u0002t\u0002\u0001\u0003\u0003gemini/flash\u0002gemini/flash (current)\u00021",
					brokerError: 'True',
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '1000',
					converterTokens: '64000',
					temperature: '1.5',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: {},
						available_models: [true, 0, 'x', 1.5],
						templates: [1, '@fast'],
						managed: ['extract_max_tokens', 'converter_model'],
						broker_models: ['s'],
						broker_error: null
					},
					{
						security_model: '',
						converter_max_tokens: '5',
						converter_temperature: '0.5',
						converter_temperature_enabled: true
					}
				],
				{
					conversion:
						'1\u0003\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003',
					security:
						'\u0003\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003',
					extract:
						'\u0003\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003True\u0002True \u2014 uses @fast\u0002\u0001\u00030\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0001\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u00021',
					extractTokens: '32000',
					converterTokens: '5',
					temperature: '0.5',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: {
							converter_model: '@fast',
							extract_model: '',
							converter_max_tokens: 1500,
							extract_max_tokens: false,
							converter_temperature_enabled: true
						},
						env_default: {
							converter_model: [],
							security_model: {},
							extract_model: '',
							assist_model: 'x',
							converter_max_tokens: 2.5,
							extract_max_tokens: false,
							converter_temperature: 1.0
						},
						available_models: 'ab',
						templates: { '5': 'x', True: 'y', '1': 'z' },
						broker_models: ['s'],
						broker_error: { a: 1 }
					},
					{ assist_model: 'x', extract_max_tokens: '7', converter_temperature_enabled: true }
				],
				{
					conversion:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0001\u0003@fast\u0002@fast (current)\u00021',
					security: '\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0001\u0003',
					extract: '\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0001\u0003',
					assist:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0001\u0003x\u0002x (current)\u00021',
					managed: '\u0002',
					extractTokens: '7',
					converterTokens: '1500',
					temperature: '1.0',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: {
							converter_model: false,
							security_model: 'glm/4',
							extract_model: '12',
							assist_model: 1,
							converter_max_tokens: 64000,
							extract_max_tokens: '',
							converter_temperature: '',
							converter_temperature_enabled: 7
						},
						env_default: {
							converter_model: '',
							security_model: [],
							extract_model: {},
							assist_model: {},
							converter_max_tokens: null,
							extract_max_tokens: {},
							converter_temperature: null,
							converter_temperature_enabled: null
						},
						available_models: [true, 0, 'x', 1.5],
						templates: { '@fast': null },
						managed: [],
						broker_error: 0
					},
					{
						assist_model: 'azure/gpt-5.4',
						extract_max_tokens: '1000',
						converter_temperature: '0.0',
						converter_temperature_enabled: false
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0003',
					security:
						'\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0003glm/4\u0002glm/4 (current)\u00021',
					extract:
						'\u0003\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u000312\u000212 (current)\u00021',
					assist:
						"\u0003\u0002The reading's model (12)\u0002\u0003\u0003True\u0002True\u0002\u00010\u00020\u0002\u0001x\u0002x\u0002\u00011.5\u00021.5\u0002\u0001\u0003\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021",
					brokerError: null,
					managed: '\u0002',
					extractTokens: '1000',
					converterTokens: '64000',
					temperature: '0.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'gemini/flash',
							security_model: 'gemini/flash',
							extract_model: '@fast',
							assist_model: 'gemini/flash',
							extract_max_tokens: false,
							converter_temperature: 1.5,
							converter_temperature_enabled: false
						},
						env_default: {
							converter_model: '',
							security_model: 'gemini/flash',
							extract_model: 'x',
							converter_max_tokens: { a: 1 },
							extract_max_tokens: {},
							converter_temperature: 0.2,
							converter_temperature_enabled: 2.5
						},
						available_models: [],
						templates: {},
						managed: [],
						broker_models: [],
						broker_error: '12'
					},
					{
						security_model: '@fast',
						extract_model: '@fast',
						extract_max_tokens: '1000',
						converter_temperature_enabled: false
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003\u0003\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0003@fast\u0002@fast (current)\u00021',
					extract: '\u0003\u0003\u0003\u0003\u0003@fast\u0002@fast (current)\u00021',
					assist:
						"\u0003\u0002The reading's model (@fast)\u0002\u0003\u0003\u0003\u0003gemini/flash\u0002gemini/flash (current)\u00021",
					brokerError: '12',
					defaults: '\u0002gemini/flash\u0002x\u0002\u0000',
					managed: '\u0002',
					extractTokens: '1000',
					temperature: '1.5',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'gemini/flash',
							security_model: '12',
							extract_model: 0,
							converter_max_tokens: 1500,
							extract_max_tokens: null,
							converter_temperature: 1.0,
							converter_temperature_enabled: false
						},
						env_default: {
							security_model: 'x',
							extract_model: 'azure/gpt-5.4',
							assist_model: '',
							converter_max_tokens: {},
							extract_max_tokens: 'a & b',
							converter_temperature_enabled: true
						},
						available_models: ['@fast', 'glm/4'],
						templates: {},
						managed: { assist_model: 1 },
						broker_models: ['s']
					},
					{
						converter_model: 'glm/4',
						security_model: '@fast',
						assist_model: 'x',
						converter_max_tokens: '5',
						extract_max_tokens: '7',
						converter_temperature_enabled: false
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003@fast\u0002@fast\u0002\u0001glm/4\u0002glm/4\u00021\u0001\u0003\u0001\u0003',
					security:
						'\u0003\u0003\u0003@fast\u0002@fast\u00021\u0001glm/4\u0002glm/4\u0002\u0001\u0003\u0001\u0003',
					extract:
						'\u0003\u0003\u0003@fast\u0002@fast\u0002\u0001glm/4\u0002glm/4\u0002\u0001\u0003\u0001\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					assist:
						"1\u0003\u0002The reading's model (azure/gpt-5.4)\u0002\u0003\u0003@fast\u0002@fast\u0002\u0001glm/4\u0002glm/4\u0002\u0001\u0003\u0001\u0003x\u0002x (current)\u00021",
					brokerError: null,
					defaults: '\u2014\u0002x\u0002azure/gpt-5.4\u0002\u0000',
					managed: '\u0002',
					extractTokens: '7',
					converterTokens: '5',
					temperature: '1.0',
					temperatureOn: false
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.modelsOf(given[0], given[1]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('draws the prompts as _llm_prompts_panel.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			prompts: (m) =>
				m
					.map(
						(p: any) =>
							[
								p.id,
								p.label,
								p.description,
								p.value,
								p.managed ? '1' : '',
								`${p.badge.tone}:${p.badge.text}`
							].join('\x02') + '\x01'
					)
					.join('')
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[{ prompts: 'a\ud83d\ude00' }],
				{
					prompts:
						'\u0002\u0002\u0002\u0002\u0002neutral:default\u0001\u0002\u0002\u0002\u0002\u0002neutral:default\u0001'
				}
			],
			[
				[{ prompts: { converter: 1, extract: 2 } }],
				{
					prompts:
						'\u0002\u0002\u0002\u0002\u0002neutral:default\u0001\u0002\u0002\u0002\u0002\u0002neutral:default\u0001'
				}
			],
			[[{}], { prompts: '' }],
			[[{ prompts: [] }], { prompts: '' }],
			[
				[
					{
						prompts: [{ id: 'extract', description: true, value: '87a & b<b>x</b>', managed: '12' }]
					}
				],
				{
					prompts:
						'extract\u0002\u0002True\u000287a & b<b>x</b>\u00021\u0002info:reading agent\u0001'
				}
			],
			[[{}], { prompts: '' }],
			[
				[
					{
						prompts: [
							{
								id: 'extract',
								label: 7,
								description: "\u00e9t\u00e9it'sa & b",
								value: 1,
								overridden: 7,
								managed: 7
							}
						]
					}
				],
				{
					prompts:
						"extract\u00027\u0002\u00e9t\u00e9it'sa & b\u00021\u00021\u0002info:reading agent\u0001"
				}
			],
			[
				[{ prompts: [{ id: null, label: 7, description: 1, overridden: null, managed: false }] }],
				{ prompts: 'None\u00027\u00021\u0002\u0002\u0002neutral:default\u0001' }
			],
			[[{ prompts: [] }], { prompts: '' }],
			[
				[
					{
						prompts: [
							{
								id: 'converter',
								label: 'a/b?c=d&e#f',
								description: 'line 1\n  line 2\n',
								value: '',
								overridden: null,
								managed: ''
							},
							{
								id: 'converter',
								label: 0,
								description: 0,
								value: 'line 1\n  line 2\n',
								overridden: '<b>x</b>',
								managed: {}
							},
							{ id: 'a/b', label: '12', description: 1, value: null, overridden: true, managed: 7 },
							{ id: 'a/b', value: 'line 1\n  line 2\n', overridden: false }
						]
					}
				],
				{
					prompts:
						'converter\u0002a/b?c=d&e#f\u0002line 1\n  line 2\n\u0002\u0002\u0002neutral:default\u0001converter\u00020\u00020\u0002line 1\n  line 2\n\u0002\u0002info:custom\u0001a/b\u000212\u00021\u0002None\u00021\u0002info:reading agent\u0001a/b\u0002\u0002\u0002line 1\n  line 2\n\u0002\u0002neutral:default\u0001'
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.promptsOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('draws usage\u2019s four windows as _usage_costs_panel.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			'hour.cost': (m) => m[0].cost,
			'hour.tokens': (m) => m[0].tokens,
			'hour.calls': (m) => m[0].calls,
			'day.cost': (m) => m[1].cost,
			'day.tokens': (m) => m[1].tokens,
			'day.calls': (m) => m[1].calls,
			'week.cost': (m) => m[2].cost,
			'week.tokens': (m) => m[2].tokens,
			'week.calls': (m) => m[2].calls,
			'month.cost': (m) => m[3].cost,
			'month.tokens': (m) => m[3].tokens,
			'month.calls': (m) => m[3].calls
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{
						hour: { input_tokens: 2.5, output_tokens: 0.5 },
						day: { input_tokens: '12', output_tokens: '3', cached_tokens: '4' },
						week: { cost_usd: 0.03125 },
						month: { cost_usd: -0.0, input_tokens: 1.5, output_tokens: 1.5, cached_tokens: 1 }
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '3.0',
					'hour.calls': '0',
					'day.cost': '0.0000',
					'day.tokens': '1234',
					'day.calls': '0',
					'week.cost': '0.0312',
					'week.tokens': '0',
					'week.calls': '0',
					'month.cost': '-0.0000',
					'month.tokens': '4.0',
					'month.calls': '0'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: 1e-7,
							input_tokens: 1.5,
							output_tokens: 3,
							cached_tokens: 3,
							event_count: 3
						},
						day: { cost_usd: '', input_tokens: [], output_tokens: {}, event_count: { a: 1 } },
						week: { cost_usd: [], output_tokens: 2.5, cached_tokens: 1.5, event_count: {} },
						month: { input_tokens: 2.5, output_tokens: 0.5, cached_tokens: 1.5, event_count: '12' }
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '7.5',
					'hour.calls': '3',
					'week.tokens': '4.0',
					'month.cost': '0.0000',
					'month.tokens': '4.5',
					'month.calls': '12'
				}
			],
			[
				[
					{
						hour: { cost_usd: true, input_tokens: 1, output_tokens: 2.5, cached_tokens: '' },
						week: {
							cost_usd: '',
							input_tokens: '',
							output_tokens: '12',
							cached_tokens: '3',
							event_count: { a: 1 }
						},
						month: {
							cost_usd: { a: 1 },
							input_tokens: 12345,
							output_tokens: 0,
							cached_tokens: null
						}
					}
				],
				{
					'hour.cost': '1.0000',
					'hour.calls': '0',
					'day.cost': '0.0000',
					'day.tokens': '0',
					'day.calls': '0',
					'week.tokens': '123',
					'month.calls': '0'
				}
			],
			[
				[
					{
						day: { cost_usd: 0.0123, input_tokens: 1, cached_tokens: { a: 1 }, event_count: null },
						week: { cost_usd: -0.0, input_tokens: 3, output_tokens: 2.5, cached_tokens: 3 }
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '0',
					'hour.calls': '0',
					'day.cost': '0.0123',
					'day.calls': 'None',
					'week.cost': '-0.0000',
					'week.tokens': '8.5',
					'week.calls': '0',
					'month.cost': '0.0000',
					'month.tokens': '0',
					'month.calls': '0'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: 0.0123,
							input_tokens: '',
							output_tokens: '',
							cached_tokens: '',
							event_count: 3
						},
						day: { cost_usd: -0.0, input_tokens: '3', output_tokens: '3', cached_tokens: '12' },
						week: {
							cost_usd: 0,
							input_tokens: 3,
							output_tokens: 2.5,
							cached_tokens: '<b>x</b>\u0422\u0435\u0441\u0442',
							event_count: 12345
						},
						month: {
							cost_usd: 12.5,
							input_tokens: "it'sx'y(z)*!",
							output_tokens: 2.5,
							cached_tokens: 12345,
							event_count: 2.5
						}
					}
				],
				{
					'hour.cost': '0.0123',
					'hour.tokens': '',
					'hour.calls': '3',
					'day.cost': '-0.0000',
					'day.tokens': '3312',
					'day.calls': '0',
					'week.cost': '0.0000',
					'week.calls': '12345',
					'month.cost': '12.5000',
					'month.calls': '2.5'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: 0.0,
							input_tokens: ['x'],
							output_tokens: '',
							cached_tokens: 12345,
							event_count: 1
						},
						day: { input_tokens: 3, output_tokens: '', cached_tokens: true, event_count: 0 },
						week: {
							cost_usd: { a: 1 },
							input_tokens: 0,
							output_tokens: 12345,
							cached_tokens: 12345,
							event_count: false
						},
						month: { cost_usd: '12', input_tokens: { a: 1 }, output_tokens: 3, event_count: 0 }
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.calls': '1',
					'day.cost': '0.0000',
					'day.calls': '0',
					'week.tokens': '24690',
					'week.calls': 'False',
					'month.calls': '0'
				}
			],
			[
				[
					{
						hour: { input_tokens: 3, output_tokens: 0, event_count: null },
						week: { cost_usd: [], output_tokens: '', cached_tokens: '3', event_count: { a: 1 } },
						month: {
							cost_usd: -0.0,
							input_tokens: '',
							output_tokens: '',
							cached_tokens: '',
							event_count: 0
						}
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '3',
					'hour.calls': 'None',
					'day.cost': '0.0000',
					'day.tokens': '0',
					'day.calls': '0',
					'month.cost': '-0.0000',
					'month.tokens': '',
					'month.calls': '0'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: "\ud83d\ude00it's53\u0422\u0435\u0441\u0442",
							input_tokens: 1.5,
							output_tokens: 2.5,
							cached_tokens: 0.5,
							event_count: { a: 1 }
						},
						day: false,
						week: false,
						month: { cost_usd: 0.0, input_tokens: 1.5, cached_tokens: 1.5, event_count: 3 }
					}
				],
				{ 'hour.tokens': '4.5', 'month.cost': '0.0000', 'month.tokens': '3.0', 'month.calls': '3' }
			],
			[
				[
					{
						hour: {
							cost_usd: 7,
							input_tokens: null,
							output_tokens: 3,
							cached_tokens: { a: 1 },
							event_count: null
						},
						day: { cost_usd: 0.0, input_tokens: 2.5, cached_tokens: 3 },
						month: {
							cost_usd: 0.03125,
							input_tokens: 12345,
							output_tokens: 0,
							cached_tokens: [],
							event_count: 'word'
						}
					}
				],
				{
					'hour.cost': '7.0000',
					'hour.calls': 'None',
					'day.cost': '0.0000',
					'day.tokens': '5.5',
					'day.calls': '0',
					'week.cost': '0.0000',
					'week.tokens': '0',
					'week.calls': '0',
					'month.cost': '0.0312',
					'month.calls': 'word'
				}
			],
			[
				[
					{
						hour: { cost_usd: true, output_tokens: 3, cached_tokens: 0, event_count: 0 },
						day: {
							cost_usd: 0.0123,
							input_tokens: 3,
							output_tokens: 1.5,
							cached_tokens: 1.5,
							event_count: 3
						},
						week: {
							cost_usd: null,
							input_tokens: "it's\u0422\u0435\u0441\u0442 sp ",
							output_tokens: 'a & b62',
							cached_tokens: 3,
							event_count: 12345
						},
						month: {
							cost_usd: 0.0,
							input_tokens: '3',
							output_tokens: '',
							cached_tokens: '',
							event_count: ['x']
						}
					}
				],
				{
					'hour.cost': '1.0000',
					'hour.tokens': '3',
					'hour.calls': '0',
					'day.cost': '0.0123',
					'day.tokens': '6.0',
					'day.calls': '3',
					'week.calls': '12345',
					'month.cost': '0.0000',
					'month.tokens': '3'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: false,
							input_tokens: 0,
							output_tokens: '',
							cached_tokens: ' sp a/b?c=d&e#f',
							event_count: 0
						},
						day: {
							cost_usd: 12.5,
							input_tokens: '',
							output_tokens: '3',
							cached_tokens: '',
							event_count: '\ud83d\ude00a/b?c=d&e#f'
						},
						week: {
							cost_usd: 1e-7,
							input_tokens: '91 sp  sp ',
							output_tokens: '',
							cached_tokens: '',
							event_count: 12345
						},
						month: { cost_usd: -0.0, input_tokens: '', output_tokens: '3', event_count: 3 }
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.calls': '0',
					'day.cost': '12.5000',
					'day.tokens': '3',
					'day.calls': '\ud83d\ude00a/b?c=d&e#f',
					'week.cost': '0.0000',
					'week.tokens': '91 sp  sp ',
					'week.calls': '12345',
					'month.cost': '-0.0000',
					'month.calls': '3'
				}
			],
			[
				[
					{
						hour: { input_tokens: '12', output_tokens: '3', event_count: 0 },
						day: { cost_usd: 1e-7, input_tokens: 0.5, cached_tokens: 3 },
						week: {
							cost_usd: 2.5,
							input_tokens: ['x'],
							output_tokens: 0,
							cached_tokens: 0,
							event_count: false
						},
						month: {
							cost_usd: '',
							input_tokens: 0,
							output_tokens: 12345,
							cached_tokens: 0,
							event_count: 0
						}
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.calls': '0',
					'day.cost': '0.0000',
					'day.tokens': '3.5',
					'day.calls': '0',
					'week.cost': '2.5000',
					'week.calls': 'False',
					'month.tokens': '12345',
					'month.calls': '0'
				}
			],
			[
				[
					{
						hour: { cost_usd: 1e-7, output_tokens: '12', cached_tokens: '3', event_count: 2.5 },
						week: { cost_usd: 12.5, output_tokens: 12345, cached_tokens: 2.5, event_count: ['x'] },
						month: {
							cost_usd: 0.0123,
							input_tokens: 3,
							cached_tokens: 0.5,
							event_count: "it'sword"
						}
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.calls': '2.5',
					'day.cost': '0.0000',
					'day.tokens': '0',
					'day.calls': '0',
					'week.cost': '12.5000',
					'week.tokens': '12347.5',
					'month.cost': '0.0123',
					'month.tokens': '3.5',
					'month.calls': "it'sword"
				}
			],
			[
				[
					{
						hour: { cost_usd: 7, output_tokens: { a: 1 }, cached_tokens: 12345 },
						day: { cost_usd: 0.0123, input_tokens: '', output_tokens: '', event_count: null },
						week: { cost_usd: 2.5, input_tokens: '3', output_tokens: '', cached_tokens: '' },
						month: { cost_usd: 0.03125, input_tokens: 2.5, output_tokens: 0.5, event_count: 7 }
					}
				],
				{
					'hour.cost': '7.0000',
					'hour.calls': '0',
					'day.cost': '0.0123',
					'day.calls': 'None',
					'week.cost': '2.5000',
					'week.tokens': '3',
					'week.calls': '0',
					'month.cost': '0.0312',
					'month.tokens': '3.0',
					'month.calls': '7'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: 1e-7,
							input_tokens: 0,
							output_tokens: 12345,
							cached_tokens: 0,
							event_count: 7
						},
						day: { input_tokens: '', output_tokens: '', cached_tokens: '12', event_count: false },
						week: { cost_usd: 0.0, input_tokens: '', cached_tokens: '12', event_count: 3 },
						month: { cost_usd: 1e-7, input_tokens: 3, cached_tokens: 'word' }
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '12345',
					'hour.calls': '7',
					'day.cost': '0.0000',
					'day.tokens': '12',
					'day.calls': 'False',
					'week.cost': '0.0000',
					'week.calls': '3',
					'month.cost': '0.0000',
					'month.calls': '0'
				}
			],
			[
				[
					{
						hour: { cost_usd: 0.0123, input_tokens: 12345, cached_tokens: 0, event_count: ['x'] },
						week: { output_tokens: 2.5, cached_tokens: 3 },
						month: { input_tokens: '', output_tokens: '12', cached_tokens: '12', event_count: 3 }
					}
				],
				{
					'hour.cost': '0.0123',
					'hour.tokens': '12345',
					'day.cost': '0.0000',
					'day.tokens': '0',
					'day.calls': '0',
					'week.cost': '0.0000',
					'week.tokens': '5.5',
					'week.calls': '0',
					'month.cost': '0.0000',
					'month.tokens': '1212',
					'month.calls': '3'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: null,
							input_tokens: '12',
							output_tokens: '',
							cached_tokens: '',
							event_count: {}
						},
						week: {
							input_tokens: '12',
							output_tokens: '3',
							cached_tokens: '3',
							event_count: '\u00e9t\u00e9'
						}
					}
				],
				{
					'hour.tokens': '12',
					'day.cost': '0.0000',
					'day.tokens': '0',
					'day.calls': '0',
					'week.cost': '0.0000',
					'week.tokens': '1233',
					'week.calls': '\u00e9t\u00e9',
					'month.cost': '0.0000',
					'month.tokens': '0',
					'month.calls': '0'
				}
			],
			[
				[
					{
						day: {
							cost_usd: {},
							input_tokens: {},
							output_tokens: 0,
							cached_tokens: [],
							event_count: 3
						},
						month: { cost_usd: 0.0, output_tokens: [], cached_tokens: 0 }
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '0',
					'hour.calls': '0',
					'day.calls': '3',
					'week.cost': '0.0000',
					'week.tokens': '0',
					'week.calls': '0',
					'month.cost': '0.0000',
					'month.calls': '0'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: true,
							input_tokens: '',
							output_tokens: true,
							cached_tokens: 0,
							event_count: 7
						},
						day: {
							cost_usd: null,
							input_tokens: 1.5,
							output_tokens: 0.5,
							cached_tokens: 2.5,
							event_count: { a: 1 }
						},
						week: { cost_usd: 0.03125, input_tokens: 0.5, cached_tokens: 1.5, event_count: [] },
						month: {
							cost_usd: 12.5,
							input_tokens: 'a/b?c=d&e#f',
							output_tokens: null,
							cached_tokens: 3,
							event_count: ''
						}
					}
				],
				{
					'hour.cost': '1.0000',
					'hour.calls': '7',
					'day.tokens': '4.5',
					'week.cost': '0.0312',
					'week.tokens': '2.0',
					'month.cost': '12.5000',
					'month.calls': ''
				}
			],
			[
				[
					{
						hour: {
							cost_usd: 0.0,
							input_tokens: 3,
							output_tokens: 7,
							cached_tokens: true,
							event_count: 0
						},
						day: { input_tokens: 0.5, output_tokens: 3, cached_tokens: 1.5, event_count: [] },
						week: {
							cost_usd: {},
							input_tokens: null,
							output_tokens: 12345,
							cached_tokens: 0,
							event_count: 0
						}
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '11',
					'hour.calls': '0',
					'day.cost': '0.0000',
					'day.tokens': '5.0',
					'week.calls': '0',
					'month.cost': '0.0000',
					'month.tokens': '0',
					'month.calls': '0'
				}
			],
			[
				[{}],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '0',
					'hour.calls': '0',
					'day.cost': '0.0000',
					'day.tokens': '0',
					'day.calls': '0',
					'week.cost': '0.0000',
					'week.tokens': '0',
					'week.calls': '0',
					'month.cost': '0.0000',
					'month.tokens': '0',
					'month.calls': '0'
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.figuresOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('draws usage\u2019s tables as _usage_costs_panel.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			'by_provider.names': (m) =>
				ai
					.usageRowsOf(m, 'by_provider', 'provider')
					.map((r) => `${r.name}\x01`)
					.join(''),
			'by_provider.cost': (m) =>
				ai
					.usageRowsOf(m, 'by_provider', 'provider')
					.map((r) => `${r.cost}\x01`)
					.join(''),
			'by_provider.counts': (m) =>
				ai
					.usageRowsOf(m, 'by_provider', 'provider')
					.map((r) => `${r.input}\x02${r.output}\x02${r.cached}\x02${r.calls}\x01`)
					.join(''),
			'by_purpose.names': (m) =>
				ai
					.usageRowsOf(m, 'by_purpose', 'purpose')
					.map((r) => `${r.name}\x01`)
					.join(''),
			'by_purpose.cost': (m) =>
				ai
					.usageRowsOf(m, 'by_purpose', 'purpose')
					.map((r) => `${r.cost}\x01`)
					.join(''),
			'by_purpose.counts': (m) =>
				ai
					.usageRowsOf(m, 'by_purpose', 'purpose')
					.map((r) => `${r.input}\x02${r.output}\x02${r.cached}\x02${r.calls}\x01`)
					.join(''),
			'by_model.names': (m) =>
				ai
					.usageRowsOf(m, 'by_model', 'model')
					.map((r) => `${r.name}\x01`)
					.join(''),
			'by_model.cost': (m) =>
				ai
					.usageRowsOf(m, 'by_model', 'model')
					.map((r) => `${r.cost}\x01`)
					.join(''),
			'by_model.counts': (m) =>
				ai
					.usageRowsOf(m, 'by_model', 'model')
					.map((r) => `${r.input}\x02${r.output}\x02${r.cached}\x02${r.calls}\x01`)
					.join(''),
			'by_user.names': (m) =>
				ai
					.usageRowsOf(m, 'by_user', 'user_id')
					.map((r) => `${r.name}\x01`)
					.join(''),
			'by_user.cost': (m) =>
				ai
					.usageRowsOf(m, 'by_user', 'user_id')
					.map((r) => `${r.cost}\x01`)
					.join(''),
			'by_user.counts': (m) =>
				ai
					.usageRowsOf(m, 'by_user', 'user_id')
					.map((r) => `${r.input}\x02${r.output}\x02${r.cached}\x02${r.calls}\x01`)
					.join('')
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{
						by_provider: [
							{ cost_usd: {}, output_tokens: '', cached_tokens: {}, event_count: 7 },
							{
								cost_usd: 0.0,
								input_tokens: 0,
								output_tokens: true,
								cached_tokens: 0,
								event_count: '12'
							},
							{
								provider: "it'sit's sp ",
								cost_usd: 7,
								input_tokens: null,
								output_tokens: 0,
								event_count: 2.5
							}
						],
						by_purpose: [
							{
								purpose: {},
								cost_usd: 0.03125,
								input_tokens: [],
								cached_tokens: "<b>x</b>it's",
								event_count: 0
							}
						],
						by_model: '12',
						by_user: [
							{
								user_id: 'usr_ann',
								cost_usd: 1e-7,
								input_tokens: '12',
								output_tokens: 0,
								event_count: ['x']
							}
						],
						bucket: 'week',
						provider_options: ['pool'],
						model_options: []
					}
				],
				{
					'by_provider.names': "\u0001\u0001it'sit's sp \u0001",
					'by_purpose.cost': '0.0312\u0001',
					'by_model.names': '\u0001\u0001',
					'by_model.counts': '\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001',
					'by_user.names': 'usr_ann\u0001',
					'by_user.cost': '0.0000\u0001'
				}
			],
			[
				[
					{
						by_provider: '12',
						by_purpose: [],
						by_model: [],
						by_user: 0,
						bucket: 'day',
						provider_options: false
					}
				],
				{
					'by_provider.names': '\u0001\u0001',
					'by_provider.counts': '\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': '',
					'by_model.cost': '',
					'by_model.counts': ''
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: 'conversion',
								cost_usd: 1e-7,
								input_tokens: null,
								output_tokens: 0,
								cached_tokens: ['x'],
								event_count: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442'
							},
							'a & b<b>x</b>'
						],
						by_purpose: [
							{ purpose: 'conversion', cost_usd: false, output_tokens: 0 },
							{
								purpose: 'azure/gpt-5.4',
								cost_usd: 7,
								input_tokens: 0,
								output_tokens: "\ud83d\ude00it's",
								cached_tokens: 5,
								event_count: true
							},
							{
								purpose: 'azure',
								cost_usd: {},
								input_tokens: null,
								output_tokens: '',
								cached_tokens: {},
								event_count: ''
							}
						],
						by_model: [
							{
								model: { a: 1 },
								cost_usd: null,
								input_tokens: 5,
								cached_tokens: '12',
								event_count: {}
							},
							{
								model: 'usr_ann',
								cost_usd: false,
								input_tokens: 0,
								cached_tokens: 0,
								event_count: ''
							}
						],
						provider_options: true,
						model_options: [5, 'x']
					}
				],
				{
					'by_provider.names': 'conversion\u0001\u0001',
					'by_purpose.names': 'conversion\u0001azure/gpt-5.4\u0001azure\u0001',
					'by_user.names': '',
					'by_user.cost': '',
					'by_user.counts': ''
				}
			],
			[
				[
					{
						by_provider: null,
						by_purpose: [
							{
								purpose: 'azure',
								cost_usd: 1,
								input_tokens: true,
								output_tokens: 5,
								cached_tokens: 5,
								event_count: null
							}
						],
						by_model: [
							{
								model: 'usr_ann',
								cost_usd: 1,
								output_tokens: '',
								cached_tokens: 0,
								event_count: '12'
							},
							{
								model: { a: 1 },
								cost_usd: 1e-7,
								input_tokens: false,
								output_tokens: '12',
								cached_tokens: { a: 1 },
								event_count: ''
							}
						],
						by_user: [],
						bucket: [],
						provider_options: 1,
						model_options: []
					}
				],
				{
					'by_purpose.names': 'azure\u0001',
					'by_purpose.cost': '1.0000\u0001',
					'by_purpose.counts': 'True\u00025\u00025\u0002None\u0001',
					'by_model.cost': '1.0000\u00010.0000\u0001',
					'by_user.names': '',
					'by_user.cost': '',
					'by_user.counts': ''
				}
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [],
						by_model: [
							{
								model: 'conversion',
								cost_usd: 0.03125,
								input_tokens: 5,
								output_tokens: 1,
								cached_tokens: true,
								event_count: []
							},
							{ model: {}, cost_usd: 1, output_tokens: 0, cached_tokens: [], event_count: 0 }
						],
						by_user: [],
						bucket: [],
						provider_options: '\u0422\u0435\u0441\u044246',
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.cost': '0.0312\u00011.0000\u0001',
					'by_user.names': '',
					'by_user.cost': '',
					'by_user.counts': ''
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: '12',
								input_tokens: false,
								output_tokens: "\ud83d\ude00 sp \ud83d\ude00x'y(z)*!",
								event_count: 5
							},
							{
								provider: [],
								cost_usd: 1e-7,
								input_tokens: false,
								output_tokens: 2.5,
								cached_tokens: null,
								event_count: 2.5
							},
							{
								cost_usd: 0.0123,
								input_tokens: '',
								output_tokens: 0,
								cached_tokens: 0,
								event_count: 0
							}
						],
						by_purpose: [],
						by_model: [
							{
								model: 'a/b?c=d&e#f',
								cost_usd: 0.0123,
								input_tokens: {},
								output_tokens: 0,
								cached_tokens: '12',
								event_count: '\u0422\u0435\u0441\u0442\ud83d\ude00a & b'
							},
							[]
						],
						by_user: [{ cost_usd: 0.0123, output_tokens: 0, cached_tokens: 0, event_count: ['x'] }],
						bucket: '12',
						provider_options: 7,
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					}
				],
				{
					'by_provider.counts':
						"False\u0002\ud83d\ude00 sp \ud83d\ude00x'y(z)*!\u0002\u00025\u0001False\u00022.5\u0002None\u00022.5\u0001\u00020\u00020\u00020\u0001",
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': 'a/b?c=d&e#f\u0001\u0001',
					'by_user.names': '\u0001',
					'by_user.cost': '0.0123\u0001'
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: 0,
								cost_usd: 0.0123,
								input_tokens: null,
								output_tokens: 5,
								cached_tokens: 5,
								event_count: 5
							},
							{
								provider: 0,
								cost_usd: 0,
								input_tokens: 1,
								output_tokens: null,
								cached_tokens: true,
								event_count: 0
							}
						],
						by_model: [],
						by_user: [
							{
								user_id: 'usr_ann',
								input_tokens: { a: 1 },
								output_tokens: 0,
								cached_tokens: '12',
								event_count: 0
							},
							{ user_id: {}, cost_usd: 0.0, input_tokens: 5, cached_tokens: ['x'], event_count: 0 }
						],
						bucket: 'a/b?c=d&e#f',
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					}
				],
				{
					'by_provider.names': '0\u00010\u0001',
					'by_provider.cost': '0.0123\u00010.0000\u0001',
					'by_provider.counts': 'None\u00025\u00025\u00025\u00011\u0002None\u0002True\u00020\u0001',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': '',
					'by_model.cost': '',
					'by_model.counts': ''
				}
			],
			[
				[{ by_provider: [], by_user: [], bucket: '', provider_options: '12', model_options: {} }],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': '',
					'by_model.cost': '',
					'by_model.counts': '',
					'by_user.names': '',
					'by_user.cost': '',
					'by_user.counts': ''
				}
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [
							{ purpose: '12', output_tokens: 0, event_count: 1 },
							{
								purpose: 'conversion',
								cost_usd: 0,
								input_tokens: 0,
								output_tokens: '12',
								cached_tokens: 0,
								event_count: 0
							},
							{
								purpose: false,
								cost_usd: ['x'],
								input_tokens: { a: 1 },
								output_tokens: 5,
								cached_tokens: 7
							}
						],
						by_model: [
							{
								model: 2.5,
								cost_usd: 2.5,
								input_tokens: 1,
								output_tokens: true,
								cached_tokens: 5,
								event_count: 2.5
							}
						],
						by_user: ['12'],
						bucket: 'week',
						provider_options: ['x'],
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': '12\u0001conversion\u0001False\u0001',
					'by_model.names': '2.5\u0001',
					'by_model.cost': '2.5000\u0001',
					'by_model.counts': '1\u0002True\u00025\u00022.5\u0001',
					'by_user.names': '\u0001',
					'by_user.counts': '\u0002\u0002\u0002\u0001'
				}
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [],
						by_model: [],
						by_user: [
							{
								user_id: { a: 1 },
								cost_usd: 0.0123,
								input_tokens: 1,
								cached_tokens: false,
								event_count: null
							}
						],
						bucket: true,
						provider_options: [],
						model_options: {}
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': '',
					'by_model.cost': '',
					'by_model.counts': '',
					'by_user.cost': '0.0123\u0001',
					'by_user.counts': '1\u0002\u0002False\u0002None\u0001'
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: 'conversion',
								cost_usd: 0.0123,
								input_tokens: { a: 1 },
								output_tokens: { a: 1 },
								cached_tokens: 5,
								event_count: 5
							}
						],
						by_model: [false],
						by_user: [
							{ user_id: 'azure', input_tokens: '12', output_tokens: 0, cached_tokens: 0 },
							{
								cost_usd: 0.0,
								input_tokens: 0,
								output_tokens: false,
								cached_tokens: 7,
								event_count: "1\u00e9t\u00e9it's11"
							},
							{ output_tokens: '', cached_tokens: 5, event_count: true }
						],
						provider_options: '12',
						model_options: 7
					}
				],
				{
					'by_provider.names': 'conversion\u0001',
					'by_provider.cost': '0.0123\u0001',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': '\u0001',
					'by_model.counts': '\u0002\u0002\u0002\u0001',
					'by_user.names': 'azure\u0001\u0001\u0001',
					'by_user.counts':
						"12\u00020\u00020\u0002\u00010\u0002False\u00027\u00021\u00e9t\u00e9it's11\u0001\u0002\u00025\u0002True\u0001"
				}
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [
							{
								purpose: 2.5,
								cost_usd: {},
								input_tokens: [],
								output_tokens: '49',
								cached_tokens: 5
							},
							{
								purpose: { a: 1 },
								cost_usd: 0.0123,
								input_tokens: 5,
								output_tokens: 0,
								cached_tokens: true,
								event_count: 2.5
							}
						],
						by_model: [
							{
								model: 'azure',
								cost_usd: true,
								input_tokens: 2.5,
								output_tokens: ['x'],
								cached_tokens: '12',
								event_count: ['x']
							},
							{
								model: 'azure',
								cost_usd: 0.0,
								output_tokens: 5,
								cached_tokens: 'a/b?c=d&e#f',
								event_count: null
							},
							{
								model: 'azure',
								cost_usd: 0.03125,
								input_tokens: 2.5,
								output_tokens: 0,
								cached_tokens: 5
							}
						],
						by_user: [
							{
								user_id: null,
								cost_usd: 7,
								input_tokens: true,
								output_tokens: { a: 1 },
								cached_tokens: null
							},
							2.5
						],
						bucket: 7,
						model_options: [5, 'x']
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_model.names': 'azure\u0001azure\u0001azure\u0001',
					'by_model.cost': '1.0000\u00010.0000\u00010.0312\u0001',
					'by_user.names': 'None\u0001\u0001'
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: 0,
								cost_usd: [],
								input_tokens: 5,
								output_tokens: 2.5,
								cached_tokens: 5,
								event_count: []
							},
							{
								provider: 7,
								cost_usd: 0.03125,
								input_tokens: 5,
								output_tokens: '12',
								cached_tokens: 5,
								event_count: []
							}
						],
						by_purpose: [
							{
								purpose: false,
								cost_usd: 0.03125,
								input_tokens: true,
								cached_tokens: ['x'],
								event_count: 0
							},
							{
								purpose: [],
								input_tokens: 2.5,
								output_tokens: {},
								cached_tokens: 0,
								event_count: 5
							}
						],
						by_model: [
							{ model: 2.5, cost_usd: {}, input_tokens: null, cached_tokens: [], event_count: 1 }
						],
						bucket: 'week',
						model_options: [5, 'x']
					}
				],
				{
					'by_provider.names': '0\u00017\u0001',
					'by_model.names': '2.5\u0001',
					'by_user.names': '',
					'by_user.cost': '',
					'by_user.counts': ''
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: { a: 1 },
								cost_usd: 0.03125,
								input_tokens: 2.5,
								output_tokens: null,
								cached_tokens: [],
								event_count: 0
							},
							{
								provider: true,
								cost_usd: 0.0123,
								output_tokens: 5,
								cached_tokens: 5,
								event_count: null
							}
						],
						by_purpose: [],
						by_model: [
							{ model: 'usr_ann', cost_usd: 0.0123, input_tokens: 0, event_count: 1 },
							{
								model: 2.5,
								cost_usd: 0.0123,
								input_tokens: ['x'],
								output_tokens: '',
								cached_tokens: 7,
								event_count: true
							},
							{
								model: '12',
								cost_usd: 7,
								input_tokens: true,
								output_tokens: {},
								cached_tokens: '',
								event_count: 1
							}
						],
						by_user: [
							{
								cost_usd: 0.0123,
								input_tokens: 0,
								output_tokens: 2.5,
								cached_tokens: { a: 1 },
								event_count: true
							}
						],
						bucket: 1,
						model_options: []
					}
				],
				{
					'by_provider.cost': '0.0312\u00010.0123\u0001',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': 'usr_ann\u00012.5\u000112\u0001',
					'by_model.cost': '0.0123\u00010.0123\u00017.0000\u0001',
					'by_user.names': '\u0001',
					'by_user.cost': '0.0123\u0001'
				}
			],
			[
				[
					{
						by_provider: {},
						by_purpose: [
							{ purpose: '', cost_usd: {}, input_tokens: 0, cached_tokens: 0, event_count: 2.5 }
						],
						by_model: [],
						by_user: [
							{
								user_id: 'azure/gpt-5.4',
								cost_usd: ['x'],
								input_tokens: '',
								output_tokens: true,
								cached_tokens: null,
								event_count: true
							}
						],
						bucket: ['x'],
						provider_options: 1,
						model_options: { a: 1 }
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': '\u0001',
					'by_purpose.counts': '0\u0002\u00020\u00022.5\u0001',
					'by_model.names': '',
					'by_model.cost': '',
					'by_model.counts': '',
					'by_user.names': 'azure/gpt-5.4\u0001',
					'by_user.counts': '\u0002True\u0002None\u0002True\u0001'
				}
			],
			[
				[
					{
						by_provider: [],
						by_purpose: '12',
						by_model: false,
						by_user: [],
						bucket: 'month',
						provider_options: ['x'],
						model_options: '12'
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': '\u0001\u0001',
					'by_purpose.counts': '\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001',
					'by_user.names': '',
					'by_user.cost': '',
					'by_user.counts': ''
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: {},
								cost_usd: '<b>x</b>',
								input_tokens: true,
								output_tokens: {},
								cached_tokens: {},
								event_count: {}
							},
							{
								provider: 2.5,
								cost_usd: true,
								input_tokens: 7,
								output_tokens: 5,
								cached_tokens: true,
								event_count: 0
							}
						],
						by_purpose: [
							{
								purpose: { a: 1 },
								cost_usd: 1e-7,
								input_tokens: ['x'],
								output_tokens: 0,
								cached_tokens: 0,
								event_count: 0
							},
							{ cost_usd: 0.0123, input_tokens: null, cached_tokens: 5, event_count: { a: 1 } },
							{
								purpose: 'azure/gpt-5.4',
								cost_usd: 1e-7,
								input_tokens: 5,
								output_tokens: [],
								cached_tokens: '12',
								event_count: '\u00e9t\u00e9\ud83d\ude00\u00e9t\u00e9<b>x</b>'
							}
						],
						by_model: [
							{
								model: 2.5,
								cost_usd: 0,
								input_tokens: 'a/b?c=d&e#f',
								output_tokens: 0,
								cached_tokens: 0,
								event_count: 1
							},
							false
						],
						by_user: [
							{
								user_id: 0,
								cost_usd: [],
								output_tokens: 0,
								cached_tokens: '\u0422\u0435\u0441\u0442',
								event_count: 0
							}
						],
						bucket: 2.5,
						model_options: ''
					}
				],
				{
					'by_purpose.cost': '0.0000\u00010.0123\u00010.0000\u0001',
					'by_model.names': '2.5\u0001\u0001',
					'by_model.counts': 'a/b?c=d&e#f\u00020\u00020\u00021\u0001\u0002\u0002\u0002\u0001',
					'by_user.names': '0\u0001',
					'by_user.counts': '\u00020\u0002\u0422\u0435\u0441\u0442\u00020\u0001'
				}
			],
			[
				[
					{
						by_purpose: [
							{
								purpose: 'conversion',
								cost_usd: 0.0,
								input_tokens: 0,
								cached_tokens: false,
								event_count: 5
							},
							{
								purpose: 'conversion',
								cost_usd: '',
								input_tokens: null,
								output_tokens: true,
								cached_tokens: 5,
								event_count: true
							}
						],
						by_model: [
							{
								model: 'azure/gpt-5.4',
								cost_usd: 0.03125,
								input_tokens: 0,
								output_tokens: 5,
								cached_tokens: 0
							},
							{ model: 1, cost_usd: '', input_tokens: 2.5, cached_tokens: 0, event_count: '12' },
							{ model: 'usr_ann', output_tokens: ['x'], cached_tokens: 2.5, event_count: null }
						],
						by_user: [],
						bucket: 'hour',
						provider_options: 7,
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': 'conversion\u0001conversion\u0001',
					'by_purpose.counts':
						'0\u0002\u0002False\u00025\u0001None\u0002True\u00025\u0002True\u0001',
					'by_model.names': 'azure/gpt-5.4\u00011\u0001usr_ann\u0001',
					'by_user.names': '',
					'by_user.cost': '',
					'by_user.counts': ''
				}
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [
							{
								cost_usd: 2.5,
								input_tokens: 7,
								output_tokens: 5,
								cached_tokens: 2.5,
								event_count: 1
							}
						],
						by_model: [
							{ model: 'conversion', cost_usd: 1e-7, cached_tokens: 7, event_count: true },
							{
								model: null,
								cost_usd: 2.5,
								input_tokens: true,
								output_tokens: 0,
								cached_tokens: 5,
								event_count: {}
							},
							{ model: ['x'], input_tokens: 0, output_tokens: 1, event_count: false }
						],
						by_user: [
							{
								user_id: '',
								input_tokens: '',
								output_tokens: 1,
								cached_tokens: '',
								event_count: "\u00e9t\u00e9it's\ud83d\ude00x'y(z)*!"
							},
							{
								user_id: null,
								cost_usd: 0.03125,
								input_tokens: '',
								cached_tokens: true,
								event_count: 2.5
							}
						],
						bucket: '12',
						provider_options: ['azure', 'glm'],
						model_options: 1
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': '\u0001',
					'by_purpose.cost': '2.5000\u0001',
					'by_purpose.counts': '7\u00025\u00022.5\u00021\u0001',
					'by_user.names': '\u0001None\u0001',
					'by_user.counts':
						"\u00021\u0002\u0002\u00e9t\u00e9it's\ud83d\ude00x'y(z)*!\u0001\u0002\u0002True\u00022.5\u0001"
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: 'azure/gpt-5.4',
								input_tokens: 5,
								output_tokens: 7,
								cached_tokens: 0,
								event_count: 0
							}
						],
						by_user: '',
						bucket: [],
						provider_options: {},
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					}
				],
				{
					'by_provider.names': 'azure/gpt-5.4\u0001',
					'by_provider.counts': '5\u00027\u00020\u00020\u0001',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': '',
					'by_model.cost': '',
					'by_model.counts': '',
					'by_user.names': '',
					'by_user.cost': '',
					'by_user.counts': ''
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = given[0];
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('chooses usage’s bucket and metric, and lists the providers and models, as the panel did', () => {
		const read: Record<string, (made: any) => unknown> = {
			bucket: (m) => ai.BUCKETS.filter((b) => m.bucket === b).join(''),
			metric: (m) => ['cost', 'tokens'].filter((x) => m.metric === x).join(''),
			providers: (m) => m.providers.map((p: string) => `${p}\x01`).join(''),
			models: (m) => m.models.map((p: string) => `${p}\x01`).join('')
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{
						by_provider: [
							{
								provider: false,
								cost_usd: 1e-7,
								input_tokens: '',
								output_tokens: 0,
								cached_tokens: '\u0422\u0435\u0441\u0442a & b',
								event_count: 5
							}
						],
						by_purpose: [
							null,
							{
								purpose: 1,
								cost_usd: {},
								input_tokens: true,
								output_tokens: 5,
								cached_tokens: 0,
								event_count: {}
							},
							null
						],
						by_model: [],
						by_user: 7,
						bucket: 2.5,
						provider_options: '12',
						model_options: {}
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{ bucket: '', metric: 'cost', providers: '1\u00012\u0001', models: '' }
			],
			[
				[
					{
						by_provider: [
							{
								cost_usd: 0.0,
								input_tokens: 0,
								output_tokens: 7,
								cached_tokens: 0,
								event_count: {}
							},
							{ provider: 7, cost_usd: true, input_tokens: 7, output_tokens: 0, cached_tokens: 5 },
							{ provider: 1, cost_usd: 0.03125, input_tokens: 5, output_tokens: 1, event_count: 7 }
						],
						by_model: [
							{
								model: {},
								cost_usd: '94<b>x</b>',
								input_tokens: '\u0422\u0435\u0441\u0442<b>x</b>',
								event_count: 5
							},
							{
								model: true,
								input_tokens: { a: 1 },
								output_tokens: null,
								cached_tokens: ['x'],
								event_count: 7
							},
							{
								model: 'azure/gpt-5.4',
								cost_usd: '12',
								output_tokens: 2.5,
								cached_tokens: false,
								event_count: ''
							}
						],
						by_user: [
							{ input_tokens: 5, output_tokens: 0, cached_tokens: { a: 1 }, event_count: 7 },
							{
								user_id: 'azure/gpt-5.4',
								cost_usd: 0.0,
								input_tokens: 7,
								output_tokens: 2.5,
								cached_tokens: 5
							},
							{ input_tokens: 0, output_tokens: 5, cached_tokens: 5, event_count: 5 }
						],
						bucket: 'day',
						provider_options: ['x'],
						model_options: true
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: '' }
				],
				{ bucket: 'day', metric: 'cost', providers: 'x\u0001' }
			],
			[
				[
					{
						by_provider: [{ provider: '12', cached_tokens: 0, event_count: ['x'] }],
						by_purpose: [
							{
								purpose: 'conversion',
								cost_usd: 0,
								input_tokens: 0,
								output_tokens: 0,
								event_count: 'a & b<b>x</b>'
							}
						],
						by_model: [
							{
								model: true,
								cost_usd: 0.03125,
								input_tokens: '12',
								output_tokens: {},
								cached_tokens: 0,
								event_count: false
							},
							{ model: 7, cost_usd: 0.03125, input_tokens: 5, output_tokens: {}, cached_tokens: 5 }
						],
						by_user: [],
						bucket: '12',
						provider_options: '12',
						model_options: [5, 'x']
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'x' }
				],
				{ bucket: '', metric: '', providers: '1\u00012\u0001', models: '5\u0001x\u0001' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: { a: 1 },
								cost_usd: null,
								input_tokens: 5,
								output_tokens: 5,
								cached_tokens: ['x']
							},
							{
								provider: 2.5,
								input_tokens: false,
								output_tokens: 5,
								cached_tokens: true,
								event_count: 5
							}
						],
						by_purpose: ['x'],
						by_model: [
							{
								model: 'azure',
								input_tokens: 5,
								output_tokens: 2.5,
								cached_tokens: 5,
								event_count: null
							},
							{ model: 'azure', cost_usd: {}, input_tokens: 0, cached_tokens: 5 }
						],
						by_user: [
							{
								user_id: ' sp ',
								cost_usd: 0.03125,
								input_tokens: ['x'],
								output_tokens: 5,
								cached_tokens: true
							},
							{
								user_id: true,
								cost_usd: '',
								input_tokens: '\ud83d\ude00',
								output_tokens: '39\ud83d\ude0056',
								cached_tokens: 5,
								event_count: { a: 1 }
							},
							{
								user_id: 1,
								cost_usd: { a: 1 },
								input_tokens: 1,
								output_tokens: 0,
								cached_tokens: [],
								event_count: false
							}
						],
						bucket: '',
						model_options: 7
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{ bucket: '', metric: 'cost', providers: '' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: 'conversion',
								cost_usd: 0.0123,
								input_tokens: '',
								output_tokens: true,
								cached_tokens: true,
								event_count: 2.5
							},
							{
								provider: 'azure/gpt-5.4',
								cost_usd: true,
								output_tokens: '',
								event_count: { a: 1 }
							},
							{
								provider: 'conversion',
								cost_usd: true,
								input_tokens: null,
								output_tokens: 5,
								event_count: 0
							}
						],
						by_purpose: [],
						by_model: true,
						by_user: 'word',
						bucket: 'week',
						provider_options: 7,
						model_options: [5, 'x']
					},
					{ bucket: 'hour', provider: '', model: '', range_start: '', range_end: '', metric: 'x' }
				],
				{ bucket: 'hour', metric: '', models: '5\u0001x\u0001' }
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [],
						by_model: true,
						by_user: ['x'],
						bucket: '',
						provider_options: true,
						model_options: 0
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{ bucket: '', metric: 'cost' }
			],
			[
				[
					{
						by_user: [
							{
								user_id: {},
								cost_usd: '12',
								input_tokens: 1,
								cached_tokens: '12',
								event_count: null
							},
							{
								user_id: null,
								input_tokens: '',
								output_tokens: 7,
								cached_tokens: [],
								event_count: []
							}
						],
						bucket: '12',
						provider_options: ['pool'],
						model_options: [5, 'x']
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{ bucket: '', metric: 'cost', providers: 'pool\u0001', models: '5\u0001x\u0001' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: "36it'sa/b?c=d&e#f",
								cost_usd: 0.03125,
								output_tokens: '12',
								cached_tokens: 7,
								event_count: 0
							},
							{
								provider: false,
								cost_usd: 1,
								input_tokens: 0,
								output_tokens: { a: 1 },
								cached_tokens: 1
							},
							{
								provider: 'azure/gpt-5.4',
								cost_usd: true,
								output_tokens: [],
								cached_tokens: '12',
								event_count: '12'
							}
						],
						by_purpose: [
							{
								purpose: { a: 1 },
								cost_usd: 2.5,
								input_tokens: 5,
								output_tokens: 5,
								cached_tokens: '12',
								event_count: { a: 1 }
							},
							{ cost_usd: 1e-7, output_tokens: '', cached_tokens: { a: 1 } },
							{
								purpose: 'azure',
								cost_usd: { a: 1 },
								output_tokens: 0,
								cached_tokens: { a: 1 },
								event_count: 1
							}
						],
						by_model: [
							{
								model: 'usr_ann',
								cost_usd: { a: 1 },
								input_tokens: { a: 1 },
								output_tokens: 0,
								cached_tokens: 5,
								event_count: 2.5
							},
							{ model: 7, input_tokens: [], cached_tokens: false, event_count: null },
							{
								cost_usd: 7,
								input_tokens: 0,
								output_tokens: null,
								cached_tokens: '\ud83d\ude00\ud83d\ude00a/b?c=d&e#f',
								event_count: []
							}
						],
						by_user: [
							{
								user_id: false,
								cost_usd: 0,
								input_tokens: 0,
								output_tokens: 2.5,
								cached_tokens: 5,
								event_count: ''
							},
							{ cost_usd: 0.0, input_tokens: 7, output_tokens: 0, event_count: { a: 1 } }
						],
						bucket: true,
						provider_options: 7,
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					},
					{ bucket: 'week', provider: '', model: '', range_start: '', range_end: '', metric: 'x' }
				],
				{ bucket: 'week', metric: '', models: 'glm/4\u0001@fast\u0001azure/gpt-5.4\u0001' }
			],
			[
				[
					{
						by_provider: 1,
						by_purpose: 7,
						by_model: [
							'12',
							{ cost_usd: {}, input_tokens: {}, cached_tokens: 0 },
							{
								model: 'azure/gpt-5.4',
								cost_usd: true,
								input_tokens: 0,
								output_tokens: 5,
								event_count: 1
							}
						],
						by_user: 7,
						bucket: false,
						provider_options: 1,
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: 'tokens' }
				],
				{ bucket: '', metric: 'tokens', models: 'glm/4\u0001@fast\u0001azure/gpt-5.4\u0001' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: 'conversion',
								cost_usd: 0.03125,
								input_tokens: 0,
								output_tokens: 0,
								cached_tokens: {},
								event_count: 1
							},
							{ provider: 'azure/gpt-5.4', cost_usd: 7, event_count: '' },
							{
								provider: 'usr_ann',
								cost_usd: {},
								output_tokens: ['x'],
								cached_tokens: '33',
								event_count: true
							}
						],
						by_purpose: [
							{
								purpose: [],
								cost_usd: ['x'],
								input_tokens: 1,
								output_tokens: 0,
								cached_tokens: {},
								event_count: 5
							},
							{
								cost_usd: 1,
								input_tokens: {},
								output_tokens: 0,
								cached_tokens: true,
								event_count: 5
							}
						],
						by_model: [
							{
								model: false,
								cost_usd: 0.0123,
								input_tokens: 5,
								output_tokens: 7,
								cached_tokens: true,
								event_count: 2.5
							}
						]
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: 'x' }
				],
				{ bucket: 'day', metric: '', providers: '', models: '' }
			],
			[
				[
					{
						by_provider: 2.5,
						by_purpose: [
							{
								purpose: 2.5,
								cost_usd: '12',
								input_tokens: {},
								output_tokens: { a: 1 },
								cached_tokens: '',
								event_count: true
							}
						],
						by_model: '12',
						by_user: [{ user_id: 2.5, input_tokens: [], output_tokens: 5, cached_tokens: [] }],
						bucket: { a: 1 },
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					},
					{
						bucket: 'hour',
						provider: '',
						model: '',
						range_start: '',
						range_end: '',
						metric: 'tokens'
					}
				],
				{
					bucket: 'hour',
					metric: 'tokens',
					providers: '',
					models: 'glm/4\u0001@fast\u0001azure/gpt-5.4\u0001'
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: '12',
								cost_usd: '12',
								input_tokens: {},
								output_tokens: { a: 1 },
								cached_tokens: '',
								event_count: {}
							}
						],
						by_purpose: [
							[],
							{
								purpose: 0,
								cost_usd: 0.0,
								input_tokens: 0,
								output_tokens: {},
								cached_tokens: 7,
								event_count: 0
							},
							{
								purpose: 'usr_ann',
								cost_usd: true,
								input_tokens: 7,
								output_tokens: '',
								cached_tokens: [],
								event_count: '12'
							}
						],
						by_user: [
							{
								cost_usd: { a: 1 },
								input_tokens: 5,
								output_tokens: 5,
								cached_tokens: [],
								event_count: null
							}
						],
						bucket: [],
						provider_options: { a: 1 },
						model_options: false
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'tokens' }
				],
				{ bucket: '', metric: 'tokens', providers: 'a\u0001' }
			],
			[
				[
					{
						by_provider: '12',
						by_purpose: [
							{ cost_usd: '', input_tokens: 0, output_tokens: false, cached_tokens: true },
							{
								purpose: 0,
								input_tokens: 7,
								output_tokens: false,
								cached_tokens: [],
								event_count: 0
							}
						],
						by_model: ['x'],
						by_user: [
							{
								user_id: '',
								cost_usd: false,
								input_tokens: '',
								output_tokens: 0,
								cached_tokens: {},
								event_count: { a: 1 }
							},
							{
								cost_usd: 0,
								input_tokens: '<b>x</b>',
								output_tokens: 0,
								cached_tokens: true,
								event_count: 0
							}
						],
						bucket: [],
						provider_options: 7,
						model_options: { a: 1 }
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: '' }
				],
				{ bucket: '', metric: 'cost', models: 'a\u0001' }
			],
			[
				[
					{
						by_provider: 0,
						by_purpose: [
							{
								purpose: 'usr_ann',
								cost_usd: 1e-7,
								input_tokens: { a: 1 },
								cached_tokens: 0,
								event_count: '12'
							},
							{ purpose: 1, cost_usd: 7, input_tokens: 1, event_count: 0 }
						],
						by_model: [],
						by_user: [
							{
								user_id: 'a & b',
								cost_usd: { a: 1 },
								input_tokens: 0,
								output_tokens: null,
								cached_tokens: 0,
								event_count: null
							}
						],
						provider_options: true,
						model_options: ['x']
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'x' }
				],
				{ bucket: '', metric: '', models: 'x\u0001' }
			],
			[
				[
					{
						by_provider: [
							{ provider: 0, cost_usd: 0.0123, output_tokens: [] },
							{
								provider: 'conversion',
								cost_usd: ' sp ',
								input_tokens: '',
								output_tokens: '12',
								cached_tokens: '',
								event_count: 0
							}
						],
						by_purpose: null,
						by_model: [
							{
								model: 'usr_ann',
								cost_usd: {},
								input_tokens: 2.5,
								output_tokens: 1,
								cached_tokens: 0,
								event_count: 7
							},
							{
								cost_usd: 0.0,
								input_tokens: 0,
								output_tokens: false,
								cached_tokens: 2.5,
								event_count: '12'
							},
							{ model: false, input_tokens: 0, output_tokens: '', event_count: 0 }
						],
						by_user: 0,
						bucket: 'day'
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{ bucket: '', metric: 'cost', providers: '', models: '' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: 2.5,
								cost_usd: {},
								input_tokens: '12',
								output_tokens: {},
								cached_tokens: 5,
								event_count: ['x']
							},
							{ input_tokens: 0, output_tokens: ['x'], cached_tokens: false, event_count: null },
							{
								provider: true,
								input_tokens: 1,
								output_tokens: '',
								cached_tokens: 0,
								event_count: 7
							}
						],
						by_purpose: [
							{
								purpose: 'conversion',
								cost_usd: '\u0422\u0435\u0441\u0442a & b',
								input_tokens: 1,
								output_tokens: true,
								cached_tokens: 7,
								event_count: 2.5
							},
							{ purpose: [], input_tokens: false, cached_tokens: 1 }
						],
						by_model: [
							{
								model: 'conversion',
								cost_usd: 7,
								input_tokens: false,
								output_tokens: [],
								cached_tokens: 5,
								event_count: {}
							},
							{
								model: 'conversion',
								cost_usd: 0.03125,
								input_tokens: { a: 1 },
								output_tokens: '',
								cached_tokens: 5,
								event_count: ''
							}
						],
						by_user: [
							{
								cost_usd: '',
								input_tokens: true,
								output_tokens: 5,
								cached_tokens: null,
								event_count: null
							},
							{
								user_id: {},
								input_tokens: '12',
								output_tokens: ['x'],
								cached_tokens: '12',
								event_count: 2.5
							}
						],
						bucket: 'week',
						provider_options: ['azure', 'glm'],
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: '' }
				],
				{
					bucket: '',
					metric: 'cost',
					providers: 'azure\u0001glm\u0001',
					models: 'glm/4\u0001@fast\u0001azure/gpt-5.4\u0001'
				}
			],
			[
				[
					{
						by_purpose: [
							{
								purpose: true,
								cost_usd: '',
								input_tokens: 7,
								output_tokens: { a: 1 },
								cached_tokens: true,
								event_count: { a: 1 }
							},
							{
								purpose: 'azure/gpt-5.4',
								cost_usd: null,
								input_tokens: 5,
								output_tokens: true,
								cached_tokens: 7,
								event_count: 2.5
							}
						],
						by_model: [
							{
								model: 'azure/gpt-5.4',
								cost_usd: 0.0123,
								input_tokens: 0,
								output_tokens: 0,
								cached_tokens: { a: 1 },
								event_count: {}
							},
							{ model: 0, cost_usd: null, input_tokens: 0, cached_tokens: 2.5, event_count: 5 }
						],
						bucket: 2.5,
						provider_options: 1,
						model_options: ['x']
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'tokens' }
				],
				{ bucket: '', metric: 'tokens', models: 'x\u0001' }
			],
			[
				[
					{
						by_provider: [{ input_tokens: 5, output_tokens: {}, cached_tokens: { a: 1 } }],
						by_purpose: [
							{
								purpose: '12',
								cost_usd: 7,
								input_tokens: "it's\ud83d\ude00\u0422\u0435\u0441\u0442",
								output_tokens: false,
								cached_tokens: null
							}
						],
						by_model: [
							{
								model: 'azure/gpt-5.4',
								cost_usd: 1e-7,
								input_tokens: '12',
								output_tokens: 2.5,
								cached_tokens: 5,
								event_count: 5
							},
							{
								model: [],
								cost_usd: 1,
								input_tokens: 2.5,
								output_tokens: [],
								cached_tokens: '12',
								event_count: 0
							}
						],
						by_user: [
							{
								user_id: 'conversion',
								cost_usd: 0.0123,
								input_tokens: { a: 1 },
								output_tokens: 0,
								cached_tokens: 5,
								event_count: false
							},
							{
								user_id: false,
								cost_usd: 0.03125,
								input_tokens: 2.5,
								output_tokens: 1,
								cached_tokens: 0,
								event_count: 2.5
							},
							{
								user_id: "it'sword22",
								cost_usd: '12',
								input_tokens: 0,
								output_tokens: null,
								event_count: { a: 1 }
							}
						],
						bucket: 1,
						provider_options: ['azure', 'glm']
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{ bucket: '', metric: 'cost', providers: 'azure\u0001glm\u0001', models: '' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: 7,
								cost_usd: 0.03125,
								output_tokens: ['x'],
								cached_tokens: ['x'],
								event_count: { a: 1 }
							},
							{
								provider: 'usr_ann',
								cost_usd: [],
								input_tokens: null,
								output_tokens: '',
								cached_tokens: 0
							},
							{
								provider: 0,
								cost_usd: 0.0123,
								input_tokens: 0,
								output_tokens: [],
								cached_tokens: ['x'],
								event_count: 2.5
							}
						],
						by_purpose: [
							{ cost_usd: [], input_tokens: true, cached_tokens: true, event_count: 0 },
							2.5,
							{
								purpose: 7,
								cost_usd: 0.0123,
								input_tokens: 0,
								output_tokens: { a: 1 },
								cached_tokens: false
							}
						],
						by_model: [
							{
								model: '12',
								cost_usd: 7,
								input_tokens: 1,
								output_tokens: 0,
								cached_tokens: 0,
								event_count: 0
							}
						],
						by_user: [
							{
								user_id: 'azure',
								cost_usd: '\u00e9t\u00e9',
								input_tokens: '',
								output_tokens: 5,
								cached_tokens: 0,
								event_count: []
							}
						],
						bucket: 'hour',
						provider_options: { a: 1 },
						model_options: false
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: 'tokens' }
				],
				{ bucket: 'hour', metric: 'tokens', providers: 'a\u0001' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: 'usr_ann',
								input_tokens: 1,
								output_tokens: { a: 1 },
								cached_tokens: 2.5,
								event_count: true
							}
						],
						by_purpose: [
							{
								purpose: 'usr_ann',
								cost_usd: 1e-7,
								output_tokens: 1,
								cached_tokens: true,
								event_count: 0
							},
							{
								purpose: 'conversion',
								input_tokens: 0,
								output_tokens: 7,
								cached_tokens: 2.5,
								event_count: 5
							}
						],
						by_model: null,
						bucket: 'day',
						provider_options: null,
						model_options: [5, 'x']
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: '' }
				],
				{ bucket: 'day', metric: 'cost', models: '5\u0001x\u0001' }
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.usageChoicesOf(given[0], given[1]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('draws an AI call\u2019s row as _ai_interactions_panel.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			id: (m) => m.id,
			time: (m) => m.time,
			model: (m) => m.model,
			purpose: (m) => m.purpose,
			level: (m) => m.level,
			tokens: (m) => m.tokens,
			duration: (m) => m.duration,
			cost: (m) => m.cost,
			ok: (m) => m.ok
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{
						input_tokens: 2.5,
						output_tokens: 0.5,
						cached_tokens: 0,
						cost_source: 'unpriced',
						cost_usd: 0.5
					}
				],
				{
					id: '',
					model: '',
					purpose: '',
					level: false,
					tokens: '3.0',
					duration: '',
					cost: null,
					ok: false
				}
			],
			[
				[{ input_tokens: '12', output_tokens: '3', cached_tokens: '', cost_source: 'unpriced' }],
				{
					id: '',
					model: '',
					purpose: '',
					level: false,
					tokens: '123',
					duration: '',
					cost: null,
					ok: false
				}
			],
			[
				[{ cost_source: 'gateway', cost_usd: 0.03125 }],
				{ id: '', model: '', purpose: '', level: false, duration: '', cost: '0.0312', ok: false }
			],
			[
				[{ cost_usd: -0.0 }],
				{ id: '', model: '', purpose: '', level: false, duration: '', cost: '-0.0000', ok: false }
			],
			[
				[{ cost_usd: 1e21 }],
				{
					id: '',
					model: '',
					purpose: '',
					level: false,
					duration: '',
					cost: '1000000000000000000000.0000',
					ok: false
				}
			],
			[
				[{ cost_usd: true }],
				{ id: '', model: '', purpose: '', level: false, duration: '', cost: '1.0000', ok: false }
			],
			[
				[
					{
						id: 0,
						created_at:
							'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
						purpose: "it's\u00e9t\u00e9word",
						model_role: null,
						model_served: '12',
						request_id: [],
						finish_reason: '\ud83d\ude00\u0422\u0435\u0441\u0442',
						turn_id: 1,
						doc_id: [],
						user_id: true,
						input_tokens: {},
						output_tokens: 7,
						cached_tokens: 12345,
						duration_ms: 0,
						cost_source: '\u0422\u0435\u0441\u0442',
						cost_usd: '65',
						currency: 'USD'
					}
				],
				{
					id: '0',
					time: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					model: '',
					purpose: "it's\u00e9t\u00e9word",
					level: false,
					duration: '0',
					ok: false
				}
			],
			[
				[
					{
						id: 1,
						created_at: '2026-12-14T10:20:30',
						provider: 1,
						model: 7,
						purpose: null,
						model_role: "93\ud83d\ude00it's",
						model_served: 2.5,
						finish_reason: {},
						user_id: 2.5,
						level: 7,
						input_tokens: '12',
						output_tokens: '12',
						cached_tokens: '12',
						duration_ms: 0,
						cost_source: 2.5,
						cost_usd: 1e21,
						currency: 'EUR',
						status: null
					}
				],
				{
					id: '1',
					time: '10:20:30',
					model: '7',
					purpose: 'None',
					level: true,
					tokens: '121212',
					duration: '0',
					cost: '1000000000000000000000.0000',
					ok: false
				}
			],
			[
				[
					{
						id: { a: 1 },
						created_at: '2026-12-14T10:20:30',
						provider: null,
						model: false,
						purpose: 0,
						model_role: 7,
						model_served: '<b>x</b>34',
						request_id: true,
						finish_reason: null,
						turn_id: null,
						doc_id: 1,
						user_id: true,
						level: 2.5,
						input_tokens: 2.5,
						output_tokens: 2.5,
						cached_tokens: 12345,
						duration_ms: ['x'],
						cost_source: false,
						cost_usd: 0.0,
						currency: [],
						status: 'ok'
					}
				],
				{
					time: '10:20:30',
					model: 'False',
					purpose: '0',
					level: true,
					tokens: '12350.0',
					cost: '0.0000',
					ok: true
				}
			],
			[
				[
					{
						id: 12345,
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: "\u00e9t\u00e9x'y(z)*!",
						model: null,
						model_role: 'word',
						model_served: null,
						request_id: true,
						finish_reason: 7,
						turn_id: "x'y(z)*!",
						doc_id: 2.5,
						user_id: false,
						level: ' sp \u0422\u0435\u0441\u0442',
						input_tokens: 2.5,
						output_tokens: 2.5,
						cached_tokens: 2.5,
						duration_ms: ['x'],
						currency: 7,
						status: false
					}
				],
				{
					id: '12345',
					time: '10:20:30',
					model: 'None',
					purpose: '',
					level: true,
					tokens: '7.5',
					ok: false
				}
			],
			[
				[
					{
						id: 12345,
						created_at: 1,
						provider: { a: 1 },
						purpose: [],
						model_served: '',
						finish_reason: null,
						turn_id: true,
						doc_id: "it'sit'sa & b",
						user_id: '\u0422\u0435\u0441\u0442',
						input_tokens: 0.5,
						output_tokens: 1.5,
						cached_tokens: 1.5,
						duration_ms: '12',
						cost_source: 1,
						cost_usd: false,
						currency: 'EUR',
						status: '12'
					}
				],
				{
					id: '12345',
					model: '',
					level: false,
					tokens: '3.5',
					duration: '12',
					cost: '0.0000',
					ok: false
				}
			],
			[
				[
					{
						id: 2.5,
						model: ' sp \ud83d\ude00a & b',
						purpose: { a: 1 },
						model_served: '',
						finish_reason: true,
						turn_id: '\ud83d\ude00a/b?c=d&e#f',
						doc_id: '12',
						user_id: ['x'],
						level: false,
						input_tokens: '',
						output_tokens: '12',
						cached_tokens: '3',
						duration_ms: 1200,
						cost_usd: false,
						currency: 'USD',
						status: true
					}
				],
				{
					id: '2.5',
					model: ' sp \ud83d\ude00a & b',
					level: false,
					tokens: '123',
					duration: '1200',
					cost: '0.0000',
					ok: false
				}
			],
			[
				[
					{
						created_at: [],
						provider: " sp it's",
						model: [],
						purpose: null,
						model_role: ' sp a/b?c=d&e#f',
						model_served: [],
						request_id: "\ud83d\ude00\ud83d\ude00x'y(z)*!",
						finish_reason: '\u0422\u0435\u0441\u0442',
						turn_id: 0,
						user_id: '',
						level: {},
						input_tokens: false,
						output_tokens: "\ud83d\ude00x'y(z)*!",
						cached_tokens: null,
						duration_ms: true,
						cost_usd: true,
						currency: 1,
						status: { a: 1 }
					}
				],
				{ id: '', purpose: 'None', level: false, duration: 'True', cost: '1.0000', ok: false }
			],
			[
				[
					{
						id: ['x'],
						provider: '12',
						model: {},
						purpose: false,
						model_role: null,
						model_served: [],
						request_id: '',
						finish_reason: 2.5,
						level: 0,
						input_tokens: 2.5,
						output_tokens: 1.5,
						duration_ms: false,
						cost_source: { a: 1 },
						cost_usd: 0.03125
					}
				],
				{ purpose: 'False', level: false, duration: 'False', cost: '0.0312', ok: false }
			],
			[
				[
					{
						id: '\ud83d\ude00\u0422\u0435\u0441\u0442',
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: false,
						purpose: '\u00e9t\u00e9\u00e9t\u00e9',
						model_role: { a: 1 },
						model_served: null,
						request_id: 'a/b?c=d&e#f',
						finish_reason: true,
						turn_id: false,
						user_id: 0,
						level: '',
						input_tokens: 1.5,
						output_tokens: 3,
						cached_tokens: 0.5,
						duration_ms: ['x'],
						cost_source: ['x'],
						currency: { a: 1 },
						status: 'error'
					}
				],
				{
					id: '\ud83d\ude00\u0422\u0435\u0441\u0442',
					time: '10:20:30',
					model: '',
					purpose: '\u00e9t\u00e9\u00e9t\u00e9',
					level: false,
					tokens: '5.0',
					ok: false
				}
			],
			[
				[
					{
						provider: '\u00e9t\u00e9 sp ',
						model: null,
						purpose: ['x'],
						model_role: [],
						model_served: { a: 1 },
						request_id: 0,
						finish_reason: 'a/b?c=d&e#f',
						turn_id: '',
						doc_id: 1,
						level: '12',
						input_tokens: '3',
						output_tokens: '3',
						cached_tokens: '3',
						duration_ms: '12',
						cost_source: 0,
						cost_usd: 1e21,
						currency: { a: 1 },
						status: '12'
					}
				],
				{
					id: '',
					model: 'None',
					level: true,
					tokens: '333',
					duration: '12',
					cost: '1000000000000000000000.0000',
					ok: false
				}
			],
			[
				[
					{
						id: '12',
						created_at: 'short',
						provider: 0,
						model: 'a & b<b>x</b>',
						purpose: true,
						model_role: '',
						model_served: 7,
						request_id: true,
						finish_reason: 'a & b\u0422\u0435\u0441\u0442',
						turn_id: 7,
						user_id: '',
						level: true,
						input_tokens: 2.5,
						output_tokens: 3,
						cached_tokens: 3,
						duration_ms: 2.5,
						cost_source: true,
						cost_usd: {},
						currency: '13a/b?c=d&e#f'
					}
				],
				{
					id: '12',
					time: '',
					model: 'a & b<b>x</b>',
					purpose: 'True',
					level: true,
					tokens: '8.5',
					duration: '2.5',
					ok: false
				}
			],
			[
				[
					{
						id: [],
						created_at: '2026-12-14T10:20:30',
						provider: '\u0422\u0435\u0441\u0442worda & b',
						model: { a: 1 },
						purpose: '\u0422\u0435\u0441\u0442a & b',
						model_served: '\u0422\u0435\u0441\u0442',
						request_id: 0,
						finish_reason: 'a/b?c=d&e#f',
						turn_id: 0,
						doc_id: 0,
						user_id: {},
						level: {},
						input_tokens: 0,
						output_tokens: 7,
						cached_tokens: 12345,
						duration_ms: 0,
						cost_usd: '',
						currency: '45'
					}
				],
				{
					time: '10:20:30',
					purpose: '\u0422\u0435\u0441\u0442a & b',
					level: false,
					tokens: '12352',
					duration: '0',
					ok: false
				}
			],
			[
				[
					{
						id: null,
						created_at: 0,
						provider: 1,
						model: 'a/b?c=d&e#f',
						purpose: 2.5,
						model_role: 2.5,
						request_id: 7,
						finish_reason: '',
						turn_id: 0,
						doc_id: 'word\u0422\u0435\u0441\u0442a & b',
						user_id: 7,
						level: true,
						input_tokens: '\u00e9t\u00e9\u00e9t\u00e9',
						output_tokens: 2.5,
						cost_source: '',
						cost_usd: 0.0,
						currency: '',
						status: 1
					}
				],
				{
					id: 'None',
					model: 'a/b?c=d&e#f',
					purpose: '2.5',
					level: true,
					duration: '',
					cost: '0.0000',
					ok: false
				}
			],
			[
				[
					{
						id: null,
						created_at: 'short',
						provider: true,
						model: " sp x'y(z)*!",
						model_role: 2.5,
						model_served: '\ud83d\ude00\ud83d\ude00\u0422\u0435\u0441\u0442a/b?c=d&e#f',
						request_id: [],
						finish_reason: '',
						turn_id: 'word',
						doc_id: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
						level: true,
						input_tokens: '',
						output_tokens: '',
						cached_tokens: '12',
						duration_ms: 0,
						cost_source: 1,
						cost_usd: 0.03125,
						status: ['x']
					}
				],
				{
					id: 'None',
					time: '',
					model: " sp x'y(z)*!",
					purpose: '',
					level: true,
					tokens: '12',
					duration: '0',
					cost: '0.0312',
					ok: false
				}
			],
			[
				[
					{
						id: null,
						created_at: false,
						provider: true,
						model: 1,
						purpose: '',
						model_role: false,
						model_served: [],
						request_id: ['x'],
						finish_reason: '12',
						turn_id: 1,
						doc_id: null,
						user_id: 0,
						level: true,
						input_tokens: 2.5,
						output_tokens: 3,
						cached_tokens: 1.5,
						cost_source: '',
						cost_usd: 0.0078125,
						currency: null,
						status: 'ok'
					}
				],
				{
					id: 'None',
					model: '1',
					purpose: '',
					level: true,
					tokens: '7.0',
					duration: '',
					cost: '0.0078',
					ok: true
				}
			],
			[
				[
					{
						id: 2.5,
						created_at: 7,
						provider: 7,
						purpose: '<b>x</b>',
						model_role: 'worda/b?c=d&e#f',
						model_served: false,
						request_id: ['x'],
						finish_reason: { a: 1 },
						turn_id: true,
						doc_id: { a: 1 },
						user_id: '12',
						input_tokens: 3,
						duration_ms: ['x'],
						cost_source: true,
						cost_usd: 1e-7,
						currency: false
					}
				],
				{ id: '2.5', model: '', purpose: '<b>x</b>', level: false, cost: '0.0000', ok: false }
			],
			[
				[
					{
						created_at: true,
						provider: 7,
						purpose: 0,
						model_role: { a: 1 },
						model_served: 1,
						finish_reason: 1,
						turn_id: ['x'],
						doc_id: null,
						user_id: true,
						input_tokens: '12',
						output_tokens: '12',
						cached_tokens: '',
						duration_ms: false,
						cost_source: [],
						cost_usd: "x'y(z)*!",
						currency: 1
					}
				],
				{
					id: '',
					model: '',
					purpose: '0',
					level: false,
					tokens: '1212',
					duration: 'False',
					ok: false
				}
			],
			[
				[
					{
						id: 12345,
						created_at: {},
						purpose: ['x'],
						model_role: false,
						model_served: 'a & bword',
						finish_reason: {},
						doc_id: false,
						level: '12',
						input_tokens: 1.5,
						output_tokens: 0.5,
						cached_tokens: 2.5,
						duration_ms: ['x'],
						cost_source: 7,
						cost_usd: 0.0078125,
						currency: '',
						status: ['x']
					}
				],
				{ id: '12345', model: '', level: true, tokens: '4.5', cost: '0.0078', ok: false }
			],
			[
				[
					{
						id: 1,
						created_at: '12',
						provider: true,
						model: 7,
						purpose: { a: 1 },
						model_role: [],
						model_served: 7,
						finish_reason: 0,
						turn_id: 2.5,
						user_id: "it'sa/b?c=d&e#f",
						level: true,
						input_tokens: '3',
						output_tokens: '',
						cached_tokens: '12',
						duration_ms: 1,
						cost_source: ['x'],
						cost_usd: '',
						currency: ['x'],
						status: true
					}
				],
				{ id: '1', time: '', model: '7', level: true, tokens: '312', duration: '1', ok: false }
			],
			[
				[
					{
						created_at: 'short',
						provider: "x'y(z)*!\ud83d\ude00",
						model: false,
						purpose: null,
						model_role: 0,
						model_served: '',
						request_id: { a: 1 },
						turn_id: 0,
						doc_id: { a: 1 },
						user_id: [],
						level: false,
						input_tokens: '3',
						output_tokens: '12',
						cached_tokens: '3',
						duration_ms: false,
						cost_source: 'unpriced',
						cost_usd: 1,
						currency: {},
						status: 'error'
					}
				],
				{
					id: '',
					time: '',
					model: 'False',
					purpose: 'None',
					level: false,
					tokens: '3123',
					duration: 'False',
					cost: null,
					ok: false
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.callRowOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('pages the AI calls as _ai_interactions_panel.html did: the total, what is shown, Newer and Older', () => {
		const read: Record<string, (made: any) => unknown> = {
			total: (m) => m.total,
			shown: (m) => m.shown,
			newer: (m) => m.newer,
			older: (m) => m.older
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{ limit: 2.5, offset: 1.5, total: 100, interactions: [{}] },
					{
						provider: '',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 0
					}
				],
				{
					total: '100',
					shown: '2.5\u20132.5',
					newer: 'purpose=a+b%26c%7E&doc_id=d%2F1&limit=2.5&offset=0',
					older: 'purpose=a+b%26c%7E&doc_id=d%2F1&limit=2.5&offset=4.0'
				}
			],
			[
				[
					{ limit: 1.5, offset: 3.5, total: 100, interactions: [] },
					{
						provider: '',
						purpose: 'a b&c~',
						status: 'ok',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 0
					}
				],
				{
					total: '100',
					shown: '0\u20133.5',
					newer: 'purpose=a+b%26c%7E&status=ok&doc_id=d%2F1&limit=1.5&offset=2.0',
					older: 'purpose=a+b%26c%7E&status=ok&doc_id=d%2F1&limit=1.5&offset=5.0'
				}
			],
			[
				[
					{ limit: 0.5, offset: 0.5, total: 2, interactions: [{}, {}] },
					{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 0, offset: 0 }
				],
				{
					total: '2',
					shown: '1.5\u20132.5',
					newer: 'limit=0.5&offset=0',
					older: 'limit=0.5&offset=1.0'
				}
			],
			[
				[
					{ interactions: [{}, {}, {}], limit: 50, offset: 1.5 },
					{
						provider: '',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 100
					}
				],
				{
					total: '0',
					shown: '101\u2013103',
					newer: 'purpose=a+b%26c%7E&doc_id=d%2F1&limit=50&offset=50',
					older: null
				}
			],
			[
				[
					{ interactions: [], total: 1, offset: 1.5 },
					{
						provider: 'azure',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 150
					}
				],
				{
					total: '1',
					shown: '0\u2013150',
					newer: 'provider=azure&doc_id=d%2F1&limit=50&offset=100',
					older: null
				}
			],
			[
				[
					{ interactions: [{}], total: 120.5, limit: 20, offset: true },
					{
						provider: 'azure',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 49
					}
				],
				{
					total: '120.5',
					shown: '50\u201350',
					newer: 'provider=azure&purpose=a+b%26c%7E&limit=20&offset=29',
					older: 'provider=azure&purpose=a+b%26c%7E&limit=20&offset=69'
				}
			],
			[
				[
					{ interactions: [{}, {}, {}], total: true, limit: null, offset: true },
					{
						provider: '',
						purpose: '',
						status: 'ok',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 100
					}
				],
				{ total: 'True', shown: '101\u2013103' }
			],
			[
				[
					{ total: false, limit: 0, offset: 50 },
					{
						provider: 'azure',
						purpose: 'a b&c~',
						status: 'ok',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 150
					}
				],
				{
					total: 'False',
					shown: '0\u2013150',
					newer: 'provider=azure&purpose=a+b%26c%7E&status=ok&doc_id=d%2F1&limit=0&offset=150',
					older: null
				}
			],
			[
				[
					{ total: 101, limit: true, offset: 100 },
					{
						provider: '',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 1,
						offset: 100
					}
				],
				{
					total: '101',
					shown: '0\u2013100',
					newer: 'purpose=a+b%26c%7E&doc_id=d%2F1&limit=1&offset=99',
					older: null
				}
			],
			[
				[
					{},
					{
						provider: '',
						purpose: 'a b&c~',
						status: 'ok',
						turn_id: '',
						doc_id: 'd/1',
						limit: 20,
						offset: 50
					}
				],
				{
					total: '0',
					shown: '0\u201350',
					newer: 'purpose=a+b%26c%7E&status=ok&doc_id=d%2F1&limit=20&offset=30',
					older: null
				}
			],
			[
				[
					{ interactions: null, total: true, limit: 2.5 },
					{ provider: '', purpose: '', status: '', turn_id: '', doc_id: 'd/1', limit: 0, offset: 0 }
				],
				{ total: 'True', newer: null, older: null }
			],
			[
				[
					{ interactions: null, limit: 20, offset: 1.5 },
					{
						provider: '',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 1,
						offset: 0
					}
				],
				{ total: '0', newer: 'purpose=a+b%26c%7E&limit=1&offset=0.5', older: null }
			],
			[
				[
					{ total: 100, limit: 0, offset: true },
					{
						provider: '',
						purpose: 'a b&c~',
						status: 'ok',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 100
					}
				],
				{
					total: '100',
					shown: '0\u2013100',
					newer: 'purpose=a+b%26c%7E&status=ok&limit=0&offset=100',
					older: null
				}
			],
			[
				[
					{ interactions: [{}], total: false, limit: true, offset: 100 },
					{
						provider: 'azure',
						purpose: '',
						status: 'ok',
						turn_id: '',
						doc_id: 'd/1',
						limit: 1,
						offset: 1
					}
				],
				{
					total: 'False',
					shown: '2\u20132',
					newer: 'provider=azure&status=ok&doc_id=d%2F1&limit=1&offset=0',
					older: null
				}
			],
			[
				[
					{},
					{ provider: '', purpose: '', status: 'ok', turn_id: '', doc_id: '', limit: 1, offset: 50 }
				],
				{ total: '0', shown: '0\u201350', newer: 'status=ok&limit=1&offset=49', older: null }
			],
			[
				[
					{ interactions: [{}, {}, {}], total: false, limit: 20, offset: 1.5 },
					{
						provider: 'azure',
						purpose: '',
						status: 'ok',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 49
					}
				],
				{
					total: 'False',
					shown: '50\u201352',
					newer: 'provider=azure&status=ok&limit=20&offset=29',
					older: null
				}
			],
			[
				[
					{ interactions: [{}, {}], total: true, limit: 2.5, offset: true },
					{
						provider: '',
						purpose: '',
						status: 'ok',
						turn_id: '',
						doc_id: 'd/1',
						limit: 20,
						offset: 0
					}
				],
				{
					total: 'True',
					shown: '2\u20133',
					newer: 'status=ok&doc_id=d%2F1&limit=20&offset=0',
					older: null
				}
			],
			[
				[
					{ interactions: null, total: 101, offset: true },
					{
						provider: 'azure',
						purpose: 'a b&c~',
						status: 'ok',
						turn_id: '',
						doc_id: 'd/1',
						limit: 1,
						offset: 100
					}
				],
				{
					total: '101',
					newer: 'provider=azure&purpose=a+b%26c%7E&status=ok&doc_id=d%2F1&limit=1&offset=99',
					older: null
				}
			],
			[
				[
					{ interactions: [{}], total: true, offset: 50 },
					{
						provider: 'azure',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 20,
						offset: 1
					}
				],
				{
					total: 'True',
					shown: '2\u20132',
					newer: 'provider=azure&doc_id=d%2F1&limit=20&offset=0',
					older: null
				}
			],
			[
				[
					{ interactions: [{}], total: 120.5, limit: 20, offset: 0 },
					{
						provider: '',
						purpose: '',
						status: 'ok',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 150
					}
				],
				{
					total: '120.5',
					shown: '151\u2013151',
					newer: 'status=ok&doc_id=d%2F1&limit=20&offset=130',
					older: null
				}
			],
			[
				[
					{ interactions: null, total: true, limit: 'x' },
					{
						provider: 'azure',
						purpose: '',
						status: 'ok',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 100
					}
				],
				{ total: 'True' }
			],
			[
				[
					{ interactions: [], total: 51, limit: true, offset: true },
					{
						provider: 'azure',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 0
					}
				],
				{
					total: '51',
					shown: '0\u20131',
					newer: 'provider=azure&purpose=a+b%26c%7E&limit=True&offset=0',
					older: 'provider=azure&purpose=a+b%26c%7E&limit=True&offset=2'
				}
			],
			[
				[
					null,
					{
						provider: '',
						purpose: 'a b&c~',
						status: 'ok',
						turn_id: '',
						doc_id: 'd/1',
						limit: 1,
						offset: 0
					}
				],
				{ total: '0', shown: '0\u20130', newer: null, older: null }
			],
			[
				[
					{ total: null, limit: null, offset: null },
					{
						provider: 'azure',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 50,
						offset: 0
					}
				],
				{ total: 'None' }
			],
			[
				[
					{ limit: 'x' },
					{
						provider: 'azure',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 51
					}
				],
				{ total: '0', shown: '0\u201351' }
			],
			[
				[
					{ interactions: [], total: 100, limit: null, offset: 1.5 },
					{
						provider: 'azure',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 20,
						offset: 49
					}
				],
				{
					total: '100',
					shown: '0\u201349',
					newer: 'provider=azure&purpose=a+b%26c%7E&limit=20&offset=29',
					older: 'provider=azure&purpose=a+b%26c%7E&limit=20&offset=69'
				}
			],
			[
				[
					{ interactions: null, total: 101, limit: null, offset: 100 },
					{
						provider: 'azure',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 20,
						offset: 150
					}
				],
				{
					total: '101',
					newer: 'provider=azure&purpose=a+b%26c%7E&doc_id=d%2F1&limit=20&offset=130',
					older: null
				}
			],
			[
				[
					{ interactions: 'ab', total: null, limit: true },
					{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 1, offset: 49 }
				],
				{ total: 'None', shown: '50\u201351', newer: 'limit=1&offset=48' }
			],
			[
				[
					{ interactions: [{}, {}, {}], total: 101, limit: 50, offset: 1.5 },
					{
						provider: 'azure',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 20,
						offset: 0
					}
				],
				{
					total: '101',
					shown: '2.5\u20134.5',
					newer: 'provider=azure&purpose=a+b%26c%7E&limit=20&offset=0',
					older: 'provider=azure&purpose=a+b%26c%7E&limit=20&offset=21.5'
				}
			],
			[
				[
					{ total: 50, limit: 2.5, offset: 100 },
					{
						provider: 'azure',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 1,
						offset: 1
					}
				],
				{
					total: '50',
					shown: '0\u20131',
					newer: 'provider=azure&purpose=a+b%26c%7E&limit=1&offset=0',
					older: 'provider=azure&purpose=a+b%26c%7E&limit=1&offset=2'
				}
			],
			[
				[
					{ interactions: [{}], limit: true, offset: null },
					{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 0, offset: 1 }
				],
				{ total: '0', shown: '2\u20132', newer: 'limit=True&offset=0', older: null }
			],
			[
				[
					{ total: 51, offset: 100 },
					{ provider: '', purpose: '', status: '', turn_id: '', doc_id: 'd/1', limit: 0, offset: 0 }
				],
				{ total: '51', shown: '0\u2013100', newer: 'doc_id=d%2F1&limit=50&offset=50', older: null }
			],
			[
				[
					{ interactions: 'ab', total: false, limit: 0 },
					{
						provider: 'azure',
						purpose: '',
						status: 'ok',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 0
					}
				],
				{ total: 'False', shown: '1\u20132', newer: null, older: null }
			],
			[
				[
					{ interactions: [], total: 0, limit: 2.5 },
					{
						provider: '',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 1,
						offset: 50
					}
				],
				{
					total: '0',
					shown: '0\u201350',
					newer: 'purpose=a+b%26c%7E&doc_id=d%2F1&limit=1&offset=49',
					older: null
				}
			],
			[
				[
					[],
					{
						provider: '',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 1,
						offset: 49
					}
				],
				{ total: '0', shown: '0\u201349', newer: 'doc_id=d%2F1&limit=1&offset=48', older: null }
			],
			[
				[
					{ interactions: [], limit: true, offset: true },
					{
						provider: '',
						purpose: 'a b&c~',
						status: 'ok',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 51
					}
				],
				{
					total: '0',
					shown: '0\u201351',
					newer: 'purpose=a+b%26c%7E&status=ok&doc_id=d%2F1&limit=True&offset=50',
					older: null
				}
			],
			[
				[
					{ interactions: null, total: false },
					{
						provider: 'azure',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 1
					}
				],
				{
					total: 'False',
					newer: 'provider=azure&purpose=a+b%26c%7E&limit=50&offset=0',
					older: null
				}
			],
			[
				[
					{ interactions: [{}], total: 100, limit: 50, offset: 0 },
					{
						provider: 'azure',
						purpose: '',
						status: 'ok',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 51
					}
				],
				{
					total: '100',
					shown: '52\u201352',
					newer: 'provider=azure&status=ok&limit=50&offset=1',
					older: null
				}
			],
			[
				[
					{ total: 51, limit: 0, offset: 0 },
					{
						provider: '',
						purpose: 'a b&c~',
						status: 'ok',
						turn_id: '',
						doc_id: '',
						limit: 1,
						offset: 50
					}
				],
				{
					total: '51',
					shown: '0\u201350',
					newer: 'purpose=a+b%26c%7E&status=ok&limit=1&offset=49',
					older: null
				}
			],
			[
				[
					{ interactions: 'ab', total: 150, offset: 0 },
					{
						provider: '',
						purpose: 'a b&c~',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 50,
						offset: 150
					}
				],
				{
					total: '150',
					shown: '151\u2013152',
					newer: 'purpose=a+b%26c%7E&limit=50&offset=100',
					older: null
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.callsPagingOf(given[0], given[1], ai.callsOf(given[0]).length);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
	it('draws an AI call\u2019s detail as _ai_interaction_detail.html did', () => {
		const read: Record<string, (made: any) => unknown> = {
			id: (m) => m.id,
			ok: (m) => m.ok,
			facts: (m) =>
				m.facts
					.filter((f: any) => f[0] !== 'Cost')
					.map((f: any) => `${f[0]}\x02${f[1]}\x01`)
					.join(''),
			cost: (m) => m.facts.find((f: any) => f[0] === 'Cost')[1],
			level: (m) => m.level,
			error: (m) => m.error,
			texts: (m) => m.texts.map((f: any) => `${f[0]}\x02${f[1]}\x01`).join(''),
			role: (m) => m.facts.find((f: any) => f[0] === 'Role')?.[1] ?? null,
			temperature: (m) => m.facts.find((f: any) => f[0] === 'Temperature')?.[1] ?? null
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[{ model_role: [] }],
				{
					id: '',
					ok: false,
					facts:
						'Time\u0002\u0001Provider\u0002\u0001Model\u0002\u0001Purpose\u0002\u0001Duration\u0002 ms\u0001Tokens\u0002in  \u00b7 out  \u00b7 cached \u0001Temperature\u0002\u0001',
					level: false,
					error: null,
					texts: '',
					role: null,
					temperature: ''
				}
			],
			[
				[{ model_role: {} }],
				{
					id: '',
					ok: false,
					facts:
						'Time\u0002\u0001Provider\u0002\u0001Model\u0002\u0001Purpose\u0002\u0001Duration\u0002 ms\u0001Tokens\u0002in  \u00b7 out  \u00b7 cached \u0001Temperature\u0002\u0001',
					level: false,
					error: null,
					texts: '',
					role: null,
					temperature: ''
				}
			],
			[
				[{ model_role: 'reader', temperature: null }],
				{
					id: '',
					ok: false,
					facts:
						'Time\u0002\u0001Provider\u0002\u0001Model\u0002\u0001Purpose\u0002\u0001Role\u0002reader\u0001Duration\u0002 ms\u0001Tokens\u0002in  \u00b7 out  \u00b7 cached \u0001',
					level: false,
					error: null,
					texts: '',
					role: 'reader',
					temperature: null
				}
			],
			[
				[{ temperature: 1.0 }],
				{
					id: '',
					ok: false,
					facts:
						'Time\u0002\u0001Provider\u0002\u0001Model\u0002\u0001Purpose\u0002\u0001Duration\u0002 ms\u0001Tokens\u0002in  \u00b7 out  \u00b7 cached \u0001Temperature\u00021.0\u0001',
					level: false,
					error: null,
					texts: '',
					role: null,
					temperature: '1.0'
				}
			],
			[
				[{ cost_source: 'unpriced', cost_usd: 0.5 }],
				{
					id: '',
					ok: false,
					facts:
						'Time\u0002\u0001Provider\u0002\u0001Model\u0002\u0001Purpose\u0002\u0001Duration\u0002 ms\u0001Tokens\u0002in  \u00b7 out  \u00b7 cached \u0001Temperature\u0002\u0001',
					cost: 'not priced by the gateway',
					level: false,
					error: null,
					texts: '',
					role: null,
					temperature: ''
				}
			],
			[
				[{ cost_usd: 0.0078125, currency: '' }],
				{
					id: '',
					ok: false,
					facts:
						'Time\u0002\u0001Provider\u0002\u0001Model\u0002\u0001Purpose\u0002\u0001Duration\u0002 ms\u0001Tokens\u0002in  \u00b7 out  \u00b7 cached \u0001Temperature\u0002\u0001',
					cost: '0.007812 USD',
					level: false,
					error: null,
					texts: '',
					role: null,
					temperature: ''
				}
			],
			[
				[
					{
						id: 0,
						created_at: ['x'],
						provider: 7,
						model: null,
						purpose: false,
						model_role: false,
						model_served: '<b>x</b>',
						request_id: ['x'],
						finish_reason: '\u00e9t\u00e9\ud83d\ude00 sp ',
						turn_id: "x'y(z)*!",
						doc_id: 'a/b?c=d&e#f',
						level: 7,
						input_tokens: '',
						output_tokens: '12',
						cached_tokens: '',
						cost_source: {},
						cost_usd: 1e-7,
						currency: '',
						status: 7,
						temperature: 'x',
						max_tokens: 7,
						request_system: true,
						request_user: null,
						response_text: '',
						meta_json: '12',
						error: true
					}
				],
				{
					id: '0',
					ok: false,
					cost: '0.000000 USD',
					level: true,
					error: 'True',
					texts: 'System prompt\u0002True\u0001Metadata\u000212\u0001',
					role: null,
					temperature: 'x'
				}
			],
			[
				[
					{
						id: true,
						created_at:
							'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
						provider: null,
						model: ' sp ',
						purpose: [],
						model_role: '89\ud83d\ude00a & b',
						model_served: false,
						request_id: { a: 1 },
						finish_reason: '\u00e9t\u00e9',
						turn_id: { a: 1 },
						user_id: [],
						level: false,
						output_tokens: 'a & b',
						duration_ms: 1200,
						cost_source: ['x'],
						currency: '12',
						status: {},
						temperature: 'x',
						max_tokens: false,
						request_system: 'line 1\n  line 2\n',
						response_text: true,
						meta_json: 'line 1\n  line 2\n',
						error: '12'
					}
				],
				{
					id: 'True',
					ok: false,
					level: false,
					error: '12',
					texts:
						'System prompt\u0002line 1\n  line 2\n\u0001Response\u0002True\u0001Metadata\u0002line 1\n  line 2\n\u0001',
					role: '89\ud83d\ude00a & b',
					temperature: 'x'
				}
			],
			[
				[
					{
						id: '12',
						created_at: '2026-12-14T10:20:30',
						provider: true,
						model: "x'y(z)*!",
						purpose: 0,
						model_served: [],
						finish_reason: 7,
						turn_id: '\u00e9t\u00e9',
						doc_id: '<b>x</b>',
						level: false,
						input_tokens: '12',
						cached_tokens: '3',
						duration_ms: 3,
						cost_source: 'gateway',
						cost_usd: { a: 1 },
						currency: true,
						status: 'ok',
						temperature: 0.0,
						max_tokens: [],
						request_system: 1,
						request_user: 'line 1\n  line 2\n',
						response_text: 'line 1\n  line 2\n',
						meta_json: 'line 1\n  line 2\n',
						error: "53it's"
					}
				],
				{
					id: '12',
					ok: true,
					facts:
						"Time\u00022026-12-14T10:20:30\u0001Provider\u0002True\u0001Model\u0002x'y(z)*!\u0001Purpose\u00020\u0001Duration\u00023 ms\u0001Tokens\u0002in 12 \u00b7 out  \u00b7 cached 3\u0001Temperature\u00020.0\u0001Finish reason\u00027\u0001Turn id\u0002\u00e9t\u00e9\u0001Doc id\u0002<b>x</b>\u0001",
					level: false,
					error: "53it's",
					texts:
						'System prompt\u00021\u0001Request\u0002line 1\n  line 2\n\u0001Response\u0002line 1\n  line 2\n\u0001Metadata\u0002line 1\n  line 2\n\u0001',
					role: null,
					temperature: '0.0'
				}
			],
			[
				[
					{
						id: { a: 1 },
						created_at: {},
						provider: null,
						model: '12',
						purpose: 'a & b sp \u00e9t\u00e9',
						model_role: 'word',
						model_served: 2.5,
						request_id: true,
						finish_reason: '\ud83d\ude00\ud83d\ude00a/b?c=d&e#f',
						turn_id: 'word\u00e9t\u00e9',
						doc_id: ['x'],
						user_id: "x'y(z)*!",
						level: [],
						input_tokens: 0.5,
						output_tokens: 1.5,
						cost_usd: [],
						currency: true,
						status: {},
						temperature: 1.0,
						max_tokens: 64000,
						request_system: 'line 1\n  line 2\n',
						request_user: '<b>x</b>',
						meta_json: null
					}
				],
				{
					ok: false,
					level: false,
					error: null,
					texts: 'System prompt\u0002line 1\n  line 2\n\u0001Request\u0002<b>x</b>\u0001',
					role: 'word',
					temperature: '1.0'
				}
			],
			[
				[
					{
						id: false,
						created_at: '2026-12-14T10:20:30',
						model: 2.5,
						purpose: '<b>x</b>',
						model_role: 1,
						model_served: {},
						finish_reason: 0,
						turn_id: null,
						doc_id: null,
						user_id: 2.5,
						level: false,
						input_tokens: 1.5,
						output_tokens: 2.5,
						cached_tokens: 1.5,
						duration_ms: 3,
						cost_source: { a: 1 },
						cost_usd: 0.03125,
						currency: ['x'],
						status: 'ok',
						temperature: true,
						max_tokens: {},
						meta_json: 7,
						error: 'line 1\n  line 2\n'
					}
				],
				{
					id: 'False',
					ok: true,
					facts:
						'Time\u00022026-12-14T10:20:30\u0001Provider\u0002\u0001Model\u00022.5\u0001Purpose\u0002<b>x</b>\u0001Role\u00021\u0001Duration\u00023 ms\u0001Tokens\u0002in 1.5 \u00b7 out 2.5 \u00b7 cached 1.5\u0001Temperature\u0002True\u0001User\u00022.5\u0001',
					level: false,
					error: 'line 1\n  line 2\n',
					texts: 'Metadata\u00027\u0001',
					role: '1',
					temperature: 'True'
				}
			],
			[
				[
					{
						id: 7,
						created_at: { a: 1 },
						provider: '12',
						model: '12',
						purpose: "it'sx'y(z)*!",
						model_role: null,
						model_served: "it'sa/b?c=d&e#f",
						request_id: '\u0422\u0435\u0441\u0442word',
						finish_reason: 0,
						turn_id: "\u00e9t\u00e9x'y(z)*!",
						doc_id: 0,
						user_id: 7,
						level: true,
						input_tokens: '12',
						output_tokens: '',
						duration_ms: 1200,
						cost_source: { a: 1 },
						cost_usd: 0.00123,
						currency: true,
						temperature: null,
						max_tokens: true,
						request_system: [],
						request_user: 2.5,
						response_text: '\u00e9t\u00e9',
						error: ['x']
					}
				],
				{
					id: '7',
					ok: false,
					cost: '0.001230 True',
					level: true,
					texts: 'Request\u00022.5\u0001Response\u0002\u00e9t\u00e9\u0001',
					role: null,
					temperature: null
				}
			],
			[
				[
					{
						id: 7,
						created_at: 'short',
						provider: 2.5,
						model: false,
						purpose: [],
						model_role: ' sp ',
						model_served: {},
						request_id: 2.5,
						finish_reason: ' sp ',
						turn_id: true,
						doc_id: '12',
						user_id: "x'y(z)*!word",
						level: {},
						input_tokens: 3,
						output_tokens: [],
						duration_ms: {},
						cost_source: '12',
						cost_usd: false,
						status: 7,
						temperature: 0.2,
						max_tokens: 64000,
						request_system: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
						request_user: '12',
						response_text: "it's",
						meta_json: false,
						error: "\ud83d\ude00\u00e9t\u00e9it'sx'y(z)*!"
					}
				],
				{
					id: '7',
					ok: false,
					cost: '0.000000 USD',
					level: false,
					error: "\ud83d\ude00\u00e9t\u00e9it'sx'y(z)*!",
					texts:
						"System prompt\u0002\u00e9t\u00e9\u0422\u0435\u0441\u0442\u0001Request\u000212\u0001Response\u0002it's\u0001",
					role: ' sp ',
					temperature: '0.2'
				}
			],
			[
				[
					{
						id: 0,
						created_at: 'short',
						model: 'word',
						purpose: 0,
						model_role: '',
						model_served: 1,
						finish_reason: ['x'],
						turn_id: '12',
						doc_id: false,
						user_id: 7,
						level: true,
						input_tokens: '12',
						output_tokens: '12',
						cached_tokens: null,
						duration_ms: 0,
						cost_source: {},
						cost_usd: 2.5,
						currency: { a: 1 },
						status: 'error',
						temperature: 1.0,
						request_system: 'line 1\n  line 2\n',
						error: ' sp '
					}
				],
				{
					id: '0',
					ok: false,
					level: true,
					error: ' sp ',
					texts: 'System prompt\u0002line 1\n  line 2\n\u0001',
					role: null,
					temperature: '1.0'
				}
			],
			[
				[
					{
						id: 2.5,
						created_at: { a: 1 },
						provider: 'word<b>x</b>',
						model: ['x'],
						purpose: "it's",
						model_role: '\ud83d\ude00 sp \u0422\u0435\u0441\u0442',
						model_served: [],
						request_id: {},
						doc_id: '',
						user_id: 7,
						output_tokens: 1.5,
						cached_tokens: 0.5,
						cost_source: 'unpriced',
						cost_usd: 7,
						currency: ['x'],
						status: 2.5,
						temperature: 1.0,
						max_tokens: "x'y(z)*!29",
						request_system: 2.5,
						request_user: 1,
						meta_json: '\u0422\u0435\u0441\u0442'
					}
				],
				{
					id: '2.5',
					ok: false,
					cost: 'not priced by the gateway',
					level: false,
					error: null,
					texts:
						'System prompt\u00022.5\u0001Request\u00021\u0001Metadata\u0002\u0422\u0435\u0441\u0442\u0001',
					role: '\ud83d\ude00 sp \u0422\u0435\u0441\u0442',
					temperature: '1.0'
				}
			],
			[
				[
					{
						id: 7,
						created_at: { a: 1 },
						provider: '12',
						model: '\ud83d\ude00a & b',
						purpose: null,
						model_role: "it's<b>x</b>",
						model_served: 7,
						request_id: { a: 1 },
						finish_reason: 'a/b?c=d&e#f',
						turn_id: null,
						doc_id: {},
						user_id: null,
						level: [],
						input_tokens: '12',
						output_tokens: 0,
						cached_tokens: 7,
						cost_source: {},
						cost_usd: 1e-7,
						currency: 1,
						status: 'error',
						temperature: 0.2,
						max_tokens: false,
						request_user: 1,
						meta_json: [],
						error: 1
					}
				],
				{
					id: '7',
					ok: false,
					cost: '0.000000 1',
					level: false,
					error: '1',
					texts: 'Request\u00021\u0001',
					role: "it's<b>x</b>",
					temperature: '0.2'
				}
			],
			[
				[
					{
						id: 12345,
						created_at: 'TTTTTTTTTTTTTTTTTTTTT',
						model: 7,
						purpose: '<b>x</b>',
						model_role: false,
						model_served: { a: 1 },
						request_id: ' sp \ud83d\ude00\u0422\u0435\u0441\u0442',
						finish_reason: 7,
						doc_id: ['x'],
						user_id: ['x'],
						level: 1,
						input_tokens: '',
						output_tokens: '',
						cached_tokens: '12',
						duration_ms: 3,
						cost_source: 'gateway',
						cost_usd: '12',
						status: 0,
						max_tokens: 64000,
						request_system: 'line 1\n  line 2\n',
						request_user: 'line 1\n  line 2\n',
						response_text: 2.5,
						error: 'line 1\n  line 2\n'
					}
				],
				{
					id: '12345',
					ok: false,
					level: true,
					error: 'line 1\n  line 2\n',
					texts:
						'System prompt\u0002line 1\n  line 2\n\u0001Request\u0002line 1\n  line 2\n\u0001Response\u00022.5\u0001',
					role: null,
					temperature: ''
				}
			],
			[
				[
					{
						id: 12345,
						created_at: '2026-12-14T10:20:30',
						model: true,
						purpose: '20\u00e9t\u00e9',
						model_role: [],
						model_served: 7,
						request_id: '12',
						finish_reason: 7,
						turn_id: "x'y(z)*!",
						doc_id: { a: 1 },
						user_id: 1,
						level: 0,
						input_tokens: '',
						output_tokens: '12',
						cached_tokens: '12',
						duration_ms: 1200,
						cost_source: [],
						cost_usd: false,
						currency: 'USD',
						status: 'error',
						max_tokens: false,
						request_system: 'line 1\n  line 2\n',
						request_user: "x'y(z)*!",
						response_text: 2.5,
						meta_json: '12'
					}
				],
				{
					id: '12345',
					ok: false,
					cost: '0.000000 USD',
					level: false,
					error: null,
					texts:
						"System prompt\u0002line 1\n  line 2\n\u0001Request\u0002x'y(z)*!\u0001Response\u00022.5\u0001Metadata\u000212\u0001",
					role: null,
					temperature: ''
				}
			],
			[
				[
					{
						id: true,
						created_at: {},
						provider: '',
						model: 7,
						purpose: [],
						model_role: "wordit's",
						request_id: 2.5,
						finish_reason: 2.5,
						turn_id: {},
						level: 0,
						input_tokens: 3,
						cached_tokens: [],
						cost_source: { a: 1 },
						cost_usd: '',
						currency: {},
						temperature: 1.0,
						max_tokens: 64000,
						request_system: {},
						request_user: 'line 1\n  line 2\n',
						response_text: 7,
						meta_json: '',
						error: 7
					}
				],
				{
					id: 'True',
					ok: false,
					level: false,
					error: '7',
					texts: 'Request\u0002line 1\n  line 2\n\u0001Response\u00027\u0001',
					role: "wordit's",
					temperature: '1.0'
				}
			],
			[
				[
					{
						created_at: '\u0422\u0435\u0441\u0442<b>x</b>',
						provider: {},
						purpose: {},
						model_role: "\u0422\u0435\u0441\u0442x'y(z)*!",
						model_served: 1,
						request_id: {},
						finish_reason: '12',
						turn_id: '',
						doc_id: false,
						user_id: 2.5,
						level: 1,
						input_tokens: '3',
						output_tokens: '3',
						cached_tokens: '',
						duration_ms: 0,
						cost_source: null,
						cost_usd: -0.0,
						currency: { a: 1 },
						status: false,
						temperature: 0.0,
						max_tokens: false,
						request_user: true,
						response_text: { a: 1 },
						meta_json: "58\ud83d\ude00it's",
						error: []
					}
				],
				{
					id: '',
					ok: false,
					level: true,
					error: null,
					role: "\u0422\u0435\u0441\u0442x'y(z)*!",
					temperature: '0.0'
				}
			],
			[
				[
					{
						created_at: "x'y(z)*!",
						provider: 0,
						model: "x'y(z)*!\u0422\u0435\u0441\u0442",
						purpose: [],
						model_role: 1,
						model_served: '18a/b?c=d&e#f',
						request_id: ['x'],
						finish_reason: 0,
						turn_id: 2.5,
						doc_id: 0,
						user_id: {},
						level: 2.5,
						input_tokens: '3',
						output_tokens: '12',
						cached_tokens: '3',
						duration_ms: 1200,
						cost_source: null,
						cost_usd: 0.0,
						currency: 1,
						status: 'ok',
						temperature: 1.0,
						max_tokens: 7,
						request_system: 7,
						request_user: {},
						response_text: 'worda/b?c=d&e#f',
						meta_json: 'line 1\n  line 2\n',
						error: []
					}
				],
				{
					id: '',
					ok: true,
					cost: '0.000000 1',
					level: true,
					error: null,
					texts:
						'System prompt\u00027\u0001Response\u0002worda/b?c=d&e#f\u0001Metadata\u0002line 1\n  line 2\n\u0001',
					role: '1',
					temperature: '1.0'
				}
			],
			[
				[
					{
						id: 12345,
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: false,
						model: 2.5,
						model_role: 'a & b',
						model_served: 7,
						request_id: 'a & b',
						finish_reason: { a: 1 },
						turn_id: 0,
						doc_id: {},
						user_id: '',
						level: false,
						input_tokens: 3,
						output_tokens: '',
						cached_tokens: '',
						cost_source: 'unpriced',
						cost_usd: 0.0,
						currency: 'USD',
						status: '',
						temperature: 0.0,
						max_tokens: 64000,
						request_user: { a: 1 },
						response_text: true,
						meta_json: true,
						error: 'line 1\n  line 2\n'
					}
				],
				{
					id: '12345',
					ok: false,
					cost: 'not priced by the gateway',
					level: false,
					error: 'line 1\n  line 2\n',
					role: 'a & b',
					temperature: '0.0'
				}
			],
			[
				[
					{
						created_at: {},
						purpose: 'worda & b',
						model_role: true,
						model_served: 1,
						finish_reason: '12',
						turn_id: '\u00e9t\u00e9a & b27',
						doc_id: ['x'],
						user_id: 'a & b',
						level: ['x'],
						input_tokens: 7,
						output_tokens: 12345,
						cached_tokens: 0,
						duration_ms: {},
						cost_usd: 0.03125,
						currency: true,
						status: {},
						temperature: 0.2,
						request_system: 'line 1\n  line 2\n',
						request_user: { a: 1 },
						response_text: 2.5,
						meta_json: null
					}
				],
				{
					id: '',
					ok: false,
					cost: '0.031250 True',
					level: true,
					error: null,
					role: 'True',
					temperature: '0.2'
				}
			],
			[
				[
					{
						id: 1,
						provider: true,
						model: [],
						purpose: null,
						model_role: '\ud83d\ude00\u00e9t\u00e9\ud83d\ude00word',
						model_served: ['x'],
						request_id: '',
						finish_reason: 7,
						turn_id: [],
						doc_id: '\u00e9t\u00e9',
						user_id: ' sp \u0422\u0435\u0441\u0442',
						level: true,
						input_tokens: 1,
						output_tokens: 2.5,
						cached_tokens: ['x'],
						duration_ms: 1200,
						cost_source: '12',
						cost_usd: 1e21,
						currency: {},
						status: 'error',
						temperature: 1.0,
						max_tokens: ['x'],
						request_system: null,
						request_user: 'line 1\n  line 2\n',
						response_text: null,
						meta_json: '',
						error: {}
					}
				],
				{
					id: '1',
					ok: false,
					cost: '1000000000000000000000.000000 USD',
					level: true,
					error: null,
					texts: 'Request\u0002line 1\n  line 2\n\u0001',
					role: '\ud83d\ude00\u00e9t\u00e9\ud83d\ude00word',
					temperature: '1.0'
				}
			],
			[
				[
					{
						id: 2.5,
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: 'a & bword',
						model: '',
						purpose: ['x'],
						model_role: '',
						request_id: 0,
						finish_reason: null,
						turn_id: '\ud83d\ude00a/b?c=d&e#f',
						doc_id: 0,
						user_id: 0,
						level: true,
						output_tokens: ['x'],
						duration_ms: 3,
						cost_source: false,
						cost_usd: 0.0,
						currency: '',
						status: false,
						temperature: 1.0,
						max_tokens: 2.5,
						request_system: false,
						request_user: ['x'],
						response_text: [],
						meta_json: {},
						error: ['x']
					}
				],
				{ id: '2.5', ok: false, cost: '0.000000 USD', level: true, role: null, temperature: '1.0' }
			],
			[
				[
					{
						id: 7,
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: {},
						model: '<b>x</b> sp ',
						purpose: "x'y(z)*!",
						model_role: true,
						model_served: [],
						request_id: 7,
						finish_reason: '\u0422\u0435\u0441\u0442',
						turn_id: { a: 1 },
						doc_id: "it's\ud83d\ude00\ud83d\ude00it's",
						user_id: 1,
						level: [],
						input_tokens: 2.5,
						cached_tokens: 3,
						duration_ms: 1200,
						cost_usd: 0.00123,
						currency: 0,
						status: 'ok',
						max_tokens: [],
						request_system: [],
						request_user: 1,
						response_text: 'line 1\n  line 2\n',
						meta_json: null,
						error: true
					}
				],
				{
					id: '7',
					ok: true,
					cost: '0.001230 USD',
					level: false,
					error: 'True',
					texts: 'Request\u00021\u0001Response\u0002line 1\n  line 2\n\u0001',
					role: 'True',
					temperature: ''
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.callOf(given[0]);
			for (const [key, value] of Object.entries(parts))
				expect(read[key](made), `${key} of ${JSON.stringify(given)}`).toEqual(value);
		}
	});
});

describe('the usage panel’s script, as it ran', () => {
	it('names who serves a model as providerOf did', () => {
		const cases: [unknown, string][] = [
			['', 'unknown'],
			[' ', 'unknown'],
			['@fast', 'pool'],
			[' @Pool ', 'pool'],
			['openai', 'openai'],
			['OpenAI', 'openai'],
			['anthropic', 'anthropic'],
			['azure/gpt-5.4', 'azure'],
			['Azure/GPT', 'azure'],
			['/x', ''],
			['claude-3', 'anthropic'],
			['Claude', 'anthropic'],
			['gpt-4o', 'openai'],
			['o1-mini', 'openai'],
			['o3', 'openai'],
			['o4', 'o4'],
			['gemini-pro', 'gemini'],
			['deepseek-chat', 'deepseek'],
			['glm-4', 'glm'],
			['GLM', 'glm'],
			['mistral', 'mistral'],
			[null, 'unknown'],
			[0, 'unknown'],
			[5, '5'],
			[true, 'true'],
			[false, 'unknown'],
			['a/b/c', 'a'],
			[' x ', 'x'],
			['\u00e9t\u00e9/\u00fc', '\u00e9t\u00e9'],
			['\ud83d\ude00', '\ud83d\ude00']
		];
		for (const [value, provider] of cases)
			expect(ai.providerOf(value), JSON.stringify(value)).toBe(provider);
	});

	it('leaves in the model select only the provider’s models, the one chosen kept if among them', () => {
		const cases: [[unknown, string, string], unknown][] = [
			[
				[{ provider_options: [], model_options: ['a/b', 5, true, null] }, '', '5'],
				{ provider: '', models: ['a/b', '5', 'true', 'null'], model: '' }
			],
			[
				[{ provider_options: [], model_options: ['a/b', 5, true, null] }, '', 'True'],
				{ provider: '', models: ['a/b', '5', 'true', 'null'], model: '' }
			],
			[
				[{ provider_options: [], model_options: ['a/b', 5, true, null] }, '', 'None'],
				{ provider: '', models: ['a/b', '5', 'true', 'null'], model: '' }
			],
			[
				[{ provider_options: [], model_options: ['a/b', 5, true, null] }, '', 'a/b'],
				{ provider: '', models: ['a/b', '5', 'true', 'null'], model: 'a/b' }
			],
			[
				[{ provider_options: ['azure', 'glm', 'pool'], model_options: 'x' }, 'glm', '@fast'],
				{ provider: 'glm', models: [], model: '' }
			],
			[
				[
					{ provider_options: ['openai'], model_options: ['azure/gpt-5.4', 5, null, true, 'pool'] },
					'anthropic',
					'azure/gpt-5.4'
				],
				{
					provider: '',
					models: ['azure/gpt-5.4', '5', 'null', 'true', 'pool'],
					model: 'azure/gpt-5.4'
				}
			],
			[
				[{ provider_options: ['openai'], model_options: ['unknown', ''] }, 'azure', '5'],
				{ provider: '', models: ['unknown', ''], model: '' }
			],
			[
				[
					{
						provider_options: [],
						model_options: [
							'glm/4',
							'@fast',
							'azure/gpt-5.4',
							'claude-x',
							'gpt-4o',
							'o3-mini',
							'GLM-4',
							' azure/x '
						]
					},
					'glm',
					'True'
				],
				{
					provider: '',
					models: [
						'glm/4',
						'@fast',
						'azure/gpt-5.4',
						'claude-x',
						'gpt-4o',
						'o3-mini',
						'GLM-4',
						' azure/x '
					],
					model: ''
				}
			],
			[
				[
					{
						provider_options: ['openai'],
						model_options: [
							'glm/4',
							'@fast',
							'azure/gpt-5.4',
							'claude-x',
							'gpt-4o',
							'o3-mini',
							'GLM-4',
							' azure/x '
						]
					},
					'azure',
					'None'
				],
				{
					provider: '',
					models: [
						'glm/4',
						'@fast',
						'azure/gpt-5.4',
						'claude-x',
						'gpt-4o',
						'o3-mini',
						'GLM-4',
						' azure/x '
					],
					model: ''
				}
			],
			[
				[{ provider_options: ['anthropic', 5], model_options: 'x' }, 'openai', ''],
				{ provider: '', models: [], model: '' }
			],
			[
				[
					{
						provider_options: ['azure', 'glm', 'pool'],
						model_options: ['azure/gpt-5.4', 5, null, true, 'pool']
					},
					'glm',
					'5'
				],
				{ provider: 'glm', models: [], model: '' }
			],
			[
				[
					{
						provider_options: ['openai'],
						model_options: [
							'glm/4',
							'@fast',
							'azure/gpt-5.4',
							'claude-x',
							'gpt-4o',
							'o3-mini',
							'GLM-4',
							' azure/x '
						]
					},
					'azure',
					''
				],
				{
					provider: '',
					models: [
						'glm/4',
						'@fast',
						'azure/gpt-5.4',
						'claude-x',
						'gpt-4o',
						'o3-mini',
						'GLM-4',
						' azure/x '
					],
					model: ''
				}
			],
			[
				[{ provider_options: 'ab', model_options: [] }, 'anthropic', 'None'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: ['openai'], model_options: 'x' }, '', 'None'],
				{ provider: '', models: [], model: '' }
			],
			[
				[
					{ provider_options: ['anthropic', 5], model_options: ['unknown', ''] },
					'5',
					'azure/gpt-5.4'
				],
				{ provider: '5', models: [], model: '' }
			],
			[
				[
					{ provider_options: [], model_options: ['azure/gpt-5.4', 5, null, true, 'pool'] },
					'anthropic',
					'@fast'
				],
				{ provider: '', models: ['azure/gpt-5.4', '5', 'null', 'true', 'pool'], model: '' }
			],
			[
				[{ provider_options: ['azure', 'glm', 'pool'], model_options: [] }, 'glm', 'x'],
				{ provider: 'glm', models: [], model: '' }
			],
			[
				[{ provider_options: 'ab', model_options: 'x' }, 'pool', '5'],
				{ provider: '', models: [], model: '' }
			],
			[
				[
					{ provider_options: ['openai'], model_options: ['azure/gpt-5.4', 5, null, true, 'pool'] },
					'openai',
					'azure/gpt-5.4'
				],
				{ provider: 'openai', models: [], model: '' }
			],
			[
				[{ provider_options: ['anthropic', 5], model_options: [] }, 'x', 'azure/gpt-5.4'],
				{ provider: '', models: [], model: '' }
			],
			[
				[
					{ provider_options: [], model_options: ['azure/gpt-5.4', 5, null, true, 'pool'] },
					'glm',
					'True'
				],
				{ provider: '', models: ['azure/gpt-5.4', '5', 'null', 'true', 'pool'], model: '' }
			],
			[
				[{ provider_options: ['anthropic', 5], model_options: ['unknown', ''] }, '5', ''],
				{ provider: '5', models: [], model: '' }
			],
			[
				[{ provider_options: 'ab', model_options: [] }, '5', '5'],
				{ provider: '', models: [], model: '' }
			],
			[
				[
					{
						provider_options: [],
						model_options: [
							'glm/4',
							'@fast',
							'azure/gpt-5.4',
							'claude-x',
							'gpt-4o',
							'o3-mini',
							'GLM-4',
							' azure/x '
						]
					},
					'pool',
					'5'
				],
				{
					provider: '',
					models: [
						'glm/4',
						'@fast',
						'azure/gpt-5.4',
						'claude-x',
						'gpt-4o',
						'o3-mini',
						'GLM-4',
						' azure/x '
					],
					model: ''
				}
			],
			[
				[
					{
						provider_options: ['anthropic', 5],
						model_options: [
							'glm/4',
							'@fast',
							'azure/gpt-5.4',
							'claude-x',
							'gpt-4o',
							'o3-mini',
							'GLM-4',
							' azure/x '
						]
					},
					'5',
					'None'
				],
				{ provider: '5', models: [], model: '' }
			],
			[
				[
					{
						provider_options: ['azure', 'glm', 'pool'],
						model_options: [
							'glm/4',
							'@fast',
							'azure/gpt-5.4',
							'claude-x',
							'gpt-4o',
							'o3-mini',
							'GLM-4',
							' azure/x '
						]
					},
					'glm',
					''
				],
				{ provider: 'glm', models: ['glm/4', 'GLM-4'], model: '' }
			],
			[
				[{ provider_options: [], model_options: 'x' }, 'glm', 'None'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: [], model_options: [] }, 'openai', ''],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: [], model_options: ['unknown', ''] }, 'x', 'gpt-4o'],
				{ provider: '', models: ['unknown', ''], model: '' }
			],
			[
				[{ provider_options: ['azure', 'glm', 'pool'], model_options: 'x' }, 'pool', 'None'],
				{ provider: 'pool', models: [], model: '' }
			]
		];
		for (const [[summary, provider, model], left] of cases)
			expect(
				ai.modelChoicesOf(summary, provider, model),
				JSON.stringify([summary, provider, model])
			).toEqual(left);
	});
});

describe('the helpers', () => {
	it('takes an item as a template’s [] did (Jinja’s getitem)', () => {
		const cases: [unknown, unknown, string][] = [
			[[1, 2], -1, '2'],
			[[1, 2], -2, '1'],
			[[1, 2], -3, '\u0000UNDEF'],
			[[1, 2], true, '2'],
			[[1, 2], false, '1'],
			[[1, 2], 1.5, '\u0000UNDEF'],
			[[1, 2], 5, '\u0000UNDEF'],
			[[1, 2], '1', '\u0000UNDEF'],
			[['x'], '0', '\u0000UNDEF'],
			[{ '5': 1 }, 5, '\u0000UNDEF'],
			[{ '1': 1 }, true, '\u0000UNDEF'],
			[{ a: 1 }, 'a', '1'],
			[{ a: 1 }, 'b', '\u0000UNDEF'],
			['ab', 'a', '\u0000UNDEF'],
			['ab', 0, 'a'],
			['a\ud83d\ude00b', -2, '\ud83d\ude00'],
			['ab', true, 'b'],
			['ab', 2, '\u0000UNDEF'],
			[null, 'a', '\u0000UNDEF'],
			[5, 'a', '\u0000UNDEF']
		];
		for (const [container, key, shown] of cases) {
			const value = ai.subscript(container, key);
			expect(
				value === undefined ? '\x00UNDEF' : String(value),
				JSON.stringify([container, key])
			).toBe(shown);
		}
	});

	it('looks a key up as dict.get did: an inherited name is no key', () => {
		for (const key of ['constructor', 'toString', 'hasOwnProperty', '__proto__'])
			expect(ai.got({ a: 1 }, key), key).toBeUndefined();
		expect(ai.got(JSON.parse('{"constructor": 5}'), 'constructor')).toBe(5);
		expect(ai.got(['x'], '0')).toBeUndefined();
	});
});

describe('the usage chart (the panel’s drawChart)', () => {
	const summary = {
		timeseries: [{ bucket: '2026-12-01' }, { bucket: '2026-12-02' }],
		model_series: [
			{ model: 'a/b', cost_usd: [0.5, 0.25], tokens: [10, 20] },
			{ model: '@fast', cost_usd: [0, 1], tokens: [1, 2] }
		]
	};

	it('stacks a column a bucket and a series a model, of the cost unless tokens are asked for', () => {
		expect(ai.chartOf(summary, 'cost')).toEqual({
			labels: ['2026-12-01', '2026-12-02'],
			series: [
				{ name: 'a/b', values: [0.5, 0.25], colour: '--series-1' },
				{ name: '@fast', values: [0, 1], colour: '--series-2' }
			]
		});
		expect(ai.chartOf(summary, 'tokens').series.map((s) => s.values)).toEqual([
			[10, 20],
			[1, 2]
		]);
		for (const metric of ['', 'x', 'Tokens'])
			expect(ai.chartOf(summary, metric).series[0].values, metric).toEqual([0.5, 0.25]);
	});

	it('gives the series the palette’s colours in turn', () => {
		const many = {
			timeseries: [],
			model_series: Array.from({ length: 9 }, (_, i) => ({ model: `m${i}` }))
		};
		expect(ai.chartOf(many, 'cost').series.map((s) => s.colour)).toEqual([
			'--series-1',
			'--series-2',
			'--series-3',
			'--series-4',
			'--series-5',
			'--series-6',
			'--series-7',
			'--series-8',
			'--series-1'
		]);
		// `series[metricKey] || []`: a model without the metric has no values.
		expect(ai.chartOf(many, 'cost').series[0].values).toEqual([]);
	});

	it('draws nothing where the script could not (no lists)', () => {
		for (const given of [
			{},
			null,
			'x',
			{ timeseries: 'x', model_series: [] },
			{ timeseries: [], model_series: { a: 1 } }
		])
			expect(ai.chartOf(given, 'cost'), JSON.stringify(given)).toEqual({ labels: [], series: [] });
	});

	it('says a column’s value as the tooltip did: dollars to four places, or tokens', () => {
		expect(ai.chartValue('cost')(0.01236)).toBe('$0.0124');
		expect(ai.chartValue('cost')(0)).toBe('$0.0000');
		expect(ai.chartValue('x')(2)).toBe('$2.0000');
		expect(ai.chartValue('tokens')(1234567)).toBe('1,234,567 tokens');
	});
});
