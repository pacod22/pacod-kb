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
					['idle_timeout_current', '120.0']
				],
				{ url: 'http://gw:8080//', agent_id: null, api_key: 'abc' },
				null
			],
			[
				[
					['agent_id_current', ' http://gw:8080// '],
					['idle_timeout_seconds', ' http://gw:8080// '],
					['url_current', 'http://gw:8080/'],
					['key_action', 'set'],
					['idle_timeout_current', 'http://gw:8080/'],
					['url_deployment', ''],
					['idle_timeout_seconds', '120.0'],
					['idle_timeout_current', '120.0']
				],
				{ url: '', agent_id: '' },
				'Enter the key, or choose Keep.'
			],
			[
				[
					['url_deployment', '120.0'],
					['agent_id_deployment', 'agt_1']
				],
				{ url: null, agent_id: null },
				null
			],
			[
				[
					['url_deployment', 'sk-1'],
					['agent_id', 'nan'],
					['agent_id_current', ''],
					['key_action', 'set']
				],
				{ url: null, agent_id: 'nan' },
				'Enter the key, or choose Keep.'
			],
			[
				[
					['url_current', ' 90 '],
					['agent_id_current', 'set'],
					['key_action', ''],
					['key_action', 'other'],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf']
				],
				{ url: '', agent_id: '' },
				null
			],
			[
				[
					['idle_timeout_current', 'sk-1'],
					['agent_id_deployment', ' http://gw:8080// '],
					['idle_timeout_current', '1e400'],
					['url_deployment', ' '],
					['key_action', 'keep']
				],
				{ url: null, agent_id: null },
				null
			],
			[
				[
					['idle_timeout_seconds', ''],
					['idle_timeout_deployment', 'inf'],
					['agent_id_deployment', 'nan'],
					['key_action', ''],
					['idle_timeout_current', ' ']
				],
				{ agent_id: null, idle_timeout_seconds: null },
				null
			],
			[
				[
					['url_current', ' agt_1 '],
					['idle_timeout_current', '1_0'],
					['idle_timeout_deployment', '1_0'],
					['idle_timeout_seconds', 'nan'],
					['idle_timeout_current', 'nan']
				],
				{ url: '', idle_timeout_seconds: null },
				null
			],
			[
				[
					['key_action', '  sk-2 '],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf']
				],
				{},
				null
			],
			[
				[
					['key_action', 'keep'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{},
				null
			],
			[
				[
					['agent_id_deployment', 'http://gw:8080/'],
					['agent_id_deployment', '120'],
					['idle_timeout_deployment', '1'],
					['agent_id_current', 'other'],
					['agent_id_deployment', '120.0'],
					['url_deployment', '1'],
					['api_key', 'http://gw:8080/'],
					['agent_id_current', '1e400'],
					['url_deployment', '  sk-2 '],
					['key_action', 'x'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{ url: null, agent_id: null, idle_timeout_seconds: null },
				null
			],
			[
				[
					['agent_id_current', '-inf'],
					['api_key', 'inf'],
					['url_deployment', ' '],
					['api_key', ' '],
					['idle_timeout_current', ' 90 '],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{ url: null, agent_id: '' },
				null
			],
			[
				[
					['api_key', 'inf'],
					['url_current', ' http://gw:8080// '],
					['key_action', 'set'],
					['idle_timeout_seconds', 'nan'],
					['idle_timeout_current', 'nan']
				],
				null,
				'The idle timeout must be a number of seconds.'
			],
			[
				[
					['url_deployment', '-inf'],
					['key_action', ' http://gw:8080// '],
					['idle_timeout_deployment', '-inf'],
					['idle_timeout_current', 'sk-1']
				],
				{ url: null, idle_timeout_seconds: null },
				null
			],
			[
				[
					['idle_timeout_current', 'nan'],
					['url_deployment', 'http://gw:8080'],
					['idle_timeout_seconds', '\u0663\u0660'],
					['url_deployment', 'deployment']
				],
				{ url: null, idle_timeout_seconds: 30.0 },
				null
			],
			[
				[
					['url_current', '1e400'],
					['agent_id_current', 'abc']
				],
				{ url: '', agent_id: '' },
				null
			],
			[
				[
					['url_current', '1_0'],
					['key_action', 'other'],
					['url', '120.0'],
					['agent_id_deployment', '\u0663\u0660'],
					['api_key', '120'],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf']
				],
				{ url: '120.0', agent_id: null },
				null
			],
			[
				[
					['api_key', ' http://gw:8080// '],
					['key_action', ''],
					['idle_timeout_current', '\u0663\u0660'],
					['agent_id_current', ' 90 '],
					['api_key', '120'],
					['key_action', 'deployment'],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf']
				],
				{ agent_id: '', api_key: null },
				null
			],
			[
				[
					['agent_id_deployment', ' http://gw:8080// '],
					['idle_timeout_current', '1_0'],
					['agent_id_deployment', 'abc'],
					['url_deployment', 'abc'],
					['url_deployment', 'agt_1'],
					['agent_id_deployment', '1e400'],
					['key_action', 'keep']
				],
				{ url: null, agent_id: null },
				null
			],
			[
				[
					['url_deployment', 'set'],
					['key_action', 'abc'],
					['api_key', 'inf'],
					['agent_id_current', 'set'],
					['idle_timeout_deployment', 'deployment'],
					['agent_id_current', '  sk-2 '],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{ url: null, agent_id: '', idle_timeout_seconds: null },
				null
			],
			[
				[
					['key_action', 'deployment'],
					['url_deployment', ' agt_1 '],
					['api_key', ' http://gw:8080// '],
					['api_key', 'sk-1'],
					['url', '1e400'],
					['agent_id', ' http://gw:8080// '],
					['url', 'http://gw:8080/'],
					['key_action', 'set']
				],
				{ url: null, agent_id: 'http://gw:8080//', api_key: 'sk-1' },
				null
			],
			[
				[
					['url', 'inf'],
					['idle_timeout_current', '1_0'],
					['idle_timeout_seconds', 'other'],
					['key_action', '1'],
					['key_action', 'agt_1'],
					['agent_id', 'sk-1'],
					['agent_id_deployment', ''],
					['agent_id_deployment', 'nan']
				],
				{ url: 'inf', agent_id: null },
				'The idle timeout must be a number of seconds.'
			],
			[[['idle_timeout_deployment', '1_0']], { idle_timeout_seconds: null }, null],
			[
				[
					['url_current', '120.0'],
					['idle_timeout_deployment', 'abc'],
					['agent_id_deployment', 'keep'],
					['agent_id_current', '1_0']
				],
				{ url: '', agent_id: null, idle_timeout_seconds: null },
				null
			],
			[
				[
					['api_key', '\u0663\u0660'],
					['agent_id_deployment', '-inf'],
					['url_deployment', ' http://gw:8080// '],
					['key_action', 'nan'],
					['key_action', '1e400'],
					['agent_id', 'http://gw:8080/'],
					['key_action', '1'],
					['agent_id_deployment', 'other'],
					['url', 'nan'],
					['key_action', 'set'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{ url: null, agent_id: null, api_key: '\u0663\u0660' },
				null
			],
			[
				[
					['idle_timeout_seconds', 'inf'],
					['agent_id', '1e400'],
					['agent_id_current', '1e400'],
					['idle_timeout_seconds', 'nan'],
					['url_deployment', 'set'],
					['key_action', '120'],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf']
				],
				{ url: null },
				null
			],
			[
				[
					['url', ' 90 '],
					['agent_id_current', '1e400'],
					['agent_id_current', 'http://gw:8080/'],
					['idle_timeout_current', ''],
					['url_current', 'other'],
					['key_action', '-inf'],
					['key_action', 'keep']
				],
				{ url: '90', agent_id: '' },
				null
			],
			[
				[
					['url', '1e400'],
					['idle_timeout_deployment', '\u0663\u0660'],
					['agent_id_current', ' agt_1 '],
					['idle_timeout_current', ' '],
					['agent_id', '1e400'],
					['agent_id_current', 'http://gw:8080/'],
					['idle_timeout_seconds', 'nan'],
					['idle_timeout_current', 'nan']
				],
				{ url: '1e400', agent_id: '1e400', idle_timeout_seconds: null },
				null
			],
			[
				[
					['idle_timeout_current', 'abc'],
					['api_key', 'set'],
					['url_current', ''],
					['url_deployment', '120.0'],
					['agent_id_current', '\u0663\u0660'],
					['agent_id_deployment', 'set'],
					['agent_id_current', '  sk-2 '],
					['idle_timeout_deployment', ''],
					['idle_timeout_current', '1_0'],
					['key_action', 'set'],
					['idle_timeout_seconds', 'inf'],
					['idle_timeout_current', 'inf']
				],
				{ url: null, agent_id: null, api_key: 'set' },
				null
			],
			[
				[
					['idle_timeout_current', 'other'],
					['url_current', 'other'],
					['idle_timeout_deployment', 'agt_1'],
					['url', 'inf'],
					['idle_timeout_seconds', 'set'],
					['key_action', 'sk-1'],
					['api_key', 'deployment'],
					['idle_timeout_current', 'nan'],
					['key_action', 'set']
				],
				{ url: 'inf', idle_timeout_seconds: null, api_key: 'deployment' },
				null
			],
			[
				[
					['url_current', '120.0'],
					['url', 'sk-1'],
					['idle_timeout_seconds', 'keep'],
					['agent_id_current', 'deployment'],
					['idle_timeout_current', '120.0'],
					['url_deployment', ' http://gw:8080// '],
					['idle_timeout_current', 'sk-1']
				],
				{ url: null, agent_id: '' },
				'The idle timeout must be a number of seconds.'
			],
			[
				[
					['idle_timeout_deployment', 'http://gw:8080/'],
					['idle_timeout_seconds', 'keep'],
					['idle_timeout_deployment', ' '],
					['url_current', '  sk-2 '],
					['agent_id', '120']
				],
				{ url: '', agent_id: '120', idle_timeout_seconds: null },
				null
			],
			[
				[
					['url', ' 90 '],
					['idle_timeout_seconds', '1'],
					['idle_timeout_seconds', 'sk-1'],
					['idle_timeout_current', ' '],
					['url_current', 'http://gw:8080'],
					['agent_id', 'set'],
					['api_key', 'http://gw:8080'],
					['url_deployment', '120.0'],
					['idle_timeout_current', 'http://gw:8080/'],
					['url_deployment', 'set'],
					['key_action', 'set'],
					['idle_timeout_seconds', '120.0'],
					['idle_timeout_current', '120.0']
				],
				{ url: null, agent_id: 'set', api_key: 'http://gw:8080' },
				null
			],
			[[], {}, null],
			[
				[
					['agent_id_current', ' '],
					['idle_timeout_seconds', 'nan'],
					['idle_timeout_current', 'nan']
				],
				null,
				'The idle timeout must be a number of seconds.'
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
					['idle_timeout_current', ' 30 ']
				],
				{ url: 'http://gw:8080/', agent_id: null, api_key: null },
				null
			],
			[
				[
					['key_action', ' agt_1 '],
					['agent_id_current', '1'],
					['idle_timeout_deployment', ' agt_1 '],
					['agent_id_current', '120.0'],
					['idle_timeout_deployment', 'http://gw:8080/'],
					['agent_id', '1_0'],
					['idle_timeout_current', '  sk-2 '],
					['idle_timeout_seconds', ' http://gw:8080// '],
					['key_action', 'keep']
				],
				{ agent_id: '1_0', idle_timeout_seconds: null },
				null
			],
			[
				[
					['key_action', 'other'],
					['key_action', 'keep']
				],
				{},
				null
			],
			[
				[
					['agent_id', 'nan'],
					['idle_timeout_current', '1e400'],
					['agent_id_deployment', 'http://gw:8080'],
					['idle_timeout_deployment', ''],
					['idle_timeout_deployment', '  sk-2 '],
					['idle_timeout_seconds', ' '],
					['url_deployment', 'inf'],
					['idle_timeout_seconds', '120'],
					['idle_timeout_current', '120']
				],
				{ url: null, agent_id: null, idle_timeout_seconds: null },
				null
			],
			[
				[
					['api_key', '1e400'],
					['idle_timeout_seconds', ' 30 '],
					['idle_timeout_current', ' 30 ']
				],
				{},
				null
			],
			[
				[
					['agent_id_deployment', ' agt_1 '],
					['agent_id_current', ' 90 '],
					['key_action', 'sk-1'],
					['agent_id_deployment', 'nan'],
					['idle_timeout_seconds', 'http://gw:8080/'],
					['agent_id_deployment', 'deployment'],
					['key_action', 'x']
				],
				{ agent_id: null },
				'The idle timeout must be a number of seconds.'
			],
			[
				[
					['idle_timeout_deployment', ' '],
					['key_action', 'keep'],
					['agent_id', '  sk-2 '],
					['url_deployment', 'nan'],
					['url_current', 'http://gw:8080'],
					['key_action', 'set'],
					['idle_timeout_seconds', '120'],
					['idle_timeout_current', '120']
				],
				{ url: null, agent_id: 'sk-2', idle_timeout_seconds: null },
				'Enter the key, or choose Keep.'
			],
			[
				[
					['idle_timeout_current', 'other'],
					['agent_id_deployment', ''],
					['idle_timeout_seconds', '1e400'],
					['agent_id_current', 'set'],
					['idle_timeout_seconds', ' 90 '],
					['idle_timeout_current', '-inf'],
					['url_current', 'agt_1'],
					['key_action', 'set'],
					['idle_timeout_seconds', 'nan'],
					['idle_timeout_current', 'nan']
				],
				null,
				'Enter the key, or choose Keep.'
			],
			[
				[
					['url_deployment', '\u0663\u0660'],
					['agent_id_current', 'http://gw:8080'],
					['agent_id_current', ' http://gw:8080// '],
					['agent_id_current', 'other'],
					['agent_id', ' '],
					['idle_timeout_current', ' '],
					['agent_id_deployment', '1_0'],
					['key_action', 'keep']
				],
				{ url: null, agent_id: null },
				null
			],
			[
				[
					['idle_timeout_current', '1e400'],
					['url_deployment', 'http://gw:8080'],
					['api_key', ' 90 '],
					['agent_id_current', '-inf'],
					['api_key', ' agt_1 '],
					['url_deployment', ' '],
					['agent_id', 'sk-1'],
					['url', 'keep'],
					['agent_id', 'other'],
					['url_current', 'set'],
					['key_action', 'deployment']
				],
				{ url: null, agent_id: 'other', api_key: null },
				null
			],
			[
				[
					['idle_timeout_current', '1_0'],
					['agent_id_current', '1']
				],
				{ agent_id: '' },
				null
			],
			[
				[
					['agent_id', ' http://gw:8080// '],
					['api_key', 'agt_1']
				],
				{ agent_id: 'http://gw:8080//' },
				null
			],
			[
				[
					['agent_id_current', ''],
					['idle_timeout_current', ' '],
					['idle_timeout_current', 'other'],
					['idle_timeout_seconds', ' http://gw:8080// '],
					['url', ' '],
					['idle_timeout_deployment', 'abc']
				],
				{ idle_timeout_seconds: null },
				null
			],
			[
				[
					['agent_id', '1e400'],
					['key_action', 'x'],
					['idle_timeout_seconds', '120.0'],
					['idle_timeout_current', '120.0']
				],
				{ agent_id: '1e400' },
				null
			],
			[
				[
					['url', '1e400'],
					['idle_timeout_seconds', ' '],
					['url', '120'],
					['idle_timeout_seconds', '-inf'],
					['agent_id_current', 'deployment'],
					['url', ' '],
					['agent_id', ' http://gw:8080// '],
					['idle_timeout_deployment', 'deployment'],
					['idle_timeout_seconds', 'agt_1'],
					['idle_timeout_deployment', ' agt_1 '],
					['key_action', 'deployment']
				],
				{ agent_id: 'http://gw:8080//', idle_timeout_seconds: null, api_key: null },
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
				[['extract_model', '9007199254740992']],
				{ extract_model: '9007199254740992', converter_temperature_enabled: false },
				null,
				{ extract_model: '9007199254740992', converter_temperature_enabled: false }
			],
			[
				[['assist_model', '9007199254740992']],
				{ assist_model: '9007199254740992', converter_temperature_enabled: false },
				null,
				{ assist_model: '9007199254740992', converter_temperature_enabled: false }
			],
			[
				[],
				{ converter_temperature_enabled: false },
				null,
				{ converter_temperature_enabled: false }
			],
			[
				[
					['converter_temperature', 'inf'],
					['extract_max_tokens', 'abc'],
					['extract_max_tokens', '-inf'],
					['extract_model', 'true'],
					['converter_model', 'yes'],
					['converter_max_tokens', 'on'],
					['converter_temperature_enabled', '-0']
				],
				null,
				'The temperature must be a number.',
				null
			],
			[
				[
					['security_model', 'glm/4'],
					['converter_max_tokens', 'inf'],
					['security_model', 'yes']
				],
				{ security_model: 'yes', converter_temperature_enabled: false },
				null,
				{ security_model: 'yes', converter_temperature_enabled: false }
			],
			[
				[
					['extract_max_tokens', '\u0665'],
					['extract_model', 'glm/4'],
					['security_model', 'inf'],
					['assist_model', 'on']
				],
				{
					security_model: 'inf',
					extract_model: 'glm/4',
					assist_model: 'on',
					extract_max_tokens: 5,
					converter_temperature_enabled: false
				},
				null,
				{
					security_model: 'inf',
					extract_model: 'glm/4',
					assist_model: 'on',
					extract_max_tokens: '5',
					converter_temperature_enabled: false
				}
			],
			[
				[['extract_max_tokens', 'abc']],
				{ converter_temperature_enabled: false },
				null,
				{ converter_temperature_enabled: false }
			],
			[
				[
					['assist_model', '1_000'],
					['converter_model', 'inf'],
					['assist_model', ' '],
					['assist_model', '0'],
					['converter_max_tokens', '-0'],
					['converter_temperature', '-0'],
					['security_model', 'azure/gpt-5.4'],
					['extract_max_tokens', 'yes'],
					['converter_temperature', '1.5'],
					['converter_model', '-0']
				],
				{
					converter_model: '-0',
					security_model: 'azure/gpt-5.4',
					assist_model: '0',
					converter_max_tokens: 0,
					converter_temperature: 1.5,
					converter_temperature_enabled: false
				},
				null,
				{
					converter_model: '-0',
					security_model: 'azure/gpt-5.4',
					assist_model: '0',
					converter_max_tokens: '0',
					converter_temperature: '1.5',
					converter_temperature_enabled: false
				}
			],
			[
				[
					['extract_model', 'abc'],
					['converter_model', 'nan'],
					['extract_model', 'TRUE'],
					['converter_model', 'true']
				],
				{ converter_model: 'true', extract_model: 'TRUE', converter_temperature_enabled: false },
				null,
				{ converter_model: 'true', extract_model: 'TRUE', converter_temperature_enabled: false }
			],
			[
				[],
				{ converter_temperature_enabled: false },
				null,
				{ converter_temperature_enabled: false }
			],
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
			]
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
						configured: [],
						url: '',
						converter_model_uses: 2.5,
						security_model_uses: 'azure/gpt-5.4',
						extract_model: 'azure/gpt-5.4',
						extract_model_uses: true,
						models_missing: ['a/b', '@fast']
					},
					''
				],
				{
					configured: false,
					address: '\u2014',
					addressBadge: false,
					inUse: '\u2014\u00022.5\u0001\u2014\u0002azure/gpt-5.4\u0001azure/gpt-5.4\u0002True',
					missing: 'a/b\u0001@fast'
				}
			],
			[
				[
					{
						configured: false,
						url: 0,
						converter_model: '@fast',
						converter_model_uses: ['x'],
						security_model: 1,
						security_model_uses: 'azure/gpt-5.4',
						extract_model: {},
						extract_model_uses: '',
						models_missing: ['a/b', '@fast']
					},
					{
						url: { value: 'http://gw:8080', source: 'console', default: 'http://pacod-gw:8080' },
						agent_id: { value: [], source: 'deployment', default: null },
						idle_timeout_seconds: { value: 'x', source: 'console', default: 120.0 },
						api_key: { configured: '', source: 1, last4: 'worda/b?c=d&e#f', unreadable: { a: 1 } },
						bounds: {}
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
						configured: 2.5,
						url: null,
						converter_model: '',
						converter_model_uses: '',
						security_model: '',
						security_model_uses: null,
						extract_model: 1,
						extract_model_uses: null,
						models_missing: {}
					},
					{
						agent_id: { value: false, source: 1, default: 7 },
						idle_timeout_seconds: { value: 30.5, source: true, default: '' },
						api_key: { configured: 7, source: 1, last4: 7, unreadable: ['x'] },
						bounds: { idle_timeout_seconds: { min: null } }
					}
				],
				{
					configured: true,
					address: '\u2014',
					addressBadge: false,
					inUse: '\u2014\u0002\u0000\u0001\u2014\u0002\u0000\u00011\u0002\u0000',
					missing: null
				}
			],
			[
				[
					{
						configured: {},
						url: { a: 1 },
						converter_model: 1,
						converter_model_uses: "wordit's",
						security_model: 'azure/gpt-5.4',
						security_model_uses: 1,
						extract_model: '@fast',
						extract_model_uses: ['x'],
						models_missing: [null, 5]
					},
					{
						url: null,
						agent_id: {},
						idle_timeout_seconds: { value: null, default: 'x' },
						api_key: { configured: true, source: null, unreadable: {} },
						editable: 0
					}
				],
				{ configured: false, addressBadge: false, missing: 'None\u00015' }
			],
			[
				[
					{
						configured: false,
						url: 1,
						converter_model: '@fast',
						security_model: '\ud83d\ude00a & bword',
						extract_model: null,
						extract_model_uses: 'azure/gpt-5.4'
					},
					{
						url: 'x',
						agent_id: { value: 2.5, source: null, default: null },
						api_key: { configured: '', source: 'deployment', last4: '', unreadable: ['x'] },
						editable: true,
						bounds: {}
					}
				],
				{
					configured: false,
					address: '1',
					addressBadge: true,
					inUse:
						'@fast\u0002\u0000\u0001\ud83d\ude00a & bword\u0002\u0000\u0001\u2014\u0002azure/gpt-5.4',
					missing: null
				}
			],
			[
				[
					{
						configured: '',
						url: 'http://pacod-gw:8080',
						converter_model: 'azure/gpt-5.4',
						converter_model_uses: '',
						security_model: '@fast',
						security_model_uses: 'azure/gpt-5.4',
						extract_model: '12',
						extract_model_uses: false
					},
					[]
				],
				{
					configured: false,
					address: 'http://pacod-gw:8080',
					addressBadge: false,
					inUse: 'azure/gpt-5.4\u0002\u0000\u0001@fast\u0002azure/gpt-5.4\u000112\u0002\u0000',
					missing: null
				}
			],
			[
				[
					{
						configured: 2.5,
						url: '12',
						converter_model: 7,
						converter_model_uses: true,
						security_model: '12',
						security_model_uses: '',
						extract_model: '@fast',
						extract_model_uses: '',
						models_missing: 'ab'
					},
					{
						url: 'x',
						agent_id: {},
						idle_timeout_seconds: { value: 10.0, source: 'console', default: 120.0 },
						api_key: { source: 'deployment', unreadable: '\ud83d\ude00word sp ' },
						bounds: {}
					}
				],
				{
					configured: true,
					address: '12',
					addressBadge: true,
					inUse: '7\u0002True\u000112\u0002\u0000\u0001@fast\u0002\u0000',
					missing: 'a\u0001b'
				}
			],
			[
				[
					{
						configured: false,
						url: {},
						converter_model: 0,
						converter_model_uses: null,
						security_model: true,
						security_model_uses: 7,
						extract_model: 'azure/gpt-5.4',
						extract_model_uses: ['x'],
						models_missing: ['a/b', '@fast']
					},
					{ url: null, agent_id: { value: 'agt_1', source: true, default: 0 }, editable: ['x'] }
				],
				{ configured: false, address: '\u2014', addressBadge: false, missing: 'a/b\u0001@fast' }
			],
			[
				[
					{
						configured: ['x'],
						url: [],
						converter_model: 1,
						converter_model_uses: 'azure/gpt-5.4',
						security_model: 1,
						security_model_uses: ['x'],
						extract_model: {},
						extract_model_uses: '',
						models_missing: "78it's\u00e9t\u00e9word"
					},
					{}
				],
				{
					configured: true,
					address: '\u2014',
					addressBadge: false,
					missing:
						"7\u00018\u0001i\u0001t\u0001'\u0001s\u0001\u00e9\u0001t\u0001\u00e9\u0001w\u0001o\u0001r\u0001d"
				}
			],
			[
				[
					{
						converter_model: 'azure/gpt-5.4',
						converter_model_uses: ['x'],
						security_model: 'azure/gpt-5.4',
						security_model_uses: 'azure/gpt-5.4',
						extract_model: 2.5
					},
					{ idle_timeout_seconds: { value: 10.0, source: 'none', default: 'x' }, editable: 2.5 }
				],
				{ configured: false, address: '\u2014', addressBadge: false, missing: null }
			],
			[
				[
					{
						configured: true,
						url: '',
						converter_model: '@fast',
						converter_model_uses: 'a/b?c=d&e#f',
						security_model: {},
						security_model_uses: 'azure/gpt-5.4',
						extract_model: '12',
						extract_model_uses: 1
					},
					{
						url: 'x',
						agent_id: {},
						idle_timeout_seconds: { value: 30.5, source: 'none', default: 300.0 },
						editable: false,
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					configured: true,
					address: '\u2014',
					addressBadge: true,
					inUse: '@fast\u0002a/b?c=d&e#f\u0001\u2014\u0002azure/gpt-5.4\u000112\u00021',
					missing: null
				}
			],
			[
				[
					{
						configured: false,
						url: '',
						converter_model: '@fast',
						security_model: "it's",
						extract_model: null,
						extract_model_uses: { a: 1 }
					},
					{
						url: null,
						agent_id: {},
						idle_timeout_seconds: { source: 1, default: 1.5 },
						editable: true,
						bounds: { idle_timeout_seconds: { min: 10.0, max: 1.5 } }
					}
				],
				{ configured: false, address: '\u2014', addressBadge: false, missing: null }
			],
			[
				[
					{
						url: '',
						converter_model: 0,
						converter_model_uses: 'azure/gpt-5.4',
						security_model: 'azure/gpt-5.4',
						security_model_uses: '',
						extract_model: '',
						extract_model_uses: '',
						models_missing: [null, 5]
					},
					{
						url: { value: 'http://gw:8080', source: 'none', default: '' },
						agent_id: {},
						idle_timeout_seconds: { value: 10.0, source: 'deployment' },
						api_key: { last4: 'abcd', unreadable: [] },
						editable: { a: 1 }
					}
				],
				{
					configured: false,
					address: '\u2014',
					addressBadge: true,
					addressSource: 'neutral:none',
					inUse: '\u2014\u0002azure/gpt-5.4\u0001azure/gpt-5.4\u0002\u0000\u0001\u2014\u0002\u0000',
					missing: 'None\u00015'
				}
			],
			[
				[
					{
						configured: '\u00e9t\u00e9',
						url: false,
						converter_model: null,
						converter_model_uses: { a: 1 },
						security_model: false,
						security_model_uses: '\ud83d\ude00',
						extract_model: ['x'],
						extract_model_uses: 1
					},
					{
						agent_id: { value: 'agt_1', source: 'console', default: '12' },
						idle_timeout_seconds: { value: true, source: 'deployment', default: 'x' },
						api_key: {
							configured: false,
							source: null,
							last4: '<b>x</b>',
							unreadable: 'a/b?c=d&e#f'
						},
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{ configured: true, address: '\u2014', addressBadge: false, missing: null }
			],
			[
				[
					{
						configured: true,
						url: 1,
						converter_model: null,
						security_model: '12',
						security_model_uses: { a: 1 },
						extract_model: '@fast',
						extract_model_uses: 'azure/gpt-5.4',
						models_missing: [null, 5]
					},
					{
						url: {},
						agent_id: { value: ['x'], source: true, default: [] },
						api_key: { configured: true, source: 'deployment', last4: "x'y(z)*!" },
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{ configured: true, address: '1', addressBadge: false, missing: 'None\u00015' }
			],
			[
				[
					{
						configured: 2.5,
						url: '12',
						converter_model: 'azure/gpt-5.4',
						converter_model_uses: 'azure/gpt-5.4',
						security_model: 0,
						security_model_uses: 'azure/gpt-5.4',
						models_missing: true
					},
					{
						agent_id: { value: 'agt_1', source: 'none', default: 7 },
						idle_timeout_seconds: { value: 'x', source: 'none', default: 1.5 },
						api_key: { configured: false, source: '', last4: 0, unreadable: 0 },
						editable: null,
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					configured: true,
					address: '12',
					addressBadge: false,
					inUse:
						'azure/gpt-5.4\u0002azure/gpt-5.4\u0001\u2014\u0002azure/gpt-5.4\u0001\u2014\u0002\u0000'
				}
			],
			[
				[
					{
						configured: 1,
						url: [],
						converter_model: true,
						security_model: { a: 1 },
						security_model_uses: '\u0422\u0435\u0441\u0442',
						extract_model: { a: 1 },
						extract_model_uses: false,
						models_missing: ['a/b', '@fast']
					},
					[]
				],
				{ configured: true, address: '\u2014', addressBadge: false, missing: 'a/b\u0001@fast' }
			],
			[
				[
					{
						url: '',
						converter_model: { a: 1 },
						converter_model_uses: { a: 1 },
						security_model: "it's\u00e9t\u00e9it's",
						extract_model: '@fast',
						extract_model_uses: '12',
						models_missing: '\ud83d\ude00\ud83d\ude00<b>x</b>'
					},
					{}
				],
				{
					configured: false,
					address: '\u2014',
					addressBadge: false,
					missing:
						'\ud83d\ude00\u0001\ud83d\ude00\u0001<\u0001b\u0001>\u0001x\u0001<\u0001/\u0001b\u0001>'
				}
			],
			[
				[
					{
						url: null,
						converter_model: 'azure/gpt-5.4',
						converter_model_uses: true,
						security_model: { a: 1 },
						security_model_uses: 0,
						models_missing: ['a/b', '@fast']
					},
					{
						url: {},
						agent_id: {},
						idle_timeout_seconds: { value: 120.0, source: 1, default: 120.0 },
						api_key: {
							configured: 2.5,
							source: true,
							last4: '\u0422\u0435\u0441\u0442',
							unreadable: '\u0422\u0435\u0441\u0442'
						},
						bounds: {}
					}
				],
				{ configured: false, address: '\u2014', addressBadge: false, missing: 'a/b\u0001@fast' }
			],
			[
				[
					{
						configured: ' sp \ud83d\ude00\ud83d\ude00a/b?c=d&e#f',
						url: '',
						converter_model: '12',
						converter_model_uses: ['x'],
						security_model: [],
						security_model_uses: '12',
						extract_model: '@fast',
						extract_model_uses: 2.5,
						models_missing: '12'
					},
					'x'
				],
				{ configured: true, address: '\u2014', missing: '1\u00012' }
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
			[[''], { kind: 'none' }],
			[
				[
					{
						mode: 'models',
						latency_ms: 0,
						models: false,
						templates: true,
						model: 7,
						model_served: '',
						cost: 0.0,
						request_id: '',
						error: " sp a & bx'y(z)*!"
					}
				],
				{ kind: 'error', error: " sp a & bx'y(z)*!" }
			],
			[
				[
					{
						ok: { a: 1 },
						mode: { a: 1 },
						latency_ms: 12,
						models: null,
						templates: true,
						model: ['x'],
						model_served: [],
						cost: { a: 1 },
						currency: " sp x'y(z)*!",
						request_id: 'req_1',
						error: ''
					}
				],
				{ kind: 'completion' }
			],
			[
				[
					{
						ok: true,
						mode: '',
						latency_ms: 340,
						templates: ['@fast'],
						model: 0,
						model_served: '',
						currency: '',
						request_id: ['x'],
						error: ''
					}
				],
				{ kind: 'completion' }
			],
			[
				[
					{
						ok: false,
						mode: 7,
						latency_ms: '',
						models: ['a/b', 'c'],
						templates: ['x'],
						model: 1,
						model_served: '12',
						cost: 0.5,
						currency: 'USD',
						request_id: true,
						error: 'The gateway did not answer'
					}
				],
				{ kind: 'error', error: 'The gateway did not answer' }
			],
			[[''], { kind: 'none' }],
			[
				[
					{
						ok: false,
						mode: '12',
						latency_ms: 12,
						models: '',
						templates: 2.5,
						model: 2.5,
						model_served: 'azure/gpt-5.4-mini',
						cost: {},
						currency: true,
						error: []
					}
				],
				{ kind: 'error', error: 'The test failed.' }
			],
			[
				[
					{
						ok: false,
						mode: false,
						latency_ms: 0,
						models: null,
						templates: "wordx'y(z)*!",
						model: [],
						model_served: 2.5,
						currency: 'EUR',
						request_id: true,
						error: 7
					}
				],
				{ kind: 'error', error: '7' }
			],
			[
				[
					{
						ok: {},
						mode: 2.5,
						models: 'ab',
						templates: ['@fast'],
						model: 'azure/gpt-5.4',
						model_served: 1,
						cost: false,
						currency: 'USD',
						request_id: '',
						error: 1
					}
				],
				{ kind: 'error', error: '1' }
			],
			[
				[
					{
						ok: true,
						mode: null,
						latency_ms: '',
						models: ['x'],
						model: 2.5,
						model_served: null,
						cost: 1e-7,
						currency: 'USD',
						error: ''
					}
				],
				{ kind: 'completion', completion: '2.5\u0002\u00020.000000\u0002USD\u0002\u0000' }
			],
			[
				[
					{
						ok: 'a/b?c=d&e#f',
						mode: false,
						latency_ms: 12,
						templates: 'cd',
						model: 'azure/gpt-5.4',
						model_served: [],
						cost: 0.0,
						currency: 2.5
					}
				],
				{
					kind: 'completion',
					completion: 'azure/gpt-5.4\u000212\u00020.000000\u00022.5\u0002\u0000'
				}
			],
			[
				[
					{
						ok: '',
						mode: {},
						latency_ms: 340,
						models: {},
						templates: 1,
						model: ['x'],
						cost: '<b>x</b>',
						currency: '12',
						request_id: 1
					}
				],
				{ kind: 'error', error: 'The test failed.' }
			],
			[
				[
					{
						ok: true,
						mode: true,
						latency_ms: 7,
						models: [],
						templates: {},
						model: [],
						cost: 1e-7,
						currency: '',
						request_id: false,
						error: 'The gateway did not answer'
					}
				],
				{ kind: 'completion' }
			],
			[
				[
					{
						mode: {},
						latency_ms: { a: 1 },
						templates: true,
						model: 1,
						model_served: { a: 1 },
						cost: {},
						currency: 'USD',
						request_id: { a: 1 }
					}
				],
				{ kind: 'error', error: 'The test failed.' }
			],
			[
				[
					{
						ok: null,
						mode: 'completion',
						latency_ms: 2.5,
						models: false,
						templates: ['x'],
						model: {},
						model_served: {},
						cost: 1e-7,
						currency: '',
						request_id: '',
						error: ''
					}
				],
				{ kind: 'error', error: 'The test failed.' }
			],
			[[{}], { kind: 'none' }],
			[
				[
					{
						mode: 'models',
						latency_ms: ' sp ',
						templates: [],
						model: { a: 1 },
						model_served: 'azure/gpt-5.4-mini',
						cost: 2.5,
						currency: 'EUR',
						request_id: {},
						error: {}
					}
				],
				{ kind: 'error', error: 'The test failed.' }
			],
			[
				[
					{
						ok: false,
						mode: 'completion',
						latency_ms: 12,
						models: {},
						templates: 7,
						model: false,
						model_served: 'azure/gpt-5.4-mini',
						cost: '12',
						currency: { a: 1 },
						error: ''
					}
				],
				{ kind: 'error', error: 'The test failed.' }
			],
			[
				[
					{
						ok: '',
						models: { a: 1 },
						templates: [],
						model: 1,
						model_served: ['x'],
						cost: 0.5,
						currency: 'EUR',
						request_id: ''
					}
				],
				{ kind: 'error', error: 'The test failed.' }
			],
			[
				[
					{
						ok: true,
						mode: '',
						latency_ms: 340,
						models: ['a/b', 'c'],
						model: true,
						model_served: 0,
						cost: ['x'],
						error: "x'y(z)*!"
					}
				],
				{ kind: 'completion' }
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
				[
					{
						agent_id: { value: 'agt_1', source: null, default: 'a/b?c=d&e#f' },
						idle_timeout_seconds: { value: 120.0, source: null, default: true },
						api_key: { configured: true, source: 'deployment', last4: 'abcd' },
						editable: false,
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
					'agent.deployment': 'a/b?c=d&e#f',
					'agent.ownSet': false,
					'idle.value': '120.0',
					'idle.badge': 'neutral:none',
					'idle.deployment': 'True',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:deployment',
					'key.line': "yes\u0002abcd\u0002the deployment's",
					'key.ownSet': false,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[
					{
						url: null,
						agent_id: { value: '12', source: 1, default: 0 },
						api_key: { configured: {}, source: true, last4: null },
						editable: true,
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					present: true,
					'agent.value': '12',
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
			[[0], { present: false }],
			[
				[
					{
						url: null,
						agent_id: {},
						idle_timeout_seconds: { value: 120.0, source: 1, default: 120.0 },
						api_key: { configured: true, source: 1, last4: 'abcd', unreadable: true },
						editable: null,
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					present: true,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '120.0',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120.0',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'yes\u0002abcd\u0002saved here',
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
						idle_timeout_seconds: { source: 'none', default: true },
						api_key: {
							configured: 1,
							source: 'none',
							last4: '\u0422\u0435\u0441\u0442',
							unreadable: false
						},
						editable: '12',
						bounds: { idle_timeout_seconds: { min: 10.0, max: true } }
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
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': 'True',
					'idle.ownSet': false,
					'idle.bounds': '10.0\u0002True',
					'key.badge': 'neutral:none',
					'key.line': 'yes\u0002\u0422\u0435\u0441\u0442\u0002saved here',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: true
				}
			],
			[
				[
					{
						agent_id: {},
						idle_timeout_seconds: { value: 'x', source: null, default: 'x' },
						api_key: { configured: false, source: 'console', last4: '', unreadable: 2.5 },
						bounds: { idle_timeout_seconds: { min: 1.5, max: null } }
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
					'idle.value': 'x',
					'idle.badge': 'neutral:none',
					'idle.deployment': 'x',
					'idle.ownSet': false,
					'idle.bounds': '1.5\u0002None',
					'key.badge': 'info:set here',
					'key.line': 'unreadable',
					'key.ownSet': true,
					'key.unreadable': true,
					editable: false
				}
			],
			[
				[
					{
						url: null,
						agent_id: { value: { a: 1 }, source: '', default: '' },
						api_key: { configured: null, source: 1, last4: null, unreadable: true },
						editable: { a: 1 },
						bounds: { idle_timeout_seconds: { min: 1.5, max: 600.0 } }
					}
				],
				{
					present: true,
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '1.5\u0002600.0',
					'key.badge': 'neutral:none',
					'key.line': 'unreadable',
					'key.ownSet': false,
					'key.unreadable': true,
					editable: true
				}
			],
			[
				[
					{
						url: null,
						idle_timeout_seconds: { value: 'x', source: 'none', default: '' },
						api_key: { configured: '', source: 1, last4: null, unreadable: 'word' },
						editable: [],
						bounds: { idle_timeout_seconds: {} }
					}
				],
				{
					present: true,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': 'x',
					'idle.badge': 'neutral:none',
					'idle.deployment': '',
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
						agent_id: { value: { a: 1 }, source: null, default: '' },
						idle_timeout_seconds: { source: 'console' },
						api_key: { configured: 0, last4: false, unreadable: '12' },
						editable: false,
						bounds: { idle_timeout_seconds: { min: 'x', max: 900.0 } }
					}
				],
				{
					present: true,
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'info:set here',
					'idle.deployment': '120',
					'idle.ownSet': true,
					'idle.bounds': 'x\u0002900.0',
					'key.badge': 'neutral:none',
					'key.line': 'unreadable',
					'key.ownSet': false,
					'key.unreadable': true,
					editable: false
				}
			],
			[[0], { present: false }],
			[
				[
					{
						url: { value: false, source: 'none', default: 'http://pacod-gw:8080' },
						agent_id: {},
						idle_timeout_seconds: { value: 120.0, source: 'console', default: true },
						api_key: { configured: false, source: 1, last4: 7, unreadable: false },
						editable: 7,
						bounds: {}
					}
				],
				{
					present: true,
					overridden: true,
					'url.value': 'False',
					'url.badge': 'neutral:none',
					'url.deployment': 'http://pacod-gw:8080',
					'url.ownSet': false,
					'agent.value': '',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '120.0',
					'idle.badge': 'info:set here',
					'idle.deployment': 'True',
					'idle.ownSet': true,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'none',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: true
				}
			],
			[['x'], { present: true }],
			[
				[
					{
						url: {},
						agent_id: { value: 0, source: '', default: 'agt_0' },
						idle_timeout_seconds: { value: 10.0, source: '', default: null },
						api_key: { configured: {}, last4: '\ud83d\ude00a/b?c=d&e#f', unreadable: '12' },
						editable: true,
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
					'agent.value': '0',
					'agent.badge': 'neutral:none',
					'agent.deployment': 'agt_0',
					'agent.ownSet': false,
					'idle.value': '10.0',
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
			[
				[
					{
						agent_id: { value: 7, source: true, default: {} },
						idle_timeout_seconds: { value: 120.0, source: 'console', default: 120.0 },
						api_key: { configured: { a: 1 }, source: 'console', last4: '', unreadable: {} },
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
					'agent.value': '7',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '120.0',
					'idle.badge': 'info:set here',
					'idle.deployment': '120.0',
					'idle.ownSet': true,
					'idle.bounds': '10\u0002900',
					'key.badge': 'info:set here',
					'key.line': 'yes\u0002\u0000\u0002saved here',
					'key.ownSet': true,
					'key.unreadable': false,
					editable: false
				}
			],
			[
				[
					{
						url: { value: { a: 1 }, source: 'console', default: ['x'] },
						agent_id: { value: {}, source: 'deployment', default: null },
						idle_timeout_seconds: { value: 10.0, source: true },
						api_key: { configured: false, source: 'deployment', last4: true, unreadable: 0 },
						editable: '12',
						bounds: {}
					}
				],
				{
					present: true,
					overridden: true,
					'url.badge': 'info:set here',
					'url.ownSet': true,
					'agent.badge': 'neutral:deployment',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '10.0',
					'idle.badge': 'neutral:none',
					'idle.deployment': '120',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:deployment',
					'key.line': 'none',
					'key.ownSet': false,
					'key.unreadable': false,
					editable: true
				}
			],
			[
				[
					{
						url: {},
						agent_id: { value: ['x'], source: 'deployment', default: 0 },
						idle_timeout_seconds: { default: 300.0 },
						editable: {}
					}
				],
				{
					present: true,
					overridden: false,
					'url.value': '',
					'url.badge': 'neutral:none',
					'url.deployment': '\u2014',
					'url.ownSet': false,
					'agent.badge': 'neutral:deployment',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '300.0',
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
				[
					{
						url: null,
						agent_id: { value: 'agt_1', source: true, default: null },
						idle_timeout_seconds: { source: 'none', default: 300.0 },
						api_key: { configured: true, source: true, last4: ['x'], unreadable: 1 },
						editable: 7,
						bounds: { idle_timeout_seconds: { min: null, max: 1.5 } }
					}
				],
				{
					present: true,
					'agent.value': 'agt_1',
					'agent.badge': 'neutral:none',
					'agent.deployment': '\u2014',
					'agent.ownSet': false,
					'idle.value': '',
					'idle.badge': 'neutral:none',
					'idle.deployment': '300.0',
					'idle.ownSet': false,
					'idle.bounds': 'None\u00021.5',
					'key.badge': 'neutral:none',
					'key.ownSet': false,
					'key.unreadable': true,
					editable: true
				}
			],
			[
				[
					{
						agent_id: { value: 'agt_1', source: '', default: 'agt_0' },
						idle_timeout_seconds: { value: 120.0, source: true, default: 300.0 },
						api_key: { source: 1, last4: 7, unreadable: ['x'] },
						editable: true,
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
					'agent.deployment': 'agt_0',
					'agent.ownSet': false,
					'idle.value': '120.0',
					'idle.badge': 'neutral:none',
					'idle.deployment': '300.0',
					'idle.ownSet': false,
					'idle.bounds': '10\u0002900',
					'key.badge': 'neutral:none',
					'key.line': 'unreadable',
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
						api_key: { configured: false, source: '', last4: 7, unreadable: [] },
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
						effective: {
							security_model: true,
							extract_model: 'glm/4',
							assist_model: 'x',
							converter_max_tokens: 1500,
							extract_max_tokens: '12',
							converter_temperature: 'x',
							converter_temperature_enabled: []
						},
						available_models: 'ab',
						templates: {},
						managed: ['extract_model'],
						broker_models: ['s']
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0001\u0003',
					extract:
						'1\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0001\u0003glm/4\u0002glm/4 (current)\u00021',
					assist:
						"\u0003\u0002The reading's model (glm/4)\u0002\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003\u0001\u0003x\u0002x (current)\u00021",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '1\u0002',
					extractTokens: '12',
					converterTokens: '1500',
					temperature: 'x',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							security_model: 1,
							extract_model: { a: 1 },
							assist_model: null,
							extract_max_tokens: 7,
							converter_temperature: 0.0,
							converter_temperature_enabled: ''
						},
						available_models: 'ab',
						templates: { '@fast': null },
						managed: ['extract_max_tokens', 'converter_model'],
						broker_models: [
							{ name: 'deepseek/chat', price: '12', usable: false },
							{ name: 'x', usable: true }
						],
						broker_error: ''
					}
				],
				{
					conversion:
						'1\u0003\u0003\u0003a\u0002a\u0002\u0001b\u0002b\u0002\u0001\u0003deepseek/chat (12)\u0001\u0003',
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u00021',
					extractTokens: '7',
					converterTokens: '64000',
					temperature: '0.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							security_model: '@fast',
							extract_model: 'x',
							assist_model: 'glm/4',
							converter_max_tokens: 64000,
							extract_max_tokens: '12',
							converter_temperature: '',
							converter_temperature_enabled: false
						},
						env_default: {
							converter_model: 'x',
							security_model: '@fast',
							extract_model: '',
							assist_model: 'x',
							converter_temperature: null,
							converter_temperature_enabled: false
						},
						available_models: {},
						templates: ['@fast'],
						broker_models: ['s'],
						broker_error: 1
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0001\u0003x\u0002x (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0001\u0003@fast\u0002@fast (current)\u00021',
					extract: '\u0003\u0003\u0003\u0003\u0001\u0003x\u0002x (current)\u00021',
					assist: '\u0003\u0003\u0003\u0003\u0001\u0003glm/4\u0002glm/4 (current)\u00021',
					brokerError: '1',
					defaults: 'x\u0002@fast\u0002\u0002x',
					managed: '\u0002',
					extractTokens: '12',
					converterTokens: '64000',
					temperature: '',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'x',
							extract_model: 'x',
							assist_model: '@fast',
							converter_temperature: 1.0,
							converter_temperature_enabled: '12'
						},
						env_default: {
							converter_model: 'azure/gpt-5.4',
							security_model: 'gemini/flash',
							extract_model: null,
							assist_model: null,
							converter_max_tokens: 1500,
							extract_max_tokens: true,
							converter_temperature: 1.0,
							converter_temperature_enabled: 2.5
						},
						available_models: {},
						templates: { '@fast': ['x'] },
						managed: ['extract_model'],
						broker_models: [
							{ name: 'deepseek/chat', price: '<b>x</b>', usable: [] },
							{ name: 'x', usable: true }
						],
						broker_error: false
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003\u0003deepseek/chat (<b>x</b>)\u0001\u0003x\u0002x (current)\u00021',
					security:
						'\u0003\u0003\u0003\u0003deepseek/chat (<b>x</b>)\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					extract:
						'1\u0003\u0003\u0003\u0003deepseek/chat (<b>x</b>)\u0001\u0003x\u0002x (current)\u00021',
					assist:
						"\u0003\u0002The reading's model (x)\u0002\u0003\u0003\u0003deepseek/chat (<b>x</b>)\u0001\u0003@fast\u0002@fast (current)\u00021",
					brokerError: null,
					defaults: 'azure/gpt-5.4\u0002gemini/flash\u0002None\u0002\u0000',
					managed: '1\u0002',
					extractTokens: 'True',
					converterTokens: '1500',
					temperature: '1.0',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'azure/gpt-5.4',
							security_model: '@fast',
							extract_model: '12',
							assist_model: { a: 1 },
							converter_max_tokens: null,
							extract_max_tokens: 0,
							converter_temperature: 1.0,
							converter_temperature_enabled: []
						},
						env_default: {
							converter_model: 'glm/4',
							extract_model: 'glm/4',
							assist_model: 'x',
							converter_max_tokens: 1,
							converter_temperature: 0.0,
							converter_temperature_enabled: 2.5
						},
						available_models: ['gemini/flash'],
						templates: {},
						broker_models: ['s'],
						broker_error: ''
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003gemini/flash\u0002gemini/flash\u0002\u0001\u0003\u0001\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					security:
						'\u0003\u0003\u0003gemini/flash\u0002gemini/flash\u0002\u0001\u0003\u0001\u0003@fast\u0002@fast (current)\u00021',
					extract:
						'\u0003\u0003\u0003gemini/flash\u0002gemini/flash\u0002\u0001\u0003\u0001\u000312\u000212 (current)\u00021',
					brokerError: null,
					defaults: 'glm/4\u0002\u2014\u0002glm/4\u0002x',
					managed: '\u0002',
					extractTokens: '0',
					converterTokens: 'None',
					temperature: '1.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 7,
							security_model: null,
							extract_model: null,
							assist_model: true,
							converter_max_tokens: null,
							extract_max_tokens: 32000,
							converter_temperature: 0.0,
							converter_temperature_enabled: []
						},
						env_default: {
							converter_model: null,
							security_model: 'x',
							assist_model: 'glm/4',
							converter_max_tokens: 64000,
							converter_temperature: 0.2,
							converter_temperature_enabled: 2.5
						},
						managed: ['extract_model'],
						broker_models: ['s'],
						broker_error: ''
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0001\u00037\u00027 (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0001\u0003x\u0002x (current)\u00021',
					extract: '1\u0003\u0003\u0003\u0003\u0001\u0003',
					assist: '\u0003\u0003\u0003\u0003\u0001\u0003True\u0002True (current)\u00021',
					brokerError: null,
					defaults: 'None\u0002x\u0002\u2014\u0002glm/4',
					managed: '1\u0002',
					extractTokens: '32000',
					converterTokens: 'None',
					temperature: '0.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: ['x'],
							security_model: 2.5,
							extract_model: 'x',
							assist_model: '@fast',
							extract_max_tokens: '',
							converter_temperature: 1.0,
							converter_temperature_enabled: false
						},
						env_default: {
							converter_model: 'x',
							extract_model: 'x',
							assist_model: 'gemini/flash',
							converter_max_tokens: 7,
							extract_max_tokens: '12',
							converter_temperature: 'x',
							converter_temperature_enabled: '12'
						},
						available_models: {},
						templates: ['@fast'],
						managed: ['extract_model'],
						broker_models: ['s']
					}
				],
				{
					security: '\u0003\u0003\u0003\u0003\u0001\u00032.5\u00022.5 (current)\u00021',
					extract: '1\u0003\u0003\u0003\u0003\u0001\u0003x\u0002x (current)\u00021',
					assist: '\u0003\u0003\u0003\u0003\u0001\u0003@fast\u0002@fast (current)\u00021',
					brokerError: null,
					defaults: 'x\u0002\u2014\u0002x\u0002gemini/flash',
					managed: '1\u0002',
					extractTokens: '',
					converterTokens: '7',
					temperature: '1.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: 7,
						env_default: true,
						available_models: {},
						managed: 'extract_model_x',
						broker_models: [],
						broker_error: 'broker down'
					}
				],
				{ brokerError: 'broker down', managed: '1\u0002' }
			],
			[
				[
					{
						env_default: {
							converter_model: 'azure/gpt-5.4',
							assist_model: 'glm/4',
							converter_max_tokens: ['x'],
							extract_max_tokens: false,
							converter_temperature: 0.2,
							converter_temperature_enabled: { a: 1 }
						},
						available_models: [5, null, 'x'],
						templates: ['@fast'],
						managed: 'extract_model_x',
						broker_models: [],
						broker_error: false
					}
				],
				{
					conversion:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					security:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003',
					extract:
						'1\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003',
					assist:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003glm/4\u0002glm/4 (current)\u00021',
					brokerError: null,
					defaults: 'azure/gpt-5.4\u0002\u2014\u0002\u2014\u0002glm/4',
					managed: '1\u0002',
					extractTokens: 'False',
					temperature: '0.2',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'x',
							extract_model: 'azure/gpt-5.4',
							assist_model: '@fast',
							converter_temperature: 0.0
						},
						env_default: {
							converter_model: 'gemini/flash',
							security_model: null,
							extract_model: 'x',
							assist_model: 'gemini/flash',
							converter_max_tokens: 64000,
							extract_max_tokens: 'a/b?c=d&e#f',
							converter_temperature: 0.0,
							converter_temperature_enabled: '\u00e9t\u00e9'
						},
						available_models: {},
						templates: ['@fast'],
						managed: 'extract_model_x',
						broker_models: [],
						broker_error: ''
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0003x\u0002x (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0003',
					extract:
						'1\u0003\u0003\u0003\u0003\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					assist: '\u0003\u0003\u0003\u0003\u0003@fast\u0002@fast (current)\u00021',
					brokerError: null,
					defaults: 'gemini/flash\u0002None\u0002x\u0002gemini/flash',
					managed: '1\u0002',
					extractTokens: 'a/b?c=d&e#f',
					converterTokens: '64000',
					temperature: '0.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: '<b>x</b>',
							security_model: '@fast',
							extract_model: 'azure/gpt-5.4',
							converter_max_tokens: 7,
							extract_max_tokens: 7,
							converter_temperature: 1.5,
							converter_temperature_enabled: false
						},
						available_models: [5, null, 'x'],
						managed: [],
						broker_models: { k: 1 },
						broker_error: ''
					}
				],
				{
					conversion:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u0003<b>x</b>\u0002<b>x</b> (current)\u00021',
					security:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u0003@fast\u0002@fast (current)\u00021',
					extract:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					assist:
						"\u0003\u0002The reading's model (azure/gpt-5.4)\u00021\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u0003",
					brokerError: null,
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '7',
					converterTokens: '7',
					temperature: '1.5',
					temperatureOn: false
				}
			],
			[
				[
					{
						env_default: {
							security_model: null,
							extract_model: '',
							assist_model: 'azure/gpt-5.4',
							converter_max_tokens: false,
							extract_max_tokens: ['x'],
							converter_temperature: 1.0,
							converter_temperature_enabled: true
						},
						available_models: {},
						templates: '@fast',
						managed: 'extract_model_x',
						broker_models: [
							{ name: 'deepseek/chat', price: '', usable: '12' },
							{ name: 'x', usable: true }
						],
						broker_error: ''
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0003',
					security: '\u0003\u0003\u0003\u0003\u0003',
					extract: '1\u0003\u0003\u0003\u0003\u0003',
					assist: '\u0003\u0003\u0003\u0003\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					brokerError: null,
					defaults: '\u2014\u0002None\u0002\u0002azure/gpt-5.4',
					managed: '1\u0002',
					converterTokens: 'False',
					temperature: '1.0',
					temperatureOn: false
				}
			],
			[
				[
					{
						env_default: {
							converter_model: 'glm/4',
							security_model: 'glm/4',
							extract_model: 'glm/4',
							assist_model: '',
							converter_max_tokens: null,
							extract_max_tokens: 0,
							converter_temperature: true
						},
						templates: { '@fast': {} },
						broker_models: ['s'],
						broker_error: ''
					}
				],
				{
					conversion: '\u0003\u0003\u0003\u0003\u0001\u0003glm/4\u0002glm/4 (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0001\u0003glm/4\u0002glm/4 (current)\u00021',
					extract: '\u0003\u0003\u0003\u0003\u0001\u0003glm/4\u0002glm/4 (current)\u00021',
					assist: "\u0003\u0002The reading's model (glm/4)\u00021\u0003\u0003\u0003\u0001\u0003",
					brokerError: null,
					defaults: 'glm/4\u0002glm/4\u0002glm/4\u0002\u0000',
					managed: '\u0002',
					extractTokens: '0',
					converterTokens: 'None',
					temperature: 'True',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 1,
							security_model: null,
							extract_model: false,
							assist_model: 2.5,
							converter_max_tokens: 7,
							extract_max_tokens: '',
							converter_temperature: 0.2,
							converter_temperature_enabled: true
						},
						env_default: {
							converter_model: null,
							assist_model: 'azure/gpt-5.4',
							converter_max_tokens: 0,
							converter_temperature_enabled: true
						},
						available_models: ['gemini/flash'],
						templates: '@fast',
						managed: ['extract_max_tokens', 'converter_model'],
						broker_models: [
							{ name: 'deepseek/chat', price: '$1/M', usable: false },
							{ name: 'x', usable: true }
						],
						broker_error: false
					}
				],
				{
					conversion:
						'1\u0003\u0003\u0003gemini/flash\u0002gemini/flash\u0002\u0001\u0003deepseek/chat ($1/M)\u0001\u00031\u00021 (current)\u00021',
					security:
						'\u0003\u0003\u0003gemini/flash\u0002gemini/flash\u0002\u0001\u0003deepseek/chat ($1/M)\u0001\u0003',
					extract:
						'\u0003\u0003\u0003gemini/flash\u0002gemini/flash\u0002\u0001\u0003deepseek/chat ($1/M)\u0001\u0003',
					assist:
						'\u0003\u0003\u0003gemini/flash\u0002gemini/flash\u0002\u0001\u0003deepseek/chat ($1/M)\u0001\u00032.5\u00022.5 (current)\u00021',
					brokerError: null,
					defaults: 'None\u0002\u2014\u0002\u2014\u0002azure/gpt-5.4',
					managed: '\u00021',
					extractTokens: '',
					converterTokens: '7',
					temperature: '0.2',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: {
							converter_model: {},
							security_model: 'azure/gpt-5.4',
							extract_model: 'glm/4',
							assist_model: 7,
							converter_max_tokens: { a: 1 },
							extract_max_tokens: ['x'],
							converter_temperature: 0.2,
							converter_temperature_enabled: 1
						},
						env_default: {
							converter_model: 'gemini/flash',
							security_model: '@fast',
							extract_model: '@fast',
							assist_model: '',
							converter_max_tokens: '',
							converter_temperature: 0.2,
							converter_temperature_enabled: null
						},
						available_models: [5, null, 'x'],
						templates: {},
						managed: { assist_model: 1 },
						broker_models: [],
						broker_error: {}
					}
				],
				{
					conversion:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					security:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					extract:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0003glm/4\u0002glm/4 (current)\u00021',
					assist:
						"1\u0003\u0002The reading's model (glm/4)\u0002\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u00037\u00027 (current)\u00021",
					brokerError: null,
					defaults: 'gemini/flash\u0002@fast\u0002@fast\u0002\u0000',
					managed: '\u0002',
					temperature: '0.2',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: {
							converter_model: 2.5,
							security_model: '',
							extract_model: 7,
							assist_model: 'x',
							extract_max_tokens: false,
							converter_temperature: 0.0,
							converter_temperature_enabled: 1
						},
						env_default: {
							converter_model: 'glm/4',
							security_model: 'glm/4',
							extract_model: '',
							converter_max_tokens: 64000,
							extract_max_tokens: '12',
							converter_temperature: true,
							converter_temperature_enabled: 1
						},
						available_models: [5, null, 'x'],
						templates: ['@fast'],
						managed: ['extract_max_tokens', 'converter_model'],
						broker_models: { k: 1 },
						broker_error: '12'
					}
				],
				{
					conversion:
						'1\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u00032.5\u00022.5 (current)\u00021',
					security:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u0003glm/4\u0002glm/4 (current)\u00021',
					extract:
						'\u0003\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u0002\u0001\u0003\u0001\u00037\u00027 (current)\u00021',
					assist:
						"\u0003\u0002The reading's model (7)\u0002\u0003\u00035\u00025\u0002\u0001None\u0002None\u0002\u0001x\u0002x\u00021\u0001\u0003\u0001\u0003",
					brokerError: '12',
					defaults: 'glm/4\u0002glm/4\u0002\u0002\u0000',
					managed: '\u00021',
					extractTokens: 'False',
					converterTokens: '64000',
					temperature: '0.0',
					temperatureOn: true
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'azure/gpt-5.4',
							security_model: 'gemini/flash',
							assist_model: ' sp ',
							converter_max_tokens: { a: 1 },
							extract_max_tokens: 32000,
							converter_temperature: 'x',
							converter_temperature_enabled: ''
						},
						available_models: {},
						templates: ['@fast'],
						managed: ['extract_model'],
						broker_models: ['s'],
						broker_error: 'broker down'
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003\u0003\u0001\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					security:
						'\u0003\u0003\u0003\u0003\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					extract: '1\u0003\u0003\u0003\u0003\u0001\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u0002\u0003\u0003\u0003\u0001\u0003 sp \u0002 sp  (current)\u00021",
					brokerError: 'broker down',
					defaults: '\u2014\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '1\u0002',
					extractTokens: '32000',
					temperature: 'x',
					temperatureOn: false
				}
			],
			[
				[
					{
						env_default: {
							converter_model: '',
							assist_model: null,
							extract_max_tokens: 32000,
							converter_temperature: null,
							converter_temperature_enabled: true
						},
						available_models: ['x', 'glm/4', 'azure/gpt-5.4'],
						templates: '@fast',
						broker_models: { k: 1 },
						broker_error: ['x']
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u0002\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0001\u0003',
					security:
						'\u0003\u0003\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u0002\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0001\u0003',
					extract:
						'\u0003\u0003\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u0002\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0001\u0003',
					assist:
						"\u0003\u0002The reading's model (\u2014)\u00021\u0003\u0003x\u0002x\u0002\u0001glm/4\u0002glm/4\u0002\u0001azure/gpt-5.4\u0002azure/gpt-5.4\u0002\u0001\u0003\u0001\u0003",
					defaults: '\u0002\u2014\u0002\u2014\u0002\u0000',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '64000',
					temperature: 'None',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'azure/gpt-5.4',
							extract_model: 'gemini/flash',
							assist_model: 'gemini/flash',
							converter_max_tokens: 1,
							extract_max_tokens: 32000,
							converter_temperature: true
						},
						env_default: {
							converter_model: '@fast',
							security_model: 'azure/gpt-5.4',
							assist_model: 'gemini/flash',
							converter_max_tokens: 1,
							extract_max_tokens: '65wordword',
							converter_temperature_enabled: ''
						},
						available_models: ['@fast', 'x'],
						templates: '@fast',
						managed: { assist_model: 1 },
						broker_models: { k: 1 },
						broker_error: '12'
					}
				],
				{
					conversion:
						'\u0003\u0003@fast\u0002@fast \u2014 uses \u0002\u0001\u0003x\u0002x\u0002\u0001\u0003\u0001\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					security:
						'\u0003\u0003@fast\u0002@fast \u2014 uses \u0002\u0001\u0003x\u0002x\u0002\u0001\u0003\u0001\u0003azure/gpt-5.4\u0002azure/gpt-5.4 (current)\u00021',
					extract:
						'\u0003\u0003@fast\u0002@fast \u2014 uses \u0002\u0001\u0003x\u0002x\u0002\u0001\u0003\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					assist:
						'1\u0003\u0003@fast\u0002@fast \u2014 uses \u0002\u0001\u0003x\u0002x\u0002\u0001\u0003\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					brokerError: '12',
					defaults: '@fast\u0002azure/gpt-5.4\u0002\u2014\u0002gemini/flash',
					managed: '\u0002',
					extractTokens: '32000',
					converterTokens: '1',
					temperature: 'True',
					temperatureOn: false
				}
			],
			[
				[
					{
						effective: {
							converter_model: 'gemini/flash',
							security_model: true,
							extract_model: 'x',
							assist_model: 'x',
							converter_max_tokens: true,
							extract_max_tokens: '12',
							converter_temperature: 1.0,
							converter_temperature_enabled: 'word'
						},
						env_default: {
							converter_model: null,
							security_model: 'azure/gpt-5.4',
							extract_model: null,
							converter_max_tokens: ['x'],
							extract_max_tokens: { a: 1 },
							converter_temperature: '',
							converter_temperature_enabled: false
						},
						available_models: [],
						templates: '@fast',
						managed: 'extract_model_x',
						broker_models: { k: 1 },
						broker_error: 0
					}
				],
				{
					conversion:
						'\u0003\u0003\u0003\u0003\u0001\u0003gemini/flash\u0002gemini/flash (current)\u00021',
					security: '\u0003\u0003\u0003\u0003\u0001\u0003True\u0002True (current)\u00021',
					extract: '1\u0003\u0003\u0003\u0003\u0001\u0003x\u0002x (current)\u00021',
					assist:
						"\u0003\u0002The reading's model (x)\u0002\u0003\u0003\u0003\u0001\u0003x\u0002x (current)\u00021",
					brokerError: null,
					defaults: 'None\u0002azure/gpt-5.4\u0002None\u0002\u0000',
					managed: '1\u0002',
					extractTokens: '12',
					converterTokens: 'True',
					temperature: '1.0',
					temperatureOn: true
				}
			]
		];
		for (const [given, parts] of cases) {
			const made = ai.modelsOf(given[0]);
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
				[
					{
						prompts: [
							{
								id: 2.5,
								label: '12',
								description: '72word',
								value: "\u0422\u0435\u0441\u0442\ud83d\ude0078x'y(z)*!",
								overridden: false,
								managed: 7
							},
							{ id: '', description: 7, value: true, overridden: true, managed: 0 }
						]
					}
				],
				{
					prompts:
						"2.5\u000212\u000272word\u0002\u0422\u0435\u0441\u0442\ud83d\ude0078x'y(z)*!\u00021\u0002info:reading agent\u0001\u0002\u00027\u0002True\u0002\u0002info:custom\u0001"
				}
			],
			[[{ prompts: [null] }], { prompts: '\u0002\u0002\u0002\u0002\u0002neutral:default\u0001' }],
			[
				[{ prompts: 'ab' }],
				{
					prompts:
						'\u0002\u0002\u0002\u0002\u0002neutral:default\u0001\u0002\u0002\u0002\u0002\u0002neutral:default\u0001'
				}
			],
			[[{ prompts: [] }], { prompts: '' }],
			[[{ prompts: [] }], { prompts: '' }],
			[
				[{ prompts: { converter: 1 } }],
				{ prompts: '\u0002\u0002\u0002\u0002\u0002neutral:default\u0001' }
			],
			[[{ prompts: [] }], { prompts: '' }],
			[
				[
					{
						prompts: [
							5,
							{
								id: 'converter',
								label: 'line 1\n  line 2\n',
								description: '',
								value: 0,
								overridden: 7,
								managed: true
							}
						]
					}
				],
				{
					prompts:
						'\u0002\u0002\u0002\u0002\u0002neutral:default\u0001converter\u0002line 1\n  line 2\n\u0002\u00020\u00021\u0002info:reading agent\u0001'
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
						day: { input_tokens: 3, output_tokens: 0, cached_tokens: 3 },
						week: { cost_usd: true, input_tokens: 3, cached_tokens: null, event_count: 0 },
						month: true
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '0',
					'hour.calls': '0',
					'day.cost': '0.0000',
					'day.tokens': '6',
					'day.calls': '0',
					'week.cost': '1.0000',
					'week.calls': '0'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: 7,
							input_tokens: { a: 1 },
							output_tokens: 12345,
							cached_tokens: 12345
						},
						week: {
							cost_usd: 12.5,
							input_tokens: 1,
							output_tokens: '12',
							cached_tokens: null,
							event_count: null
						},
						month: {
							cost_usd: 0,
							input_tokens: 0,
							output_tokens: 3,
							cached_tokens: '12',
							event_count: { a: 1 }
						}
					}
				],
				{
					'hour.cost': '7.0000',
					'hour.calls': '0',
					'day.cost': '0.0000',
					'day.tokens': '0',
					'day.calls': '0',
					'week.cost': '12.5000',
					'week.calls': 'None',
					'month.cost': '0.0000'
				}
			],
			[
				[
					{
						day: 2.5,
						week: {
							cost_usd: 2.5,
							input_tokens: 12345,
							output_tokens: 0,
							cached_tokens: 7,
							event_count: 0
						},
						month: {
							cost_usd: 0.0,
							input_tokens: null,
							output_tokens: 0,
							cached_tokens: 3,
							event_count: 12345
						}
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '0',
					'hour.calls': '0',
					'week.cost': '2.5000',
					'week.tokens': '12352',
					'week.calls': '0',
					'month.cost': '0.0000',
					'month.calls': '12345'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: false,
							input_tokens: 12345,
							output_tokens: 2.5,
							cached_tokens: false,
							event_count: '12'
						},
						day: [],
						week: null,
						month: { input_tokens: 0, output_tokens: ['x'], cached_tokens: 12345, event_count: 3 }
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '12347.5',
					'hour.calls': '12',
					'month.cost': '0.0000',
					'month.calls': '3'
				}
			],
			[
				[
					{
						day: { cost_usd: 1e-7, input_tokens: 0, output_tokens: '12', event_count: 0 },
						week: { cost_usd: { a: 1 }, input_tokens: 1, output_tokens: 2.5, cached_tokens: 12345 },
						month: true
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '0',
					'hour.calls': '0',
					'day.cost': '0.0000',
					'day.calls': '0',
					'week.tokens': '12348.5',
					'week.calls': '0'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: 1e-7,
							output_tokens: {},
							cached_tokens: 'word\u0422\u0435\u0441\u0442',
							event_count: null
						},
						day: {
							cost_usd: 7,
							input_tokens: 3,
							output_tokens: '',
							cached_tokens: 12345,
							event_count: { a: 1 }
						},
						week: {
							cost_usd: 12.5,
							input_tokens: '12',
							output_tokens: { a: 1 },
							cached_tokens: 0,
							event_count: '12'
						},
						month: {
							cost_usd: 12.5,
							input_tokens: 3,
							output_tokens: { a: 1 },
							cached_tokens: { a: 1 },
							event_count: 2.5
						}
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.calls': 'None',
					'day.cost': '7.0000',
					'week.cost': '12.5000',
					'week.calls': '12',
					'month.cost': '12.5000',
					'month.calls': '2.5'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: 0.0,
							input_tokens: 0,
							output_tokens: 0,
							cached_tokens: true,
							event_count: 2.5
						},
						day: '12',
						month: {
							cost_usd: 'a & b',
							input_tokens: 3,
							output_tokens: 7,
							cached_tokens: 2.5,
							event_count: 12345
						}
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '1',
					'hour.calls': '2.5',
					'week.cost': '0.0000',
					'week.tokens': '0',
					'week.calls': '0',
					'month.tokens': '12.5',
					'month.calls': '12345'
				}
			],
			[
				[
					{
						hour: {
							input_tokens: ['x'],
							output_tokens: 12345,
							cached_tokens: 0,
							event_count: false
						},
						day: { input_tokens: 1, output_tokens: 3, cached_tokens: { a: 1 }, event_count: [] },
						week: {
							cost_usd: 12.5,
							input_tokens: '',
							output_tokens: '12',
							cached_tokens: 12345,
							event_count: 0
						},
						month: { input_tokens: {}, output_tokens: 3, cached_tokens: 12345, event_count: 0 }
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.calls': 'False',
					'day.cost': '0.0000',
					'week.cost': '12.5000',
					'week.calls': '0',
					'month.cost': '0.0000',
					'month.calls': '0'
				}
			],
			[
				[
					{
						hour: { cost_usd: 1e-7, output_tokens: 3, cached_tokens: null, event_count: {} },
						day: {
							cost_usd: 0.0123,
							input_tokens: true,
							output_tokens: { a: 1 },
							cached_tokens: 3,
							event_count: 0
						},
						week: { cost_usd: 0.0, input_tokens: false, event_count: 7 },
						month: {
							cost_usd: 1e-7,
							input_tokens: 2.5,
							output_tokens: null,
							cached_tokens: 12345,
							event_count: 0
						}
					}
				],
				{
					'hour.cost': '0.0000',
					'day.cost': '0.0123',
					'day.calls': '0',
					'week.cost': '0.0000',
					'week.tokens': '0',
					'week.calls': '7',
					'month.cost': '0.0000',
					'month.calls': '0'
				}
			],
			[
				[
					{
						day: {
							cost_usd: {},
							input_tokens: " sp  sp x'y(z)*!",
							output_tokens: 2.5,
							cached_tokens: { a: 1 }
						},
						week: { cost_usd: 0.0123, input_tokens: 12345, cached_tokens: 3, event_count: true },
						month: { cost_usd: '12', input_tokens: '', output_tokens: 0, event_count: '' }
					}
				],
				{
					'hour.cost': '0.0000',
					'hour.tokens': '0',
					'hour.calls': '0',
					'day.calls': '0',
					'week.cost': '0.0123',
					'week.tokens': '12348',
					'week.calls': 'True',
					'month.calls': ''
				}
			],
			[
				[
					{
						hour: {
							cost_usd: '12',
							input_tokens: 0,
							output_tokens: 3,
							cached_tokens: {},
							event_count: 3
						},
						day: { cost_usd: 1e-7, input_tokens: ['x'], output_tokens: 0, event_count: 3 },
						week: { cost_usd: 1e-7, output_tokens: 12345, cached_tokens: 0, event_count: 7 },
						month: {
							cost_usd: {},
							input_tokens: '',
							output_tokens: 'a & b\u0422\u0435\u0441\u0442',
							cached_tokens: ['x'],
							event_count: []
						}
					}
				],
				{
					'hour.calls': '3',
					'day.cost': '0.0000',
					'day.calls': '3',
					'week.cost': '0.0000',
					'week.tokens': '12345',
					'week.calls': '7'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: 12.5,
							input_tokens: 12345,
							output_tokens: 2.5,
							cached_tokens: 12345,
							event_count: {}
						},
						day: ' sp <b>x</b>',
						week: {
							cost_usd: 12.5,
							input_tokens: 2.5,
							output_tokens: 12345,
							cached_tokens: false,
							event_count: {}
						},
						month: {
							cost_usd: { a: 1 },
							input_tokens: '12',
							output_tokens: 0,
							cached_tokens: {},
							event_count: []
						}
					}
				],
				{
					'hour.cost': '12.5000',
					'hour.tokens': '24692.5',
					'week.cost': '12.5000',
					'week.tokens': '12347.5'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: {},
							input_tokens: 12345,
							output_tokens: ' sp a & b',
							cached_tokens: 12345,
							event_count: ''
						},
						week: { cost_usd: 1e-7, input_tokens: 12345, event_count: 1 },
						month: {
							cost_usd: 0.0,
							input_tokens: 12345,
							output_tokens: 12345,
							cached_tokens: 0,
							event_count: {}
						}
					}
				],
				{
					'hour.calls': '',
					'day.cost': '0.0000',
					'day.tokens': '0',
					'day.calls': '0',
					'week.cost': '0.0000',
					'week.tokens': '12345',
					'week.calls': '1',
					'month.cost': '0.0000',
					'month.tokens': '24690'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: true,
							input_tokens: null,
							output_tokens: null,
							cached_tokens: '\u0422\u0435\u0441\u0442',
							event_count: 0
						},
						day: { cost_usd: 1e-7, output_tokens: null, cached_tokens: 3, event_count: 12345 },
						week: { cost_usd: 1e-7, input_tokens: 1, output_tokens: 3, cached_tokens: 7 },
						month: {
							cost_usd: 0.0,
							input_tokens: 12345,
							output_tokens: 3,
							cached_tokens: '12',
							event_count: 0
						}
					}
				],
				{
					'hour.cost': '1.0000',
					'hour.calls': '0',
					'day.cost': '0.0000',
					'day.calls': '12345',
					'week.cost': '0.0000',
					'week.tokens': '11',
					'week.calls': '0',
					'month.cost': '0.0000',
					'month.calls': '0'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: { a: 1 },
							output_tokens: { a: 1 },
							cached_tokens: 0,
							event_count: 2.5
						},
						day: 7,
						week: {
							cost_usd: '\ud83d\ude00',
							input_tokens: 1,
							cached_tokens: [],
							event_count: null
						},
						month: { cost_usd: 12.5, input_tokens: 2.5, output_tokens: '', event_count: ['x'] }
					}
				],
				{ 'hour.calls': '2.5', 'week.calls': 'None', 'month.cost': '12.5000' }
			],
			[
				[
					{
						hour: { cost_usd: ['x'], input_tokens: false, cached_tokens: false, event_count: 0 },
						day: {
							cost_usd: 12.5,
							input_tokens: '',
							output_tokens: 12345,
							cached_tokens: 0,
							event_count: null
						},
						week: {
							cost_usd: 0.0123,
							input_tokens: {},
							output_tokens: null,
							cached_tokens: 0,
							event_count: 0
						}
					}
				],
				{
					'hour.tokens': '0',
					'hour.calls': '0',
					'day.cost': '12.5000',
					'day.calls': 'None',
					'week.cost': '0.0123',
					'week.calls': '0',
					'month.cost': '0.0000',
					'month.tokens': '0',
					'month.calls': '0'
				}
			],
			[
				[
					{
						hour: { cost_usd: { a: 1 }, output_tokens: 3, cached_tokens: 12345, event_count: null },
						week: {
							cost_usd: 2.5,
							input_tokens: 3,
							output_tokens: 0,
							cached_tokens: 7,
							event_count: []
						},
						month: {
							cost_usd: 0.0123,
							input_tokens: '<b>x</b>',
							output_tokens: 12345,
							cached_tokens: 12345,
							event_count: '12'
						}
					}
				],
				{
					'hour.tokens': '12348',
					'hour.calls': 'None',
					'day.cost': '0.0000',
					'day.tokens': '0',
					'day.calls': '0',
					'week.cost': '2.5000',
					'week.tokens': '10',
					'month.cost': '0.0123',
					'month.calls': '12'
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
			],
			[
				[
					{
						hour: {
							cost_usd: 12.5,
							input_tokens: "x'y(z)*!",
							output_tokens: 2.5,
							cached_tokens: 12345,
							event_count: 2.5
						},
						day: {
							cost_usd: 'a & ba/b?c=d&e#f',
							input_tokens: 3,
							output_tokens: 7,
							cached_tokens: 12345,
							event_count: 0
						},
						week: '',
						month: { input_tokens: '', output_tokens: true, cached_tokens: 0, event_count: 1 }
					}
				],
				{
					'hour.cost': '12.5000',
					'hour.calls': '2.5',
					'day.tokens': '12355',
					'day.calls': '0',
					'month.cost': '0.0000',
					'month.calls': '1'
				}
			],
			[
				[
					{
						hour: {
							cost_usd: 2.5,
							input_tokens: null,
							output_tokens: false,
							cached_tokens: 12345,
							event_count: false
						},
						day: { cost_usd: 0, input_tokens: 0, output_tokens: 3, event_count: 0 },
						week: { cost_usd: {}, input_tokens: 12345, output_tokens: 3, cached_tokens: 0 },
						month: {
							cost_usd: 12.5,
							input_tokens: 1,
							output_tokens: '12',
							cached_tokens: 0,
							event_count: 12345
						}
					}
				],
				{
					'hour.cost': '2.5000',
					'hour.calls': 'False',
					'day.cost': '0.0000',
					'day.tokens': '3',
					'day.calls': '0',
					'week.tokens': '12348',
					'week.calls': '0',
					'month.cost': '12.5000',
					'month.calls': '12345'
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
							{
								provider: '12',
								cost_usd: ['x'],
								input_tokens: [],
								cached_tokens: 0,
								event_count: 7
							},
							{
								provider: {},
								cost_usd: [],
								input_tokens: true,
								output_tokens: '\u00e9t\u00e9a/b?c=d&e#f',
								cached_tokens: true,
								event_count: 5
							}
						],
						by_purpose: [],
						by_model: [
							{
								model: 'usr_ann',
								cost_usd: 1e-7,
								input_tokens: 1,
								output_tokens: 0,
								cached_tokens: 2.5
							}
						],
						by_user: [{ user_id: ['x'], input_tokens: 0, event_count: 0 }],
						bucket: { a: 1 },
						provider_options: ['azure', 'glm'],
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					}
				],
				{
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': 'usr_ann\u0001',
					'by_model.cost': '0.0000\u0001',
					'by_model.counts': '1\u00020\u00022.5\u0002\u0001',
					'by_user.counts': '0\u0002\u0002\u00020\u0001'
				}
			],
			[
				[
					{
						by_purpose: '\u00e9t\u00e9<b>x</b>',
						by_model: [
							{
								model: 'usr_ann',
								cost_usd: ['x'],
								input_tokens: '12',
								output_tokens: '',
								cached_tokens: 5,
								event_count: 2.5
							},
							{
								model: 7,
								cost_usd: 0.0123,
								input_tokens: {},
								output_tokens: 0,
								cached_tokens: 0,
								event_count: { a: 1 }
							},
							{
								model: 0,
								cost_usd: 0.0123,
								input_tokens: 0,
								output_tokens: 7,
								cached_tokens: 5,
								event_count: 2.5
							}
						],
						by_user: [
							{ user_id: 'conversion', input_tokens: 0, output_tokens: 0, cached_tokens: [] },
							{
								user_id: 'conversion',
								cost_usd: 0.0123,
								input_tokens: 5,
								output_tokens: null,
								cached_tokens: 5,
								event_count: 0
							}
						],
						bucket: 'hour',
						provider_options: ['pool']
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': '\u0001\u0001\u0001\u0001\u0001\u0001\u0001\u0001\u0001\u0001\u0001',
					'by_purpose.counts':
						'\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001\u0002\u0002\u0002\u0001',
					'by_model.names': 'usr_ann\u00017\u00010\u0001',
					'by_user.names': 'conversion\u0001conversion\u0001'
				}
			],
			[
				[
					{
						by_purpose: null,
						by_model: [
							{
								model: 'azure',
								cost_usd: 0.0123,
								input_tokens: '12',
								output_tokens: 0,
								cached_tokens: 2.5,
								event_count: false
							}
						],
						by_user: [
							{
								user_id: 2.5,
								cost_usd: { a: 1 },
								input_tokens: { a: 1 },
								output_tokens: "it'sx'y(z)*!",
								cached_tokens: ['x'],
								event_count: 5
							}
						],
						bucket: null,
						provider_options: ['pool'],
						model_options: { a: 1 }
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_model.names': 'azure\u0001',
					'by_model.cost': '0.0123\u0001',
					'by_model.counts': '12\u00020\u00022.5\u0002False\u0001',
					'by_user.names': '2.5\u0001'
				}
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [
							{
								purpose: false,
								cost_usd: 0.0,
								input_tokens: 7,
								cached_tokens: null,
								event_count: false
							}
						],
						by_model: true,
						by_user: [
							{ cost_usd: '12', input_tokens: {}, output_tokens: 0, event_count: 0 },
							{
								cost_usd: [],
								input_tokens: 0,
								output_tokens: 2.5,
								cached_tokens: 7,
								event_count: 0
							},
							{
								cost_usd: 1e-7,
								input_tokens: 5,
								output_tokens: true,
								cached_tokens: '',
								event_count: '12'
							}
						],
						bucket: 'week',
						provider_options: 0,
						model_options: 2.5
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': 'False\u0001',
					'by_purpose.cost': '0.0000\u0001',
					'by_purpose.counts': '7\u0002\u0002None\u0002False\u0001',
					'by_user.names': '\u0001\u0001\u0001'
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: '38',
								cost_usd: 0.0123,
								output_tokens: 0,
								cached_tokens: 7,
								event_count: {}
							},
							{
								provider: 'usr_ann',
								cost_usd: 0.0123,
								input_tokens: 1,
								output_tokens: 0,
								cached_tokens: 0,
								event_count: 0
							}
						],
						by_purpose: [],
						by_model: [
							{ model: 'usr_ann', input_tokens: null, cached_tokens: 2.5, event_count: true },
							{
								model: 2.5,
								cost_usd: true,
								input_tokens: 0,
								output_tokens: false,
								cached_tokens: 0,
								event_count: 7
							},
							{
								model: {},
								cost_usd: 0.0123,
								input_tokens: false,
								output_tokens: 5,
								cached_tokens: '',
								event_count: ''
							}
						],
						by_user: [
							{
								cost_usd: null,
								input_tokens: 0,
								output_tokens: {},
								cached_tokens: 0,
								event_count: 0
							}
						],
						bucket: 'hour',
						provider_options: { a: 1 }
					}
				],
				{
					'by_provider.names': '38\u0001usr_ann\u0001',
					'by_provider.cost': '0.0123\u00010.0123\u0001',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.counts':
						'None\u0002\u00022.5\u0002True\u00010\u0002False\u00020\u00027\u0001False\u00025\u0002\u0002\u0001',
					'by_user.names': '\u0001'
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: null,
								cost_usd: 1e-7,
								output_tokens: 0,
								cached_tokens: '',
								event_count: ['x']
							},
							{
								provider: ['x'],
								cost_usd: 0.0123,
								output_tokens: [],
								cached_tokens: 2.5,
								event_count: { a: 1 }
							}
						],
						by_purpose: [
							{ cost_usd: 2.5, input_tokens: {}, output_tokens: 7, event_count: null },
							{ purpose: 0, cost_usd: '', input_tokens: 0, output_tokens: '12' }
						],
						by_model: [
							{
								model: 'azure/gpt-5.4',
								cost_usd: 0.0,
								input_tokens: 5,
								output_tokens: true,
								cached_tokens: 'word',
								event_count: false
							}
						],
						by_user: false,
						bucket: 2.5,
						model_options: '76\ud83d\ude00 sp a/b?c=d&e#f'
					}
				],
				{
					'by_provider.cost': '0.0000\u00010.0123\u0001',
					'by_purpose.names': '\u00010\u0001',
					'by_model.names': 'azure/gpt-5.4\u0001',
					'by_model.cost': '0.0000\u0001',
					'by_model.counts': '5\u0002True\u0002word\u0002False\u0001'
				}
			],
			[
				[
					{
						by_provider: 2.5,
						by_model: [],
						by_user: null,
						bucket: '61\ud83d\ude0033<b>x</b>',
						provider_options: ['azure', 'glm'],
						model_options: 0
					}
				],
				{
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
						by_purpose: [
							{
								purpose: '\u0422\u0435\u0441\u0442word',
								cost_usd: 1e-7,
								input_tokens: ['x'],
								output_tokens: 1,
								cached_tokens: 0,
								event_count: 0
							},
							{
								purpose: 'azure',
								cost_usd: 0.0123,
								input_tokens: '12',
								cached_tokens: "it'sit'sword",
								event_count: 2.5
							}
						],
						by_model: [
							{
								model: 'azure',
								cost_usd: 7,
								input_tokens: 0,
								cached_tokens: 0,
								event_count: { a: 1 }
							}
						],
						by_user: {},
						bucket: 'day',
						provider_options: false
					}
				],
				{
					'by_provider.names': '',
					'by_provider.cost': '',
					'by_provider.counts': '',
					'by_purpose.names': '\u0422\u0435\u0441\u0442word\u0001azure\u0001',
					'by_purpose.cost': '0.0000\u00010.0123\u0001',
					'by_model.names': 'azure\u0001',
					'by_model.cost': '7.0000\u0001',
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
							{ purpose: 'conversion', cost_usd: [], output_tokens: 0 },
							{
								purpose: 'azure/gpt-5.4',
								cost_usd: false,
								input_tokens: 0,
								output_tokens: "\ud83d\ude00it's",
								cached_tokens: 5,
								event_count: true
							},
							{
								purpose: 'azure',
								cost_usd: ' sp \ud83d\ude00',
								input_tokens: null,
								output_tokens: '',
								cached_tokens: {},
								event_count: ''
							}
						],
						by_model: [
							{
								model: { a: 1 },
								cost_usd: 7,
								input_tokens: 5,
								cached_tokens: '12',
								event_count: {}
							},
							{ model: 'usr_ann', cost_usd: [], input_tokens: 0, cached_tokens: 0, event_count: '' }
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
								cost_usd: true,
								input_tokens: true,
								output_tokens: 5,
								cached_tokens: 5,
								event_count: null
							}
						],
						by_model: [
							{
								model: 'usr_ann',
								cost_usd: true,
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
								cost_usd: 0.0123,
								input_tokens: 5,
								output_tokens: 1,
								cached_tokens: true,
								event_count: []
							},
							{ model: {}, cost_usd: true, output_tokens: 0, cached_tokens: [], event_count: 0 }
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
					'by_model.cost': '0.0123\u00011.0000\u0001',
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
								cost_usd: 2.5,
								input_tokens: [],
								output_tokens: "\ud83d\ude00x'y(z)*!",
								event_count: 5
							},
							{
								provider: [],
								cost_usd: 0.0,
								input_tokens: false,
								output_tokens: 2.5,
								cached_tokens: null,
								event_count: 2.5
							},
							{
								cost_usd: 0.0,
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
								cost_usd: 0.0,
								input_tokens: {},
								output_tokens: 0,
								cached_tokens: '12',
								event_count: '\u0422\u0435\u0441\u0442\ud83d\ude00a & b'
							},
							[]
						],
						by_user: [{ cost_usd: 1e-7, output_tokens: 0, cached_tokens: 0, event_count: ['x'] }],
						bucket: '12',
						provider_options: 7,
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					}
				],
				{
					'by_provider.cost': '2.5000\u00010.0000\u00010.0000\u0001',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': 'a/b?c=d&e#f\u0001\u0001',
					'by_user.names': '\u0001',
					'by_user.cost': '0.0000\u0001'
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
								cost_usd: 2.5,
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
					'by_provider.cost': '0.0123\u00012.5000\u0001',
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
								cost_usd: 2.5,
								input_tokens: 0,
								output_tokens: '12',
								cached_tokens: 0,
								event_count: 0
							},
							{
								purpose: false,
								cost_usd: 1e-7,
								input_tokens: 0,
								output_tokens: 5,
								cached_tokens: 7
							}
						],
						by_model: [
							{
								model: 2.5,
								cost_usd: '',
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
					'by_purpose.counts':
						'\u00020\u0002\u00021\u00010\u000212\u00020\u00020\u00010\u00025\u00027\u0002\u0001',
					'by_model.names': '2.5\u0001',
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
								cost_usd: 0.0,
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
					'by_provider.cost': '0.0000\u0001',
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
								cost_usd: 'a & b',
								input_tokens: [],
								output_tokens: '49',
								cached_tokens: 5
							},
							{
								purpose: { a: 1 },
								cost_usd: 1e-7,
								input_tokens: 5,
								output_tokens: 0,
								cached_tokens: true,
								event_count: 2.5
							}
						],
						by_model: [
							{
								model: 'azure',
								cost_usd: '12',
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
							{ model: 'azure', cost_usd: 1, input_tokens: 2.5, output_tokens: 0, cached_tokens: 5 }
						],
						by_user: [
							{
								user_id: null,
								cost_usd: false,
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
					'by_user.names': 'None\u0001\u0001'
				}
			],
			[
				[
					{
						by_provider: [
							{
								provider: 0,
								cost_usd: { a: 1 },
								input_tokens: 5,
								output_tokens: 2.5,
								cached_tokens: 5,
								event_count: []
							},
							{
								provider: 7,
								cost_usd: 1e-7,
								input_tokens: 5,
								output_tokens: '12',
								cached_tokens: 5,
								event_count: []
							}
						],
						by_purpose: [
							{
								purpose: false,
								cost_usd: 1,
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
							{
								model: 2.5,
								cost_usd: " sp \ud83d\ude00\u00e9t\u00e9x'y(z)*!",
								input_tokens: null,
								cached_tokens: [],
								event_count: 1
							}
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
								cost_usd: 0.0123,
								input_tokens: 2.5,
								output_tokens: null,
								cached_tokens: [],
								event_count: 0
							},
							{
								provider: true,
								cost_usd: 1e-7,
								output_tokens: 5,
								cached_tokens: 5,
								event_count: null
							}
						],
						by_purpose: [],
						by_model: [
							{ model: 'usr_ann', cost_usd: 0.0, input_tokens: 0, event_count: 1 },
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
								cost_usd: false,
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
					'by_provider.cost': '0.0123\u00010.0000\u0001',
					'by_purpose.names': '',
					'by_purpose.cost': '',
					'by_purpose.counts': '',
					'by_model.names': 'usr_ann\u00012.5\u000112\u0001',
					'by_model.cost': '0.0000\u00010.0123\u00010.0000\u0001',
					'by_user.names': '\u0001',
					'by_user.cost': '0.0123\u0001'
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
						by_provider: {},
						by_purpose: [
							{
								purpose: '',
								cost_usd: '45\u00e9t\u00e9',
								input_tokens: 0,
								cached_tokens: 0,
								event_count: 2.5
							}
						],
						by_model: [],
						by_user: [
							{
								user_id: 'azure/gpt-5.4',
								cost_usd: 2.5,
								input_tokens: '',
								output_tokens: true,
								cached_tokens: null,
								event_count: true
							}
						],
						bucket: ['x'],
						provider_options: 1,
						model_options: { a: 1 }
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: '' }
				],
				{ bucket: '', metric: 'cost', models: 'a\u0001' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: 'azure',
								cost_usd: 0.0123,
								input_tokens: true,
								output_tokens: 0,
								cached_tokens: 5,
								event_count: 7
							},
							{
								provider: null,
								cost_usd: '12',
								output_tokens: [],
								cached_tokens: { a: 1 },
								event_count: 7
							},
							false
						],
						by_purpose: [
							{
								purpose: null,
								input_tokens: 1,
								output_tokens: ['x'],
								cached_tokens: 0,
								event_count: false
							},
							7,
							{
								purpose: 'usr_ann',
								cost_usd: false,
								input_tokens: '12',
								output_tokens: 2.5,
								cached_tokens: '<b>x</b>',
								event_count: 0
							}
						],
						by_model: [
							{
								model: { a: 1 },
								input_tokens: 0,
								output_tokens: true,
								cached_tokens: '12',
								event_count: 7
							},
							{
								model: 'azure/gpt-5.4',
								cost_usd: 0.0123,
								output_tokens: '12',
								cached_tokens: '12',
								event_count: 0
							}
						],
						by_user: [
							{
								user_id: 'azure',
								cost_usd: {},
								input_tokens: {},
								output_tokens: 7,
								cached_tokens: false
							},
							{
								user_id: 'usr_ann',
								cost_usd: 0.0123,
								input_tokens: "\ud83d\ude00x'y(z)*!",
								output_tokens: ['x'],
								cached_tokens: 0,
								event_count: 7
							}
						],
						provider_options: null,
						model_options: 2.5
					},
					{ bucket: 'hour', provider: '', model: '', range_start: '', range_end: '', metric: 'x' }
				],
				{ bucket: 'hour', metric: '' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: 2.5,
								cost_usd: 2.5,
								input_tokens: 'a/b?c=d&e#f',
								output_tokens: 0,
								cached_tokens: 0,
								event_count: 1
							},
							false
						],
						by_purpose: [
							{
								purpose: 0,
								cost_usd: { a: 1 },
								output_tokens: 0,
								cached_tokens: '\u0422\u0435\u0441\u0442',
								event_count: 0
							}
						],
						by_model: [
							{
								model: true,
								cost_usd: {},
								input_tokens: 5,
								output_tokens: 0,
								cached_tokens: 7,
								event_count: 0
							},
							{
								model: 'conversion',
								input_tokens: false,
								output_tokens: 5,
								cached_tokens: 7,
								event_count: 'a & b'
							},
							{ model: null, cost_usd: 1, cached_tokens: '', event_count: 0 }
						],
						by_user: [
							{ user_id: 'conversion', cost_usd: 0.0123, output_tokens: true, cached_tokens: [] },
							{
								user_id: 'azure',
								cost_usd: 1e-7,
								input_tokens: 5,
								output_tokens: 1,
								cached_tokens: { a: 1 },
								event_count: 0
							},
							{
								user_id: { a: 1 },
								cost_usd: {},
								output_tokens: 0,
								cached_tokens: [],
								event_count: 5
							}
						],
						bucket: 7,
						provider_options: {},
						model_options: [5, 'x']
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: '' }
				],
				{ bucket: '', metric: 'cost', providers: '', models: '5\u0001x\u0001' }
			],
			[
				[
					{
						by_provider: [],
						by_purpose: 'a & b',
						by_model: false,
						by_user: [
							{
								user_id: 'conversion',
								cost_usd: 0.0123,
								input_tokens: 0,
								output_tokens: 2.5,
								cached_tokens: true,
								event_count: ''
							},
							{
								cost_usd: { a: 1 },
								input_tokens: 5,
								output_tokens: true,
								cached_tokens: 5,
								event_count: 0
							}
						],
						bucket: ['x'],
						provider_options: 2.5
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
				{ bucket: 'hour', metric: 'tokens', models: '' }
			],
			[
				[
					{
						by_model: '',
						by_user: ['x'],
						bucket: 7,
						provider_options: 'word\u00e9t\u00e9',
						model_options: [5, 'x']
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'x' }
				],
				{
					bucket: '',
					metric: '',
					providers: 'w\u0001o\u0001r\u0001d\u0001\u00e9\u0001t\u0001\u00e9\u0001',
					models: '5\u0001x\u0001'
				}
			],
			[
				[
					{},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{ bucket: '', metric: 'cost', providers: '', models: '' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: 7,
								cost_usd: 'worda/b?c=d&e#f',
								input_tokens: true,
								output_tokens: 7,
								cached_tokens: 2.5,
								event_count: null
							},
							{
								provider: 'conversion',
								cost_usd: 1,
								input_tokens: 5,
								cached_tokens: '',
								event_count: true
							},
							{ provider: {}, cost_usd: 0.0123, input_tokens: { a: 1 }, output_tokens: 0 }
						],
						by_purpose: [
							{
								purpose: false,
								cost_usd: 0.0123,
								output_tokens: null,
								cached_tokens: 0,
								event_count: 7
							},
							{
								purpose: 'azure/gpt-5.4',
								cost_usd: false,
								input_tokens: ['x'],
								output_tokens: 7,
								cached_tokens: 0,
								event_count: 5
							}
						],
						by_user: [],
						provider_options: 7,
						model_options: [5, 'x']
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{ bucket: 'day', metric: 'cost', models: '5\u0001x\u0001' }
			],
			[
				[
					{
						by_provider: [],
						by_model: [],
						by_user: [{ user_id: [], cost_usd: 7, input_tokens: false, event_count: 7 }],
						bucket: 'hour',
						model_options: '\ud83d\ude00 sp '
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{
					bucket: '',
					metric: 'cost',
					providers: '',
					models: '\ud83d\ude00\u0001 \u0001s\u0001p\u0001 \u0001'
				}
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [
							{
								purpose: 'azure',
								cost_usd: 0.0,
								input_tokens: null,
								output_tokens: 5,
								cached_tokens: ['x'],
								event_count: true
							}
						],
						by_model: [
							{
								model: ['x'],
								cost_usd: { a: 1 },
								input_tokens: 0,
								output_tokens: ['x'],
								event_count: 0
							},
							{
								model: 7,
								cost_usd: 0.0123,
								input_tokens: '12',
								output_tokens: '',
								cached_tokens: 0,
								event_count: 0
							}
						],
						by_user: [],
						bucket: 1,
						provider_options: ['x'],
						model_options: [5, 'x']
					},
					{ bucket: 'week', provider: '', model: '', range_start: '', range_end: '', metric: '' }
				],
				{ bucket: 'week', metric: 'cost', providers: 'x\u0001', models: '5\u0001x\u0001' }
			],
			[
				[
					{},
					{ bucket: 'week', provider: '', model: '', range_start: '', range_end: '', metric: 'x' }
				],
				{ bucket: 'week', metric: '', providers: '', models: '' }
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [
							{
								purpose: 'azure',
								cost_usd: false,
								input_tokens: 0,
								output_tokens: 5,
								cached_tokens: {},
								event_count: 5
							}
						],
						by_model: '<b>x</b>',
						by_user: [
							{
								user_id: {},
								cost_usd: true,
								input_tokens: 'a/b?c=d&e#f',
								output_tokens: { a: 1 },
								cached_tokens: 5,
								event_count: ['x']
							},
							{ user_id: 'usr_ann', cost_usd: 7, output_tokens: {}, event_count: false },
							{ cost_usd: 1, input_tokens: 5, output_tokens: 0, cached_tokens: 0 }
						],
						bucket: { a: 1 },
						provider_options: ['pool'],
						model_options: 0
					},
					{
						bucket: 'hour',
						provider: '',
						model: '',
						range_start: '',
						range_end: '',
						metric: 'cost'
					}
				],
				{ bucket: 'hour', metric: 'cost', providers: 'pool\u0001' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: '31\u0422\u0435\u0441\u0442',
								cost_usd: true,
								input_tokens: { a: 1 },
								output_tokens: 5,
								cached_tokens: [],
								event_count: 5
							}
						],
						by_purpose: [
							{
								purpose: 'azure',
								cost_usd: 2.5,
								input_tokens: 2.5,
								output_tokens: '12',
								cached_tokens: 'a/b?c=d&e#f',
								event_count: 1
							},
							{
								purpose: 7,
								input_tokens: '12',
								output_tokens: 5,
								cached_tokens: null,
								event_count: 2.5
							},
							{ purpose: ['x'], cost_usd: '', output_tokens: 5, event_count: 0 }
						],
						by_model: [
							{
								model: 'azure/gpt-5.4',
								cost_usd: '12',
								input_tokens: 5,
								output_tokens: true,
								event_count: 0
							},
							{
								model: 'azure/gpt-5.4',
								input_tokens: 1,
								cached_tokens: { a: 1 },
								event_count: ['x']
							}
						],
						by_user: [],
						bucket: 'hour',
						provider_options: {},
						model_options: { a: 1 }
					},
					{ bucket: 'week', provider: '', model: '', range_start: '', range_end: '', metric: 'x' }
				],
				{ bucket: 'week', metric: '', providers: '', models: 'a\u0001' }
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [
							{
								cost_usd: [],
								input_tokens: true,
								output_tokens: true,
								cached_tokens: 5,
								event_count: null
							},
							{
								purpose: 'azure',
								input_tokens: 0,
								output_tokens: 1,
								cached_tokens: 0,
								event_count: []
							}
						],
						by_model: [
							{ cost_usd: [], input_tokens: { a: 1 }, cached_tokens: '', event_count: { a: 1 } },
							{
								model: { a: 1 },
								cost_usd: {},
								input_tokens: {},
								output_tokens: 0,
								cached_tokens: '12',
								event_count: '12'
							}
						],
						by_user: { a: 1 },
						bucket: 1,
						provider_options: { a: 1 },
						model_options: 1
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{ bucket: '', metric: 'cost', providers: 'a\u0001' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: 'azure/gpt-5.4',
								cost_usd: 0.0,
								output_tokens: false,
								event_count: '\u0422\u0435\u0441\u0442a/b?c=d&e#f'
							},
							{ provider: null, cost_usd: 0.0123, output_tokens: 'a/b?c=d&e#f' },
							{
								provider: '',
								input_tokens: ['x'],
								output_tokens: '92a/b?c=d&e#f',
								cached_tokens: false,
								event_count: ''
							}
						],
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
								cost_usd: ['x'],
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
								cost_usd: 0.0123,
								output_tokens: '12',
								cached_tokens: 7,
								event_count: 0
							},
							{
								provider: false,
								cost_usd: true,
								input_tokens: 0,
								output_tokens: { a: 1 },
								cached_tokens: 1
							},
							{
								provider: 'azure/gpt-5.4',
								cost_usd: '12',
								output_tokens: [],
								cached_tokens: '12',
								event_count: '12'
							}
						],
						by_purpose: [
							{
								purpose: { a: 1 },
								cost_usd: '',
								input_tokens: 5,
								output_tokens: 5,
								cached_tokens: '12',
								event_count: { a: 1 }
							},
							{ cost_usd: 0.0, output_tokens: '', cached_tokens: { a: 1 } },
							{
								purpose: 'azure',
								cost_usd: 1e-7,
								input_tokens: '12',
								output_tokens: 0,
								cached_tokens: { a: 1 },
								event_count: 1
							}
						],
						by_model: [
							{
								model: 'usr_ann',
								input_tokens: 0,
								output_tokens: 5,
								cached_tokens: 2.5,
								event_count: []
							},
							'',
							'\u0422\u0435\u0441\u0442\u00e9t\u00e933'
						],
						by_user: { a: 1 },
						bucket: 7,
						provider_options: false,
						model_options: 'word4246 sp '
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{
					bucket: '',
					metric: 'cost',
					models:
						'w\u0001o\u0001r\u0001d\u00014\u00012\u00014\u00016\u0001 \u0001s\u0001p\u0001 \u0001'
				}
			],
			[
				[
					{
						by_provider: [],
						by_purpose: [
							{
								purpose: 0,
								cost_usd: 0.0123,
								input_tokens: { a: 1 },
								output_tokens: null,
								cached_tokens: 1,
								event_count: 2.5
							},
							{
								purpose: 2.5,
								cost_usd: 0.0,
								output_tokens: { a: 1 },
								cached_tokens: [],
								event_count: ['x']
							}
						],
						by_model: {},
						by_user: 0,
						bucket: "\ud83d\ude00it's",
						model_options: ['glm/4', '@fast', 'azure/gpt-5.4']
					},
					{
						bucket: 'week',
						provider: '',
						model: '',
						range_start: '',
						range_end: '',
						metric: 'tokens'
					}
				],
				{
					bucket: 'week',
					metric: 'tokens',
					providers: '',
					models: 'glm/4\u0001@fast\u0001azure/gpt-5.4\u0001'
				}
			],
			[
				[
					{
						by_provider: [
							{ provider: null, cost_usd: 1e-7, input_tokens: { a: 1 }, cached_tokens: true },
							{ provider: '', cost_usd: 1e-7, input_tokens: 0, cached_tokens: 5 },
							{
								provider: 'azure/gpt-5.4',
								cost_usd: true,
								input_tokens: 1,
								output_tokens: 5,
								cached_tokens: false
							}
						],
						by_purpose: [
							{
								purpose: ['x'],
								cost_usd: 0.0123,
								input_tokens: 0,
								output_tokens: {},
								cached_tokens: 1,
								event_count: true
							}
						],
						by_model: [{ model: [], output_tokens: '', cached_tokens: 2.5, event_count: [] }],
						by_user: [],
						bucket: ['x'],
						provider_options: 1,
						model_options: {}
					},
					{ bucket: 'x', provider: '', model: '', range_start: '', range_end: '', metric: 'cost' }
				],
				{ bucket: '', metric: 'cost', models: '' }
			],
			[
				[
					{
						by_provider: [
							{
								provider: 'usr_ann',
								cost_usd: 0.0,
								input_tokens: {},
								output_tokens: 5,
								event_count: 2.5
							},
							"it's",
							{
								provider: 'azure/gpt-5.4',
								cost_usd: 1,
								input_tokens: 5,
								output_tokens: ['x'],
								event_count: { a: 1 }
							}
						],
						by_purpose: [
							{
								purpose: "\ud83d\ude00it's",
								cost_usd: 7,
								input_tokens: ['x'],
								output_tokens: '12',
								cached_tokens: '12',
								event_count: 0
							},
							{
								purpose: 'azure',
								cost_usd: '',
								input_tokens: 5,
								output_tokens: 0,
								cached_tokens: ''
							}
						],
						by_model: [],
						by_user: [],
						bucket: null,
						provider_options: ['x']
					},
					{ bucket: '', provider: '', model: '', range_start: '', range_end: '', metric: 'x' }
				],
				{ bucket: '', metric: '', providers: 'x\u0001', models: '' }
			],
			[
				[
					{
						by_provider: 2.5,
						by_purpose: [
							{
								purpose: 2.5,
								cost_usd: ['x'],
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
						id: 12345,
						created_at:
							'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
						provider: '',
						purpose: ' sp \u00e9t\u00e9',
						model_role: { a: 1 },
						model_served: 0,
						request_id: '12',
						finish_reason: '12',
						doc_id: {},
						user_id: { a: 1 },
						level: false,
						input_tokens: 3,
						output_tokens: false,
						cached_tokens: 1200,
						duration_ms: 0,
						cost_source: { a: 1 },
						cost_usd: 2.5,
						currency: '',
						status: 1
					}
				],
				{
					id: '12345',
					time: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					model: '',
					purpose: ' sp \u00e9t\u00e9',
					level: false,
					tokens: '1203',
					duration: '0',
					cost: '2.5000',
					ok: false
				}
			],
			[
				[
					{
						id: 7,
						created_at:
							'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
						provider: null,
						model_role: { a: 1 },
						model_served: '',
						request_id: "x'y(z)*!",
						finish_reason: ['x'],
						turn_id: {},
						doc_id: '12',
						level: 0,
						input_tokens: 1200,
						output_tokens: 0,
						cached_tokens: { a: 1 },
						duration_ms: '',
						cost_source: '',
						cost_usd: 2.5,
						currency: 'word sp ',
						status: 'error'
					}
				],
				{
					id: '7',
					time: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					model: '',
					purpose: '',
					level: false,
					duration: '',
					cost: '2.5000',
					ok: false
				}
			],
			[
				[
					{
						id: {},
						created_at: '2026-12-14T10:20:30',
						provider: 1,
						model: {},
						model_role: ['x'],
						model_served: "a & bit's",
						request_id: 1,
						turn_id: ['x'],
						doc_id: "a & bx'y(z)*!",
						user_id: 'word',
						level: 1,
						input_tokens: 3,
						output_tokens: 0,
						duration_ms: [],
						cost_source: { a: 1 },
						cost_usd: 0.0,
						currency: true,
						status: 'ok'
					}
				],
				{ time: '10:20:30', purpose: '', level: true, cost: '0.0000', ok: true }
			],
			[
				[
					{
						id: 0,
						created_at: 7,
						provider: 'word',
						model: 'word',
						purpose: 'a & b<b>x</b>',
						model_role: '\u00e9t\u00e9 sp <b>x</b>',
						model_served: { a: 1 },
						request_id: false,
						finish_reason: 'a/b?c=d&e#f',
						turn_id: '12',
						doc_id: [],
						user_id: "x'y(z)*!",
						level: {},
						input_tokens: ['x'],
						output_tokens: 2.5,
						duration_ms: 2.5,
						cost_source: 'gateway',
						cost_usd: 0,
						currency: ['x'],
						status: 0
					}
				],
				{
					id: '0',
					model: 'word',
					purpose: 'a & b<b>x</b>',
					level: false,
					duration: '2.5',
					cost: '0.0000',
					ok: false
				}
			],
			[
				[
					{
						id: '12',
						created_at: false,
						provider: true,
						model: false,
						model_role: {},
						model_served: true,
						request_id: null,
						finish_reason: "\u0422\u0435\u0441\u0442x'y(z)*!",
						turn_id: '\u0422\u0435\u0441\u0442',
						doc_id: '',
						user_id: 0,
						level: 0,
						cached_tokens: 0,
						cost_source: ['x'],
						cost_usd: 2.5,
						currency: 'USD',
						status: ['x']
					}
				],
				{
					id: '12',
					model: 'False',
					purpose: '',
					level: false,
					duration: '',
					cost: '2.5000',
					ok: false
				}
			],
			[
				[
					{
						id: true,
						created_at: 1,
						provider: 1,
						model: ['x'],
						model_role: '12',
						model_served: null,
						request_id: {},
						finish_reason: {},
						turn_id: null,
						doc_id: [],
						user_id: {},
						level: true,
						input_tokens: 'a & b\ud83d\ude00\u00e9t\u00e9',
						output_tokens: null,
						cached_tokens: {},
						duration_ms: 0,
						cost_usd: 0.00123,
						currency: 2.5,
						status: 'ok'
					}
				],
				{ id: 'True', purpose: '', level: true, duration: '0', cost: '0.0012', ok: true }
			],
			[
				[
					{
						id: 2.5,
						created_at:
							'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
						provider: null,
						model: '',
						purpose: 7,
						model_role: ' sp ',
						model_served: '<b>x</b>',
						request_id: true,
						finish_reason: false,
						doc_id: null,
						user_id: [],
						level: 2.5,
						input_tokens: true,
						output_tokens: [],
						cached_tokens: 3,
						duration_ms: {},
						cost_source: '\u0422\u0435\u0441\u044216\u0422\u0435\u0441\u0442',
						cost_usd: 1e-7,
						currency: '',
						status: false
					}
				],
				{
					id: '2.5',
					time: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					model: '',
					purpose: '7',
					level: true,
					cost: '0.0000',
					ok: false
				}
			],
			[
				[
					{
						id: false,
						created_at:
							'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
						provider: ['x'],
						purpose: 2.5,
						model_role: [],
						model_served: [],
						request_id: false,
						doc_id: 7,
						user_id: { a: 1 },
						level: "\u00e9t\u00e997x'y(z)*!",
						input_tokens: 0,
						output_tokens: 1200,
						cached_tokens: '12',
						duration_ms: '12',
						cost_usd: 0.0,
						currency: true,
						status: 'error'
					}
				],
				{
					id: 'False',
					time: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
					model: '',
					purpose: '2.5',
					level: true,
					duration: '12',
					cost: '0.0000',
					ok: false
				}
			],
			[
				[
					{
						id: '',
						created_at: 'short',
						provider: '',
						purpose: 1,
						model_role: { a: 1 },
						model_served: { a: 1 },
						request_id: [],
						turn_id: 1,
						doc_id: '\ud83d\ude00\ud83d\ude00\u00e9t\u00e9a/b?c=d&e#f',
						user_id: [],
						input_tokens: 3,
						cached_tokens: null,
						duration_ms: ['x'],
						cost_source: 2.5,
						cost_usd: 0.0,
						currency: 7,
						status: []
					}
				],
				{ id: '', time: '', model: '', purpose: '1', level: false, cost: '0.0000', ok: false }
			],
			[
				[
					{
						id: 7,
						created_at: { a: 1 },
						provider: "5x'y(z)*!",
						purpose: null,
						model_role: true,
						model_served: [],
						request_id: null,
						finish_reason: '\u0422\u0435\u0441\u0442<b>x</b>',
						turn_id: '\u00e9t\u00e9',
						doc_id: '12',
						user_id: "it's",
						level: {},
						input_tokens: 0,
						output_tokens: 0,
						cached_tokens: 7,
						duration_ms: 2.5,
						cost_source: ['x'],
						cost_usd: false,
						currency: 'USD',
						status: { a: 1 }
					}
				],
				{
					id: '7',
					model: '',
					purpose: 'None',
					level: false,
					tokens: '7',
					duration: '2.5',
					cost: '0.0000',
					ok: false
				}
			],
			[
				[
					{
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: "43a & bx'y(z)*!",
						model: '',
						model_role: '\ud83d\ude00a/b?c=d&e#f',
						model_served: false,
						request_id: { a: 1 },
						finish_reason: ['x'],
						turn_id: [],
						doc_id: 2.5,
						user_id: false,
						level: 2.5,
						duration_ms: 7,
						cost_source: [],
						cost_usd: ['x'],
						status: { a: 1 }
					}
				],
				{ id: '', time: '10:20:30', model: '', purpose: '', level: true, duration: '7', ok: false }
			],
			[
				[
					{
						id: {},
						created_at: '2026-12-14T10:20:30.123456+00:00',
						purpose: { a: 1 },
						model_role: 'a/b?c=d&e#f',
						model_served: "x'y(z)*!",
						request_id: '\ud83d\ude00<b>x</b>',
						finish_reason: 7,
						turn_id: true,
						doc_id: false,
						level: true,
						input_tokens: [],
						duration_ms: '',
						cost_source: 1,
						cost_usd: true,
						currency: 'EUR',
						status: 'error'
					}
				],
				{ time: '10:20:30', model: '', level: true, duration: '', cost: '1.0000', ok: false }
			],
			[
				[
					{
						id: 0,
						created_at: true,
						provider: [],
						purpose: 1,
						model_served: false,
						request_id: '',
						finish_reason: true,
						turn_id: '',
						doc_id: false,
						level: '',
						output_tokens: 3,
						cached_tokens: 0,
						duration_ms: 0,
						cost_source: '',
						cost_usd: 0.0,
						currency: [],
						status: []
					}
				],
				{ id: '0', model: '', purpose: '1', level: false, duration: '0', cost: '0.0000', ok: false }
			],
			[
				[
					{
						id: '12',
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: null,
						model: true,
						purpose: '\u0422\u0435\u0441\u0442',
						model_role: 2.5,
						model_served: '\ud83d\ude00 sp <b>x</b>',
						request_id: {},
						turn_id: 1,
						user_id: 2.5,
						level: null,
						output_tokens: [],
						cached_tokens: { a: 1 },
						duration_ms: false,
						cost_source: 'gateway',
						status: []
					}
				],
				{
					id: '12',
					time: '10:20:30',
					model: 'True',
					purpose: '\u0422\u0435\u0441\u0442',
					level: false,
					duration: 'False',
					ok: false
				}
			],
			[
				[
					{
						id: 0,
						provider: true,
						model: 7,
						purpose: { a: 1 },
						model_role: {},
						model_served: '\u0422\u0435\u0441\u0442',
						request_id: {},
						finish_reason: 0,
						turn_id: { a: 1 },
						doc_id: '',
						user_id: false,
						level: '12',
						input_tokens: 2.5,
						output_tokens: 0,
						cached_tokens: 0,
						duration_ms: { a: 1 },
						cost_source: true,
						cost_usd: 0.0,
						currency: {},
						status: 'error'
					}
				],
				{ id: '0', model: '7', level: true, tokens: '2.5', cost: '0.0000', ok: false }
			],
			[
				[
					{
						id: 12345,
						created_at: 'short',
						provider: false,
						model: ' sp ',
						purpose: 7,
						model_served: {},
						request_id: 2.5,
						finish_reason: [],
						user_id: 1,
						level: false,
						input_tokens: "x'y(z)*!",
						cached_tokens: true,
						duration_ms: '12',
						cost_source: true,
						cost_usd: null,
						currency: [],
						status: {}
					}
				],
				{
					id: '12345',
					time: '',
					model: ' sp ',
					purpose: '7',
					level: false,
					duration: '12',
					ok: false
				}
			],
			[
				[
					{
						id: 0,
						provider: [],
						model: '12',
						purpose: '',
						model_role: 1,
						model_served: null,
						finish_reason: null,
						doc_id: '12',
						user_id: '',
						level: true,
						input_tokens: 1200,
						output_tokens: '12',
						cached_tokens: null,
						duration_ms: 1,
						cost_usd: '12',
						currency: null
					}
				],
				{ id: '0', model: '12', purpose: '', level: true, duration: '1', ok: false }
			],
			[
				[
					{
						id: 12345,
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: 1,
						model: '\u00e9t\u00e9\u0422\u0435\u0441\u0442<b>x</b>',
						purpose: 0,
						model_role: 'a & b',
						finish_reason: '\ud83d\ude00a & b\u00e9t\u00e9\u00e9t\u00e9',
						user_id: 2.5,
						level: 1,
						output_tokens: { a: 1 },
						cached_tokens: false,
						duration_ms: "189567x'y(z)*!",
						cost_source: {},
						cost_usd: 0.0,
						currency: ['x'],
						status: 'ok'
					}
				],
				{
					id: '12345',
					time: '10:20:30',
					model: '\u00e9t\u00e9\u0422\u0435\u0441\u0442<b>x</b>',
					purpose: '0',
					level: true,
					duration: "189567x'y(z)*!",
					cost: '0.0000',
					ok: true
				}
			],
			[
				[
					{
						id: true,
						created_at: 0,
						provider: true,
						purpose: {},
						model_role: true,
						model_served: false,
						finish_reason: { a: 1 },
						turn_id: null,
						doc_id: 'a & ba/b?c=d&e#f',
						user_id: false,
						level: false,
						input_tokens: true,
						output_tokens: null,
						cached_tokens: 3,
						duration_ms: null,
						cost_source: ['x'],
						currency: 0,
						status: 'error'
					}
				],
				{ id: 'True', model: '', level: false, duration: 'None', ok: false }
			],
			[
				[
					{
						id: true,
						provider: [],
						purpose: null,
						model_role: '',
						model_served: 1,
						request_id: '\ud83d\ude00\ud83d\ude00 sp ',
						finish_reason: '',
						turn_id: 2.5,
						doc_id: 7,
						user_id: null,
						level: ['x'],
						output_tokens: true,
						cached_tokens: 1200,
						duration_ms: 'word\u00e9t\u00e9',
						cost_source: {},
						cost_usd: { a: 1 },
						currency: 'USD',
						status: "it's"
					}
				],
				{
					id: 'True',
					model: '',
					purpose: 'None',
					level: true,
					duration: 'word\u00e9t\u00e9',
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
	const link = (x: string | null) =>
		x === null ? null : ((q) => `${q.get('offset')}\x02${q.get('limit')}`)(new URLSearchParams(x));
	it('pages the AI calls as _ai_interactions_panel.html did: the total, what is shown, Newer and Older', () => {
		const read: Record<string, (made: any) => unknown> = {
			total: (m) => m.total,
			shown: (m) => m.shown,
			newer: (m) => link(m.newer),
			older: (m) => link(m.older)
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{ total: '12', limit: 50, offset: 100 },
					{
						provider: '',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 50
					}
				],
				{ total: '12', shown: '0\u201350', newer: '0\u000250' }
			],
			[
				[
					{ interactions: [{}, {}, {}], total: 120.5, limit: 2.5, offset: null },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 150
					}
				],
				{ total: '120.5', shown: '151\u2013153', newer: '147.5\u00022.5', older: null }
			],
			[
				[
					{ interactions: [{}, {}, {}], total: true, limit: null, offset: 'x' },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 50,
						offset: 1
					}
				],
				{ total: 'True', shown: '2\u20134', newer: '0\u000250', older: null }
			],
			[
				[
					{ interactions: [{}, {}, {}], total: 150, limit: true, offset: true },
					{
						provider: 'azure',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 51
					}
				],
				{ total: '150', shown: '52\u201354', newer: '50\u0002True', older: '52\u0002True' }
			],
			[
				[
					{ total: '12', limit: 20, offset: 0 },
					{
						provider: '',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 51
					}
				],
				{ total: '12', shown: '0\u201351', newer: '31\u000220' }
			],
			[
				[
					{ interactions: [], total: '12', limit: true },
					{
						provider: '',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 50,
						offset: 100
					}
				],
				{ total: '12', shown: '0\u2013100', newer: '50\u000250' }
			],
			[
				[
					{ total: 51, limit: 'x' },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 0,
						offset: 100
					}
				],
				{ total: '51', shown: '0\u2013100' }
			],
			[
				[
					[],
					{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 50, offset: 150 }
				],
				{ total: '0', shown: '0\u2013150', newer: '100\u000250', older: null }
			],
			[
				[
					{ interactions: null, total: null, limit: 20, offset: null },
					{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 0, offset: 49 }
				],
				{ total: 'None', newer: '29\u000220' }
			],
			[
				[
					{ interactions: [], total: true, offset: 0 },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 1,
						offset: 0
					}
				],
				{ total: 'True', shown: '0\u20130', newer: null, older: null }
			],
			[
				[
					{ total: 51, limit: 0 },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 20,
						offset: 50
					}
				],
				{ total: '51', shown: '0\u201350', newer: '30\u000220', older: null }
			],
			[
				[
					{ interactions: [], total: 100, limit: 'x', offset: 0 },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 50,
						offset: 0
					}
				],
				{ total: '100', shown: '0\u20130', newer: null, older: '50\u000250' }
			],
			[
				[
					{ interactions: null, total: 150, offset: 100 },
					{
						provider: '',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 1,
						offset: 150
					}
				],
				{ total: '150', newer: '149\u00021', older: null }
			],
			[
				[
					{ interactions: [{}], total: 150, limit: 'x', offset: 1.5 },
					{
						provider: '',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 51
					}
				],
				{ total: '150', shown: '52\u201352' }
			],
			[
				[
					{ interactions: [], total: 101, limit: 20, offset: 100 },
					{
						provider: '',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 20,
						offset: 50
					}
				],
				{ total: '101', shown: '0\u201350', newer: '30\u000220', older: '70\u000220' }
			],
			[
				[
					{ interactions: [{}, {}], limit: 50, offset: 'x' },
					{
						provider: '',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 20,
						offset: 51
					}
				],
				{ total: '0', shown: '52\u201353', newer: '31\u000220', older: null }
			],
			[
				[
					{ interactions: [], total: 101, limit: 0, offset: true },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 20,
						offset: 100
					}
				],
				{ total: '101', shown: '0\u2013100', newer: '80\u000220', older: null }
			],
			[
				[
					{ interactions: null, total: 150, limit: 50, offset: 0 },
					{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 50, offset: 100 }
				],
				{ total: '150', newer: '50\u000250', older: null }
			],
			[
				[
					{ interactions: 'ab', total: '12', limit: true, offset: 0 },
					{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 0, offset: 49 }
				],
				{ total: '12', shown: '50\u201351', newer: '48\u0002True' }
			],
			[
				[
					{ interactions: [], total: 101, limit: 0, offset: 'x' },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 50,
						offset: 1
					}
				],
				{ total: '101', shown: '0\u20131', newer: '0\u000250', older: '51\u000250' }
			],
			[
				[
					{ interactions: null, total: false, limit: 20, offset: 50 },
					{
						provider: 'azure',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 50,
						offset: 51
					}
				],
				{ total: 'False', newer: '1\u000250', older: null }
			],
			[
				[
					{ interactions: 'ab', total: 101, limit: 'x', offset: 'x' },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 50,
						offset: 0
					}
				],
				{ total: '101' }
			],
			[
				[
					{ interactions: [], total: 101, limit: 50, offset: 'x' },
					{
						provider: '',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 50,
						offset: 0
					}
				],
				{ total: '101' }
			],
			[
				[
					{ interactions: [], total: 51, offset: 0 },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 1,
						offset: 49
					}
				],
				{ total: '51', shown: '0\u201349', newer: '48\u00021', older: '50\u00021' }
			],
			[
				[
					{ interactions: null, total: 120.5 },
					{
						provider: 'azure',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 20,
						offset: 0
					}
				],
				{ total: '120.5', newer: null, older: '20\u000220' }
			],
			[
				[
					{ total: '12', limit: true, offset: 0 },
					{
						provider: 'azure',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 150
					}
				],
				{ total: '12', shown: '0\u2013150', newer: '149\u0002True' }
			],
			[
				[
					{ interactions: [], limit: true, offset: 1.5 },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 1,
						offset: 100
					}
				],
				{ total: '0', shown: '0\u2013100', newer: '99\u00021', older: null }
			],
			[
				[
					{ total: 1, limit: 50, offset: true },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 100
					}
				],
				{ total: '1', shown: '0\u2013100', newer: '50\u000250', older: null }
			],
			[
				[
					{ interactions: [], total: 150, limit: true },
					{
						provider: '',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 1,
						offset: 1
					}
				],
				{ total: '150', shown: '0\u20131', newer: '0\u00021', older: '2\u00021' }
			],
			[
				[
					{ interactions: null, total: 1, offset: 0 },
					{ provider: '', purpose: '', status: '', turn_id: '', doc_id: '', limit: 1, offset: 51 }
				],
				{ total: '1', newer: '50\u00021', older: null }
			],
			[
				[
					{},
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 50,
						offset: 150
					}
				],
				{ total: '0', shown: '0\u2013150', newer: '100\u000250', older: null }
			],
			[
				[
					{ interactions: [], total: 100, limit: true, offset: true },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 1
					}
				],
				{ total: '100', shown: '0\u20131', newer: '0\u0002True', older: '2\u0002True' }
			],
			[
				[
					{ interactions: 'ab', total: 51, limit: true, offset: 100 },
					{
						provider: '',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 1,
						offset: 51
					}
				],
				{ total: '51', shown: '52\u201353', newer: '50\u00021', older: null }
			],
			[
				[
					{ interactions: null, total: '12', limit: 20, offset: 0 },
					{
						provider: 'azure',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 1,
						offset: 0
					}
				],
				{ total: '12', newer: null }
			],
			[
				[
					{ interactions: null, total: 1, limit: true, offset: 50 },
					{
						provider: 'azure',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 51
					}
				],
				{ total: '1', newer: '50\u0002True', older: null }
			],
			[
				[
					{ interactions: 'ab', total: 120.5, limit: true, offset: true },
					{
						provider: '',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 0,
						offset: 100
					}
				],
				{ total: '120.5', shown: '101\u2013102', newer: '99\u0002True', older: '101\u0002True' }
			],
			[
				[
					{ interactions: [{}], total: 101, limit: 2.5, offset: 0 },
					{
						provider: 'azure',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: '',
						limit: 20,
						offset: 49
					}
				],
				{ total: '101', shown: '50\u201350', newer: '29\u000220', older: '69\u000220' }
			],
			[
				[
					{ interactions: [{}], limit: 0, offset: 0 },
					{
						provider: '',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 50,
						offset: 50
					}
				],
				{ total: '0', shown: '51\u201351', newer: '0\u000250', older: null }
			],
			[
				[
					{ interactions: [{}, {}, {}], total: true, limit: true },
					{
						provider: '',
						purpose: '',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 50,
						offset: 100
					}
				],
				{ total: 'True', shown: '101\u2013103', newer: '50\u000250', older: null }
			],
			[
				[
					{ interactions: [{}, {}], total: true, limit: 50, offset: 'x' },
					{
						provider: 'azure',
						purpose: 'a b&c',
						status: '',
						turn_id: '',
						doc_id: 'd/1',
						limit: 50,
						offset: 100
					}
				],
				{ total: 'True', shown: '101\u2013102', newer: '50\u000250', older: null }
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
			texts: (m) => m.texts.map((f: any) => `${f[0]}\x02${f[1]}\x01`).join('')
		};
		const cases: [any[], Record<string, unknown>][] = [
			[
				[
					{
						id: 12345,
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: 'a/b?c=d&e#f',
						model: { a: 1 },
						purpose: false,
						model_role: '\u00e9t\u00e9a/b?c=d&e#f',
						model_served: { a: 1 },
						request_id: 7,
						finish_reason: "53x'y(z)*!",
						turn_id: null,
						doc_id: 2.5,
						user_id: false,
						level: true,
						input_tokens: [],
						output_tokens: 2.5,
						cached_tokens: 3,
						duration_ms: {},
						cost_source: 'unpriced',
						cost_usd: 2.5,
						currency: ['x'],
						status: 2.5,
						temperature: null,
						max_tokens: 2.5,
						meta_json: 7,
						error: 1
					}
				],
				{
					id: '12345',
					ok: false,
					cost: 'not priced by the gateway',
					level: true,
					error: '1',
					texts: 'Metadata\u00027\u0001'
				}
			],
			[
				[
					{
						id: 12345,
						provider: ' sp <b>x</b>',
						model: 0,
						model_role: 2.5,
						model_served: 7,
						request_id: ' sp ',
						finish_reason: { a: 1 },
						turn_id: null,
						doc_id: 'a/b?c=d&e#f',
						user_id: true,
						level: '12',
						input_tokens: null,
						output_tokens: 1200,
						cached_tokens: '\ud83d\ude00\u0422\u0435\u0441\u0442',
						duration_ms: { a: 1 },
						cost_source: 1,
						cost_usd: 2.5,
						currency: ['x'],
						status: '12',
						temperature: 0.0,
						request_system: [],
						request_user: '12',
						response_text: ' sp ',
						meta_json: [],
						error: 'line 1\n  line 2\n'
					}
				],
				{
					id: '12345',
					ok: false,
					level: true,
					error: 'line 1\n  line 2\n',
					texts: 'Request\u000212\u0001Response\u0002 sp \u0001'
				}
			],
			[
				[
					{
						id: ['x'],
						created_at: "x'y(z)*!",
						provider: ['x'],
						model: '\u00e9t\u00e92\u00e9t\u00e9a/b?c=d&e#f',
						purpose: 'a/b?c=d&e#f',
						model_role: '',
						model_served: 1,
						finish_reason: ' sp \ud83d\ude00a/b?c=d&e#f',
						turn_id: '\u00e9t\u00e9a/b?c=d&e#f',
						doc_id: 7,
						user_id: 7,
						input_tokens: 0,
						cached_tokens: 2.5,
						duration_ms: 0,
						cost_source: false,
						currency: [],
						status: 2.5,
						temperature: 1.0,
						max_tokens: null,
						request_system: 0,
						request_user: 1,
						response_text: 'line 1\n  line 2\n',
						meta_json: null
					}
				],
				{
					ok: false,
					level: false,
					error: null,
					texts: 'Request\u00021\u0001Response\u0002line 1\n  line 2\n\u0001'
				}
			],
			[
				[
					{
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: 7,
						model: ['x'],
						purpose: ' sp ',
						model_role: { a: 1 },
						model_served: false,
						request_id: '',
						finish_reason: '\u0422\u0435\u0441\u0442worda & b',
						turn_id: { a: 1 },
						doc_id: '\u0422\u0435\u0441\u0442a & b',
						level: false,
						input_tokens: 1200,
						output_tokens: 0,
						cached_tokens: 2.5,
						duration_ms: null,
						cost_source: 'gateway',
						cost_usd: { a: 1 },
						currency: '',
						status: 'ok',
						temperature: 1.0,
						request_system: false,
						request_user: 7,
						response_text: [],
						error: '\ud83d\ude00a & b'
					}
				],
				{
					id: '',
					ok: true,
					level: false,
					error: '\ud83d\ude00a & b',
					texts: 'Request\u00027\u0001'
				}
			],
			[
				[
					{
						id: 12345,
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: 'a/b?c=d&e#f',
						model: 2.5,
						purpose: 2.5,
						model_served: 7,
						request_id: '',
						finish_reason: 0,
						turn_id: 'word\u0422\u0435\u0441\u0442a & b',
						doc_id: 7,
						level: null,
						cached_tokens: 2.5,
						duration_ms: 1200,
						cost_source: {},
						cost_usd: 0.00123,
						currency: 'USD',
						status: false,
						temperature: 1.0,
						max_tokens: true,
						request_system: {},
						response_text: 0,
						meta_json: {},
						error: 'word'
					}
				],
				{
					id: '12345',
					ok: false,
					facts:
						'Time\u00022026-12-14T10:20:30.123456+00:00\u0001Provider\u0002a/b?c=d&e#f\u0001Model\u00022.5\u0001Purpose\u00022.5\u0001Duration\u00021200 ms\u0001Tokens\u0002in  \u00b7 out  \u00b7 cached 2.5\u0001Model served\u00027\u0001Temperature\u00021.0\u0001Max tokens\u0002True\u0001Turn id\u0002word\u0422\u0435\u0441\u0442a & b\u0001Doc id\u00027\u0001',
					cost: '0.001230 USD',
					level: false,
					error: 'word',
					texts: ''
				}
			],
			[
				[
					{
						id: false,
						created_at:
							'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
						provider: 'word',
						model: '\u00e9t\u00e9\u0422\u0435\u0441\u0442',
						model_role: [],
						model_served: { a: 1 },
						request_id: { a: 1 },
						finish_reason: '\u0422\u0435\u0441\u0442',
						turn_id: [],
						doc_id: '',
						user_id: 1,
						level: false,
						input_tokens: 0,
						output_tokens: 2.5,
						cost_source: 'gateway',
						cost_usd: 1e-7,
						currency: '',
						temperature: true,
						max_tokens: 1,
						request_system: '',
						request_user: 'word',
						response_text: 'line 1\n  line 2\n',
						meta_json: ['x'],
						error: 'line 1\n  line 2\n'
					}
				],
				{ id: 'False', ok: false, cost: '0.000000 USD', level: false, error: 'line 1\n  line 2\n' }
			],
			[
				[
					{
						created_at: '2026-12-14T10:20:30.123456+00:00',
						model: true,
						purpose: 'a & b',
						model_role: 7,
						model_served: 'worda/b?c=d&e#f',
						request_id: false,
						finish_reason: ['x'],
						turn_id: { a: 1 },
						doc_id: true,
						user_id: { a: 1 },
						level: '',
						input_tokens: 3,
						output_tokens: 3,
						cached_tokens: {},
						cost_source: true,
						temperature: null,
						max_tokens: 7,
						request_system: null,
						response_text: ' sp ',
						meta_json: "x'y(z)*!",
						error: 'line 1\n  line 2\n'
					}
				],
				{
					id: '',
					ok: false,
					level: false,
					error: 'line 1\n  line 2\n',
					texts: "Response\u0002 sp \u0001Metadata\u0002x'y(z)*!\u0001"
				}
			],
			[
				[
					{
						id: 2.5,
						model: false,
						purpose: {},
						model_served: {},
						request_id: { a: 1 },
						finish_reason: {},
						turn_id: '\u00e9t\u00e9',
						doc_id: '12',
						level: true,
						input_tokens: 0,
						output_tokens: 'word\ud83d\ude00',
						cached_tokens: false,
						duration_ms: 1,
						cost_source: {},
						cost_usd: '',
						status: '',
						temperature: 1.0,
						max_tokens: 64000,
						request_system: 7,
						response_text: true,
						meta_json: 7,
						error: 'a/b?c=d&e#f'
					}
				],
				{
					id: '2.5',
					ok: false,
					level: true,
					error: 'a/b?c=d&e#f',
					texts: 'System prompt\u00027\u0001Response\u0002True\u0001Metadata\u00027\u0001'
				}
			],
			[
				[
					{
						id: ['x'],
						created_at:
							'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
						provider: '\ud83d\ude00<b>x</b>',
						model_role: '<b>x</b>a/b?c=d&e#f',
						model_served: true,
						request_id: ' sp ',
						finish_reason: '',
						turn_id: true,
						user_id: "it'sa/b?c=d&e#f",
						level: true,
						input_tokens: 0,
						output_tokens: ['x'],
						duration_ms: '12',
						cost_source: [],
						cost_usd: '12',
						currency: ['x'],
						temperature: 1.0,
						max_tokens: false,
						request_system: 'line 1\n  line 2\n',
						response_text: ['x'],
						meta_json: 1,
						error: []
					}
				],
				{ ok: false, level: true, error: null }
			],
			[
				[
					{
						id: 0,
						created_at: [],
						provider: "it's",
						model: { a: 1 },
						purpose: [],
						model_role: { a: 1 },
						model_served: { a: 1 },
						request_id: [],
						finish_reason: 2.5,
						turn_id: '12',
						doc_id: 1,
						user_id: [],
						level: true,
						input_tokens: [],
						cached_tokens: [],
						duration_ms: 0,
						cost_source: '12',
						cost_usd: 0.00123,
						currency: 'EUR',
						status: 'ok',
						temperature: 0.2,
						max_tokens: 'word',
						request_system: { a: 1 },
						request_user: '12',
						response_text: false,
						meta_json: 'wordword87',
						error: ''
					}
				],
				{ id: '0', ok: true, cost: '0.001230 EUR', level: true, error: null }
			],
			[
				[
					{
						id: ['x'],
						provider: {},
						model: false,
						purpose: {},
						model_role: { a: 1 },
						model_served: {},
						request_id: 1,
						finish_reason: ['x'],
						turn_id: 2.5,
						doc_id: '\ud83d\ude00a/b?c=d&e#f',
						user_id: {},
						level: 7,
						input_tokens: {},
						output_tokens: '12',
						cached_tokens: 3,
						duration_ms: 0,
						cost_usd: '12',
						status: '',
						temperature: 1.0,
						max_tokens: null,
						request_system: false,
						request_user: 0,
						response_text: 'line 1\n  line 2\n',
						meta_json: true,
						error: '12'
					}
				],
				{
					ok: false,
					level: true,
					error: '12',
					texts: 'Response\u0002line 1\n  line 2\n\u0001Metadata\u0002True\u0001'
				}
			],
			[
				[
					{
						id: 7,
						created_at:
							'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
						provider: 2.5,
						model: 2.5,
						model_role: { a: 1 },
						model_served: false,
						request_id: 1,
						finish_reason: 0,
						turn_id: {},
						doc_id: null,
						level: "it's",
						output_tokens: 2.5,
						cost_source: {},
						cost_usd: '',
						status: false,
						temperature: 0.0,
						max_tokens: 64000,
						request_system: "it's\u0422\u0435\u0441\u0442",
						request_user: false,
						meta_json: 2.5,
						error: 2.5
					}
				],
				{
					id: '7',
					ok: false,
					level: true,
					error: '2.5',
					texts: "System prompt\u0002it's\u0422\u0435\u0441\u0442\u0001Metadata\u00022.5\u0001"
				}
			],
			[
				[
					{
						id: 0,
						created_at: 2.5,
						model: '12',
						purpose: { a: 1 },
						model_role: {},
						model_served: '12',
						request_id: null,
						turn_id: null,
						doc_id: false,
						user_id: false,
						level: [],
						input_tokens: 3,
						cost_source: true,
						cost_usd: 0.0,
						currency: {},
						status: true,
						temperature: 0.2,
						max_tokens: true,
						request_system: { a: 1 },
						request_user: 'line 1\n  line 2\n',
						response_text: {},
						meta_json: 'line 1\n  line 2\n',
						error: []
					}
				],
				{ id: '0', ok: false, cost: '0.000000 USD', level: false, error: null }
			],
			[
				[
					{
						id: 12345,
						created_at: '12',
						provider: '<b>x</b>\u0422\u0435\u0441\u0442',
						model: '71 sp ',
						purpose: '\u00e9t\u00e9',
						model_role: ['x'],
						model_served: '12',
						request_id: {},
						finish_reason: null,
						turn_id: ' sp ',
						doc_id: [],
						user_id: '89\ud83d\ude00a & b',
						level: { a: 1 },
						input_tokens: null,
						output_tokens: 1200,
						cached_tokens: ['x'],
						duration_ms: 3,
						cost_source: 'unpriced',
						cost_usd: 7,
						currency: '\u0422\u0435\u0441\u0442',
						temperature: 'x',
						max_tokens: '12',
						request_system: 'line 1\n  line 2\n',
						response_text: {},
						meta_json: true,
						error: 0
					}
				],
				{
					id: '12345',
					ok: false,
					cost: 'not priced by the gateway',
					level: true,
					error: null,
					texts: 'System prompt\u0002line 1\n  line 2\n\u0001Metadata\u0002True\u0001'
				}
			],
			[
				[
					{
						id: 7,
						created_at: 0,
						provider: true,
						purpose: '12',
						model_served: { a: 1 },
						request_id: '12',
						finish_reason: true,
						turn_id: '',
						doc_id: 0,
						user_id: 2.5,
						level: false,
						duration_ms: '12',
						cost_source: { a: 1 },
						cost_usd: 1e-7,
						currency: 2.5,
						status: '',
						temperature: 0.0,
						max_tokens: 64000,
						request_system: 'word sp <b>x</b>',
						request_user: 'line 1\n  line 2\n',
						response_text: 'line 1\n  line 2\n',
						meta_json: 'a/b?c=d&e#f',
						error: 2.5
					}
				],
				{
					id: '7',
					ok: false,
					cost: '0.000000 2.5',
					level: false,
					error: '2.5',
					texts:
						'System prompt\u0002word sp <b>x</b>\u0001Request\u0002line 1\n  line 2\n\u0001Response\u0002line 1\n  line 2\n\u0001Metadata\u0002a/b?c=d&e#f\u0001'
				}
			],
			[
				[
					{
						id: false,
						created_at: '2026-12-14T10:20:30.123456+00:00',
						provider: false,
						model: false,
						model_role: '12',
						model_served: 7,
						request_id: '12',
						finish_reason: null,
						turn_id: '12',
						doc_id: 'a & b sp \u00e9t\u00e9',
						user_id: 'word',
						level: true,
						input_tokens: 0,
						output_tokens: 1200,
						cached_tokens: 0,
						duration_ms: null,
						cost_usd: '12',
						currency: 0,
						status: {},
						temperature: 0.0,
						max_tokens: ['x'],
						request_system: 'line 1\n  line 2\n',
						request_user: 1,
						response_text: '12',
						meta_json: false,
						error: true
					}
				],
				{
					id: 'False',
					ok: false,
					level: true,
					error: 'True',
					texts:
						'System prompt\u0002line 1\n  line 2\n\u0001Request\u00021\u0001Response\u000212\u0001'
				}
			],
			[
				[
					{
						created_at: 'TTTTTTTTTTTTTTTTTTTTT',
						provider: "a & b sp it's",
						model: '<b>x</b>',
						model_role: 7,
						request_id: '12',
						turn_id: 2.5,
						doc_id: '<b>x</b>',
						user_id: 1,
						level: false,
						output_tokens: 1200,
						cached_tokens: { a: 1 },
						duration_ms: {},
						cost_usd: 1e-7,
						currency: 'USD',
						status: 'error',
						temperature: '',
						request_system: 'line 1\n  line 2\n',
						request_user: 1,
						response_text: "\ud83d\ude00\u00e9t\u00e9a & bx'y(z)*!",
						meta_json: ''
					}
				],
				{
					id: '',
					ok: false,
					cost: '0.000000 USD',
					level: false,
					error: null,
					texts:
						"System prompt\u0002line 1\n  line 2\n\u0001Request\u00021\u0001Response\u0002\ud83d\ude00\u00e9t\u00e9a & bx'y(z)*!\u0001"
				}
			],
			[
				[
					{
						id: 1,
						created_at: 'TTTTTTTTTTTTTTTTTTTTT',
						provider: true,
						model: ['x'],
						purpose: 'a & b',
						model_served: { a: 1 },
						request_id: 'a & b',
						finish_reason: '12',
						turn_id: '12',
						doc_id: "it'sx'y(z)*!",
						user_id: null,
						level: 7,
						output_tokens: 2.5,
						cached_tokens: null,
						duration_ms: false,
						cost_source: '12',
						cost_usd: 1e-7,
						currency: null,
						status: 2.5,
						temperature: null,
						max_tokens: 64000,
						request_system: 0,
						response_text: false,
						meta_json: true
					}
				],
				{
					id: '1',
					ok: false,
					cost: '0.000000 USD',
					level: true,
					error: null,
					texts: 'Metadata\u0002True\u0001'
				}
			],
			[
				[
					{
						created_at: true,
						provider: '',
						model: true,
						purpose: 7,
						model_role: '12',
						model_served: 2.5,
						request_id: 2.5,
						finish_reason: false,
						turn_id: [],
						doc_id: ' sp ',
						user_id: {},
						level: { a: 1 },
						input_tokens: 1200,
						output_tokens: 3,
						cached_tokens: 0,
						cost_source: {},
						cost_usd: 0.0,
						currency: [],
						temperature: 1.0,
						request_system: '12',
						request_user: 7,
						response_text: '12',
						meta_json: 7,
						error: 7
					}
				],
				{
					id: '',
					ok: false,
					facts:
						'Time\u0002True\u0001Provider\u0002\u0001Model\u0002True\u0001Purpose\u00027\u0001Role\u000212\u0001Duration\u0002 ms\u0001Tokens\u0002in 1200 \u00b7 out 3 \u00b7 cached 0\u0001Model served\u00022.5\u0001Gateway request\u00022.5\u0001Temperature\u00021.0\u0001Doc id\u0002 sp \u0001',
					cost: '0.000000 USD',
					level: true,
					error: '7',
					texts:
						'System prompt\u000212\u0001Request\u00027\u0001Response\u000212\u0001Metadata\u00027\u0001'
				}
			],
			[
				[
					{
						id: 2.5,
						created_at: {},
						model: 7,
						purpose: [],
						model_role: 0,
						model_served: false,
						request_id: [],
						finish_reason: 'a & b',
						turn_id: 0,
						doc_id: '',
						user_id: 1,
						level: true,
						input_tokens: 0,
						output_tokens: 0,
						cached_tokens: '',
						duration_ms: true,
						cost_source: 'gateway',
						cost_usd: 1e-7,
						max_tokens: 7,
						request_system: ['x'],
						request_user: 'line 1\n  line 2\n',
						response_text: {},
						meta_json: '73a/b?c=d&e#f',
						error: 'line 1\n  line 2\n'
					}
				],
				{ id: '2.5', ok: false, cost: '0.000000 USD', level: true, error: 'line 1\n  line 2\n' }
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
				[{ provider_options: ['azure', 'glm', 'pool'], model_options: 'x' }, 'pool', 'gpt-4o'],
				{ provider: 'pool', models: [], model: '' }
			],
			[
				[{ provider_options: ['openai'], model_options: ['unknown', ''] }, '', '5'],
				{ provider: '', models: ['unknown', ''], model: '' }
			],
			[
				[
					{ provider_options: ['openai'], model_options: ['azure/gpt-5.4', 5, null, true, 'pool'] },
					'azure',
					'@fast'
				],
				{ provider: '', models: ['azure/gpt-5.4', '5', 'null', 'true', 'pool'], model: '' }
			],
			[
				[{ provider_options: ['anthropic', 5], model_options: ['unknown', ''] }, 'pool', '@fast'],
				{ provider: '', models: ['unknown', ''], model: '' }
			],
			[
				[{ provider_options: ['azure', 'glm', 'pool'], model_options: [] }, 'azure', '@fast'],
				{ provider: 'azure', models: [], model: '' }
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
					'pool',
					'azure/gpt-5.4'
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
					model: 'azure/gpt-5.4'
				}
			],
			[
				[
					{ provider_options: ['openai'], model_options: ['azure/gpt-5.4', 5, null, true, 'pool'] },
					'glm',
					'5'
				],
				{ provider: '', models: ['azure/gpt-5.4', '5', 'null', 'true', 'pool'], model: '' }
			],
			[
				[
					{ provider_options: [], model_options: ['azure/gpt-5.4', 5, null, true, 'pool'] },
					'azure',
					'@fast'
				],
				{ provider: '', models: ['azure/gpt-5.4', '5', 'null', 'true', 'pool'], model: '' }
			],
			[
				[
					{
						provider_options: ['azure', 'glm', 'pool'],
						model_options: ['azure/gpt-5.4', 5, null, true, 'pool']
					},
					'openai',
					'None'
				],
				{ provider: '', models: ['azure/gpt-5.4', '5', 'null', 'true', 'pool'], model: '' }
			],
			[
				[{ provider_options: ['openai'], model_options: 'x' }, 'glm', 'x'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: ['anthropic', 5], model_options: ['unknown', ''] }, 'pool', 'None'],
				{ provider: '', models: ['unknown', ''], model: '' }
			],
			[
				[{ provider_options: ['anthropic', 5], model_options: 'x' }, 'azure', 'True'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: [], model_options: [] }, 'glm', ''],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: ['openai'], model_options: [] }, '', 'gpt-4o'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: ['anthropic', 5], model_options: [] }, 'glm', 'x'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: ['azure', 'glm', 'pool'], model_options: 'x' }, '', 'azure/gpt-5.4'],
				{ provider: '', models: [], model: '' }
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
					'anthropic',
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
					{ provider_options: 'ab', model_options: ['azure/gpt-5.4', 5, null, true, 'pool'] },
					'',
					'x'
				],
				{ provider: '', models: ['azure/gpt-5.4', '5', 'null', 'true', 'pool'], model: '' }
			],
			[
				[
					{ provider_options: ['azure', 'glm', 'pool'], model_options: ['unknown', ''] },
					'anthropic',
					'5'
				],
				{ provider: '', models: ['unknown', ''], model: '' }
			],
			[
				[
					{ provider_options: [], model_options: ['azure/gpt-5.4', 5, null, true, 'pool'] },
					'x',
					'True'
				],
				{ provider: '', models: ['azure/gpt-5.4', '5', 'null', 'true', 'pool'], model: '' }
			],
			[
				[{ provider_options: ['openai'], model_options: ['unknown', ''] }, 'x', 'glm/4'],
				{ provider: '', models: ['unknown', ''], model: '' }
			],
			[
				[{ provider_options: ['openai'], model_options: 'x' }, 'glm', 'None'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: ['anthropic', 5], model_options: 'x' }, '', 'x'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: [], model_options: [] }, '', 'True'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: ['azure', 'glm', 'pool'], model_options: [] }, 'openai', '@fast'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: ['azure', 'glm', 'pool'], model_options: ['unknown', ''] }, '', ''],
				{ provider: '', models: ['unknown', ''], model: '' }
			],
			[
				[{ provider_options: [], model_options: [] }, '', 'glm/4'],
				{ provider: '', models: [], model: '' }
			],
			[
				[
					{ provider_options: 'ab', model_options: ['azure/gpt-5.4', 5, null, true, 'pool'] },
					'',
					'True'
				],
				{ provider: '', models: ['azure/gpt-5.4', '5', 'null', 'true', 'pool'], model: '' }
			],
			[
				[{ provider_options: ['anthropic', 5], model_options: [] }, 'openai', 'True'],
				{ provider: '', models: [], model: '' }
			],
			[
				[{ provider_options: ['anthropic', 5], model_options: 'x' }, 'azure', 'glm/4'],
				{ provider: '', models: [], model: '' }
			]
		];
		for (const [[summary, provider, model], left] of cases)
			expect(
				ai.modelChoicesOf(summary, provider, model),
				JSON.stringify([summary, provider, model])
			).toEqual(left);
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
