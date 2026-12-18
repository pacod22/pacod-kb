// Python's answers (generated, seed 5): web/routers/agents.py's _context (the pipeline faked
// with httpx's MockTransport), _canvas, _graph_from_form over Starlette's FormData, _problem and
// _view, and _editor.html's expressions for each setting's control (Jinja's own), over random
// registries, drafts and forms. A whole number in a number setting (or a whole float in any
// other) is not among them: JSON.parse cannot tell 1 from 1.0, and the port writes a number
// setting's values as floats, as the pipeline sends them. Nor is a form with a number JSON cannot
// carry (NaN, an infinity, an int past 2^53): the port keeps its text.
import { describe, expect, it } from 'vitest';
import { CARD_H, CARD_W, layOut, type Layout, type Placed } from './canvas.ts';
import * as editor from './editor.ts';
import type {
	AgentEffective,
	AgentGraph,
	AgentIssue,
	AgentNode,
	AgentReader,
	AgentRegistry
} from '#lib/api/pipeline.ts';

interface Drawn {
	at: Record<string, [number, number]>;
	handles: Record<string, string[]>;
	edges: string[];
	kinds: string[];
	width: number;
	height: number;
}
interface Page {
	r: number;
	reader: AgentReader;
	base: AgentEffective | null;
	draft: AgentEffective | null;
	step: string;
	tab: string;
	want: Record<string, unknown> & { steps: unknown; drawn: unknown; canvas: Drawn };
}
interface Sent {
	/** The page whose draft the form was made over, or the draft itself. */
	p?: number;
	draft?: AgentGraph;
	r: number;
	pairs: [string, string][];
	/** Each node the form left as stored written null. */
	graph: Omit<AgentGraph, 'nodes'> & { nodes: (AgentNode | null)[] };
	same: boolean;
	view: { step: string; tab: string };
}

const REGISTRIES = [
	{
		template: 'reader',
		node_types: [
			{
				type: 'input.document',
				label: 'Document',
				category: 'input',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						head_chars: { anyOf: [{ type: 'object' }, { type: 'null' }] },
						pdf_text_threshold: {
							anyOf: [{ maximum: 100000, minimum: 0, type: 'integer' }, { type: 'null' }],
							title: 'A PDF with less text than this goes to the model as it is',
							'x-target': 'reading.pdf_text_threshold'
						},
						use_file_name: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the file name',
							'x-target': 'reading.use_file_name'
						},
						use_path: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the folder path',
							'x-target': 'reading.use_path'
						}
					},
					title: 'DocumentConfig',
					type: 'object'
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ maxLength: 255, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'runtime.extract_model',
							'x-widget': 'model'
						},
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Max output tokens of a turn',
							'x-target': 'runtime.extract_max_tokens'
						},
						reasoning_effort: {
							type: 'integer',
							minimum: 0,
							maximum: 5,
							'x-target': 'reading.reasoning_effort'
						},
						prompt: {
							type: 'number',
							title: 'Model',
							'x-widget': 'prompt',
							'x-target': 'kb_api.auto_confidence'
						},
						type_instructions: {
							anyOf: [
								{
									maxProperties: 100,
									patternProperties: {
										'^[a-z][a-z0-9_]{0,39}$': { maxLength: 2000, type: 'string' }
									},
									type: 'object'
								},
								{ type: 'null' }
							],
							title: 'Instructions by type',
							'x-target': 'reading.type_instructions',
							'x-widget': 'type_map'
						},
						extra: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 0.5 }, { type: 'null' }],
							title: ''
						}
					},
					title: 'AgentConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.read_document',
				label: 'Reading on',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_chars: {
							anyOf: [{ type: 'integer', minimum: 1, maximum: 200000 }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'model',
							'x-target': 'plain'
						},
						extra: { type: 'boolean', title: null, 'x-widget': 'choice', 'x-target': 'plain' },
						x_7: {
							anyOf: [{ type: 'string', enum: ['medium', 'low', 'none', null] }, { type: 'null' }]
						}
					},
					title: 'ReadConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_in_document',
				label: 'tenders\ud83d\ude00tenders',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_entries',
				label: 'Searching the knowledge base',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: { type: 'string', title: null, 'x-widget': [] },
						by_meaning: { type: 'boolean', title: 'Model', 'x-target': 'kb_api.other' }
					},
					title: 'FindConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.get_entry',
				label: '\u0391\u03a3tenders',
				category: 'route',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						extra: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 200000 }, { type: 'null' }],
							'x-widget': 'bool',
							'x-target': 'kb_api.auto_confidence'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.working_set',
				label: 'Staging',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						extra: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							type: 'string',
							title: null,
							'x-widget': '',
							'x-target': 'prompt.missing'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'Second opinion',
				category: '',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ maxLength: 255, type: 'string' }, { type: 'null' }],
							title: "Model (blank: the agent's)",
							'x-target': 'reading.review_model',
							'x-widget': 'model'
						},
						max_tokens: {
							anyOf: [{ type: 'string', enum: ['medium', null] }, { type: 'null' }],
							title: 'Model',
							'x-target': 'prompt.reader_agent_system'
						},
						prompt: {
							anyOf: [{ maxLength: 20000, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Instructions',
							'x-prompt-id': 'reader_second_opinion_system',
							'x-target': 'prompt.reader_second_opinion_system',
							'x-widget': 'prompt'
						},
						required: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 100.0 }, { type: 'null' }],
							title: ' sp \t\ntenderstenders',
							'x-widget': 'choice',
							'x-target': 'kb_api.max_cost'
						},
						many: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: 'a & b\twordsay "hi"\u0422\u0435\u0441\u0442',
							'x-widget': [],
							'x-target': 'other.thing'
						},
						x_9: { type: 'string', title: 'Model', 'x-target': 'reading.type_instructions' },
						extra: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: "\u00e9t\u00e9a & b sp it's",
							'x-target': 'plain'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: 'Decisions',
				category: '',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						auto: {
							anyOf: [{ type: 'null' }, { type: 'number' }],
							title: null,
							'x-target': 'other.thing'
						},
						suggest: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'choice',
							'x-target': null
						},
						limit: { type: 'object', 'x-widget': 'type_map', 'x-target': 'plain' }
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.budget',
				label: 'Budget',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_turns: {
							anyOf: [{ maximum: 200, minimum: 3, type: 'integer' }, { type: 'null' }],
							title: 'Turns of the model, at most',
							'x-target': 'kb_api.max_turns'
						},
						max_cost: {
							anyOf: [{ type: 'integer', minimum: 0, maximum: 200000 }, { type: 'null' }],
							'x-target': 'reading.review_model'
						},
						attempts: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'kb_api.other'
						},
						extra: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: "it'sa & b",
							'x-widget': 'choice',
							'x-target': 'kb_api.auto_confidence'
						}
					},
					title: 'BudgetConfig',
					type: 'object'
				}
			},
			{
				type: 'output.save',
				label: 'Saving',
				category: 'output',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: '\u00e9t\u00e9\t\t\n sp tenders',
							'x-widget': [],
							'x-target': 'runtime.extract_model'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_agent_system: {
				label: ' sp \ud83d\ude00\u0422\u0435\u0441\u0442',
				description: '',
				default: '',
				value: 'a & b\u0000\twordword\u0000a & b4'
			},
			other: {
				label: "it's",
				description: ' sp a & b',
				default: '',
				value: "\u2028 sp \u0391\u03a3it's\ud83d\ude00it's\u0422\u0435\u0441\u0442<b>x</b>"
			}
		},
		models: [
			{ id: 'm<1>', kind: 'chat' },
			{ id: 'anthropic/claude', kind: 'chat' }
		]
	},
	{
		template: 'reader',
		node_types: [
			{
				type: 'input.document',
				label: 'Document',
				category: 'input',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						head_chars: {
							anyOf: [{ type: 'null' }, { type: 'boolean' }],
							'x-target': 'kb_api.auto_confidence'
						},
						pdf_text_threshold: {
							anyOf: [{ type: 'string', enum: [null, 'none'] }, { type: 'null' }],
							'x-target': 'prompt.reader_agent_system'
						},
						use_file_name: {
							type: 'integer',
							minimum: 1,
							maximum: 200000,
							'x-widget': [],
							'x-target': 'prompt.reader_agent_system'
						},
						use_path: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: null,
							'x-widget': [],
							'x-target': 'kb_api.max_cost'
						}
					},
					title: 'DocumentConfig',
					type: 'object'
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ maxLength: 255, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'runtime.extract_model',
							'x-widget': 'model'
						},
						max_tokens: {
							type: 'integer',
							minimum: 0,
							maximum: 5,
							title: 'Model',
							'x-target': 'plain'
						},
						reasoning_effort: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							'x-widget': 'type_map',
							'x-target': 'runtime.extract_model'
						},
						prompt: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '',
							'x-target': 'other.thing'
						},
						type_instructions: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: '',
							'x-target': 'kb_api.other'
						}
					},
					title: 'AgentConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.read_document',
				label: 'Reading on',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_chars: {
							anyOf: [{ maximum: 100000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Characters one call reads, at most',
							'x-target': 'kb_api.read_max_chars'
						}
					},
					title: 'ReadConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_in_document',
				label: 'Finding in the document',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: { limit: { type: 'string', 'x-widget': 'model', 'x-target': 'other.thing' } },
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.get_entry',
				label: 'Looking at an entry',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '',
							'x-widget': 'model',
							'x-target': null
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.working_set',
				label: 'Staging',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'Second opinion',
				category: 'tool',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ type: 'null' }, { type: 'boolean' }],
							'x-target': 'kb_api.max_cost'
						},
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: "Max output tokens (blank: the agent's)",
							'x-target': 'reading.review_max_tokens'
						},
						prompt: {
							anyOf: [{ type: 'string', enum: ["it's"] }, { type: 'null' }],
							title: '',
							'x-target': 'prompt.reader_agent_system'
						},
						required: {
							anyOf: [{ type: 'integer' }, { type: 'null' }],
							'x-widget': 'model',
							'x-target': ''
						},
						many: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							'x-widget': 'prompt',
							'x-target': 'prompt.missing'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: 'Decisions',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						auto: {
							anyOf: [{ maximum: 1.0, minimum: 0.0, type: 'number' }, { type: 'null' }],
							title: 'Saved without asking from this confidence on (0 to 1)',
							'x-target': 'kb_api.auto_confidence'
						},
						suggest: {
							anyOf: [{ maximum: 1.0, minimum: 0.0, type: 'number' }, { type: 'null' }],
							title:
								'Below the first, a person is asked from this confidence on; below it, only reported (0 to 1)',
							'x-target': 'kb_api.suggest_confidence'
						},
						x_2: {
							anyOf: [{ type: 'null' }, { type: 'boolean' }],
							title: '',
							'x-target': 'prompt.missing'
						},
						extra: {
							anyOf: [{ type: 'null' }],
							title: '\ud83d\ude00say "hi"say "hi"',
							'x-widget': 'prompt',
							'x-target': 'kb_api.auto_confidence'
						}
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.budget',
				label: 'Budget',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_turns: {
							anyOf: [{ maximum: 200, minimum: 3, type: 'integer' }, { type: 'null' }],
							title: 'Turns of the model, at most',
							'x-target': 'kb_api.max_turns'
						},
						max_cost: {
							anyOf: [{ maximum: 100.0, minimum: 0.01, type: 'number' }, { type: 'null' }],
							title: 'Cost of a reading in USD, at most',
							'x-target': 'kb_api.max_cost'
						},
						extra: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 200000 }, { type: 'null' }],
							'x-target': 'prompt.missing'
						},
						limit: { type: 'boolean', 'x-widget': 'model', 'x-target': 'prompt.missing' }
					},
					title: 'BudgetConfig',
					type: 'object'
				}
			},
			{
				type: 'output.save',
				label: '50a & b',
				category: 'output',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						extra: {
							anyOf: [{ type: 'integer', minimum: 0, maximum: 200000 }, { type: 'null' }],
							'x-target': 'kb_api.auto_confidence'
						},
						limit: {
							type: 'string',
							minimum: 0,
							maximum: 200000,
							title: "it's\u0422\u0435\u0441\u0442wordtenders",
							'x-target': 'kb_api.other'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		models: [
			{ id: 'anthropic/claude', kind: 'chat' },
			{ id: 'm<1>', kind: 'chat' },
			{ id: 'azure/gpt-5.4', kind: 'chat' }
		]
	},
	{
		template: 'reader',
		node_types: [
			{
				type: 'tool.working_set',
				label: 'Staging',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						x_4: {
							type: 'integer',
							minimum: 1000,
							maximum: 200000,
							title: 'Model',
							'x-widget': [],
							'x-target': 'kb_api.max_cost'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.get_entry',
				label: 'say "hi"',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						extra: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 1.0 }, { type: 'null' }],
							title: null,
							'x-target': 'reading.review_model'
						},
						x_7: { type: 'number', minimum: 0.0, maximum: 0.5, title: 'Model' }
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.budget',
				label: 'Budget',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_turns: {
							anyOf: [{ maximum: 200, minimum: 3, type: 'integer' }, { type: 'null' }],
							title: 'Turns of the model, at most',
							'x-target': 'kb_api.max_turns'
						},
						max_cost: {
							anyOf: [{ maximum: 100.0, minimum: 0.01, type: 'number' }, { type: 'null' }],
							title: 'Cost of a reading in USD, at most',
							'x-target': 'kb_api.max_cost'
						},
						attempts: {
							anyOf: [{ maximum: 5, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'Tries of a turn that fails',
							'x-target': 'kb_api.attempts'
						},
						extra: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 100.0 }, { type: 'null' }],
							title: 'Model',
							'x-target': 'reading.type_instructions'
						}
					},
					title: 'BudgetConfig',
					type: 'object'
				}
			},
			{
				type: 'output.save',
				label: 'Saving',
				category: 'output',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'input.document',
				label: 'Document',
				category: 'input',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						head_chars: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Characters of the document given at the start',
							'x-target': 'reading.head_chars'
						},
						pdf_text_threshold: {
							anyOf: [{ maximum: 100000, minimum: 0, type: 'integer' }, { type: 'null' }],
							title: 'A PDF with less text than this goes to the model as it is',
							'x-target': 'reading.pdf_text_threshold'
						},
						use_file_name: { anyOf: [{ type: 'null' }], title: null, 'x-target': 'other.thing' },
						use_path: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the folder path',
							'x-target': 'reading.use_path'
						}
					},
					title: 'DocumentConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_entries',
				label: 'Searching the knowledge base',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'null' }, { type: 'number', minimum: 0.01, maximum: 1.0 }],
							title: 'Model',
							'x-target': 'reading.reasoning_effort'
						},
						by_meaning: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: '\u000045tenders',
							'x-target': null
						}
					},
					title: 'FindConfig',
					type: 'object'
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: { type: 'string', enum: ['medium', 'none'], title: '<b>x</b>\nword' },
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Max output tokens of a turn',
							'x-target': 'runtime.extract_max_tokens'
						},
						reasoning_effort: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							'x-widget': 'type_map',
							'x-target': 'reading.reasoning_effort'
						},
						prompt: {
							anyOf: [{ maxLength: 20000, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Instructions',
							'x-prompt-id': 'reader_agent_system',
							'x-target': 'prompt.reader_agent_system',
							'x-widget': 'prompt'
						},
						extra: { anyOf: [{ type: 'object' }, { type: 'null' }], title: '', 'x-target': 'plain' }
					},
					title: 'AgentConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: 'Decisions',
				category: 'policy',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						suggest: {
							anyOf: [{ maximum: 1.0, minimum: 0.0, type: 'number' }, { type: 'null' }],
							title:
								'Below the first, a person is asked from this confidence on; below it, only reported (0 to 1)',
							'x-target': 'kb_api.suggest_confidence'
						},
						x_0: {
							anyOf: [{ type: 'null' }],
							type: 'string',
							title: null,
							'x-target': 'kb_api.max_cost'
						},
						limit: { type: 'integer', minimum: 0, maximum: 5, 'x-target': '' }
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'Second opinion',
				category: 'tool',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ maxLength: 255, type: 'string' }, { type: 'null' }],
							title: "Model (blank: the agent's)",
							'x-target': 'reading.review_model',
							'x-widget': 'model'
						},
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: "Max output tokens (blank: the agent's)",
							'x-target': 'reading.review_max_tokens'
						},
						required: {
							anyOf: [
								{ enum: ['never', 'unsure', 'many', 'always'], type: 'string' },
								{ type: 'null' }
							],
							title:
								'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'x-target': 'kb_api.review_required',
							'x-widget': 'choice'
						},
						many: {
							anyOf: [{ maximum: 500, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'What counts as much: entries and links staged',
							'x-target': 'kb_api.review_many'
						},
						x_0: {
							type: 'integer',
							minimum: 1,
							maximum: 200000,
							title: '\tx\\y',
							'x-target': 'reading.reasoning_effort'
						},
						limit: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '\n\u0391\u03a3\n17\nx\\y\u00e9t\u00e9\u0422\u0435\u0441\u0442',
							'x-widget': 'choice',
							'x-target': 'kb_api.other'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.read_document',
				label: 'Reading on',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_chars: {
							anyOf: [{ type: 'integer', minimum: 0, maximum: 200000 }, { type: 'null' }],
							title: 'Model',
							'x-target': 'runtime.extract_model'
						},
						limit: {
							anyOf: [{ type: 'null' }, { type: 'string', enum: ["it's"] }],
							title: null,
							'x-widget': 'bool',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'ReadConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_agent_system: {
				label: "it's\u0000",
				description: 'word\u0422\u0435\u0441\u0442',
				default: '\ta & b\ud83d\ude00',
				value: '\u0000\u00e9t\u00e9\n<b>x</b>\u00e9t\u00e9\u0000<b>x</b>'
			}
		},
		models: [
			{ id: 'azure/gpt-5.4', kind: 'chat' },
			{ id: 'anthropic/claude', kind: 'chat' }
		]
	},
	{
		template: 'reader',
		node_types: [
			{
				type: 'tool.read_document',
				label: 'Reading on',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_chars: {
							anyOf: [{ maximum: 100000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Characters one call reads, at most',
							'x-target': 'kb_api.read_max_chars'
						},
						limit: { anyOf: [{ type: 'boolean' }, { type: 'null' }], 'x-target': '' }
					},
					title: 'ReadConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_in_document',
				label: '\u0422\u0435\u0441\u0442\n\u0000word',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_entries',
				label: 'Searching the knowledge base',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						by_meaning: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Search by meaning too, not only by words',
							'x-target': 'kb_api.find_by_meaning'
						}
					},
					title: 'FindConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.get_entry',
				label: 'Looking at an entry',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: { extra: { type: 'integer', title: null } },
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.working_set',
				label: 'Staging',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: null,
							'x-widget': 'model',
							'x-target': 'prompt.missing'
						},
						x_4: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							type: 'string',
							title: 'say "hi"a & b',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'Second opinion',
				category: 'tool',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: 'Model',
							'x-widget': [],
							'x-target': ''
						},
						prompt: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							'x-widget': 'prompt',
							'x-target': 'reading.type_instructions'
						},
						required: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'word\na & b\u0422\u0435\u0441\u0442\u2028tenders',
							'x-target': 'prompt.reader_agent_system'
						},
						many: {
							anyOf: [{ maximum: 500, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'What counts as much: entries and links staged',
							'x-target': 'kb_api.review_many'
						},
						extra: {
							anyOf: [{ type: 'number' }, { type: 'null' }],
							title: '\u0422\u0435\u0441\u0442 sp \u0391\u03a3x\\y<b>x</b>',
							'x-target': 'reading.review_model'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: 'Decisions',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						auto: {
							anyOf: [{ type: 'null' }],
							title: "it's\ud83d\ude00tenders",
							'x-target': 'reading.reasoning_effort'
						},
						extra: {
							anyOf: [{ type: 'integer', minimum: 1, maximum: 200000 }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'choice',
							'x-target': ''
						}
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.budget',
				label: 'Budget',
				category: 'policy',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_turns: {
							anyOf: [{ maximum: 200, minimum: 3, type: 'integer' }, { type: 'null' }],
							title: 'Turns of the model, at most',
							'x-target': 'kb_api.max_turns'
						},
						max_cost: {
							anyOf: [{ type: 'string', enum: ["it's", 'medium', null, 'none'] }, { type: 'null' }],
							'x-target': ''
						},
						attempts: {
							anyOf: [{ maximum: 5, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'Tries of a turn that fails',
							'x-target': 'kb_api.attempts'
						},
						x_2: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 5 }, { type: 'null' }],
							title: '\u0391\u03a3\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
							'x-target': 'kb_api.auto_confidence'
						},
						x_6: { anyOf: [{ type: 'object' }, { type: 'null' }], title: '', 'x-widget': 'choice' }
					},
					title: 'BudgetConfig',
					type: 'object'
				}
			},
			{
				type: 'output.save',
				label: 'Saving',
				category: 'output',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						x_2: { anyOf: [{ type: 'string' }, { type: 'null' }], title: null, 'x-widget': '' }
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		models: [
			{ id: "it's", kind: 'chat' },
			{ id: 'azure/gpt-5.4', kind: 'chat' }
		]
	},
	{
		template: 'reader',
		node_types: [
			{
				type: 'input.document',
				label: 'Document',
				category: 'input',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						head_chars: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Characters of the document given at the start',
							'x-target': 'reading.head_chars'
						},
						pdf_text_threshold: { type: 'string', title: null, 'x-widget': 'bool' },
						use_file_name: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the file name',
							'x-target': 'reading.use_file_name'
						},
						use_path: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the folder path',
							'x-target': 'reading.use_path'
						},
						x_3: {
							anyOf: [{ type: 'integer', minimum: 0, maximum: 200000 }, { type: 'null' }],
							title: null,
							'x-widget': 'bool',
							'x-target': 'kb_api.max_cost'
						}
					},
					title: 'DocumentConfig',
					type: 'object'
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ maxLength: 255, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'runtime.extract_model',
							'x-widget': 'model'
						},
						max_tokens: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: null,
							'x-widget': 'type_map'
						},
						prompt: {
							anyOf: [{ maxLength: 20000, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Instructions',
							'x-prompt-id': 'reader_agent_system',
							'x-target': 'prompt.reader_agent_system',
							'x-widget': 'prompt'
						},
						x_8: {
							anyOf: [{ type: 'number' }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'choice',
							'x-target': 'reading.type_instructions'
						}
					},
					title: 'AgentConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.read_document',
				label: 'tenders',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_chars: {
							anyOf: [{ type: 'null' }],
							title: 'Model',
							'x-widget': 'model',
							'x-target': 'reading.type_instructions'
						},
						x_1: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 100.0 }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'bool',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'ReadConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_in_document',
				label: 'Finding in the document',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						x_1: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							'x-widget': [],
							'x-target': 'reading.reasoning_effort'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_entries',
				label: 'Searching the knowledge base',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'integer' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'reading.type_instructions'
						},
						by_meaning: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Search by meaning too, not only by words',
							'x-target': 'kb_api.find_by_meaning'
						},
						extra: {
							type: 'boolean',
							title: "\u0391\u03a3\n\u2028 sp it's",
							'x-widget': 'model',
							'x-target': ''
						}
					},
					title: 'FindConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.get_entry',
				label: 'Looking at an entry',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '\u0422\u0435\u0441\u0442',
							'x-widget': 'bool',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.working_set',
				label: 'Staging',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'Second opinion',
				category: 'tool',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ type: 'integer', minimum: 0, maximum: 5 }, { type: 'null' }],
							title: 'Model',
							'x-target': 'kb_api.auto_confidence'
						},
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: "Max output tokens (blank: the agent's)",
							'x-target': 'reading.review_max_tokens'
						},
						required: {
							anyOf: [
								{ enum: ['never', 'unsure', 'many', 'always'], type: 'string' },
								{ type: 'null' }
							],
							title:
								'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'x-target': 'kb_api.review_required',
							'x-widget': 'choice'
						},
						many: {
							anyOf: [{ type: 'string', enum: [null, 'high', "it's"] }, { type: 'null' }],
							title: '',
							'x-target': 'kb_api.auto_confidence'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: 'Decisions',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						auto: {
							anyOf: [{ maximum: 1.0, minimum: 0.0, type: 'number' }, { type: 'null' }],
							title: 'Saved without asking from this confidence on (0 to 1)',
							'x-target': 'kb_api.auto_confidence'
						},
						suggest: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 5 }, { type: 'null' }],
							'x-widget': [],
							'x-target': 'reading.reasoning_effort'
						},
						limit: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'a & b\u0000\u2028\u0391\u03a3\u00e9t\u00e9',
							'x-widget': 'bool',
							'x-target': 'kb_api.other'
						},
						extra: { anyOf: [{ type: 'null' }], title: 'Model', 'x-target': 'reading.review_model' }
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			},
			{
				type: 'output.save',
				label: '\u0000',
				category: 'output',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						extra: {
							anyOf: [{ type: 'integer', minimum: 0, maximum: 5 }, { type: 'null' }],
							title:
								'\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442\u2028tenders',
							'x-target': 'other.thing'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_second_opinion_system: {
				label: '\u0391\u03a3',
				description: 'x\\yx\\y',
				default: '\u0000\ud83d\ude00 sp ',
				value: '21'
			}
		},
		models: [{ id: 'azure/gpt-5.4', kind: 'chat' }]
	},
	{
		template: 'reader',
		node_types: [
			{
				type: 'input.document',
				label: 'Document',
				category: 'input',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						head_chars: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Characters of the document given at the start',
							'x-target': 'reading.head_chars'
						},
						pdf_text_threshold: {
							anyOf: [{ maximum: 100000, minimum: 0, type: 'integer' }, { type: 'null' }],
							title: 'A PDF with less text than this goes to the model as it is',
							'x-target': 'reading.pdf_text_threshold'
						},
						use_file_name: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the file name',
							'x-target': 'reading.use_file_name'
						},
						use_path: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: null,
							'x-widget': 'model',
							'x-target': 'runtime.extract_model'
						},
						extra: { anyOf: [{ type: 'string' }, { type: 'null' }], title: '' },
						x_2: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'bool',
							'x-target': 'reading.review_model'
						}
					},
					title: 'DocumentConfig',
					type: 'object'
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_tokens: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: '',
							'x-target': 'reading.review_max_tokens'
						},
						reasoning_effort: {
							anyOf: [
								{ enum: ['none', 'low', 'medium', 'high', 'xhigh'], type: 'string' },
								{ type: 'null' }
							],
							title: "Reasoning effort (blank: the model's own)",
							'x-target': 'reading.reasoning_effort',
							'x-widget': 'choice'
						},
						type_instructions: {
							anyOf: [
								{
									maxProperties: 100,
									patternProperties: {
										'^[a-z][a-z0-9_]{0,39}$': { maxLength: 2000, type: 'string' }
									},
									type: 'object'
								},
								{ type: 'null' }
							],
							title: 'Instructions by type',
							'x-target': 'reading.type_instructions',
							'x-widget': 'type_map'
						},
						extra: {
							type: 'integer',
							minimum: 0,
							maximum: 200000,
							title: '\u2028\n<b>x</b>tenders\u0422\u0435\u0441\u0442',
							'x-widget': [],
							'x-target': 'prompt.missing'
						}
					},
					title: 'AgentConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.read_document',
				label: 'Reading on',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_chars: {
							anyOf: [{ maximum: 100000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Characters one call reads, at most',
							'x-target': 'kb_api.read_max_chars'
						},
						limit: {
							type: 'boolean',
							title: '',
							'x-widget': '',
							'x-target': 'reading.review_max_tokens'
						},
						extra: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							type: 'string',
							title: '',
							'x-target': 'kb_api.other'
						}
					},
					title: 'ReadConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_in_document',
				label: '\u0391\u03a3tenders',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						extra: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 1.0 }, { type: 'null' }],
							title: 'Model'
						},
						x_6: {
							type: 'integer',
							minimum: 1,
							maximum: 200000,
							'x-target': 'kb_api.auto_confidence'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_entries',
				label: 'Searching the knowledge base',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							'x-widget': 'bool',
							'x-target': 'reading.reasoning_effort'
						},
						by_meaning: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Search by meaning too, not only by words',
							'x-target': 'kb_api.find_by_meaning'
						},
						x_5: {
							type: 'string',
							enum: ['high', 'low', null, "it's"],
							title: 'Model',
							'x-widget': 'prompt'
						},
						extra: { anyOf: [{ type: 'null' }, { type: 'boolean' }], title: null }
					},
					title: 'FindConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.get_entry',
				label: 'Looking at an entry',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						x_4: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 1.0 }, { type: 'null' }],
							title: '\u0422\u0435\u0441\u0442\u2028',
							'x-target': 'kb_api.max_cost'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.working_set',
				label: 'Staging',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						extra: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'reading.type_instructions'
						},
						limit: {
							type: 'boolean',
							title: 'say "hi"',
							'x-widget': 'prompt',
							'x-target': 'reading.type_instructions'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'Second opinion',
				category: 'tool',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ type: 'null' }, { type: 'integer', minimum: 1, maximum: 200000 }],
							title: '\t\n\n',
							'x-widget': 'choice',
							'x-target': 'reading.review_max_tokens'
						},
						required: {
							anyOf: [
								{ enum: ['never', 'unsure', 'many', 'always'], type: 'string' },
								{ type: 'null' }
							],
							title:
								'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'x-target': 'kb_api.review_required',
							'x-widget': 'choice'
						},
						many: {
							anyOf: [{ maximum: 500, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'What counts as much: entries and links staged',
							'x-target': 'kb_api.review_many'
						},
						limit: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							'x-target': 'reading.reasoning_effort'
						},
						x_8: { anyOf: [{ type: 'null' }], 'x-target': 'prompt.missing' }
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: 'Decisions',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						auto: {
							anyOf: [{ maximum: 1.0, minimum: 0.0, type: 'number' }, { type: 'null' }],
							title: 'Saved without asking from this confidence on (0 to 1)',
							'x-target': 'kb_api.auto_confidence'
						},
						suggest: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '',
							'x-widget': 'type_map'
						}
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.budget',
				label: 'Budget',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_turns: {
							anyOf: [{ maximum: 200, minimum: 3, type: 'integer' }, { type: 'null' }],
							title: 'Turns of the model, at most',
							'x-target': 'kb_api.max_turns'
						},
						max_cost: {
							anyOf: [{ maximum: 100.0, minimum: 0.01, type: 'number' }, { type: 'null' }],
							title: 'Cost of a reading in USD, at most',
							'x-target': 'kb_api.max_cost'
						},
						attempts: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '',
							'x-target': 'reading.type_instructions'
						},
						limit: {
							anyOf: [{ type: 'null' }, { type: 'string', enum: ["it's", null, 'medium', 'none'] }],
							'x-target': 'runtime.extract_model'
						}
					},
					title: 'BudgetConfig',
					type: 'object'
				}
			},
			{
				type: 'output.save',
				label: 'Saving',
				category: 'output',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						extra: { type: 'boolean', title: '' },
						x_4: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 5 }, { type: 'null' }],
							title: 'Model',
							'x-widget': '',
							'x-target': 'runtime.extract_model'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_second_opinion_system: {
				label: ' sp ',
				description: '\u0000\u0422\u0435\u0441\u0442',
				default: '',
				value: '46x\\yword76'
			},
			other: {
				label: '68\n\u0422\u0435\u0441\u0442',
				description: 'tenders',
				default: '',
				value: '\u0000\u0422\u0435\u0441\u0442\u0391\u03a3\u00e9t\u00e9\u2028 sp a & b<b>x</b>'
			}
		},
		models: [
			{ id: "it's", kind: 'chat' },
			{ id: 'azure/gpt-5.4', kind: 'chat' },
			{ id: 'anthropic/claude', kind: 'chat' }
		]
	},
	{
		template: 'reader',
		node_types: [
			{
				type: 'tool.find_in_document',
				label: 'Finding in the document',
				category: '',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'null' }, { type: 'boolean' }],
							'x-widget': 'choice',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.get_entry',
				label: 'Looking at an entry',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						extra: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: " sp \u0000it's\u0391\u03a3a & b",
							'x-widget': 'model'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_entries',
				label: 'Searching the knowledge base',
				category: '',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ maximum: 50, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'Entries one search finds, at most',
							'x-target': 'kb_api.find_limit'
						},
						by_meaning: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Search by meaning too, not only by words',
							'x-target': 'kb_api.find_by_meaning'
						},
						x_1: { anyOf: [{ type: 'string' }, { type: 'null' }], title: null }
					},
					title: 'FindConfig',
					type: 'object'
				}
			},
			{
				type: 'output.save',
				label: '\u00e9t\u00e9\n<b>x</b>',
				category: 'output',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						extra: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '29\n\n\u0000\u00e9t\u00e9',
							'x-target': 'reading.review_model'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.working_set',
				label: 'Staging',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'number' }, { type: 'null' }],
							title: '',
							'x-target': 'kb_api.other'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.budget',
				label: 'Budget',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_cost: { anyOf: [{ type: 'null' }], 'x-target': 'reading.review_max_tokens' }
					},
					title: 'BudgetConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: 'Decisions',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						auto: {
							anyOf: [{ type: 'integer' }, { type: 'null' }],
							title: 'Model',
							'x-target': ''
						},
						limit: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 100.0 }, { type: 'null' }],
							'x-target': 'runtime.extract_model'
						}
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'Second opinion',
				category: '',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: { type: 'boolean', title: 'Model', 'x-target': 'reading.review_max_tokens' },
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: "Max output tokens (blank: the agent's)",
							'x-target': 'reading.review_max_tokens'
						},
						prompt: {
							anyOf: [{ maxLength: 20000, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Instructions',
							'x-prompt-id': 'reader_second_opinion_system',
							'x-target': 'prompt.reader_second_opinion_system',
							'x-widget': 'prompt'
						},
						required: {
							anyOf: [
								{ enum: ['never', 'unsure', 'many', 'always'], type: 'string' },
								{ type: 'null' }
							],
							title:
								'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'x-target': 'kb_api.review_required',
							'x-widget': 'choice'
						},
						many: {
							anyOf: [{ maximum: 500, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'What counts as much: entries and links staged',
							'x-target': 'kb_api.review_many'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.read_document',
				label: 'Reading on',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'ReadConfig',
					type: 'object'
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ maxLength: 255, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'runtime.extract_model',
							'x-widget': 'model'
						},
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Max output tokens of a turn',
							'x-target': 'runtime.extract_max_tokens'
						},
						reasoning_effort: {
							anyOf: [
								{ enum: ['none', 'low', 'medium', 'high', 'xhigh'], type: 'string' },
								{ type: 'null' }
							],
							title: "Reasoning effort (blank: the model's own)",
							'x-target': 'reading.reasoning_effort',
							'x-widget': 'choice'
						},
						prompt: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							'x-widget': '',
							'x-target': 'other.thing'
						},
						type_instructions: {
							anyOf: [
								{
									maxProperties: 100,
									patternProperties: {
										'^[a-z][a-z0-9_]{0,39}$': { maxLength: 2000, type: 'string' }
									},
									type: 'object'
								},
								{ type: 'null' }
							],
							title: 'Instructions by type',
							'x-target': 'reading.type_instructions',
							'x-widget': 'type_map'
						}
					},
					title: 'AgentConfig',
					type: 'object'
				}
			},
			{
				type: 'input.document',
				label: 'Document',
				category: 'input',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						pdf_text_threshold: {
							anyOf: [{ type: 'null' }, { type: 'boolean' }],
							'x-target': 'kb_api.other'
						},
						use_file_name: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the file name',
							'x-target': 'reading.use_file_name'
						},
						extra: { anyOf: [{ type: 'string' }, { type: 'null' }], 'x-target': 'prompt.missing' },
						limit: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 1.0 }, { type: 'null' }],
							title: '',
							'x-widget': [],
							'x-target': ''
						}
					},
					title: 'DocumentConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_agent_system: {
				label: '\u0391\u03a3tenders',
				description: 'a & b',
				default: '',
				value: ''
			},
			reader_second_opinion_system: {
				label: "\nit's",
				description: 'say "hi"',
				default: ' sp \u0422\u0435\u0441\u0442say "hi"',
				value: '\u0391\u03a322\n\t\u00e9t\u00e9\u0391\u03a31\n'
			},
			other: {
				label: '\u0391\u03a361\u000040',
				description: '',
				default: "it's\u0000word\u00e9t\u00e9x\\y",
				value: ''
			}
		},
		models: [
			{ id: 'azure/gpt-5.4', kind: 'chat' },
			{ id: 'm<1>', kind: 'chat' }
		]
	},
	{
		template: 'reader',
		node_types: [
			{
				type: 'input.document',
				label: 'Document',
				category: 'input',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						head_chars: {
							anyOf: [{ type: 'integer', minimum: 1, maximum: 200000 }, { type: 'null' }],
							type: 'string',
							title: '\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442tenders',
							'x-widget': []
						},
						pdf_text_threshold: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							'x-widget': 'bool',
							'x-target': 'plain'
						},
						use_file_name: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the file name',
							'x-target': 'reading.use_file_name'
						},
						use_path: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the folder path',
							'x-target': 'reading.use_path'
						},
						x_0: {
							anyOf: [{ type: 'null' }, { type: 'object' }],
							type: 'string',
							'x-target': 'other.thing'
						},
						extra: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 1.0 }, { type: 'null' }],
							'x-target': 'plain'
						}
					},
					title: 'DocumentConfig',
					type: 'object'
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: 'generate',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: { type: 'string' },
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Max output tokens of a turn',
							'x-target': 'runtime.extract_max_tokens'
						},
						reasoning_effort: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 200000 }, { type: 'null' }],
							title: null
						},
						type_instructions: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 5 }, { type: 'null' }],
							title: '',
							'x-widget': 'bool',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'AgentConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.read_document',
				label: 'Reading on',
				category: 'route',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_chars: {
							anyOf: [{ maximum: 100000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Characters one call reads, at most',
							'x-target': 'kb_api.read_max_chars'
						},
						extra: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 0.5 }, { type: 'null' }],
							'x-widget': 'choice'
						},
						limit: {
							anyOf: [{ type: 'integer', minimum: 0, maximum: 200000 }, { type: 'null' }],
							title: '',
							'x-widget': 'bool',
							'x-target': 'plain'
						}
					},
					title: 'ReadConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_in_document',
				label: ' sp ',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_entries',
				label: 'Searching the knowledge base',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 200000 }, { type: 'null' }],
							title: '',
							'x-widget': '',
							'x-target': 'reading.type_instructions'
						},
						by_meaning: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Search by meaning too, not only by words',
							'x-target': 'kb_api.find_by_meaning'
						}
					},
					title: 'FindConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.get_entry',
				label: 'Looking at an entry',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						x_9: {
							anyOf: [{ type: 'integer', minimum: 0, maximum: 5 }, { type: 'null' }],
							title: '\u0000\u0422\u0435\u0441\u0442 sp a & b\ud83d\ude00say "hi"',
							'x-widget': 'model',
							'x-target': 'prompt.missing'
						},
						limit: {
							anyOf: [{ type: 'integer', minimum: 1, maximum: 200000 }, { type: 'null' }],
							'x-target': 'kb_api.other'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.working_set',
				label: 'Staging',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						x_3: {
							type: 'number',
							minimum: 0.0,
							maximum: 0.5,
							title: null,
							'x-widget': 'type_map',
							'x-target': 'kb_api.other'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'Second opinion',
				category: 'tool',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_tokens: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							'x-target': 'other.thing'
						},
						required: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							'x-widget': '',
							'x-target': 'plain'
						},
						many: {
							anyOf: [{ maximum: 500, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'What counts as much: entries and links staged',
							'x-target': 'kb_api.review_many'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: '\u0422\u0435\u0441\u0442<b>x</b>',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						auto: {
							anyOf: [{ maximum: 1.0, minimum: 0.0, type: 'number' }, { type: 'null' }],
							title: 'Saved without asking from this confidence on (0 to 1)',
							'x-target': 'kb_api.auto_confidence'
						},
						suggest: {
							type: 'object',
							title: '',
							'x-widget': 'choice',
							'x-target': 'prompt.missing'
						},
						limit: { type: 'object', title: '', 'x-target': 'prompt.reader_agent_system' }
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.budget',
				label: 'Budget',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						attempts: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 0.5 }, { type: 'null' }],
							type: 'string',
							title: '<b>x</b>\u2028<b>x</b>',
							'x-widget': 'model',
							'x-target': 'reading.review_max_tokens'
						},
						extra: {
							anyOf: [{ type: 'null' }, { type: 'boolean' }],
							title: '',
							'x-widget': 'choice',
							'x-target': 'kb_api.other'
						},
						x_0: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 5 }, { type: 'null' }],
							title: '\u0000<b>x</b>',
							'x-widget': 'model',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'BudgetConfig',
					type: 'object'
				}
			},
			{
				type: 'output.save',
				label: 'Saving',
				category: 'output',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						x_7: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 0.5 }, { type: 'null' }],
							title: '',
							'x-target': 'reading.review_model'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_second_opinion_system: {
				label: "it's\t\u0391\u03a3tenders",
				description: '\u0422\u0435\u0441\u0442',
				default: 'word',
				value: ''
			},
			other: { label: '41', description: '\u0422\u0435\u0441\u0442', default: '', value: '' }
		},
		models: [{ id: 'anthropic/claude', kind: 'chat' }]
	},
	{
		template: 'reader',
		models: [{ id: '' }, { id: '5' }, { id: 'azure/gpt-5.4' }],
		prompts: { other: { value: "Other's text", default: '' } },
		node_types: [
			{
				type: 'input.document',
				label: 'Document',
				category: 'input',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					type: 'object',
					properties: {
						nullfirst: {
							anyOf: [{ type: 'null' }, { type: 'integer', minimum: 1, maximum: 9 }],
							title: 'Null first',
							'x-target': 'reading.nullfirst'
						},
						both: {
							type: 'string',
							anyOf: [{ type: 'integer' }],
							title: 'Both',
							'x-target': 'reading.both'
						},
						typeless: { title: 'Typeless', 'x-target': null },
						minonly: {
							anyOf: [{ type: 'integer', minimum: 3 }, { type: 'null' }],
							title: 'Min only',
							'x-target': 'reading.minonly'
						},
						listwidget: {
							type: 'string',
							'x-widget': [],
							title: 'List widget',
							'x-target': 'reading.lw'
						},
						nulltitle: { type: 'boolean', title: null, 'x-target': 'reading.nt' },
						emptytarget: { type: 'string', title: 'Empty target', 'x-target': '' },
						ratio: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 1.0 }, { type: 'null' }],
							title: 'Ratio',
							'x-target': 'kb_api.ratio'
						}
					}
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					type: 'object',
					properties: {
						model: {
							anyOf: [{ type: 'number' }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'model',
							'x-target': 'runtime.extract_model'
						},
						prompt: {
							type: 'string',
							'x-widget': 'prompt',
							title: 'Prompt',
							'x-target': 'kb_api.other'
						},
						types: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: 'Types',
							'x-widget': 'type_map',
							'x-target': 'reading.type_instructions'
						},
						effort: {
							type: 'string',
							enum: ['low', null, 'high'],
							'x-widget': 'choice',
							'x-target': 'reading.reasoning_effort'
						},
						count: {
							type: 'integer',
							enum: [1, 2],
							'x-widget': 'choice',
							title: 'Count',
							'x-target': 'reading.count'
						},
						pick: {
							type: 'integer',
							'x-widget': 'model',
							title: 'Pick',
							'x-target': 'reading.pick'
						}
					}
				}
			},
			{
				type: 'tool.find_entries',
				label: 'Finding',
				category: 'tool',
				toggleable: true,
				where: 'pipeline',
				config_schema: { type: 'object', properties: {} }
			},
			{
				type: 'toString',
				label: 'Odd',
				category: 'toString',
				toggleable: false,
				where: 'pipeline',
				config_schema: { type: 'object', properties: {} }
			}
		]
	},
	{
		template: 'reader',
		models: [{ id: 'agent/model' }],
		prompts: {},
		node_types: [
			{
				type: 'policy.gen',
				label: 'Gen',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					type: 'object',
					properties: {
						model: { type: 'string', 'x-widget': 'model', 'x-target': 'runtime.gen_model' }
					}
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					type: 'object',
					properties: {
						model: { type: 'string', 'x-widget': 'model', 'x-target': 'runtime.extract_model' }
					}
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'Second',
				category: 'tool',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					type: 'object',
					properties: {
						model: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'model',
							'x-target': 'reading.review_model'
						},
						max_tokens: {
							anyOf: [{ type: 'integer' }, { type: 'null' }],
							title: 'Limit',
							'x-target': 'reading.review_max_tokens'
						}
					}
				}
			},
			{
				type: 'tool.other',
				label: 'Other',
				category: 'tool',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					type: 'object',
					properties: {
						model: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'model',
							'x-target': 'reading.review_model'
						}
					}
				}
			}
		]
	},
	{
		template: 'reader',
		node_types: [
			{
				type: 'input.document',
				label: 'Document',
				category: 'input',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						head_chars: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Characters of the document given at the start',
							'x-target': 'reading.head_chars'
						},
						pdf_text_threshold: {
							anyOf: [{ maximum: 100000, minimum: 0, type: 'integer' }, { type: 'null' }],
							title: 'A PDF with less text than this goes to the model as it is',
							'x-target': 'reading.pdf_text_threshold'
						},
						use_file_name: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the file name',
							'x-target': 'reading.use_file_name'
						},
						use_path: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the folder path',
							'x-target': 'reading.use_path'
						}
					},
					title: 'DocumentConfig',
					type: 'object'
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ maxLength: 255, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'runtime.extract_model',
							'x-widget': 'model'
						},
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Max output tokens of a turn',
							'x-target': 'runtime.extract_max_tokens'
						},
						reasoning_effort: {
							anyOf: [
								{ enum: ['none', 'low', 'medium', 'high', 'xhigh'], type: 'string' },
								{ type: 'null' }
							],
							title: "Reasoning effort (blank: the model's own)",
							'x-target': 'reading.reasoning_effort',
							'x-widget': 'choice'
						},
						prompt: {
							anyOf: [{ maxLength: 20000, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Instructions',
							'x-prompt-id': 'reader_agent_system',
							'x-target': 'prompt.reader_agent_system',
							'x-widget': 'prompt'
						},
						type_instructions: {
							anyOf: [
								{
									maxProperties: 100,
									patternProperties: {
										'^[a-z][a-z0-9_]{0,39}$': { maxLength: 2000, type: 'string' }
									},
									type: 'object'
								},
								{ type: 'null' }
							],
							title: 'Instructions by type',
							'x-target': 'reading.type_instructions',
							'x-widget': 'type_map'
						}
					},
					title: 'AgentConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.read_document',
				label: 'Reading on',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_chars: {
							anyOf: [{ maximum: 100000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Characters one call reads, at most',
							'x-target': 'kb_api.read_max_chars'
						}
					},
					title: 'ReadConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_in_document',
				label: 'Finding in the document',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_entries',
				label: 'Searching the knowledge base',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ maximum: 50, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'Entries one search finds, at most',
							'x-target': 'kb_api.find_limit'
						},
						by_meaning: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Search by meaning too, not only by words',
							'x-target': 'kb_api.find_by_meaning'
						}
					},
					title: 'FindConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.get_entry',
				label: 'Looking at an entry',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.working_set',
				label: 'Staging',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'Second opinion',
				category: 'tool',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ maxLength: 255, type: 'string' }, { type: 'null' }],
							title: "Model (blank: the agent's)",
							'x-target': 'reading.review_model',
							'x-widget': 'model'
						},
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: "Max output tokens (blank: the agent's)",
							'x-target': 'reading.review_max_tokens'
						},
						prompt: {
							anyOf: [{ maxLength: 20000, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Instructions',
							'x-prompt-id': 'reader_second_opinion_system',
							'x-target': 'prompt.reader_second_opinion_system',
							'x-widget': 'prompt'
						},
						required: {
							anyOf: [
								{ enum: ['never', 'unsure', 'many', 'always'], type: 'string' },
								{ type: 'null' }
							],
							title:
								'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'x-target': 'kb_api.review_required',
							'x-widget': 'choice'
						},
						many: {
							anyOf: [{ maximum: 500, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'What counts as much: entries and links staged',
							'x-target': 'kb_api.review_many'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: 'Decisions',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						auto: {
							anyOf: [{ maximum: 1.0, minimum: 0.0, type: 'number' }, { type: 'null' }],
							title: 'Saved without asking from this confidence on (0 to 1)',
							'x-target': 'kb_api.auto_confidence'
						},
						suggest: {
							anyOf: [{ maximum: 1.0, minimum: 0.0, type: 'number' }, { type: 'null' }],
							title:
								'Below the first, a person is asked from this confidence on; below it, only reported (0 to 1)',
							'x-target': 'kb_api.suggest_confidence'
						}
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.budget',
				label: 'Budget',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_turns: {
							anyOf: [{ maximum: 200, minimum: 3, type: 'integer' }, { type: 'null' }],
							title: 'Turns of the model, at most',
							'x-target': 'kb_api.max_turns'
						},
						max_cost: {
							anyOf: [{ maximum: 100.0, minimum: 0.01, type: 'number' }, { type: 'null' }],
							title: 'Cost of a reading in USD, at most',
							'x-target': 'kb_api.max_cost'
						},
						attempts: {
							anyOf: [{ maximum: 5, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'Tries of a turn that fails',
							'x-target': 'kb_api.attempts'
						}
					},
					title: 'BudgetConfig',
					type: 'object'
				}
			},
			{
				type: 'output.save',
				label: 'Saving',
				category: 'output',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		prompts: {},
		models: []
	}
] as unknown as AgentRegistry[];
const PAGES = [
	{
		r: 6,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: {},
				nodes: [
					{
						id: 'find_in_',
						type: 'tool.find_in_document',
						enabled: true,
						config: { limit: { n: 3 } }
					},
					{ id: 'get_entr', type: 'tool.get_entry', enabled: false, config: { extra: true } },
					{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: { by_meaning: 2.5 } },
					{ id: 'save', type: 'output.save', enabled: false, config: {} },
					{
						id: 'working_',
						type: 'tool.working_set',
						enabled: true,
						config: { limit: 0.30000000000000004 }
					},
					{ id: 'budget\u2028word', type: 'policy.budget', enabled: true, config: {} },
					{ id: 'decision', type: 'policy.decisions', enabled: true, config: { limit: 0.5 } },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { model: { n: 3 } }
					},
					{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: {} },
					{
						id: 'agent',
						type: 'generate.agent',
						enabled: false,
						config: { model: { tenders: 'Read it\nwell', "a'b": 'x' }, prompt: true }
					}
				]
			},
			revision: 8,
			published: {
				id: 3,
				number: 20,
				kind: 'release',
				revision: 4,
				note: "\ud83d\ude00it's",
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: null,
			updated_at: null,
			updated_by: 'sub-1',
			issues: [
				{
					code: 'x',
					message: '\u00e9t\u00e9<b>x</b>\u000070',
					node_id: 'decision',
					field: null,
					severity: null
				},
				{
					code: 'x',
					message: '\u00e9t\u00e9\ud83d\ude00\ud83d\ude00a & b',
					node_id: 'second_o',
					field: '',
					severity: 'warning'
				},
				{ code: 'x', message: 'a & b', node_id: 'find_in_', field: null, severity: 'error' },
				{ code: 'x', message: '10tenders', node_id: null, field: null, severity: 'warning' }
			]
		},
		base: null,
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ meta: 'description', value: 'say "hi"', prod: null },
				{ meta: 'name', value: '', prod: null },
				{ step: 'generate.agent', on: true },
				{ step: 'tool.get_entry', on: false }
			]
		},
		step: 'find_ent',
		tab: 'test',
		want: {
			tab: 'test',
			selected: 'find_ent',
			revision: 8,
			errors: 1,
			warnings: 3,
			models: ['azure/gpt-5.4', 'm<1>'],
			changes: [
				"The agent's description: changed",
				"The agent's name: changed",
				'The agent: turned on',
				'Looking at an entry: turned off'
			],
			groups: [
				['tool', ['find_in_', 'get_entr', 'find_ent']],
				['output', ['save']],
				['tool', ['working_']],
				['policy', ['budget\u2028word', 'decision']],
				['tool', ['second_o', 'read_doc']],
				['generate', ['agent']]
			],
			steps: [
				{
					id: 'find_in_',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: ['a & b'],
					fields: [
						[
							'limit',
							'limit',
							'choice',
							'prompt.reader_agent_system',
							true,
							{ n: 3 },
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'get_entr',
					category: 'tool',
					chip: 'True',
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							" sp \u0000it's\u0391\u03a3a & b",
							'model',
							'',
							true,
							true,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Entries one search finds, at most',
							'number',
							'kb_api.find_limit',
							false,
							null,
							'none \u00b7 the default',
							'',
							1,
							50,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 50.'
						],
						[
							'by_meaning',
							'Search by meaning too, not only by words',
							'bool',
							'kb_api.find_by_meaning',
							true,
							2.5,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_1',
							'x_1',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'save',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'29\n\n\u0000\u00e9t\u00e9',
							'text',
							'reading.review_model',
							false,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"the agent's model",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'working_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'limit',
							'number',
							'kb_api.other',
							true,
							0.30000000000000004,
							'none \u00b7 the default',
							'',
							null,
							null,
							true,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'budget\u2028word',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_cost',
							'max_cost',
							'text',
							'reading.review_max_tokens',
							false,
							null,
							"the agent's limit",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: ['\u00e9t\u00e9<b>x</b>\u000070'],
					fields: [
						[
							'auto',
							'Model',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'limit',
							'limit',
							'number',
							'runtime.extract_model',
							true,
							0.5,
							'none \u00b7 AI Management',
							'',
							0.0,
							100.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 100.0.'
						]
					]
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: ['\u00e9t\u00e9\ud83d\ude00\ud83d\ude00a & b'],
					fields: [
						[
							'model',
							'Model',
							'bool',
							'reading.review_max_tokens',
							true,
							{ n: 3 },
							"the agent's limit",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							false,
							null,
							"the agent's limit",
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'prompt',
							'Instructions',
							'prompt',
							'prompt.reader_second_opinion_system',
							false,
							'\u0391\u03a322\n\t\u00e9t\u00e9\u0391\u03a31\n',
							"the text in AI Management's Prompts",
							'\u0391\u03a322\n\t\u00e9t\u00e9\u0391\u03a31\n',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'required',
							'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'choice',
							'kb_api.review_required',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['never', 'unsure', 'many', 'always'],
							false,
							null,
							[],
							null
						],
						[
							'many',
							'What counts as much: entries and links staged',
							'number',
							'kb_api.review_many',
							false,
							null,
							'none \u00b7 the default',
							'',
							1,
							500,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 500.'
						]
					]
				},
				{
					id: 'read_doc',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'agent',
					category: 'generate',
					chip: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'model',
							'runtime.extract_model',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							'none \u00b7 AI Management',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'Max output tokens of a turn',
							'number',
							'runtime.extract_max_tokens',
							false,
							null,
							'none \u00b7 AI Management',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'reasoning_effort',
							"Reasoning effort (blank: the model's own)",
							'choice',
							'reading.reasoning_effort',
							false,
							null,
							"the model's own",
							'',
							null,
							null,
							false,
							['none', 'low', 'medium', 'high', 'xhigh'],
							false,
							null,
							[],
							null
						],
						[
							'prompt',
							'prompt',
							'text',
							'other.thing',
							true,
							true,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'type_instructions',
							'Instructions by type',
							'type_map',
							'reading.type_instructions',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						]
					]
				}
			],
			canvas: {
				at: {
					agent: [300, 0],
					save: [300, 200],
					find_in_: [0, 0],
					get_entr: [0, 100],
					find_ent: [0, 200],
					second_o: [0, 300],
					read_doc: [0, 400],
					working_: [600, 100],
					'budget\u2028word': [600, 200],
					decision: [600, 300]
				},
				handles: {
					agent: ['top', 'bottom', 'left', 'right'],
					save: ['top', 'bottom'],
					find_in_: ['right'],
					get_entr: ['right'],
					find_ent: ['right'],
					second_o: ['right'],
					read_doc: ['right'],
					working_: ['left'],
					'budget\u2028word': ['left'],
					decision: ['left']
				},
				edges: [
					'M 400 60 L 400 200',
					'M 300 30 C 250 30, 250 30, 200 30',
					'M 300 30 C 250 30, 250 130, 200 130',
					'M 300 30 C 250 30, 250 230, 200 230',
					'M 300 30 C 250 30, 250 330, 200 330',
					'M 300 30 C 250 30, 250 430, 200 430',
					'M 500 30 C 550 30, 550 130, 600 130',
					'M 500 30 C 550 30, 550 230, 600 230',
					'M 500 30 C 550 30, 550 330, 600 330'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 460
			},
			drawn: {
				fields: [
					['find_in_', 'limit', { choose: true, value: '' }],
					['get_entr', 'extra', { choose: false, other: 'True', value: 'True' }],
					['find_ent', 'limit', { value: '' }],
					['find_ent', 'by_meaning', { checked: true }],
					['find_ent', 'x_1', { value: '' }],
					['save', 'extra', { value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}" }],
					['working_', 'limit', { value: '0.30000000000000004' }],
					['budget\u2028word', 'max_cost', { value: '' }],
					['decision', 'auto', { value: '' }],
					['decision', 'limit', { value: '0.5' }],
					['second_o', 'model', { checked: true }],
					['second_o', 'max_tokens', { value: '' }],
					['second_o', 'prompt', { value: '\u0391\u03a322\n\t\u00e9t\u00e9\u0391\u03a31\n' }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'many', { value: '' }],
					[
						'agent',
						'model',
						{
							choose: false,
							other: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}",
							value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}"
						}
					],
					['agent', 'max_tokens', { value: '' }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: 'True' }],
					['agent', 'type_instructions', { rows: [['', '']] }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 8.',
				enabled: [
					['find_in_', true],
					['get_entr', false],
					['find_ent', true],
					['save', false],
					['working_', true],
					['budget\u2028word', true],
					['decision', true],
					['second_o', true],
					['read_doc', true],
					['agent', false]
				]
			}
		}
	},
	{
		r: 0,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: { name: '\ud83d\ude00\t<b>x</b>', description: 'say "hi"' },
				nodes: [
					{
						id: 'document',
						type: 'input.document',
						enabled: true,
						config: { pdf_text_threshold: 1000, use_file_name: 'x\\y', use_path: '' }
					},
					{ id: 'agent', type: 'generate.agent', enabled: true, config: {} },
					{
						id: 'read_doc sp ',
						type: 'tool.read_document',
						enabled: true,
						config: { extra: { 'a & b': '\t' }, x_7: 'say "hi"' }
					},
					{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: {} },
					{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { required: 1.0, extra: -4 }
					},
					{
						id: 'decision',
						type: 'policy.decisions',
						enabled: true,
						config: { suggest: { n: 3 } }
					},
					{
						id: 'budget',
						type: 'policy.budget',
						enabled: true,
						config: { extra: ['a', 'tenders'] }
					},
					{ id: 'savex\\y', type: 'output.save', enabled: true, config: {} },
					{ id: 'step', type: 'unknown.step', enabled: true, config: null }
				]
			},
			revision: 25,
			published: null,
			dev: null,
			updated_at: '',
			updated_by: '',
			issues: null
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'reading.pdf_text_threshold': 'say "hi"\u0422\u0435\u0441\u0442',
				'reading.use_file_name': { tenders: "11it's" },
				'reading.use_path': { tenders: 'Read it\nwell', "a'b": 'x' },
				'runtime.extract_model': [1, 'a'],
				'runtime.extract_max_tokens': 1,
				'kb_api.auto_confidence': { tenders: 'Read it\nwell', "a'b": 'x' },
				'kb_api.other': 2.5,
				'prompt.reader_agent_system': ['a', ''],
				'prompt.reader_second_opinion_system': [1, 'a'],
				'kb_api.max_cost': -2.5,
				'other.thing': 2.5
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [{ target: 'prompt.reader_agent_system', text: true }]
		},
		step: 'find_in_',
		tab: 'agent',
		want: {
			tab: 'agent',
			selected: 'find_in_',
			revision: 25,
			errors: 0,
			warnings: 0,
			models: ['m<1>', 'anthropic/claude'],
			changes: ['Second opinion: Model: changed'],
			groups: [
				['input', ['document']],
				['generate', ['agent']],
				['tool', ['read_doc sp ', 'find_in_', 'find_ent']],
				['route', ['get_entr']],
				['tool', ['working_', 'second_o']],
				['policy', ['decision', 'budget']],
				['output', ['savex\\y']]
			],
			steps: [
				{
					id: 'document',
					category: 'input',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'head_chars',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'pdf_text_threshold',
							'A PDF with less text than this goes to the model as it is',
							'number',
							'reading.pdf_text_threshold',
							true,
							1000,
							'say "hi"\u0422\u0435\u0441\u0442 \u00b7 the default',
							'',
							0,
							100000,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 100000.'
						],
						[
							'use_file_name',
							'Read the file name',
							'bool',
							'reading.use_file_name',
							true,
							'x\\y',
							"{'tenders': \"11it's\"} \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'use_path',
							'Read the folder path',
							'bool',
							'reading.use_path',
							true,
							'',
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'agent',
					category: 'generate',
					chip: "[1, 'a']",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'model',
							'runtime.extract_model',
							false,
							[1, 'a'],
							"[1, 'a'] \u00b7 AI Management",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'Max output tokens of a turn',
							'number',
							'runtime.extract_max_tokens',
							false,
							1,
							'1 \u00b7 AI Management',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'reasoning_effort',
							'reasoning_effort',
							'number',
							'reading.reasoning_effort',
							false,
							null,
							"the model's own",
							'',
							0,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 5.'
						],
						[
							'prompt',
							'Model',
							'prompt',
							'kb_api.auto_confidence',
							false,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							true,
							[],
							true,
							null,
							[],
							null
						],
						[
							'type_instructions',
							'Instructions by type',
							'type_map',
							'reading.type_instructions',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'extra',
							'extra',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							0.0,
							0.5,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 0.5.'
						]
					]
				},
				{
					id: 'read_doc sp ',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_chars',
							'Model',
							'model',
							'plain',
							false,
							null,
							'none \u00b7 the default',
							'',
							1,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 200000.'
						],
						[
							'extra',
							'extra',
							'choice',
							'plain',
							true,
							{ 'a & b': '\t' },
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_7',
							'x_7',
							'text',
							'',
							true,
							'say "hi"',
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['medium', 'low', 'none'],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'find_in_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'limit',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'by_meaning',
							'Model',
							'bool',
							'kb_api.other',
							false,
							2.5,
							'2.5 \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'get_entr',
					category: 'route',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'extra',
							'bool',
							'kb_api.auto_confidence',
							false,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 the default",
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						]
					]
				},
				{
					id: 'working_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'extra',
							'text',
							'prompt.missing',
							false,
							null,
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: "[1, 'a']",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							"Model (blank: the agent's)",
							'model',
							'reading.review_model',
							false,
							[1, 'a'],
							"the agent's model",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'Model',
							'text',
							'prompt.reader_agent_system',
							false,
							['a', ''],
							"['a', ''] \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							['medium'],
							false,
							null,
							[],
							null
						],
						[
							'prompt',
							'Instructions',
							'prompt',
							'prompt.reader_second_opinion_system',
							false,
							[1, 'a'],
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'required',
							' sp \t\ntenderstenders',
							'choice',
							'kb_api.max_cost',
							true,
							1.0,
							'-2.5 \u00b7 the default',
							'',
							0.0,
							100.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 100.0.'
						],
						[
							'many',
							'a & b\twordsay "hi"\u0422\u0435\u0441\u0442',
							'text',
							'other.thing',
							false,
							2.5,
							'2.5 \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_9',
							'Model',
							'text',
							'reading.type_instructions',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							"\u00e9t\u00e9a & b sp it's",
							'text',
							'plain',
							true,
							-4,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'auto',
							'auto',
							'number',
							'other.thing',
							false,
							2.5,
							'2.5 \u00b7 the default',
							'',
							null,
							null,
							true,
							[],
							false,
							null,
							[],
							null
						],
						[
							'suggest',
							'Model',
							'choice',
							'None',
							true,
							{ n: 3 },
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'limit',
							'limit',
							'type_map',
							'plain',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'budget',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_turns',
							'Turns of the model, at most',
							'number',
							'kb_api.max_turns',
							false,
							null,
							'none \u00b7 the default',
							'',
							3,
							200,
							false,
							[],
							false,
							null,
							[],
							'From 3 to 200.'
						],
						[
							'max_cost',
							'max_cost',
							'number',
							'reading.review_model',
							false,
							[1, 'a'],
							"the agent's model",
							'',
							0,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 200000.'
						],
						[
							'attempts',
							'Model',
							'text',
							'kb_api.other',
							false,
							2.5,
							'2.5 \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							"it'sa & b",
							'choice',
							'kb_api.auto_confidence',
							true,
							['a', 'tenders'],
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'savex\\y',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'\u00e9t\u00e9\t\t\n sp tenders',
							'text',
							'runtime.extract_model',
							false,
							[1, 'a'],
							"[1, 'a'] \u00b7 AI Management",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				}
			],
			canvas: {
				at: {
					document: [300, 0],
					agent: [300, 200],
					'savex\\y': [300, 400],
					'read_doc sp ': [0, 0],
					find_in_: [0, 100],
					find_ent: [0, 200],
					get_entr: [0, 300],
					second_o: [0, 400],
					working_: [600, 100],
					decision: [600, 200],
					budget: [600, 300]
				},
				handles: {
					document: ['top', 'bottom'],
					agent: ['top', 'bottom', 'left', 'right'],
					'savex\\y': ['top', 'bottom'],
					'read_doc sp ': ['right'],
					find_in_: ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					second_o: ['right'],
					working_: ['left'],
					decision: ['left'],
					budget: ['left']
				},
				edges: [
					'M 400 60 L 400 200',
					'M 400 260 L 400 400',
					'M 300 230 C 250 230, 250 30, 200 30',
					'M 300 230 C 250 230, 250 130, 200 130',
					'M 300 230 C 250 230, 250 230, 200 230',
					'M 300 230 C 250 230, 250 330, 200 330',
					'M 300 230 C 250 230, 250 430, 200 430',
					'M 500 230 C 550 230, 550 130, 600 130',
					'M 500 230 C 550 230, 550 230, 600 230',
					'M 500 230 C 550 230, 550 330, 600 330'
				],
				kinds: ['flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 460
			},
			drawn: {
				fields: [
					['document', 'head_chars', { value: '' }],
					['document', 'pdf_text_threshold', { value: '1000' }],
					['document', 'use_file_name', { checked: true }],
					['document', 'use_path', { checked: false }],
					['agent', 'model', { choose: false, other: "[1, 'a']", value: "[1, 'a']" }],
					['agent', 'max_tokens', { value: '1' }],
					['agent', 'reasoning_effort', { value: '' }],
					['agent', 'prompt', { value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}" }],
					['agent', 'type_instructions', { rows: [['', '']] }],
					['agent', 'extra', { value: '' }],
					['read_doc sp ', 'max_chars', { choose: true, other: null, value: '' }],
					['read_doc sp ', 'extra', { choose: true, value: '' }],
					['read_doc sp ', 'x_7', { value: 'say "hi"' }],
					['find_ent', 'limit', { value: '' }],
					['find_ent', 'by_meaning', { checked: true }],
					['get_entr', 'extra', { checked: true }],
					['working_', 'extra', { value: '' }],
					['second_o', 'model', { choose: false, other: "[1, 'a']", value: "[1, 'a']" }],
					['second_o', 'max_tokens', { value: "['a', '']" }],
					['second_o', 'prompt', { value: "[1, 'a']" }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'many', { value: '2.5' }],
					['second_o', 'x_9', { value: '' }],
					['second_o', 'extra', { value: '-4' }],
					['decision', 'auto', { value: '2.5' }],
					['decision', 'suggest', { choose: true, value: '' }],
					['decision', 'limit', { rows: [['', '']] }],
					['budget', 'max_turns', { value: '' }],
					['budget', 'max_cost', { value: "[1, 'a']" }],
					['budget', 'attempts', { value: '2.5' }],
					['budget', 'extra', { choose: true, value: '' }],
					['savex\\y', 'limit', { value: "[1, 'a']" }]
				],
				title: '\ud83d\ude00\t<b>x</b>',
				name: '\ud83d\ude00\t<b>x</b>',
				description: 'say "hi"',
				line: 'Draft revision 25.',
				enabled: [
					['document', true],
					['agent', true],
					['read_doc sp ', true],
					['find_in_', true],
					['find_ent', true],
					['get_entr', true],
					['working_', true],
					['second_o', true],
					['decision', true],
					['budget', true],
					['savex\\y', true]
				]
			}
		}
	},
	{
		r: 3,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: null,
				nodes: [
					{ id: 'read_doc', type: 'tool.read_document', enabled: false, config: {} },
					{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: {} },
					{
						id: 'find_ent',
						type: 'tool.find_entries',
						enabled: true,
						config: { by_meaning: { 'say "hi"': '<b>x</b>' } }
					},
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { extra: 4000 } },
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { model: { tenders: 'Read it\nwell', "a'b": 'x' }, extra: 0.5 }
					},
					{ id: 'save\t', type: 'output.save', enabled: true, config: { x_2: { n: 3 } } }
				]
			},
			revision: 0,
			published: {
				id: 3,
				number: 8,
				kind: 'release',
				revision: 4,
				note: 'x\\y sp ',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: null,
			updated_at: '',
			updated_by: null,
			issues: [
				{
					code: 'x',
					message: "\ud83d\ude00\tit's",
					node_id: 'working_',
					field: null,
					severity: 'info'
				},
				{ code: 'x', message: 'x\\y', node_id: 'read_doc', field: 'limit', severity: 'info' },
				{ code: 'x', message: '\u2028', node_id: 'find_ent', field: '', severity: 'info' },
				{
					code: 'x',
					message: "\u0000it's\t\ud83d\ude00",
					node_id: 'read_doc',
					field: 'nope',
					severity: null
				},
				{
					code: 'x',
					message: 'a & b\u0391\u03a3\u0422\u0435\u0441\u044214',
					node_id: 'save\t',
					field: 'nope',
					severity: 'warning'
				}
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'kb_api.read_max_chars': 4000,
				'kb_api.find_by_meaning': '',
				'prompt.missing': 2.5,
				'prompt.reader_agent_system': '',
				'reading.type_instructions': { n: 3 },
				'kb_api.review_many': 0,
				'reading.review_model': ['a', 'x\\y'],
				'kb_api.max_turns': 1,
				'kb_api.attempts': 128000
			}
		},
		draft: null,
		step: 'nope',
		tab: 'test',
		want: {
			tab: 'test',
			selected: null,
			revision: 0,
			errors: 0,
			warnings: 5,
			models: ["it's", 'azure/gpt-5.4'],
			changes: null,
			groups: [
				['tool', ['read_doc', 'find_in_', 'find_ent', 'get_entr', 'working_', 'second_o']],
				['output', ['save\t']]
			],
			steps: [
				{
					id: 'read_doc',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 2,
					issues: [],
					fields: [
						[
							'max_chars',
							'Characters one call reads, at most',
							'number',
							'kb_api.read_max_chars',
							false,
							4000,
							'4000 \u00b7 the default',
							'',
							1000,
							100000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 100000.'
						],
						[
							'limit',
							'limit',
							'bool',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							'x\\y',
							[],
							null
						]
					]
				},
				{
					id: 'find_in_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: ['\u2028'],
					fields: [
						[
							'by_meaning',
							'Search by meaning too, not only by words',
							'bool',
							'kb_api.find_by_meaning',
							true,
							{ 'say "hi"': '<b>x</b>' },
							' \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'get_entr',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'extra',
							'number',
							'',
							true,
							4000,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'working_',
					category: 'tool',
					chip: '2.5',
					errors: 0,
					warnings: 1,
					issues: ["\ud83d\ude00\tit's"],
					fields: [
						[
							'limit',
							'limit',
							'model',
							'prompt.missing',
							false,
							2.5,
							"2.5 \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_4',
							'say "hi"a & b',
							'text',
							'prompt.reader_agent_system',
							false,
							'',
							" \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'text',
							'',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'prompt',
							'prompt',
							'prompt',
							'reading.type_instructions',
							false,
							{ n: 3 },
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'required',
							'word\na & b\u0422\u0435\u0441\u0442\u2028tenders',
							'bool',
							'prompt.reader_agent_system',
							false,
							'',
							" \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'many',
							'What counts as much: entries and links staged',
							'number',
							'kb_api.review_many',
							false,
							0,
							'0 \u00b7 the default',
							'',
							1,
							500,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 500.'
						],
						[
							'extra',
							'\u0422\u0435\u0441\u0442 sp \u0391\u03a3x\\y<b>x</b>',
							'number',
							'reading.review_model',
							true,
							0.5,
							"['a', 'x\\\\y'] \u00b7 the default",
							'',
							null,
							null,
							true,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'save\t',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: [],
					fields: [
						[
							'x_2',
							'x_2',
							'text',
							'',
							true,
							{ n: 3 },
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				}
			],
			canvas: {
				at: {
					'save\t': [300, 0],
					read_doc: [0, 0],
					find_in_: [0, 100],
					find_ent: [0, 200],
					get_entr: [0, 300],
					working_: [0, 400],
					second_o: [600, 200]
				},
				handles: {
					'save\t': ['top', 'bottom'],
					read_doc: ['right'],
					find_in_: ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					working_: ['right'],
					second_o: ['left']
				},
				edges: [],
				kinds: [],
				width: 800,
				height: 460
			},
			drawn: {
				fields: [
					['read_doc', 'max_chars', { value: '4000' }],
					['read_doc', 'limit', { checked: false }],
					['find_ent', 'by_meaning', { checked: true }],
					['get_entr', 'extra', { value: '4000' }],
					['working_', 'limit', { choose: false, other: '2.5', value: '2.5' }],
					['working_', 'x_4', { value: '' }],
					['second_o', 'model', { value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}" }],
					['second_o', 'prompt', { value: "{'n': 3}" }],
					['second_o', 'required', { checked: false }],
					['second_o', 'many', { value: '0' }],
					['second_o', 'extra', { value: '0.5' }],
					['save\t', 'x_2', { value: "{'n': 3}" }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 0.',
				enabled: [
					['read_doc', false],
					['find_in_', true],
					['find_ent', true],
					['get_entr', true],
					['working_', true],
					['second_o', true],
					['save\t', true]
				]
			}
		}
	},
	{
		r: 4,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: {},
				nodes: [
					{
						id: 'documentword',
						type: 'input.document',
						enabled: true,
						config: { use_file_name: {}, use_path: true }
					},
					{ id: 'agent', type: 'generate.agent', enabled: true, config: {} },
					{ id: 'read_doc', type: 'tool.read_document', enabled: false, config: { x_1: { n: 3 } } },
					{
						id: 'find_ent',
						type: 'tool.find_entries',
						enabled: true,
						config: { extra: "\u0000\u202890wordit's" }
					},
					{ id: 'get_entr', type: 'tool.get_entry', enabled: false, config: {} },
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { required: false }
					},
					{ id: 'decision', type: 'policy.decisions', enabled: true, config: { suggest: 128000 } },
					{ id: 'save', type: 'output.save', enabled: true, config: { extra: 128000 } }
				]
			},
			revision: 29,
			published: {
				id: 3,
				number: 11,
				kind: 'release',
				revision: 4,
				note: 'tenders',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: null,
			updated_at: '2026-12-18T09:15:42.123+00:00',
			updated_by: '',
			issues: [
				{ code: 'x', message: 'word', node_id: 'read_doc', field: null, severity: 'warning' },
				{
					code: 'x',
					message: '\n\u00e9t\u00e9\u00e9t\u00e9tenders',
					node_id: 'read_doc',
					field: 'x_1',
					severity: 'error'
				},
				{ code: 'x', message: '\na & b', node_id: 'save', field: '', severity: 'info' },
				{ code: 'x', message: '\nx\\ytendersx\\y', node_id: 'agent', field: null, severity: null }
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'reading.use_file_name': 2.5,
				'reading.use_path': -4,
				'kb_api.max_cost': '',
				'runtime.extract_model': {},
				'prompt.reader_agent_system': { tenders: 'Read it\nwell', "a'b": 'x' },
				'reading.type_instructions': '',
				'reading.reasoning_effort': {},
				'kb_api.find_by_meaning': { n: 3 },
				'kb_api.auto_confidence': ['a', 'tenders'],
				'reading.review_max_tokens': { n: 3 },
				'kb_api.review_required': { '\u0422\u0435\u0441\u0442': 'say "hi"' },
				'kb_api.other': 2.5,
				'other.thing': 2.5
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ target: 'kb_api.auto_confidence', text: true },
				{ target: 'reading.use_path', text: true }
			]
		},
		step: '\u0422\u0435\u0441\u0442',
		tab: 'versions',
		want: {
			tab: 'versions',
			selected: null,
			revision: 29,
			errors: 1,
			warnings: 3,
			models: ['azure/gpt-5.4'],
			changes: [
				'Decisions: Saved without asking from this confidence on (0 to 1): changed',
				'Document: Read the folder path: changed'
			],
			groups: [
				['input', ['documentword']],
				['generate', ['agent']],
				['tool', ['read_doc', 'find_ent', 'get_entr', 'working_', 'second_o']],
				['policy', ['decision']],
				['output', ['save']]
			],
			steps: [
				{
					id: 'documentword',
					category: 'input',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'Characters of the document given at the start',
							'number',
							'reading.head_chars',
							false,
							null,
							'none \u00b7 the default',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'pdf_text_threshold',
							'pdf_text_threshold',
							'bool',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'use_file_name',
							'Read the file name',
							'bool',
							'reading.use_file_name',
							true,
							{},
							'2.5 \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'use_path',
							'Read the folder path',
							'bool',
							'reading.use_path',
							true,
							true,
							'-4 \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_3',
							'x_3',
							'bool',
							'kb_api.max_cost',
							false,
							'',
							' \u00b7 the default',
							'',
							0,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 200000.'
						]
					]
				},
				{
					id: 'agent',
					category: 'generate',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: ['\nx\\ytendersx\\y'],
					fields: [
						[
							'model',
							'Model',
							'model',
							'runtime.extract_model',
							false,
							{},
							'none \u00b7 AI Management',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'max_tokens',
							'type_map',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'prompt',
							'Instructions',
							'prompt',
							'prompt.reader_agent_system',
							false,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'x_8',
							'Model',
							'choice',
							'reading.type_instructions',
							false,
							'',
							' \u00b7 the default',
							'',
							null,
							null,
							true,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'read_doc',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 1,
					issues: ['word'],
					fields: [
						[
							'max_chars',
							'Model',
							'model',
							'reading.type_instructions',
							false,
							'',
							' \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_1',
							'Model',
							'bool',
							'prompt.reader_agent_system',
							true,
							{ n: 3 },
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 AI Management's Prompts",
							'',
							0.01,
							100.0,
							true,
							[],
							false,
							'\n\u00e9t\u00e9\u00e9t\u00e9tenders',
							[],
							'From 0.01 to 100.0.'
						]
					]
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: "\u0000\u202890wordit's",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Model',
							'number',
							'reading.type_instructions',
							false,
							'',
							' \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'by_meaning',
							'Search by meaning too, not only by words',
							'bool',
							'kb_api.find_by_meaning',
							false,
							{ n: 3 },
							"{'n': 3} \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							"\u0391\u03a3\n\u2028 sp it's",
							'model',
							'',
							true,
							"\u0000\u202890wordit's",
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'get_entr',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'\u0422\u0435\u0441\u0442',
							'bool',
							'prompt.reader_agent_system',
							false,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'working_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'number',
							'kb_api.auto_confidence',
							false,
							['a', 'tenders'],
							"['a', 'tenders'] \u00b7 the default",
							'',
							0,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 5.'
						],
						[
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							false,
							{ n: 3 },
							"{'n': 3} \u00b7 the default",
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'required',
							'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'choice',
							'kb_api.review_required',
							true,
							false,
							"{'\u0422\u0435\u0441\u0442': 'say \"hi\"'} \u00b7 the default",
							'',
							null,
							null,
							false,
							['never', 'unsure', 'many', 'always'],
							false,
							null,
							[],
							null
						],
						[
							'many',
							'many',
							'text',
							'kb_api.auto_confidence',
							false,
							['a', 'tenders'],
							"['a', 'tenders'] \u00b7 the default",
							'',
							null,
							null,
							false,
							['high', "it's"],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'auto',
							'Saved without asking from this confidence on (0 to 1)',
							'number',
							'kb_api.auto_confidence',
							false,
							['a', 'tenders'],
							"['a', 'tenders'] \u00b7 the default",
							'',
							0.0,
							1.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 1.0.'
						],
						[
							'suggest',
							'suggest',
							'number',
							'reading.reasoning_effort',
							true,
							128000,
							'none \u00b7 the default',
							'',
							1000,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 5.'
						],
						[
							'limit',
							'a & b\u0000\u2028\u0391\u03a3\u00e9t\u00e9',
							'bool',
							'kb_api.other',
							false,
							2.5,
							'2.5 \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							'Model',
							'text',
							'reading.review_model',
							false,
							{},
							"the agent's model",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'save',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: ['\na & b'],
					fields: [
						[
							'extra',
							'\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442\u2028tenders',
							'number',
							'other.thing',
							true,
							128000,
							'2.5 \u00b7 the default',
							'',
							0,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 5.'
						]
					]
				}
			],
			canvas: {
				at: {
					documentword: [300, 0],
					agent: [300, 200],
					save: [300, 400],
					read_doc: [0, 0],
					find_ent: [0, 100],
					get_entr: [0, 200],
					working_: [0, 300],
					second_o: [0, 400],
					decision: [600, 200]
				},
				handles: {
					documentword: ['top', 'bottom'],
					agent: ['top', 'bottom', 'left', 'right'],
					save: ['top', 'bottom'],
					read_doc: ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					working_: ['right'],
					second_o: ['right'],
					decision: ['left']
				},
				edges: [
					'M 400 60 L 400 200',
					'M 400 260 L 400 400',
					'M 300 230 C 250 230, 250 30, 200 30',
					'M 300 230 C 250 230, 250 130, 200 130',
					'M 300 230 C 250 230, 250 230, 200 230',
					'M 300 230 C 250 230, 250 330, 200 330',
					'M 300 230 C 250 230, 250 430, 200 430',
					'M 500 230 C 550 230, 550 230, 600 230'
				],
				kinds: ['flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 460
			},
			drawn: {
				fields: [
					['documentword', 'head_chars', { value: '' }],
					['documentword', 'pdf_text_threshold', { checked: false }],
					['documentword', 'use_file_name', { checked: false }],
					['documentword', 'use_path', { checked: true }],
					['documentword', 'x_3', { checked: false }],
					['agent', 'model', { choose: true, other: null, value: '' }],
					['agent', 'max_tokens', { rows: [['', '']] }],
					['agent', 'prompt', { value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}" }],
					['agent', 'x_8', { choose: true, value: '' }],
					['read_doc', 'max_chars', { choose: true, other: null, value: '' }],
					['read_doc', 'x_1', { checked: true }],
					['find_ent', 'limit', { value: '' }],
					['find_ent', 'by_meaning', { checked: true }],
					[
						'find_ent',
						'extra',
						{ choose: false, other: "\u0000\u202890wordit's", value: "\u0000\u202890wordit's" }
					],
					['get_entr', 'limit', { checked: true }],
					['second_o', 'model', { value: "['a', 'tenders']" }],
					['second_o', 'max_tokens', { value: "{'n': 3}" }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'many', { value: "['a', 'tenders']" }],
					['decision', 'auto', { value: "['a', 'tenders']" }],
					['decision', 'suggest', { value: '128000' }],
					['decision', 'limit', { checked: true }],
					['decision', 'extra', { value: '{}' }],
					['save', 'extra', { value: '128000' }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 29, saved 2026-12-18 09:15.',
				enabled: [
					['documentword', true],
					['agent', true],
					['read_doc', false],
					['find_ent', true],
					['get_entr', false],
					['working_', true],
					['second_o', true],
					['decision', true],
					['save', true]
				]
			}
		}
	},
	{
		r: 0,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: { name: '', description: '' },
				nodes: [
					{
						id: 'budget',
						type: 'policy.budget',
						enabled: true,
						config: { max_turns: 2, extra: '' }
					},
					{ id: 'save', type: 'output.save', enabled: false, config: { limit: { n: 3 } } },
					{ id: 'find_in_', type: 'tool.find_in_document', enabled: false, config: {} },
					{
						id: 'agent\u2028',
						type: 'generate.agent',
						enabled: false,
						config: {
							max_tokens: true,
							prompt: 0.5,
							type_instructions: { tenders: 'Read it\nwell', "a'b": 'x' }
						}
					},
					{
						id: 'working_tenders',
						type: 'tool.working_set',
						enabled: true,
						config: { extra: false }
					},
					{
						id: 'find_ent',
						type: 'tool.find_entries',
						enabled: true,
						config: { limit: "\ud83d\ude00it's11 sp ", by_meaning: null }
					},
					{ id: 'decision', type: 'policy.decisions', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
					{
						id: 'document',
						type: 'input.document',
						enabled: true,
						config: { pdf_text_threshold: false }
					}
				]
			},
			revision: 20,
			published: null,
			dev: null,
			updated_at: '2026-12-18T09:15:42.123+00:00',
			updated_by: ' sp ',
			issues: [
				{ code: 'x', message: "\u00e9t\u00e9it's", node_id: null, field: null, severity: 'error' }
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'reading.pdf_text_threshold': { tenders: '\u00e9t\u00e9\u0422\u0435\u0441\u0442' },
				'reading.use_file_name': {},
				'runtime.extract_model': [1, 'a'],
				'runtime.extract_max_tokens': -7,
				'reading.reasoning_effort': 128000,
				'kb_api.auto_confidence': 'x\\y\u0000\u00e9t\u00e9x\\ytenders',
				'kb_api.other': {},
				'prompt.missing': {},
				'reading.review_model': 2.5,
				'prompt.reader_agent_system': false,
				'kb_api.max_cost': -3.0,
				'other.thing': 'x\\y\n sp '
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ meta: 'name', value: 'word', prod: null },
				{ target: 'reading.reasoning_effort', text: true },
				{ step: 'policy.budget', on: false },
				{ step: 'output.save', on: true }
			]
		},
		step: 'budget',
		tab: 'test',
		want: {
			tab: 'test',
			selected: 'budget',
			revision: 20,
			errors: 1,
			warnings: 0,
			models: ['m<1>', 'anthropic/claude'],
			changes: [
				"The agent's name: changed",
				'The agent: : changed',
				'Budget: turned off',
				'Saving: turned on'
			],
			groups: [
				['policy', ['budget']],
				['output', ['save']],
				['tool', ['find_in_']],
				['generate', ['agent\u2028']],
				['tool', ['working_tenders', 'find_ent']],
				['policy', ['decision']],
				['route', ['get_entr']],
				['input', ['document']]
			],
			steps: [
				{
					id: 'budget',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_turns',
							'Turns of the model, at most',
							'number',
							'kb_api.max_turns',
							true,
							2,
							'none \u00b7 the default',
							'',
							3,
							200,
							false,
							[],
							false,
							null,
							[],
							'From 3 to 200.'
						],
						[
							'max_cost',
							'max_cost',
							'number',
							'reading.review_model',
							false,
							2.5,
							'2.5 \u00b7 the default',
							'',
							0,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 200000.'
						],
						[
							'attempts',
							'Model',
							'text',
							'kb_api.other',
							false,
							{},
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							"it'sa & b",
							'choice',
							'kb_api.auto_confidence',
							true,
							'',
							'x\\y\u0000\u00e9t\u00e9x\\ytenders \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'save',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'\u00e9t\u00e9\t\t\n sp tenders',
							'text',
							'runtime.extract_model',
							true,
							{ n: 3 },
							"[1, 'a'] \u00b7 AI Management",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'find_in_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'agent\u2028',
					category: 'generate',
					chip: "[1, 'a']",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'model',
							'runtime.extract_model',
							false,
							[1, 'a'],
							"[1, 'a'] \u00b7 AI Management",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'Max output tokens of a turn',
							'number',
							'runtime.extract_max_tokens',
							true,
							true,
							'-7 \u00b7 AI Management',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'reasoning_effort',
							'reasoning_effort',
							'number',
							'reading.reasoning_effort',
							false,
							128000,
							'128000 \u00b7 the default',
							'',
							0,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 5.'
						],
						[
							'prompt',
							'Model',
							'prompt',
							'kb_api.auto_confidence',
							true,
							0.5,
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							true,
							[],
							true,
							null,
							[],
							null
						],
						[
							'type_instructions',
							'Instructions by type',
							'type_map',
							'reading.type_instructions',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[
								["a'b", 'x'],
								['tenders', 'Read it\nwell']
							],
							null
						],
						[
							'extra',
							'extra',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							0.0,
							0.5,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 0.5.'
						]
					]
				},
				{
					id: 'working_tenders',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'extra',
							'text',
							'prompt.missing',
							true,
							false,
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'limit',
							'text',
							'',
							true,
							"\ud83d\ude00it's11 sp ",
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'by_meaning',
							'Model',
							'bool',
							'kb_api.other',
							true,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'auto',
							'auto',
							'number',
							'other.thing',
							false,
							'x\\y\n sp ',
							'x\\y\n sp  \u00b7 the default',
							'',
							null,
							null,
							true,
							[],
							false,
							null,
							[],
							null
						],
						[
							'suggest',
							'Model',
							'choice',
							'None',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'limit',
							'limit',
							'type_map',
							'plain',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'get_entr',
					category: 'route',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'extra',
							'bool',
							'kb_api.auto_confidence',
							false,
							'x\\y\u0000\u00e9t\u00e9x\\ytenders',
							'x\\y\u0000\u00e9t\u00e9x\\ytenders \u00b7 the default',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						]
					]
				},
				{
					id: 'document',
					category: 'input',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'head_chars',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'pdf_text_threshold',
							'A PDF with less text than this goes to the model as it is',
							'number',
							'reading.pdf_text_threshold',
							true,
							false,
							"{'tenders': '\u00e9t\u00e9\u0422\u0435\u0441\u0442'} \u00b7 the default",
							'',
							0,
							100000,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 100000.'
						],
						[
							'use_file_name',
							'Read the file name',
							'bool',
							'reading.use_file_name',
							false,
							{},
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'use_path',
							'Read the folder path',
							'bool',
							'reading.use_path',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				}
			],
			canvas: {
				at: {
					document: [300, 0],
					'agent\u2028': [300, 100],
					save: [300, 200],
					find_in_: [0, 0],
					find_ent: [0, 100],
					get_entr: [0, 200],
					budget: [600, 0],
					working_tenders: [600, 100],
					decision: [600, 200]
				},
				handles: {
					document: ['top', 'bottom'],
					'agent\u2028': ['top', 'bottom', 'left', 'right'],
					save: ['top', 'bottom'],
					find_in_: ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					budget: ['left'],
					working_tenders: ['left'],
					decision: ['left']
				},
				edges: [
					'M 400 60 L 400 100',
					'M 400 160 L 400 200',
					'M 300 130 C 250 130, 250 30, 200 30',
					'M 300 130 C 250 130, 250 130, 200 130',
					'M 300 130 C 250 130, 250 230, 200 230',
					'M 500 130 C 550 130, 550 30, 600 30',
					'M 500 130 C 550 130, 550 130, 600 130',
					'M 500 130 C 550 130, 550 230, 600 230'
				],
				kinds: ['flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 260
			},
			drawn: {
				fields: [
					['budget', 'max_turns', { value: '2' }],
					['budget', 'max_cost', { value: '2.5' }],
					['budget', 'attempts', { value: '{}' }],
					['budget', 'extra', { choose: true, value: '' }],
					['save', 'limit', { value: "{'n': 3}" }],
					['agent\u2028', 'model', { choose: false, other: "[1, 'a']", value: "[1, 'a']" }],
					['agent\u2028', 'max_tokens', { value: 'True' }],
					['agent\u2028', 'reasoning_effort', { value: '128000' }],
					['agent\u2028', 'prompt', { value: '0.5' }],
					[
						'agent\u2028',
						'type_instructions',
						{
							rows: [
								["a'b", 'x'],
								['tenders', 'Read it\nwell'],
								['', '']
							]
						}
					],
					['agent\u2028', 'extra', { value: '' }],
					['working_tenders', 'extra', { value: 'False' }],
					['find_ent', 'limit', { value: "\ud83d\ude00it's11 sp " }],
					['find_ent', 'by_meaning', { checked: false }],
					['decision', 'auto', { value: 'x\\y\n sp ' }],
					['decision', 'suggest', { choose: true, value: '' }],
					['decision', 'limit', { rows: [['', '']] }],
					['get_entr', 'extra', { checked: true }],
					['document', 'head_chars', { value: '' }],
					['document', 'pdf_text_threshold', { value: 'False' }],
					['document', 'use_file_name', { checked: false }],
					['document', 'use_path', { checked: false }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 20, saved 2026-12-18 09:15 by  sp .',
				enabled: [
					['budget', true],
					['save', false],
					['find_in_', false],
					['agent\u2028', false],
					['working_tenders', true],
					['find_ent', true],
					['decision', true],
					['get_entr', true],
					['document', true]
				]
			}
		}
	},
	{
		r: 2,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: {},
				nodes: [
					{ id: 'working_a & b', type: 'tool.working_set', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: null },
					{
						id: 'document',
						type: 'input.document',
						enabled: false,
						config: { pdf_text_threshold: 2.5, use_file_name: true }
					},
					{
						id: 'find_ent',
						type: 'tool.find_entries',
						enabled: true,
						config: { by_meaning: false }
					},
					{
						id: 'agent\u00e9t\u00e9',
						type: 'generate.agent',
						enabled: false,
						config: { reasoning_effort: { 'a & b': 'a & b' } }
					},
					{
						id: 'decision',
						type: 'policy.decisions',
						enabled: true,
						config: { x_0: false, limit: '' }
					},
					{
						id: 'second_o41',
						type: 'tool.second_opinion',
						enabled: true,
						config: { max_tokens: [1, 'a'], many: "it's\n", x_0: { '\u0391\u03a3': 'wordx\\y' } }
					}
				]
			},
			revision: 21,
			published: {
				id: 3,
				number: 12,
				kind: 'release',
				revision: 4,
				note: '\ud83d\ude00tenders',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: {
				id: 3,
				number: 16,
				kind: 'release',
				revision: 4,
				note: 'x\\y',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: '',
			updated_by: '',
			issues: []
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'kb_api.max_cost': { 'word\u00e9t\u00e9': '' },
				'reading.review_model': '\u2028\ud83d\ude003\u00e9t\u00e9\t\n\ud83d\ude00\u2028say "hi"',
				'kb_api.max_turns': 3,
				'kb_api.attempts': true,
				'reading.type_instructions': -3.0,
				'reading.head_chars': 4000,
				'reading.pdf_text_threshold': null,
				'other.thing': false,
				'reading.use_path': { word: '' },
				'reading.reasoning_effort': ['a', '\u0000'],
				'runtime.extract_max_tokens': { '<b>x</b>': '\u2028 sp \ud83d\ude0045' },
				'prompt.reader_agent_system': 2.5,
				plain: { tenders: '\u0422\u0435\u0441\u0442tenders' },
				'kb_api.suggest_confidence': [1, 'a'],
				'kb_api.review_required': [1, 'a'],
				'kb_api.other': null
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ target: 'prompt.reader_agent_system', value: true, prod: [1, 'a'] },
				{ step: 'tool.working_set', on: true },
				{ target: 'kb_api.review_required', text: true }
			]
		},
		step: '\u0391\u03a398',
		tab: '',
		want: {
			tab: 'agent',
			selected: null,
			revision: 21,
			errors: 0,
			warnings: 0,
			models: ['azure/gpt-5.4', 'anthropic/claude'],
			changes: [
				"Reading on: None: [1, 'a'] \u2192 on",
				'Staging: turned on',
				'Second opinion: Required before finishing: never, when a decision is unsure, when much was staged, or always: changed'
			],
			groups: [
				['tool', ['working_a & b', 'get_entr']],
				['input', ['document']],
				['tool', ['find_ent']],
				['generate', ['agent\u00e9t\u00e9']],
				['policy', ['decision']],
				['tool', ['second_o41']]
			],
			steps: [
				{
					id: 'working_a & b',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'x_4',
							'Model',
							'number',
							'kb_api.max_cost',
							false,
							{ 'word\u00e9t\u00e9': '' },
							"{'word\u00e9t\u00e9': ''} \u00b7 the default",
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						]
					]
				},
				{
					id: 'get_entr',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'extra',
							'number',
							'reading.review_model',
							false,
							'\u2028\ud83d\ude003\u00e9t\u00e9\t\n\ud83d\ude00\u2028say "hi"',
							'\u2028\ud83d\ude003\u00e9t\u00e9\t\n\ud83d\ude00\u2028say "hi" \u00b7 the default',
							'',
							0.01,
							1.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.01 to 1.0.'
						],
						[
							'x_7',
							'Model',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							0.0,
							0.5,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 0.5.'
						]
					]
				},
				{
					id: 'document',
					category: 'input',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'Characters of the document given at the start',
							'number',
							'reading.head_chars',
							false,
							4000,
							'4000 \u00b7 the default',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'pdf_text_threshold',
							'A PDF with less text than this goes to the model as it is',
							'number',
							'reading.pdf_text_threshold',
							true,
							2.5,
							'none \u00b7 the default',
							'',
							0,
							100000,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 100000.'
						],
						[
							'use_file_name',
							'use_file_name',
							'text',
							'other.thing',
							true,
							true,
							'off \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'use_path',
							'Read the folder path',
							'bool',
							'reading.use_path',
							false,
							{ word: '' },
							"{'word': ''} \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Model',
							'number',
							'reading.reasoning_effort',
							false,
							['a', '\u0000'],
							"['a', '\\x00'] \u00b7 the default",
							'',
							0.01,
							1.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.01 to 1.0.'
						],
						[
							'by_meaning',
							'\u000045tenders',
							'text',
							'None',
							true,
							false,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'agent\u00e9t\u00e9',
					category: 'generate',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'<b>x</b>\nword',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['medium', 'none'],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'Max output tokens of a turn',
							'number',
							'runtime.extract_max_tokens',
							false,
							{ '<b>x</b>': '\u2028 sp \ud83d\ude0045' },
							"{'<b>x</b>': '\\u2028 sp \ud83d\ude0045'} \u00b7 AI Management",
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'reasoning_effort',
							'reasoning_effort',
							'type_map',
							'reading.reasoning_effort',
							true,
							{ 'a & b': 'a & b' },
							"['a', '\\x00'] \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[['a & b', 'a & b']],
							null
						],
						[
							'prompt',
							'Instructions',
							'prompt',
							'prompt.reader_agent_system',
							false,
							'\u0000\u00e9t\u00e9\n<b>x</b>\u00e9t\u00e9\u0000<b>x</b>',
							"the text in AI Management's Prompts",
							'\u0000\u00e9t\u00e9\n<b>x</b>\u00e9t\u00e9\u0000<b>x</b>',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'extra',
							'extra',
							'text',
							'plain',
							false,
							{ tenders: '\u0422\u0435\u0441\u0442tenders' },
							"{'tenders': '\u0422\u0435\u0441\u0442tenders'} \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'suggest',
							'Below the first, a person is asked from this confidence on; below it, only reported (0 to 1)',
							'number',
							'kb_api.suggest_confidence',
							false,
							[1, 'a'],
							"[1, 'a'] \u00b7 the default",
							'',
							0.0,
							1.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 1.0.'
						],
						[
							'x_0',
							'x_0',
							'text',
							'kb_api.max_cost',
							true,
							false,
							"{'word\u00e9t\u00e9': ''} \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'limit',
							'limit',
							'number',
							'',
							true,
							'',
							'none \u00b7 the default',
							'',
							0,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 5.'
						]
					]
				},
				{
					id: 'second_o41',
					category: 'tool',
					chip: '\u2028\ud83d\ude003\u00e9t\u00e9\t\n\ud83d\ude00\u2028say "hi"',
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							"Model (blank: the agent's)",
							'model',
							'reading.review_model',
							false,
							'\u2028\ud83d\ude003\u00e9t\u00e9\t\n\ud83d\ude00\u2028say "hi"',
							'\u2028\ud83d\ude003\u00e9t\u00e9\t\n\ud83d\ude00\u2028say "hi" \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							true,
							[1, 'a'],
							"the agent's limit",
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'required',
							'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'choice',
							'kb_api.review_required',
							false,
							[1, 'a'],
							"[1, 'a'] \u00b7 the default",
							'',
							null,
							null,
							false,
							['never', 'unsure', 'many', 'always'],
							false,
							null,
							[],
							null
						],
						[
							'many',
							'What counts as much: entries and links staged',
							'number',
							'kb_api.review_many',
							true,
							"it's\n",
							'none \u00b7 the default',
							'',
							1,
							500,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 500.'
						],
						[
							'x_0',
							'\tx\\y',
							'number',
							'reading.reasoning_effort',
							true,
							{ '\u0391\u03a3': 'wordx\\y' },
							"['a', '\\x00'] \u00b7 the default",
							'',
							1,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 200000.'
						],
						[
							'limit',
							'\n\u0391\u03a3\n17\nx\\y\u00e9t\u00e9\u0422\u0435\u0441\u0442',
							'choice',
							'kb_api.other',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				}
			],
			canvas: {
				at: {
					document: [300, 0],
					'agent\u00e9t\u00e9': [300, 100],
					find_ent: [0, 0],
					decision: [0, 100],
					second_o41: [0, 200],
					'working_a & b': [600, 50],
					get_entr: [600, 150]
				},
				handles: {
					document: ['top', 'bottom'],
					'agent\u00e9t\u00e9': ['top', 'bottom', 'left', 'right'],
					find_ent: ['right'],
					decision: ['right'],
					second_o41: ['right'],
					'working_a & b': ['left'],
					get_entr: ['left']
				},
				edges: [
					'M 400 60 L 400 100',
					'M 300 130 C 250 130, 250 30, 200 30',
					'M 300 130 C 250 130, 250 130, 200 130',
					'M 300 130 C 250 130, 250 230, 200 230',
					'M 500 130 C 550 130, 550 80, 600 80',
					'M 500 130 C 550 130, 550 180, 600 180'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 260
			},
			drawn: {
				fields: [
					['working_a & b', 'x_4', { value: "{'word\u00e9t\u00e9': ''}" }],
					[
						'get_entr',
						'extra',
						{ value: '\u2028\ud83d\ude003\u00e9t\u00e9\t\n\ud83d\ude00\u2028say "hi"' }
					],
					['get_entr', 'x_7', { value: '' }],
					['document', 'head_chars', { value: '4000' }],
					['document', 'pdf_text_threshold', { value: '2.5' }],
					['document', 'use_file_name', { value: 'True' }],
					['document', 'use_path', { checked: true }],
					['find_ent', 'limit', { value: "['a', '\\x00']" }],
					['find_ent', 'by_meaning', { value: 'False' }],
					['agent\u00e9t\u00e9', 'model', { value: '' }],
					[
						'agent\u00e9t\u00e9',
						'max_tokens',
						{ value: "{'<b>x</b>': '\\u2028 sp \ud83d\ude0045'}" }
					],
					[
						'agent\u00e9t\u00e9',
						'reasoning_effort',
						{
							rows: [
								['a & b', 'a & b'],
								['', '']
							]
						}
					],
					[
						'agent\u00e9t\u00e9',
						'prompt',
						{ value: '\u0000\u00e9t\u00e9\n<b>x</b>\u00e9t\u00e9\u0000<b>x</b>' }
					],
					[
						'agent\u00e9t\u00e9',
						'extra',
						{ value: "{'tenders': '\u0422\u0435\u0441\u0442tenders'}" }
					],
					['decision', 'suggest', { value: "[1, 'a']" }],
					['decision', 'x_0', { value: 'False' }],
					['decision', 'limit', { value: '' }],
					[
						'second_o41',
						'model',
						{
							choose: false,
							other: '\u2028\ud83d\ude003\u00e9t\u00e9\t\n\ud83d\ude00\u2028say "hi"',
							value: '\u2028\ud83d\ude003\u00e9t\u00e9\t\n\ud83d\ude00\u2028say "hi"'
						}
					],
					['second_o41', 'max_tokens', { value: "[1, 'a']" }],
					['second_o41', 'required', { choose: true, value: '' }],
					['second_o41', 'many', { value: "it's\n" }],
					['second_o41', 'x_0', { value: "{'\u0391\u03a3': 'wordx\\\\y'}" }],
					['second_o41', 'limit', { choose: true, value: '' }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 21.',
				enabled: [
					['working_a & b', true],
					['get_entr', true],
					['document', false],
					['find_ent', true],
					['agent\u00e9t\u00e9', false],
					['decision', true],
					['second_o41', true]
				]
			}
		}
	},
	{
		r: 4,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: { name: '', description: '' },
				nodes: [
					{ id: 'agent', type: 'generate.agent', enabled: true, config: { model: ['a', ''] } },
					{
						id: 'read_doc',
						type: 'tool.read_document',
						enabled: true,
						config: { max_chars: null }
					},
					{ id: 'find_in_', type: 'tool.find_in_document', enabled: false, config: null },
					{
						id: 'find_ent',
						type: 'tool.find_entries',
						enabled: true,
						config: { extra: ['a', ''] }
					},
					{ id: 'get_entr', type: 'tool.get_entry', enabled: false, config: { limit: {} } },
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: { many: 2.5 } },
					{ id: 'decision', type: 'policy.decisions', enabled: true, config: {} },
					{ id: 'savetenders', type: 'output.save', enabled: true, config: { extra: false } },
					{ id: 'step', type: 'unknown.step', enabled: false, config: {} }
				]
			},
			revision: 5,
			published: {
				id: 3,
				number: 12,
				kind: 'release',
				revision: 4,
				note: "\u0391\u03a3it's",
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: null,
			updated_at: '',
			updated_by: 'sub-1',
			issues: []
		},
		base: null,
		draft: null,
		step: 'get_entr',
		tab: 'Step',
		want: {
			tab: 'step',
			selected: 'get_entr',
			revision: 5,
			errors: 0,
			warnings: 0,
			models: ['azure/gpt-5.4'],
			changes: null,
			groups: [
				['generate', ['agent']],
				['tool', ['read_doc', 'find_in_', 'find_ent', 'get_entr', 'working_', 'second_o']],
				['policy', ['decision']],
				['output', ['savetenders']]
			],
			steps: [
				{
					id: 'agent',
					category: 'generate',
					chip: "['a', '']",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'model',
							'runtime.extract_model',
							true,
							['a', ''],
							'none \u00b7 AI Management',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'max_tokens',
							'type_map',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'prompt',
							'Instructions',
							'prompt',
							'prompt.reader_agent_system',
							false,
							null,
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'x_8',
							'Model',
							'choice',
							'reading.type_instructions',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							true,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'read_doc',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_chars',
							'Model',
							'model',
							'reading.type_instructions',
							true,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_1',
							'Model',
							'bool',
							'prompt.reader_agent_system',
							false,
							null,
							"none \u00b7 AI Management's Prompts",
							'',
							0.01,
							100.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.01 to 100.0.'
						]
					]
				},
				{
					id: 'find_in_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'x_1',
							'x_1',
							'text',
							'reading.reasoning_effort',
							false,
							null,
							"the model's own",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: "['a', '']",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Model',
							'number',
							'reading.type_instructions',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'by_meaning',
							'Search by meaning too, not only by words',
							'bool',
							'kb_api.find_by_meaning',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							"\u0391\u03a3\n\u2028 sp it's",
							'model',
							'',
							true,
							['a', ''],
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'get_entr',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'\u0422\u0435\u0441\u0442',
							'bool',
							'prompt.reader_agent_system',
							true,
							{},
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'working_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'number',
							'kb_api.auto_confidence',
							false,
							null,
							'none \u00b7 the default',
							'',
							0,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 5.'
						],
						[
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							false,
							null,
							"the agent's limit",
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'required',
							'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'choice',
							'kb_api.review_required',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['never', 'unsure', 'many', 'always'],
							false,
							null,
							[],
							null
						],
						[
							'many',
							'many',
							'text',
							'kb_api.auto_confidence',
							true,
							2.5,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['high', "it's"],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'auto',
							'Saved without asking from this confidence on (0 to 1)',
							'number',
							'kb_api.auto_confidence',
							false,
							null,
							'none \u00b7 the default',
							'',
							0.0,
							1.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 1.0.'
						],
						[
							'suggest',
							'suggest',
							'number',
							'reading.reasoning_effort',
							false,
							null,
							"the model's own",
							'',
							1000,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 5.'
						],
						[
							'limit',
							'a & b\u0000\u2028\u0391\u03a3\u00e9t\u00e9',
							'bool',
							'kb_api.other',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							'Model',
							'text',
							'reading.review_model',
							false,
							['a', ''],
							"the agent's model",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'savetenders',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442\u2028tenders',
							'number',
							'other.thing',
							true,
							false,
							'none \u00b7 the default',
							'',
							0,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 5.'
						]
					]
				}
			],
			canvas: {
				at: {
					agent: [300, 0],
					savetenders: [300, 250],
					read_doc: [0, 0],
					find_in_: [0, 100],
					find_ent: [0, 200],
					get_entr: [0, 300],
					working_: [0, 400],
					second_o: [0, 500],
					decision: [600, 250]
				},
				handles: {
					agent: ['top', 'bottom', 'left', 'right'],
					savetenders: ['top', 'bottom'],
					read_doc: ['right'],
					find_in_: ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					working_: ['right'],
					second_o: ['right'],
					decision: ['left']
				},
				edges: [
					'M 400 60 L 400 250',
					'M 300 30 C 250 30, 250 30, 200 30',
					'M 300 30 C 250 30, 250 130, 200 130',
					'M 300 30 C 250 30, 250 230, 200 230',
					'M 300 30 C 250 30, 250 330, 200 330',
					'M 300 30 C 250 30, 250 430, 200 430',
					'M 300 30 C 250 30, 250 530, 200 530',
					'M 500 30 C 550 30, 550 280, 600 280'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 560
			},
			drawn: {
				fields: [
					['agent', 'model', { choose: false, other: "['a', '']", value: "['a', '']" }],
					['agent', 'max_tokens', { rows: [['', '']] }],
					['agent', 'prompt', { value: '' }],
					['agent', 'x_8', { choose: true, value: '' }],
					['read_doc', 'max_chars', { choose: true, other: null, value: '' }],
					['read_doc', 'x_1', { checked: false }],
					['find_in_', 'x_1', { value: '' }],
					['find_ent', 'limit', { value: '' }],
					['find_ent', 'by_meaning', { checked: false }],
					['find_ent', 'extra', { choose: false, other: "['a', '']", value: "['a', '']" }],
					['get_entr', 'limit', { checked: false }],
					['second_o', 'model', { value: '' }],
					['second_o', 'max_tokens', { value: '' }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'many', { value: '2.5' }],
					['decision', 'auto', { value: '' }],
					['decision', 'suggest', { value: '' }],
					['decision', 'limit', { checked: false }],
					['decision', 'extra', { value: "['a', '']" }],
					['savetenders', 'extra', { value: 'False' }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 5.',
				enabled: [
					['agent', true],
					['read_doc', true],
					['find_in_', false],
					['find_ent', true],
					['get_entr', false],
					['working_', true],
					['second_o', true],
					['decision', true],
					['savetenders', true]
				]
			}
		}
	},
	{
		r: 6,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: { name: '', description: 'say "hi"\ta & b\tsay "hi"word\ud83d\ude00<b>x</b>' },
				nodes: [
					{
						id: 'second_o\n\u0391\u03a3',
						type: 'tool.second_opinion',
						enabled: true,
						config: { max_tokens: 1000, prompt: { 'a & b': "it's\u00e9t\u00e9" } }
					},
					{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: { by_meaning: 2.5 } },
					{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: {} },
					{ id: 'decision', type: 'policy.decisions', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
					{ id: 'budget', type: 'policy.budget', enabled: true, config: {} },
					{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: {} },
					{
						id: 'document',
						type: 'input.document',
						enabled: true,
						config: { use_file_name: null, extra: { tenders: 'Read it\nwell', "a'b": 'x' } }
					},
					{ id: 'agent', type: 'generate.agent', enabled: false, config: { prompt: {} } }
				]
			},
			revision: 23,
			published: {
				id: 3,
				number: 4,
				kind: 'release',
				revision: 4,
				note: '',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: {
				id: 3,
				number: 11,
				kind: 'release',
				revision: 4,
				note: '\t sp ',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: 'T1T2T3',
			updated_by: null,
			issues: [
				{
					code: 'x',
					message: '\n\t sp \ud83d\ude00a & b',
					node_id: 'decision',
					field: '',
					severity: 'warning'
				},
				{
					code: 'x',
					message: '\u0000say "hi"82\u0391\u03a3',
					node_id: 'second_o\n\u0391\u03a3',
					field: 'nope',
					severity: 'warning'
				},
				{ code: 'x', message: 'word', node_id: 'budget', field: null, severity: null },
				{ code: 'x', message: '\t', node_id: null, field: null, severity: 'warning' }
			]
		},
		base: null,
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ step: 'tool.second_opinion', on: false },
				{ meta: 'description', value: 'x\\y', prod: null }
			]
		},
		step: 'find_ent',
		tab: 'agent',
		want: {
			tab: 'agent',
			selected: 'find_ent',
			revision: 23,
			errors: 0,
			warnings: 4,
			models: ['azure/gpt-5.4', 'm<1>'],
			changes: ['Second opinion: turned off', "The agent's description: changed"],
			groups: [
				['tool', ['second_o\n\u0391\u03a3', 'find_ent', 'read_doc']],
				['policy', ['decision']],
				['tool', ['get_entr']],
				['policy', ['budget']],
				['tool', ['find_in_']],
				['input', ['document']],
				['generate', ['agent']]
			],
			steps: [
				{
					id: 'second_o\n\u0391\u03a3',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'bool',
							'reading.review_max_tokens',
							false,
							null,
							"the agent's limit",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							true,
							1000,
							"the agent's limit",
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'prompt',
							'Instructions',
							'prompt',
							'prompt.reader_second_opinion_system',
							true,
							{ 'a & b': "it's\u00e9t\u00e9" },
							"the text in AI Management's Prompts",
							'\u0391\u03a322\n\t\u00e9t\u00e9\u0391\u03a31\n',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'required',
							'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'choice',
							'kb_api.review_required',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['never', 'unsure', 'many', 'always'],
							false,
							null,
							[],
							null
						],
						[
							'many',
							'What counts as much: entries and links staged',
							'number',
							'kb_api.review_many',
							false,
							null,
							'none \u00b7 the default',
							'',
							1,
							500,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 500.'
						]
					]
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Entries one search finds, at most',
							'number',
							'kb_api.find_limit',
							false,
							null,
							'none \u00b7 the default',
							'',
							1,
							50,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 50.'
						],
						[
							'by_meaning',
							'Search by meaning too, not only by words',
							'bool',
							'kb_api.find_by_meaning',
							true,
							2.5,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_1',
							'x_1',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'read_doc',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: ['\n\t sp \ud83d\ude00a & b'],
					fields: [
						[
							'auto',
							'Model',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'limit',
							'limit',
							'number',
							'runtime.extract_model',
							false,
							null,
							'none \u00b7 AI Management',
							'',
							0.0,
							100.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 100.0.'
						]
					]
				},
				{
					id: 'get_entr',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							" sp \u0000it's\u0391\u03a3a & b",
							'model',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'budget',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: ['word'],
					fields: [
						[
							'max_cost',
							'max_cost',
							'text',
							'reading.review_max_tokens',
							false,
							null,
							"the agent's limit",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'find_in_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'limit',
							'choice',
							'prompt.reader_agent_system',
							false,
							null,
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'document',
					category: 'input',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'pdf_text_threshold',
							'pdf_text_threshold',
							'bool',
							'kb_api.other',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'use_file_name',
							'Read the file name',
							'bool',
							'reading.use_file_name',
							true,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							'extra',
							'text',
							'prompt.missing',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'limit',
							'limit',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							0.01,
							1.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.01 to 1.0.'
						]
					]
				},
				{
					id: 'agent',
					category: 'generate',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'model',
							'runtime.extract_model',
							false,
							null,
							'none \u00b7 AI Management',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'Max output tokens of a turn',
							'number',
							'runtime.extract_max_tokens',
							false,
							null,
							'none \u00b7 AI Management',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'reasoning_effort',
							"Reasoning effort (blank: the model's own)",
							'choice',
							'reading.reasoning_effort',
							false,
							null,
							"the model's own",
							'',
							null,
							null,
							false,
							['none', 'low', 'medium', 'high', 'xhigh'],
							false,
							null,
							[],
							null
						],
						[
							'prompt',
							'prompt',
							'text',
							'other.thing',
							true,
							{},
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'type_instructions',
							'Instructions by type',
							'type_map',
							'reading.type_instructions',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						]
					]
				}
			],
			canvas: {
				at: {
					document: [300, 0],
					agent: [300, 200],
					'second_o\n\u0391\u03a3': [0, 0],
					find_ent: [0, 100],
					read_doc: [0, 200],
					get_entr: [0, 300],
					find_in_: [0, 400],
					decision: [600, 150],
					budget: [600, 250]
				},
				handles: {
					document: ['top', 'bottom'],
					agent: ['top', 'bottom', 'left', 'right'],
					'second_o\n\u0391\u03a3': ['right'],
					find_ent: ['right'],
					read_doc: ['right'],
					get_entr: ['right'],
					find_in_: ['right'],
					decision: ['left'],
					budget: ['left']
				},
				edges: [
					'M 400 60 L 400 200',
					'M 300 230 C 250 230, 250 30, 200 30',
					'M 300 230 C 250 230, 250 130, 200 130',
					'M 300 230 C 250 230, 250 230, 200 230',
					'M 300 230 C 250 230, 250 330, 200 330',
					'M 300 230 C 250 230, 250 430, 200 430',
					'M 500 230 C 550 230, 550 180, 600 180',
					'M 500 230 C 550 230, 550 280, 600 280'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 460
			},
			drawn: {
				fields: [
					['second_o\n\u0391\u03a3', 'model', { checked: false }],
					['second_o\n\u0391\u03a3', 'max_tokens', { value: '1000' }],
					['second_o\n\u0391\u03a3', 'prompt', { value: "{'a & b': \"it's\u00e9t\u00e9\"}" }],
					['second_o\n\u0391\u03a3', 'required', { choose: true, value: '' }],
					['second_o\n\u0391\u03a3', 'many', { value: '' }],
					['find_ent', 'limit', { value: '' }],
					['find_ent', 'by_meaning', { checked: true }],
					['find_ent', 'x_1', { value: '' }],
					['decision', 'auto', { value: '' }],
					['decision', 'limit', { value: '' }],
					['get_entr', 'extra', { choose: true, other: null, value: '' }],
					['budget', 'max_cost', { value: '' }],
					['find_in_', 'limit', { choose: true, value: '' }],
					['document', 'pdf_text_threshold', { checked: false }],
					['document', 'use_file_name', { checked: false }],
					['document', 'extra', { value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}" }],
					['document', 'limit', { value: '' }],
					['agent', 'model', { choose: true, other: null, value: '' }],
					['agent', 'max_tokens', { value: '' }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: '{}' }],
					['agent', 'type_instructions', { rows: [['', '']] }]
				],
				title: 'Reader',
				name: '',
				description: 'say "hi"\ta & b\tsay "hi"word\ud83d\ude00<b>x</b>',
				line: 'Draft revision 23, saved  1 2 3.',
				enabled: [
					['second_o\n\u0391\u03a3', true],
					['find_ent', true],
					['read_doc', true],
					['decision', true],
					['get_entr', true],
					['budget', true],
					['find_in_', true],
					['document', true],
					['agent', false]
				]
			}
		}
	},
	{
		r: 2,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: { name: '', description: "it's" },
				nodes: [
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
					{ id: 'budget', type: 'policy.budget', enabled: true, config: { attempts: 4000 } },
					{ id: 'save', type: 'output.save', enabled: true, config: {} },
					{
						id: 'document',
						type: 'input.document',
						enabled: true,
						config: { head_chars: { tenders: 'Read it\nwell', "a'b": 'x' } }
					},
					{
						id: 'agenttenders',
						type: 'generate.agent',
						enabled: true,
						config: { model: [1, 'a'], extra: { '\ud83d\ude0096': '\u0422\u0435\u0441\u0442' } }
					},
					{
						id: 'decision',
						type: 'policy.decisions',
						enabled: false,
						config: { x_0: "\u2028it's<b>x</b>" }
					},
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { max_tokens: { tenders: 'Read it\nwell', "a'b": 'x' }, limit: {} }
					},
					{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { max_chars: 1000 } }
				]
			},
			revision: 19,
			published: {
				id: 3,
				number: 6,
				kind: 'release',
				revision: 4,
				note: "it's",
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: null,
			updated_at: null,
			updated_by: 'x\\y',
			issues: [
				{
					code: 'x',
					message: '\ud83d\ude008\u00e9t\u00e9',
					node_id: 'working_',
					field: '',
					severity: 'error'
				}
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'kb_api.max_cost': '',
				'reading.review_model': '\u00e9t\u00e9',
				'kb_api.max_turns': { ' sp \t': '\u0000<b>x</b>' },
				'kb_api.attempts': -7,
				'reading.type_instructions': 0.25,
				'reading.head_chars': 1,
				'reading.pdf_text_threshold': 4000,
				'other.thing': [1, 'a'],
				'reading.use_path': false,
				'runtime.extract_max_tokens': 0,
				'prompt.reader_agent_system': false,
				plain: {},
				'kb_api.suggest_confidence': 1e16,
				'reading.review_max_tokens': '',
				'kb_api.review_required': ['a', '\t\u0391\u03a3'],
				'kb_api.review_many': ['a', ''],
				'runtime.extract_model': 1000
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{
					target: 'runtime.extract_model',
					value: "it's\u0422\u0435\u0441\u0442\n\u0391\u03a3word",
					prod: 0
				},
				{ meta: 'description', value: 'a & b', prod: null },
				{ step: 'policy.decisions', on: true },
				{ target: 'kb_api.attempts', value: { n: 3 }, prod: null },
				{ target: 'prompt.reader_agent_system', value: -3, prod: '' }
			]
		},
		step: 'decision',
		tab: 'step',
		want: {
			tab: 'step',
			selected: 'decision',
			revision: 19,
			errors: 1,
			warnings: 0,
			models: ['azure/gpt-5.4', 'anthropic/claude'],
			changes: [
				"Reading on: Model: 0 \u2192 it's\u0422\u0435\u0441\u0442\n\u0391\u03a3word",
				"The agent's description: changed",
				'Decisions: turned on',
				"Budget: Tries of a turn that fails: none \u2192 {'n': 3}",
				'Reading on: None:  \u2192 -3'
			],
			groups: [
				['tool', ['working_', 'get_entr']],
				['policy', ['budget']],
				['output', ['save']],
				['input', ['document']],
				['generate', ['agenttenders']],
				['policy', ['decision']],
				['tool', ['second_o', 'read_doc']]
			],
			steps: [
				{
					id: 'working_',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: ['\ud83d\ude008\u00e9t\u00e9'],
					fields: [
						[
							'x_4',
							'Model',
							'number',
							'kb_api.max_cost',
							false,
							'',
							' \u00b7 the default',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						]
					]
				},
				{
					id: 'get_entr',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'extra',
							'number',
							'reading.review_model',
							false,
							'\u00e9t\u00e9',
							'\u00e9t\u00e9 \u00b7 the default',
							'',
							0.01,
							1.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.01 to 1.0.'
						],
						[
							'x_7',
							'Model',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							0.0,
							0.5,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 0.5.'
						]
					]
				},
				{
					id: 'budget',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_turns',
							'Turns of the model, at most',
							'number',
							'kb_api.max_turns',
							false,
							{ ' sp \t': '\u0000<b>x</b>' },
							"{' sp \\t': '\\x00<b>x</b>'} \u00b7 the default",
							'',
							3,
							200,
							false,
							[],
							false,
							null,
							[],
							'From 3 to 200.'
						],
						[
							'max_cost',
							'Cost of a reading in USD, at most',
							'number',
							'kb_api.max_cost',
							false,
							'',
							' \u00b7 the default',
							'',
							0.01,
							100.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.01 to 100.0.'
						],
						[
							'attempts',
							'Tries of a turn that fails',
							'number',
							'kb_api.attempts',
							true,
							4000,
							'-7 \u00b7 the default',
							'',
							1,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 5.'
						],
						[
							'extra',
							'Model',
							'number',
							'reading.type_instructions',
							false,
							0.25,
							'0.25 \u00b7 the default',
							'',
							0.01,
							100.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.01 to 100.0.'
						]
					]
				},
				{
					id: 'save',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'document',
					category: 'input',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'Characters of the document given at the start',
							'number',
							'reading.head_chars',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							'1 \u00b7 the default',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'pdf_text_threshold',
							'A PDF with less text than this goes to the model as it is',
							'number',
							'reading.pdf_text_threshold',
							false,
							4000,
							'4000 \u00b7 the default',
							'',
							0,
							100000,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 100000.'
						],
						[
							'use_file_name',
							'use_file_name',
							'text',
							'other.thing',
							false,
							[1, 'a'],
							"[1, 'a'] \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'use_path',
							'Read the folder path',
							'bool',
							'reading.use_path',
							false,
							false,
							'off \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'agenttenders',
					category: 'generate',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'<b>x</b>\nword',
							'text',
							'',
							true,
							[1, 'a'],
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['medium', 'none'],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'Max output tokens of a turn',
							'number',
							'runtime.extract_max_tokens',
							false,
							0,
							'0 \u00b7 AI Management',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'reasoning_effort',
							'reasoning_effort',
							'type_map',
							'reading.reasoning_effort',
							false,
							null,
							"the model's own",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'prompt',
							'Instructions',
							'prompt',
							'prompt.reader_agent_system',
							false,
							'\u0000\u00e9t\u00e9\n<b>x</b>\u00e9t\u00e9\u0000<b>x</b>',
							"the text in AI Management's Prompts",
							'\u0000\u00e9t\u00e9\n<b>x</b>\u00e9t\u00e9\u0000<b>x</b>',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'extra',
							'extra',
							'text',
							'plain',
							true,
							{ '\ud83d\ude0096': '\u0422\u0435\u0441\u0442' },
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'suggest',
							'Below the first, a person is asked from this confidence on; below it, only reported (0 to 1)',
							'number',
							'kb_api.suggest_confidence',
							false,
							1e16,
							'1e+16 \u00b7 the default',
							'',
							0.0,
							1.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 1.0.'
						],
						[
							'x_0',
							'x_0',
							'text',
							'kb_api.max_cost',
							true,
							"\u2028it's<b>x</b>",
							' \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'limit',
							'limit',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							0,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 5.'
						]
					]
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: '\u00e9t\u00e9',
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							"Model (blank: the agent's)",
							'model',
							'reading.review_model',
							false,
							'\u00e9t\u00e9',
							'\u00e9t\u00e9 \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							' \u00b7 the default',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'required',
							'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'choice',
							'kb_api.review_required',
							false,
							['a', '\t\u0391\u03a3'],
							"['a', '\\t\u0391\u03a3'] \u00b7 the default",
							'',
							null,
							null,
							false,
							['never', 'unsure', 'many', 'always'],
							false,
							null,
							[],
							null
						],
						[
							'many',
							'What counts as much: entries and links staged',
							'number',
							'kb_api.review_many',
							false,
							['a', ''],
							"['a', ''] \u00b7 the default",
							'',
							1,
							500,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 500.'
						],
						[
							'x_0',
							'\tx\\y',
							'number',
							'reading.reasoning_effort',
							false,
							null,
							"the model's own",
							'',
							1,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 200000.'
						],
						[
							'limit',
							'\n\u0391\u03a3\n17\nx\\y\u00e9t\u00e9\u0422\u0435\u0441\u0442',
							'choice',
							'kb_api.other',
							true,
							{},
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'read_doc',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_chars',
							'Model',
							'number',
							'runtime.extract_model',
							true,
							1000,
							'1000 \u00b7 AI Management',
							'',
							0,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 200000.'
						],
						[
							'limit',
							'limit',
							'bool',
							'prompt.reader_agent_system',
							false,
							false,
							"off \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							["it's"],
							false,
							null,
							[],
							null
						]
					]
				}
			],
			canvas: {
				at: {
					document: [300, 0],
					agenttenders: [300, 150],
					save: [300, 300],
					decision: [0, 100],
					second_o: [0, 200],
					working_: [600, 0],
					get_entr: [600, 100],
					budget: [600, 200],
					read_doc: [600, 300]
				},
				handles: {
					document: ['top', 'bottom'],
					agenttenders: ['top', 'bottom', 'left', 'right'],
					save: ['top', 'bottom'],
					decision: ['right'],
					second_o: ['right'],
					working_: ['left'],
					get_entr: ['left'],
					budget: ['left'],
					read_doc: ['left']
				},
				edges: [
					'M 400 60 L 400 150',
					'M 400 210 L 400 300',
					'M 300 180 C 250 180, 250 130, 200 130',
					'M 300 180 C 250 180, 250 230, 200 230',
					'M 500 180 C 550 180, 550 30, 600 30',
					'M 500 180 C 550 180, 550 130, 600 130',
					'M 500 180 C 550 180, 550 230, 600 230',
					'M 500 180 C 550 180, 550 330, 600 330'
				],
				kinds: ['flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 360
			},
			drawn: {
				fields: [
					['working_', 'x_4', { value: '' }],
					['get_entr', 'extra', { value: '\u00e9t\u00e9' }],
					['get_entr', 'x_7', { value: '' }],
					['budget', 'max_turns', { value: "{' sp \\t': '\\x00<b>x</b>'}" }],
					['budget', 'max_cost', { value: '' }],
					['budget', 'attempts', { value: '4000' }],
					['budget', 'extra', { value: '0.25' }],
					['document', 'head_chars', { value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}" }],
					['document', 'pdf_text_threshold', { value: '4000' }],
					['document', 'use_file_name', { value: "[1, 'a']" }],
					['document', 'use_path', { checked: false }],
					['agenttenders', 'model', { value: "[1, 'a']" }],
					['agenttenders', 'max_tokens', { value: '0' }],
					['agenttenders', 'reasoning_effort', { rows: [['', '']] }],
					[
						'agenttenders',
						'prompt',
						{ value: '\u0000\u00e9t\u00e9\n<b>x</b>\u00e9t\u00e9\u0000<b>x</b>' }
					],
					['agenttenders', 'extra', { value: "{'\ud83d\ude0096': '\u0422\u0435\u0441\u0442'}" }],
					['decision', 'suggest', { value: '1e+16' }],
					['decision', 'x_0', { value: "\u2028it's<b>x</b>" }],
					['decision', 'limit', { value: '' }],
					['second_o', 'model', { choose: false, other: '\u00e9t\u00e9', value: '\u00e9t\u00e9' }],
					['second_o', 'max_tokens', { value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}" }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'many', { value: "['a', '']" }],
					['second_o', 'x_0', { value: '' }],
					['second_o', 'limit', { choose: true, value: '' }],
					['read_doc', 'max_chars', { value: '1000' }],
					['read_doc', 'limit', { checked: false }]
				],
				title: 'Reader',
				name: '',
				description: "it's",
				line: 'Draft revision 19.',
				enabled: [
					['working_', true],
					['get_entr', true],
					['budget', true],
					['save', true],
					['document', true],
					['agenttenders', true],
					['decision', false],
					['second_o', true],
					['read_doc', true]
				]
			}
		}
	},
	{
		r: 4,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: { name: '', description: '' },
				nodes: [
					{ id: 'document', type: 'input.document', enabled: true, config: {} },
					{ id: 'agent', type: 'generate.agent', enabled: true, config: { max_tokens: { n: 3 } } },
					{
						id: 'read_doc\tword',
						type: 'tool.read_document',
						enabled: true,
						config: { max_chars: { tenders: 'Read it\nwell', "a'b": 'x' } }
					},
					{
						id: 'find_in_\u00e9t\u00e9',
						type: 'tool.find_in_document',
						enabled: true,
						config: { x_1: null }
					},
					{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { limit: '' } },
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { required: 'word98\u0422\u0435\u0441\u0442' }
					},
					{
						id: 'decision',
						type: 'policy.decisions',
						enabled: true,
						config: { auto: 0.30000000000000004, extra: { 'x\\y': '\ud83d\ude00\u0391\u03a3' } }
					},
					{ id: 'save', type: 'output.save', enabled: true, config: null }
				]
			},
			revision: 5,
			published: {
				id: 3,
				number: 3,
				kind: 'release',
				revision: 4,
				note: 'word',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: {
				id: 3,
				number: 7,
				kind: 'release',
				revision: 4,
				note: '',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: 'T1T2T3',
			updated_by: '',
			issues: []
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'reading.head_chars': 1,
				'reading.use_file_name': false,
				'reading.use_path': true,
				'kb_api.max_cost': 128000,
				'runtime.extract_model': null,
				'prompt.reader_agent_system': {},
				'reading.type_instructions': '',
				'reading.reasoning_effort': true,
				'kb_api.find_by_meaning': null,
				'kb_api.review_required': {},
				'kb_api.other': false,
				'reading.review_model': null,
				'other.thing': 0
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ target: 'kb_api.review_required', value: 2.5, prod: { '\ttenders': 'word' } },
				{ step: 'tool.second_opinion', on: false },
				{ target: 'runtime.extract_model', value: false, prod: 4 }
			]
		},
		step: 'find_ent',
		tab: 'other',
		want: {
			tab: 'step',
			selected: 'find_ent',
			revision: 5,
			errors: 0,
			warnings: 0,
			models: ['azure/gpt-5.4'],
			changes: [
				"Second opinion: Required before finishing: never, when a decision is unsure, when much was staged, or always: {'\\ttenders': 'word'} \u2192 2.5",
				'Second opinion: turned off',
				'The agent: Model: 4 \u2192 off'
			],
			groups: [
				['input', ['document']],
				['generate', ['agent']],
				[
					'tool',
					[
						'read_doc\tword',
						'find_in_\u00e9t\u00e9',
						'find_ent',
						'get_entr',
						'working_',
						'second_o'
					]
				],
				['policy', ['decision']],
				['output', ['save']]
			],
			steps: [
				{
					id: 'document',
					category: 'input',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'Characters of the document given at the start',
							'number',
							'reading.head_chars',
							false,
							1,
							'1 \u00b7 the default',
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'pdf_text_threshold',
							'pdf_text_threshold',
							'bool',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'use_file_name',
							'Read the file name',
							'bool',
							'reading.use_file_name',
							false,
							false,
							'off \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'use_path',
							'Read the folder path',
							'bool',
							'reading.use_path',
							false,
							true,
							'on \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_3',
							'x_3',
							'bool',
							'kb_api.max_cost',
							false,
							128000,
							'128000 \u00b7 the default',
							'',
							0,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 200000.'
						]
					]
				},
				{
					id: 'agent',
					category: 'generate',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'model',
							'runtime.extract_model',
							false,
							null,
							'none \u00b7 AI Management',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'max_tokens',
							'type_map',
							'',
							true,
							{ n: 3 },
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[['n', 3]],
							null
						],
						[
							'prompt',
							'Instructions',
							'prompt',
							'prompt.reader_agent_system',
							false,
							{},
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'x_8',
							'Model',
							'choice',
							'reading.type_instructions',
							false,
							'',
							' \u00b7 the default',
							'',
							null,
							null,
							true,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'read_doc\tword',
					category: 'tool',
					chip: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_chars',
							'Model',
							'model',
							'reading.type_instructions',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							' \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_1',
							'Model',
							'bool',
							'prompt.reader_agent_system',
							false,
							{},
							"none \u00b7 AI Management's Prompts",
							'',
							0.01,
							100.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.01 to 100.0.'
						]
					]
				},
				{
					id: 'find_in_\u00e9t\u00e9',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'x_1',
							'x_1',
							'text',
							'reading.reasoning_effort',
							true,
							null,
							'on \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Model',
							'number',
							'reading.type_instructions',
							false,
							'',
							' \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'by_meaning',
							'Search by meaning too, not only by words',
							'bool',
							'kb_api.find_by_meaning',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							"\u0391\u03a3\n\u2028 sp it's",
							'model',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'get_entr',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'\u0422\u0435\u0441\u0442',
							'bool',
							'prompt.reader_agent_system',
							true,
							'',
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'working_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'number',
							'kb_api.auto_confidence',
							false,
							null,
							'none \u00b7 the default',
							'',
							0,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 5.'
						],
						[
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							false,
							{ n: 3 },
							"the agent's limit",
							'',
							1000,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 200000.'
						],
						[
							'required',
							'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'choice',
							'kb_api.review_required',
							true,
							'word98\u0422\u0435\u0441\u0442',
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['never', 'unsure', 'many', 'always'],
							false,
							null,
							[],
							null
						],
						[
							'many',
							'many',
							'text',
							'kb_api.auto_confidence',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['high', "it's"],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'auto',
							'Saved without asking from this confidence on (0 to 1)',
							'number',
							'kb_api.auto_confidence',
							true,
							0.30000000000000004,
							'none \u00b7 the default',
							'',
							0.0,
							1.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 1.0.'
						],
						[
							'suggest',
							'suggest',
							'number',
							'reading.reasoning_effort',
							false,
							true,
							'on \u00b7 the default',
							'',
							1000,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 5.'
						],
						[
							'limit',
							'a & b\u0000\u2028\u0391\u03a3\u00e9t\u00e9',
							'bool',
							'kb_api.other',
							false,
							false,
							'off \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							'Model',
							'text',
							'reading.review_model',
							true,
							{ 'x\\y': '\ud83d\ude00\u0391\u03a3' },
							"the agent's model",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'save',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442\u2028tenders',
							'number',
							'other.thing',
							false,
							0,
							'0 \u00b7 the default',
							'',
							0,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 0 to 5.'
						]
					]
				}
			],
			canvas: {
				at: {
					document: [300, 0],
					agent: [300, 250],
					save: [300, 500],
					'read_doc\tword': [0, 0],
					'find_in_\u00e9t\u00e9': [0, 100],
					find_ent: [0, 200],
					get_entr: [0, 300],
					working_: [0, 400],
					second_o: [0, 500],
					decision: [600, 250]
				},
				handles: {
					document: ['top', 'bottom'],
					agent: ['top', 'bottom', 'left', 'right'],
					save: ['top', 'bottom'],
					'read_doc\tword': ['right'],
					'find_in_\u00e9t\u00e9': ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					working_: ['right'],
					second_o: ['right'],
					decision: ['left']
				},
				edges: [
					'M 400 60 L 400 250',
					'M 400 310 L 400 500',
					'M 300 280 C 250 280, 250 30, 200 30',
					'M 300 280 C 250 280, 250 130, 200 130',
					'M 300 280 C 250 280, 250 230, 200 230',
					'M 300 280 C 250 280, 250 330, 200 330',
					'M 300 280 C 250 280, 250 430, 200 430',
					'M 300 280 C 250 280, 250 530, 200 530',
					'M 500 280 C 550 280, 550 280, 600 280'
				],
				kinds: ['flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 560
			},
			drawn: {
				fields: [
					['document', 'head_chars', { value: '1' }],
					['document', 'pdf_text_threshold', { checked: false }],
					['document', 'use_file_name', { checked: false }],
					['document', 'use_path', { checked: true }],
					['document', 'x_3', { checked: true }],
					['agent', 'model', { choose: true, other: null, value: '' }],
					[
						'agent',
						'max_tokens',
						{
							rows: [
								['n', '3'],
								['', '']
							]
						}
					],
					['agent', 'prompt', { value: '' }],
					['agent', 'x_8', { choose: true, value: '' }],
					[
						'read_doc\tword',
						'max_chars',
						{
							choose: false,
							other: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}",
							value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}"
						}
					],
					['read_doc\tword', 'x_1', { checked: false }],
					['find_in_\u00e9t\u00e9', 'x_1', { value: '' }],
					['find_ent', 'limit', { value: '' }],
					['find_ent', 'by_meaning', { checked: false }],
					['find_ent', 'extra', { choose: true, other: null, value: '' }],
					['get_entr', 'limit', { checked: false }],
					['second_o', 'model', { value: '' }],
					['second_o', 'max_tokens', { value: "{'n': 3}" }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'many', { value: '' }],
					['decision', 'auto', { value: '0.30000000000000004' }],
					['decision', 'suggest', { value: 'True' }],
					['decision', 'limit', { checked: false }],
					['decision', 'extra', { value: "{'x\\\\y': '\ud83d\ude00\u0391\u03a3'}" }],
					['save', 'extra', { value: '0' }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 5, saved  1 2 3.',
				enabled: [
					['document', true],
					['agent', true],
					['read_doc\tword', true],
					['find_in_\u00e9t\u00e9', true],
					['find_ent', true],
					['get_entr', true],
					['working_', true],
					['second_o', true],
					['decision', true],
					['save', true]
				]
			}
		}
	},
	{
		r: 3,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: {
					name: '\ud83d\ude00\t\u0422\u0435\u0441\u0442say "hi"',
					description: '\u0391\u03a359\u2028'
				},
				nodes: [
					{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { max_chars: -7 } },
					{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: {} },
					{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { extra: 3 } },
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: { limit: [1, 'a'] } },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { extra: { '\t': '' } }
					},
					{
						id: 'decision',
						type: 'policy.decisions',
						enabled: false,
						config: { extra: { "\u0391\u03a3it's": '\t\u00e9t\u00e9\nx\\y' } }
					},
					{
						id: 'budget',
						type: 'policy.budget',
						enabled: true,
						config: { max_turns: true, attempts: '\u0422\u0435\u0441\u0442', x_6: '\u00e9t\u00e9' }
					},
					{ id: 'save', type: 'output.save', enabled: true, config: { x_2: '\u00e9t\u00e9' } }
				]
			},
			revision: 20,
			published: null,
			dev: {
				id: 3,
				number: 2,
				kind: 'release',
				revision: 4,
				note: '',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: '',
			updated_by: 'say "hi"',
			issues: []
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'prompt.missing': {},
				'reading.type_instructions': true,
				'kb_api.review_many': 1,
				'reading.reasoning_effort': false,
				'kb_api.max_turns': 3,
				'kb_api.auto_confidence': [1, 'a']
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ target: 'reading.review_model', value: { n: 3 }, prod: {} },
				{ target: 'reading.reasoning_effort', value: '\nword', prod: { n: 3 } },
				{ target: 'reading.reasoning_effort', text: true }
			]
		},
		step: 'find_in_',
		tab: '',
		want: {
			tab: 'step',
			selected: 'find_in_',
			revision: 20,
			errors: 0,
			warnings: 0,
			models: ["it's", 'azure/gpt-5.4'],
			changes: [
				"Second opinion: \u0422\u0435\u0441\u0442 sp \u0391\u03a3x\\y<b>x</b>: none \u2192 {'n': 3}",
				"Decisions: it's\ud83d\ude00tenders: {'n': 3} \u2192 \nword",
				"Decisions: it's\ud83d\ude00tenders: changed"
			],
			groups: [
				['tool', ['read_doc', 'find_in_', 'find_ent', 'get_entr', 'working_', 'second_o']],
				['policy', ['decision', 'budget']],
				['output', ['save']]
			],
			steps: [
				{
					id: 'read_doc',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_chars',
							'Characters one call reads, at most',
							'number',
							'kb_api.read_max_chars',
							true,
							-7,
							'none \u00b7 the default',
							'',
							1000,
							100000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 100000.'
						],
						[
							'limit',
							'limit',
							'bool',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'find_in_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'by_meaning',
							'Search by meaning too, not only by words',
							'bool',
							'kb_api.find_by_meaning',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'get_entr',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'extra',
							'number',
							'',
							true,
							3,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'working_',
					category: 'tool',
					chip: "[1, 'a']",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'limit',
							'model',
							'prompt.missing',
							true,
							[1, 'a'],
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_4',
							'say "hi"a & b',
							'text',
							'prompt.reader_agent_system',
							false,
							null,
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'prompt',
							'prompt',
							'prompt',
							'reading.type_instructions',
							false,
							true,
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'required',
							'word\na & b\u0422\u0435\u0441\u0442\u2028tenders',
							'bool',
							'prompt.reader_agent_system',
							false,
							null,
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'many',
							'What counts as much: entries and links staged',
							'number',
							'kb_api.review_many',
							false,
							1,
							'1 \u00b7 the default',
							'',
							1,
							500,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 500.'
						],
						[
							'extra',
							'\u0422\u0435\u0441\u0442 sp \u0391\u03a3x\\y<b>x</b>',
							'number',
							'reading.review_model',
							true,
							{ '\t': '' },
							"the agent's model",
							'',
							null,
							null,
							true,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'auto',
							"it's\ud83d\ude00tenders",
							'text',
							'reading.reasoning_effort',
							false,
							false,
							'off \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							'Model',
							'choice',
							'',
							true,
							{ "\u0391\u03a3it's": '\t\u00e9t\u00e9\nx\\y' },
							'none \u00b7 the default',
							'',
							1,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 200000.'
						]
					]
				},
				{
					id: 'budget',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_turns',
							'Turns of the model, at most',
							'number',
							'kb_api.max_turns',
							true,
							true,
							'3 \u00b7 the default',
							'',
							3,
							200,
							false,
							[],
							false,
							null,
							[],
							'From 3 to 200.'
						],
						[
							'max_cost',
							'max_cost',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							["it's", 'medium', 'none'],
							false,
							null,
							[],
							null
						],
						[
							'attempts',
							'Tries of a turn that fails',
							'number',
							'kb_api.attempts',
							true,
							'\u0422\u0435\u0441\u0442',
							'none \u00b7 the default',
							'',
							1,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 5.'
						],
						[
							'x_2',
							'\u0391\u03a3\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
							'number',
							'kb_api.auto_confidence',
							false,
							[1, 'a'],
							"[1, 'a'] \u00b7 the default",
							'',
							1000,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 5.'
						],
						[
							'x_6',
							'x_6',
							'choice',
							'',
							true,
							'\u00e9t\u00e9',
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'save',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'x_2',
							'x_2',
							'text',
							'',
							true,
							'\u00e9t\u00e9',
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				}
			],
			canvas: {
				at: {
					save: [300, 0],
					read_doc: [0, 0],
					find_in_: [0, 100],
					find_ent: [0, 200],
					get_entr: [0, 300],
					working_: [0, 400],
					budget: [0, 500],
					second_o: [600, 200],
					decision: [600, 300]
				},
				handles: {
					save: ['top', 'bottom'],
					read_doc: ['right'],
					find_in_: ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					working_: ['right'],
					budget: ['right'],
					second_o: ['left'],
					decision: ['left']
				},
				edges: [],
				kinds: [],
				width: 800,
				height: 560
			},
			drawn: {
				fields: [
					['read_doc', 'max_chars', { value: '-7' }],
					['read_doc', 'limit', { checked: false }],
					['find_ent', 'by_meaning', { checked: false }],
					['get_entr', 'extra', { value: '3' }],
					['working_', 'limit', { choose: false, other: "[1, 'a']", value: "[1, 'a']" }],
					['working_', 'x_4', { value: '' }],
					['second_o', 'model', { value: '' }],
					['second_o', 'prompt', { value: 'True' }],
					['second_o', 'required', { checked: false }],
					['second_o', 'many', { value: '1' }],
					['second_o', 'extra', { value: "{'\\t': ''}" }],
					['decision', 'auto', { value: 'False' }],
					['decision', 'extra', { choose: true, value: '' }],
					['budget', 'max_turns', { value: 'True' }],
					['budget', 'max_cost', { value: '' }],
					['budget', 'attempts', { value: '\u0422\u0435\u0441\u0442' }],
					['budget', 'x_2', { value: "[1, 'a']" }],
					['budget', 'x_6', { choose: true, value: '' }],
					['save', 'x_2', { value: '\u00e9t\u00e9' }]
				],
				title: '\ud83d\ude00\t\u0422\u0435\u0441\u0442say "hi"',
				name: '\ud83d\ude00\t\u0422\u0435\u0441\u0442say "hi"',
				description: '\u0391\u03a359\u2028',
				line: 'Draft revision 20.',
				enabled: [
					['read_doc', true],
					['find_in_', true],
					['find_ent', true],
					['get_entr', true],
					['working_', true],
					['second_o', true],
					['decision', false],
					['budget', true],
					['save', true]
				]
			}
		}
	},
	{
		r: 3,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: null,
				nodes: [
					{
						id: 'read_doc sp ',
						type: 'tool.read_document',
						enabled: false,
						config: { limit: 'tenders\ud83d\ude00x\\y' }
					},
					{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: {} },
					{ id: 'find_ent', type: 'tool.find_entries', enabled: false, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { extra: 3 } },
					{ id: 'working_', type: 'tool.working_set', enabled: false, config: {} },
					{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: null },
					{
						id: 'decision<b>x</b>',
						type: 'policy.decisions',
						enabled: false,
						config: { auto: 2.5 }
					},
					{
						id: 'budget',
						type: 'policy.budget',
						enabled: true,
						config: { max_turns: 128000, x_2: -7 }
					},
					{ id: 'save', type: 'output.save', enabled: true, config: {} }
				]
			},
			revision: 10,
			published: null,
			dev: {
				id: 3,
				number: 12,
				kind: 'release',
				revision: 4,
				note: 'a & b',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: '',
			updated_by: '<b>x</b>',
			issues: [
				{
					code: 'x',
					message: 'tenderswordword',
					node_id: 'read_doc sp ',
					field: null,
					severity: 'error'
				},
				{
					code: 'x',
					message: '\u0422\u0435\u0441\u0442\n<b>x</b>\ud83d\ude00',
					node_id: 'decision<b>x</b>',
					field: null,
					severity: 'error'
				},
				{
					code: 'x',
					message: '\u0000say "hi"\u0422\u0435\u0441\u0442a & b',
					node_id: 'get_entr',
					field: 'extra',
					severity: null
				},
				{
					code: 'x',
					message: 'x\\y\n\n sp x\\y\u0422\u0435\u0441\u0442',
					node_id: 'get_entr',
					field: 'extra',
					severity: 'error'
				},
				{
					code: 'x',
					message: '\ud83d\ude00\u0422\u0435\u0441\u0442wordx\\y',
					node_id: 'decision<b>x</b>',
					field: 'nope',
					severity: 'error'
				}
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'kb_api.read_max_chars': -7,
				'reading.type_instructions': { n: 3 },
				'kb_api.review_many': { '\u0000x\\y': 'a & b' },
				'reading.review_model': 0.30000000000000004,
				'reading.reasoning_effort': { n: 3 },
				'kb_api.attempts': { tenders: 'Read it\nwell', "a'b": 'x' },
				'kb_api.auto_confidence': [1, 'a']
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ meta: 'name', value: '<b>x</b>', prod: null },
				{ target: 'kb_api.read_max_chars', text: true }
			]
		},
		step: 'get_entr',
		tab: 'other',
		want: {
			tab: 'step',
			selected: 'get_entr',
			revision: 10,
			errors: 4,
			warnings: 1,
			models: ["it's", 'azure/gpt-5.4'],
			changes: [
				"The agent's name: changed",
				'Reading on: Characters one call reads, at most: changed'
			],
			groups: [
				['tool', ['read_doc sp ', 'find_in_', 'find_ent', 'get_entr', 'working_', 'second_o']],
				['policy', ['decision<b>x</b>', 'budget']],
				['output', ['save']]
			],
			steps: [
				{
					id: 'read_doc sp ',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: ['tenderswordword'],
					fields: [
						[
							'max_chars',
							'Characters one call reads, at most',
							'number',
							'kb_api.read_max_chars',
							false,
							-7,
							'-7 \u00b7 the default',
							'',
							1000,
							100000,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 100000.'
						],
						[
							'limit',
							'limit',
							'bool',
							'',
							true,
							'tenders\ud83d\ude00x\\y',
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'find_in_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'find_ent',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'by_meaning',
							'Search by meaning too, not only by words',
							'bool',
							'kb_api.find_by_meaning',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'get_entr',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 1,
					issues: [],
					fields: [
						[
							'extra',
							'extra',
							'number',
							'',
							true,
							3,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							'\u0000say "hi"\u0422\u0435\u0441\u0442a & b',
							[],
							null
						]
					]
				},
				{
					id: 'working_',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'limit',
							'model',
							'prompt.missing',
							false,
							null,
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'x_4',
							'say "hi"a & b',
							'text',
							'prompt.reader_agent_system',
							false,
							null,
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'prompt',
							'prompt',
							'prompt',
							'reading.type_instructions',
							false,
							{ n: 3 },
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'required',
							'word\na & b\u0422\u0435\u0441\u0442\u2028tenders',
							'bool',
							'prompt.reader_agent_system',
							false,
							null,
							"none \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'many',
							'What counts as much: entries and links staged',
							'number',
							'kb_api.review_many',
							false,
							{ '\u0000x\\y': 'a & b' },
							"{'\\x00x\\\\y': 'a & b'} \u00b7 the default",
							'',
							1,
							500,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 500.'
						],
						[
							'extra',
							'\u0422\u0435\u0441\u0442 sp \u0391\u03a3x\\y<b>x</b>',
							'number',
							'reading.review_model',
							false,
							0.30000000000000004,
							'0.30000000000000004 \u00b7 the default',
							'',
							null,
							null,
							true,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'decision<b>x</b>',
					category: 'policy',
					chip: null,
					errors: 2,
					warnings: 0,
					issues: ['\u0422\u0435\u0441\u0442\n<b>x</b>\ud83d\ude00'],
					fields: [
						[
							'auto',
							"it's\ud83d\ude00tenders",
							'text',
							'reading.reasoning_effort',
							true,
							2.5,
							"{'n': 3} \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'extra',
							'Model',
							'choice',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							1,
							200000,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 200000.'
						]
					]
				},
				{
					id: 'budget',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_turns',
							'Turns of the model, at most',
							'number',
							'kb_api.max_turns',
							true,
							128000,
							'none \u00b7 the default',
							'',
							3,
							200,
							false,
							[],
							false,
							null,
							[],
							'From 3 to 200.'
						],
						[
							'max_cost',
							'max_cost',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							["it's", 'medium', 'none'],
							false,
							null,
							[],
							null
						],
						[
							'attempts',
							'Tries of a turn that fails',
							'number',
							'kb_api.attempts',
							false,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 the default",
							'',
							1,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 5.'
						],
						[
							'x_2',
							'\u0391\u03a3\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442',
							'number',
							'kb_api.auto_confidence',
							true,
							-7,
							"[1, 'a'] \u00b7 the default",
							'',
							1000,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 1000 to 5.'
						],
						[
							'x_6',
							'x_6',
							'choice',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'save',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'x_2',
							'x_2',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				}
			],
			canvas: {
				at: {
					save: [300, 0],
					'read_doc sp ': [0, 0],
					find_in_: [0, 100],
					find_ent: [0, 200],
					get_entr: [0, 300],
					working_: [0, 400],
					budget: [0, 500],
					second_o: [600, 200],
					'decision<b>x</b>': [600, 300]
				},
				handles: {
					save: ['top', 'bottom'],
					'read_doc sp ': ['right'],
					find_in_: ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					working_: ['right'],
					budget: ['right'],
					second_o: ['left'],
					'decision<b>x</b>': ['left']
				},
				edges: [],
				kinds: [],
				width: 800,
				height: 560
			},
			drawn: {
				fields: [
					['read_doc sp ', 'max_chars', { value: '-7' }],
					['read_doc sp ', 'limit', { checked: true }],
					['find_ent', 'by_meaning', { checked: false }],
					['get_entr', 'extra', { value: '3' }],
					['working_', 'limit', { choose: true, other: null, value: '' }],
					['working_', 'x_4', { value: '' }],
					['second_o', 'model', { value: '' }],
					['second_o', 'prompt', { value: "{'n': 3}" }],
					['second_o', 'required', { checked: false }],
					['second_o', 'many', { value: "{'\\x00x\\\\y': 'a & b'}" }],
					['second_o', 'extra', { value: '0.30000000000000004' }],
					['decision<b>x</b>', 'auto', { value: '2.5' }],
					['decision<b>x</b>', 'extra', { choose: true, value: '' }],
					['budget', 'max_turns', { value: '128000' }],
					['budget', 'max_cost', { value: '' }],
					['budget', 'attempts', { value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}" }],
					['budget', 'x_2', { value: '-7' }],
					['budget', 'x_6', { choose: true, value: '' }],
					['save', 'x_2', { value: '' }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 10.',
				enabled: [
					['read_doc sp ', false],
					['find_in_', true],
					['find_ent', false],
					['get_entr', true],
					['working_', false],
					['second_o', true],
					['decision<b>x</b>', false],
					['budget', true],
					['save', true]
				]
			}
		}
	},
	{
		r: 8,
		reader: {
			id: 'reader',
			template: 'reader',
			revision: 3,
			published: null,
			dev: null,
			updated_at: 'T',
			updated_by: null,
			issues: [
				{ code: 'i', message: 'Informed', node_id: 'agent', field: null, severity: 'info' },
				{ code: 'e', message: 'Of no field', node_id: 'agent', field: '', severity: 'error' }
			],
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: { name: true, description: 'x' },
				nodes: [
					{ id: 'input', type: 'input.document', enabled: true, config: {} },
					{ id: 'mystery', type: 'unknown.step', enabled: true, config: {} },
					{
						id: 'agent',
						type: 'generate.agent',
						enabled: true,
						config: {
							model: 100.0,
							types: { '\ud83d\ude00': 'a', '\uff5a': 'b', a: 'c' },
							count: 1,
							pick: 5
						}
					},
					{ id: 'find', type: 'tool.find_entries', enabled: null, config: {} }
				]
			}
		},
		base: {
			source: 'base',
			version: null,
			values: { 'kb_api.ratio': 1.0, 'reading.nullfirst': 4 }
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ meta: '', value: 'x', prod: null },
				{ step: 'tool.find_entries', on: [] },
				{ target: 'reading.count', text: false, value: 2, prod: 1 },
				{ target: 'constructor', value: 'a', prod: 'b' },
				{ step: 'hasOwnProperty', on: true },
				{ target: '', value: 'c', prod: 'd' },
				{ target: 'kb_api.ratio', value: 0.5, prod: 1.0 }
			]
		},
		step: 'agent',
		tab: 'step',
		want: {
			tab: 'step',
			selected: 'agent',
			revision: 3,
			errors: 1,
			warnings: 1,
			models: ['', '5', 'azure/gpt-5.4'],
			changes: [
				"The agent's : changed",
				'Finding: turned off',
				'The agent: Count: 1 \u2192 2',
				'constructor: b \u2192 a',
				'hasOwnProperty: turned on',
				': d \u2192 c',
				'Document: Ratio: 1.0 \u2192 0.5'
			],
			groups: [
				['input', ['input']],
				['generate', ['agent']],
				['tool', ['find']]
			],
			steps: [
				{
					id: 'input',
					category: 'input',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'nullfirst',
							'Null first',
							'number',
							'reading.nullfirst',
							false,
							4,
							'4 \u00b7 the default',
							'',
							1,
							9,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 9.'
						],
						[
							'both',
							'Both',
							'text',
							'reading.both',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'typeless',
							'Typeless',
							'text',
							'None',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'minonly',
							'Min only',
							'number',
							'reading.minonly',
							false,
							null,
							'none \u00b7 the default',
							'',
							3,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'listwidget',
							'List widget',
							'text',
							'reading.lw',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'nulltitle',
							'nulltitle',
							'bool',
							'reading.nt',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'emptytarget',
							'Empty target',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'ratio',
							'Ratio',
							'number',
							'kb_api.ratio',
							false,
							1.0,
							'1.0 \u00b7 the default',
							'',
							0.0,
							1.0,
							true,
							[],
							false,
							null,
							[],
							'From 0.0 to 1.0.'
						]
					]
				},
				{
					id: 'agent',
					category: 'generate',
					chip: '100.0',
					errors: 1,
					warnings: 1,
					issues: ['Informed', 'Of no field'],
					fields: [
						[
							'model',
							'Model',
							'model',
							'runtime.extract_model',
							true,
							100.0,
							'none \u00b7 AI Management',
							'',
							null,
							null,
							true,
							[],
							false,
							null,
							[],
							null
						],
						[
							'prompt',
							'Prompt',
							'prompt',
							'kb_api.other',
							false,
							null,
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[],
							null
						],
						[
							'types',
							'Types',
							'type_map',
							'reading.type_instructions',
							true,
							{ '\ud83d\ude00': 'a', '\uff5a': 'b', a: 'c' },
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[
								['a', 'c'],
								['\uff5a', 'b'],
								['\ud83d\ude00', 'a']
							],
							null
						],
						[
							'effort',
							'effort',
							'choice',
							'reading.reasoning_effort',
							false,
							null,
							"the model's own",
							'',
							null,
							null,
							false,
							['low', 'high'],
							false,
							null,
							[],
							null
						],
						[
							'count',
							'Count',
							'choice',
							'reading.count',
							true,
							1,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['1', '2'],
							false,
							null,
							[],
							null
						],
						[
							'pick',
							'Pick',
							'model',
							'reading.pick',
							true,
							5,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{ id: 'find', category: 'tool', chip: null, errors: 0, warnings: 0, issues: [], fields: [] }
			],
			canvas: {
				at: { input: [300, 0], agent: [300, 100], find: [0, 100] },
				handles: { input: ['top', 'bottom'], agent: ['top', 'bottom', 'left'], find: ['right'] },
				edges: ['M 400 60 L 400 100', 'M 300 130 C 250 130, 250 130, 200 130'],
				kinds: ['flow', 'uses'],
				width: 500,
				height: 160
			},
			drawn: {
				fields: [
					['input', 'nullfirst', { value: '4' }],
					['input', 'both', { value: '' }],
					['input', 'typeless', { value: '' }],
					['input', 'minonly', { value: '' }],
					['input', 'listwidget', { value: '' }],
					['input', 'nulltitle', { checked: false }],
					['input', 'emptytarget', { value: '' }],
					['input', 'ratio', { value: '1.0' }],
					['agent', 'model', { choose: false, other: '100.0', value: '100.0' }],
					['agent', 'prompt', { value: '' }],
					[
						'agent',
						'types',
						{
							rows: [
								['a', 'c'],
								['\uff5a', 'b'],
								['\ud83d\ude00', 'a'],
								['', '']
							]
						}
					],
					['agent', 'effort', { choose: true, value: '' }],
					['agent', 'count', { choose: true, value: '' }],
					['agent', 'pick', { choose: false, other: '5', value: '5' }]
				],
				title: 'True',
				name: 'True',
				description: 'x',
				line: 'Draft revision 3, saved  .',
				enabled: [
					['input', true],
					['agent', true],
					['find', false]
				]
			}
		}
	},
	{
		r: 9,
		reader: {
			id: 'reader',
			template: 'reader',
			revision: 1,
			published: null,
			dev: null,
			updated_at: null,
			updated_by: 'x',
			issues: 0,
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: {},
				nodes: [
					{ id: 'gen', type: 'policy.gen', enabled: true, config: { model: 'gen/model' } },
					{ id: 'agent', type: 'generate.agent', enabled: true, config: { model: 'agent/model' } },
					{ id: 'review', type: 'tool.second_opinion', enabled: true, config: {} },
					{ id: 'other', type: 'tool.other', enabled: false, config: { model: null } }
				]
			}
		},
		base: { source: 'base', version: null, values: {} },
		draft: null,
		step: 'review',
		tab: 'steps',
		want: {
			tab: 'step',
			selected: 'review',
			revision: 1,
			errors: 0,
			warnings: 0,
			models: ['agent/model'],
			changes: null,
			groups: [
				['generate', ['gen', 'agent']],
				['tool', ['review', 'other']]
			],
			steps: [
				{
					id: 'gen',
					category: 'generate',
					chip: 'gen/model',
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'model',
							'model',
							'runtime.gen_model',
							true,
							'gen/model',
							'none \u00b7 AI Management',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'agent',
					category: 'generate',
					chip: 'agent/model',
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'model',
							'model',
							'runtime.extract_model',
							true,
							'agent/model',
							'none \u00b7 AI Management',
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'review',
					category: 'tool',
					chip: 'agent/model',
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'model',
							'reading.review_model',
							false,
							'agent/model',
							"the agent's model",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						],
						[
							'max_tokens',
							'Limit',
							'number',
							'reading.review_max_tokens',
							false,
							null,
							"the agent's limit",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'other',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'model',
							'reading.review_model',
							true,
							null,
							"the agent's model",
							'',
							null,
							null,
							false,
							[],
							false,
							null,
							[],
							null
						]
					]
				}
			],
			canvas: {
				at: { gen: [300, 0], agent: [300, 100], review: [0, 50], other: [0, 150] },
				handles: {
					gen: ['top', 'bottom', 'left'],
					agent: ['top', 'bottom'],
					review: ['right'],
					other: ['right']
				},
				edges: [
					'M 400 60 L 400 100',
					'M 300 30 C 250 30, 250 80, 200 80',
					'M 300 30 C 250 30, 250 180, 200 180'
				],
				kinds: ['flow', 'uses', 'uses'],
				width: 500,
				height: 210
			},
			drawn: {
				fields: [
					['gen', 'model', { choose: false, other: 'gen/model', value: 'gen/model' }],
					['agent', 'model', { choose: false, other: null, value: 'agent/model' }],
					['review', 'model', { choose: false, other: null, value: 'agent/model' }],
					['review', 'max_tokens', { value: '' }],
					['other', 'model', { choose: true, other: null, value: '' }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 1.',
				enabled: [
					['gen', true],
					['agent', true],
					['review', true],
					['other', false]
				]
			}
		}
	}
] as unknown as Page[];
const FORMS = [
	{
		p: 0,
		r: 6,
		pairs: [
			['find_in_.present', '1'],
			['find_in_.enabled', 'on'],
			['find_in_.k_limit', 'a & b'],
			['find_in_.t_limit', '<b>x</b>'],
			['find_in_.v_limit', ' '],
			['find_in_.v_limit', '1e400'],
			['get_entr.o_extra', ''],
			['get_entr.v_extra', '1.0'],
			['find_ent.present', '1'],
			['find_ent.o_limit', 'on'],
			['find_ent.v_limit', '+7'],
			['find_ent.v_by_meaning', '-inf'],
			['find_ent.v_x_1', '\u0661\u0662'],
			['working_.present', '1'],
			['working_.v_limit', '\u0661.\u0665'],
			['budget\u2028word.present', '1'],
			['budget\u2028word.enabled', ''],
			['budget\u2028word.o_max_cost', 'on'],
			['decision.present', '1'],
			['decision.enabled', ''],
			['decision.o_auto', 'on'],
			['decision.v_auto', '0,8'],
			['decision.o_limit', 'on'],
			['decision.v_limit', ' \r\n x \r'],
			['second_o.present', '1'],
			['second_o.o_model', 'on'],
			['second_o.v_model', '1e400'],
			['second_o.o_max_tokens', ''],
			['second_o.v_max_tokens', '-0'],
			['second_o.o_required', 'on'],
			['second_o.v_required', '\u0661\u0662'],
			['second_o.o_many', 'on'],
			['second_o.v_many', ' 4000 '],
			['read_doc.present', '1'],
			['agent.present', '1'],
			['agent.o_model', 'on'],
			['agent.o_max_tokens', 'on'],
			['agent.v_max_tokens', '1.5'],
			['agent.o_reasoning_effort', 'on'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', '-0'],
			['agent.v_prompt', '1e400'],
			['agent.v_type_instructions', '-inf'],
			['meta.name', ''],
			['meta.description', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {},
			nodes: [
				{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: {} },
				null,
				{ id: 'find_ent', type: 'tool.find_entries', enabled: false, config: { limit: 7 } },
				null,
				{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
				null,
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { auto: '0,8', limit: 'x' }
				},
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: false,
					config: { model: true, max_tokens: 0, required: '\u0661\u0662', many: 4000 }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: false, config: {} },
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: false,
					config: { max_tokens: '1.5', prompt: '1e400' }
				}
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 1,
		r: 0,
		pairs: [
			['document.enabled', 'on'],
			['document.k_head_chars', ' tenders '],
			['document.t_head_chars', '\r\n'],
			['document.v_head_chars', 'a\rb\r'],
			['document.o_pdf_text_threshold', ''],
			['document.v_pdf_text_threshold', 'on'],
			['document.o_use_file_name', 'on'],
			['document.v_use_file_name', '1e3'],
			['document.v_use_file_name', ' 4000 '],
			['document.o_use_path', 'on'],
			['document.k_use_path', 'tenders'],
			['document.t_use_path', '\r\n'],
			['document.v_use_path', ' x\r\ny '],
			['agent.present', '1'],
			['agent.o_model', 'on'],
			['agent.v_model', 'on'],
			['agent.v_model', '-0'],
			['agent.o_max_tokens', 'on'],
			['agent.o_reasoning_effort', ''],
			['agent.v_reasoning_effort', 'tenders\ud83d\ude00\u00e9t\u00e9'],
			['agent.o_prompt', 'on'],
			['agent.v_type_instructions', ' '],
			['agent.v_extra', ''],
			['agent.v_extra', '.5'],
			['read_doc sp .present', '1'],
			['read_doc sp .enabled', ''],
			['read_doc sp .v_max_chars', '9007199254740993'],
			['read_doc sp .o_extra', ''],
			['read_doc sp .v_extra', '\u0661.\u0665'],
			['read_doc sp .o_x_7', 'on'],
			['read_doc sp .v_x_7', '+7'],
			['find_in_.present', '1'],
			['find_in_.enabled', ''],
			['find_ent.present', '1'],
			['find_ent.enabled', ''],
			['find_ent.o_limit', ''],
			['find_ent.v_limit', '9007199254740993'],
			['find_ent.v_limit', '\u0661\u0662'],
			['find_ent.o_by_meaning', 'on'],
			['find_ent.v_by_meaning', 'on'],
			['find_ent.v_by_meaning', '0.8'],
			['get_entr.present', '1'],
			['get_entr.enabled', ''],
			['get_entr.o_extra', 'on'],
			['get_entr.v_extra', '0,8'],
			['get_entr.v_extra', ' 4000 '],
			['second_o.present', '1'],
			['second_o.enabled', ''],
			['second_o.k_model', ''],
			['second_o.t_model', 'well'],
			['second_o.v_model', '9007199254740993'],
			['second_o.o_max_tokens', ''],
			['second_o.v_max_tokens', '4000'],
			['second_o.o_required', 'on'],
			['second_o.v_required', '-0'],
			['second_o.o_many', 'on'],
			['second_o.v_many', ''],
			['second_o.o_x_9', 'on'],
			['second_o.v_x_9', '\u0661\u0662'],
			['second_o.v_x_9', '\u0661\u0662'],
			['second_o.o_extra', ''],
			['second_o.v_extra', '1e400'],
			['second_o.v_extra', ' \r\n x \r'],
			['decision.present', '1'],
			['decision.enabled', ''],
			['decision.o_auto', 'on'],
			['decision.v_auto', 'on'],
			['decision.v_auto', '9007199254740993'],
			['decision.o_suggest', 'on'],
			['decision.v_limit', '1e400'],
			['decision.v_limit', '0.8'],
			['savex\\y.present', '1'],
			['savex\\y.enabled', 'on'],
			['savex\\y.k_limit', 'tenders'],
			['savex\\y.t_limit', ''],
			['savex\\y.k_limit', ' tenders '],
			['savex\\y.t_limit', ' x\r\ny '],
			['savex\\y.k_limit', ' tenders '],
			['savex\\y.t_limit', ''],
			['savex\\y.v_limit', '.5'],
			['meta.present', '1'],
			['meta.name', '  Reader  ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				null,
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { model: '-0', reasoning_effort: 'tenders\ud83d\ude00\u00e9t\u00e9' }
				},
				{
					id: 'read_doc sp ',
					type: 'tool.read_document',
					enabled: true,
					config: { extra: true, x_7: '+7' }
				},
				null,
				{
					id: 'find_ent',
					type: 'tool.find_entries',
					enabled: true,
					config: { limit: '\u0661\u0662', by_meaning: true }
				},
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { extra: 4000 } },
				null,
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { max_tokens: '4000', required: -0.0, x_9: '\u0661\u0662', extra: 'x' }
				},
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { auto: 9007199254740992.0 }
				},
				null,
				null,
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 2,
		r: 3,
		pairs: [
			['find_in_.present', '1'],
			['get_entr.enabled', ''],
			['get_entr.o_extra', ''],
			['get_entr.v_extra', '1e3'],
			['get_entr.v_extra', '\u20071\u2007'],
			['working_.present', '1'],
			['working_.o_x_4', 'on'],
			['second_o.present', '1'],
			['second_o.enabled', ''],
			['second_o.v_model', '+7'],
			['second_o.o_prompt', 'on'],
			['second_o.k_prompt', ''],
			['second_o.t_prompt', '\r\n'],
			['second_o.k_prompt', ' tenders '],
			['second_o.t_prompt', ' x\r\ny '],
			['second_o.v_prompt', '1_000'],
			['second_o.o_required', ''],
			['second_o.k_required', ''],
			['second_o.t_required', ''],
			['second_o.v_required', ' '],
			['second_o.v_many', '\u0661\u0662'],
			['second_o.o_extra', 'on'],
			['second_o.v_extra', '9007199254740993'],
			['save\t.o_x_2', 'on'],
			['save\t.v_x_2', '\u0661\u0662'],
			['meta.name', '  Reader  '],
			['meta.description', " sp  sp 69<b>x</b>it'stenders"]
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: null,
			nodes: [
				null,
				{ id: 'find_in_', type: 'tool.find_in_document', enabled: false, config: {} },
				null,
				null,
				{ id: 'working_', type: 'tool.working_set', enabled: false, config: {} },
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { prompt: true, required: true, extra: 9007199254740992.0 }
				},
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 3,
		r: 4,
		pairs: [
			['documentword.present', '1'],
			['documentword.enabled', ''],
			['documentword.v_head_chars', 'abc'],
			['documentword.v_head_chars', '9007199254740993'],
			['documentword.k_pdf_text_threshold', '\u001ctenders'],
			['documentword.v_pdf_text_threshold', '1.0'],
			['documentword.o_use_file_name', 'on'],
			['documentword.v_use_file_name', '1.0'],
			['documentword.o_use_path', ''],
			['documentword.v_use_path', '-inf'],
			['documentword.o_x_3', ''],
			['documentword.v_x_3', '\u20071\u2007'],
			['documentword.v_x_3', '+7'],
			['read_doc.enabled', ''],
			['read_doc.o_max_chars', 'on'],
			['read_doc.k_max_chars', '\u001ctenders'],
			['read_doc.t_max_chars', ''],
			['read_doc.v_max_chars', '1.0'],
			['read_doc.v_max_chars', '1e3'],
			['read_doc.v_x_1', '1_000'],
			['find_ent.present', '1'],
			['find_ent.o_limit', 'on'],
			['find_ent.o_by_meaning', 'on'],
			['find_ent.v_by_meaning', '0.8'],
			['find_ent.v_by_meaning', 'nan'],
			['get_entr.present', '1'],
			['get_entr.v_limit', '.5'],
			['second_o.v_max_tokens', '-0'],
			['second_o.v_max_tokens', 'on'],
			['second_o.o_required', 'on'],
			['second_o.v_required', 'nan'],
			['second_o.v_many', '1e3'],
			['meta.present', '1'],
			['meta.description', '\t<b>x</b>x\\y\t\u0391\u03a3a & b']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '<b>x</b>x\\y\t\u0391\u03a3a & b' },
			nodes: [
				{
					id: 'documentword',
					type: 'input.document',
					enabled: true,
					config: { use_file_name: true, use_path: true, x_3: 7 }
				},
				null,
				null,
				{ id: 'find_ent', type: 'tool.find_entries', enabled: false, config: { by_meaning: true } },
				null,
				null,
				null,
				null,
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 4,
		r: 0,
		pairs: [
			['agent\u2028.present', '1'],
			['agent\u2028.enabled', 'on'],
			['agent\u2028.v_model', ''],
			['agent\u2028.o_max_tokens', ''],
			['agent\u2028.v_max_tokens', '1e400'],
			['agent\u2028.v_max_tokens', '0,8'],
			['agent\u2028.o_reasoning_effort', 'on'],
			['agent\u2028.v_prompt', '\u20071\u2007'],
			['agent\u2028.o_type_instructions', 'on'],
			['agent\u2028.k_type_instructions', "a'b"],
			['agent\u2028.t_type_instructions', '\r\n'],
			['agent\u2028.v_type_instructions', '\u0661\u0662'],
			['agent\u2028.v_type_instructions', ' x\r\ny '],
			['agent\u2028.o_extra', ''],
			['agent\u2028.v_extra', ' \r\n x \r'],
			['working_tenders.present', '1'],
			['find_ent.present', '1'],
			['find_ent.o_limit', ''],
			['find_ent.v_limit', '.5'],
			['find_ent.v_limit', 'abc'],
			['find_ent.v_by_meaning', '0.8'],
			['decision.present', '1'],
			['decision.o_auto', ''],
			['decision.v_auto', '9007199254740993'],
			['decision.v_auto', '\u0391\u03a3a & b\u2028'],
			['decision.o_suggest', 'on'],
			['decision.v_suggest', '-inf'],
			['decision.o_limit', 'on'],
			['decision.k_limit', '6\u0000'],
			['decision.t_limit', 'x\\ytenders'],
			['get_entr.enabled', ''],
			['get_entr.o_extra', 'on'],
			['meta.name', ''],
			['meta.description', '\ud83d\ude00\u0000\u0000\t\u00e9t\u00e9say "hi"65\ud83d\ude00'],
			['view.step', 'agent'],
			['view.tab', '\u0000\nword\n\ud83d\ude00\ud83d\ude00\t\n\u0391\u03a3'],
			['view.step', 'agent'],
			['view.tab', 'step']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				null,
				null,
				null,
				{
					id: 'agent\u2028',
					type: 'generate.agent',
					enabled: false,
					config: { max_tokens: '0,8', type_instructions: {}, extra: 'x' }
				},
				{ id: 'working_tenders', type: 'tool.working_set', enabled: true, config: {} },
				{ id: 'find_ent', type: 'tool.find_entries', enabled: false, config: { limit: 'abc' } },
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: {
						auto: '\u0391\u03a3a & b',
						suggest: '-inf',
						limit: { '6\u0000': 'x\\ytenders' }
					}
				},
				null,
				null
			]
		},
		same: false,
		view: { step: 'agent', tab: 'step' }
	},
	{
		p: 5,
		r: 2,
		pairs: [
			['working_a & b.present', '1'],
			['working_a & b.enabled', 'on'],
			['get_entr.present', '1'],
			['get_entr.k_extra', "a'b"],
			['get_entr.t_extra', 'well'],
			['get_entr.k_extra', ' tenders '],
			['get_entr.t_extra', ''],
			['get_entr.v_extra', '9007199254740993'],
			['get_entr.o_x_7', 'on'],
			['get_entr.v_x_7', ' \r\n x \r'],
			['get_entr.v_x_7', '0,8'],
			['agent\u00e9t\u00e9.present', '1'],
			['agent\u00e9t\u00e9.enabled', 'on'],
			['agent\u00e9t\u00e9.o_model', 'on'],
			['agent\u00e9t\u00e9.v_model', '.5'],
			['agent\u00e9t\u00e9.v_model', '1.5'],
			['agent\u00e9t\u00e9.o_max_tokens', 'on'],
			['agent\u00e9t\u00e9.o_reasoning_effort', ''],
			['agent\u00e9t\u00e9.k_reasoning_effort', ' tenders '],
			['agent\u00e9t\u00e9.t_reasoning_effort', ''],
			['agent\u00e9t\u00e9.k_reasoning_effort', ' tenders '],
			['agent\u00e9t\u00e9.t_reasoning_effort', ' x\r\ny '],
			['agent\u00e9t\u00e9.k_reasoning_effort', '\u001ctenders'],
			['agent\u00e9t\u00e9.t_reasoning_effort', '\u2028\u0391\u03a3\u0000\u00e9t\u00e9'],
			['agent\u00e9t\u00e9.v_prompt', ' 4000 '],
			['agent\u00e9t\u00e9.o_extra', ''],
			['agent\u00e9t\u00e9.v_extra', 'abc'],
			['decision.present', '1'],
			['decision.enabled', 'on'],
			['decision.o_suggest', ''],
			['decision.v_x_0', 'nan'],
			['decision.o_limit', ''],
			['decision.k_limit', 'tenders'],
			['decision.t_limit', '\ta & b\u0391\u03a3'],
			['decision.k_limit', ' tenders '],
			['decision.t_limit', '96say "hi"'],
			['decision.k_limit', '\u001ctenders'],
			['decision.v_limit', '\u20071\u2007'],
			['second_o41.present', '1'],
			['second_o41.o_model', ''],
			['second_o41.v_model', '1.5'],
			['second_o41.v_max_tokens', '9007199254740993'],
			['second_o41.o_required', 'on'],
			['second_o41.v_required', '0x10'],
			['second_o41.o_many', 'on'],
			['second_o41.v_many', '\n\tword\u0422\u0435\u0441\u0442'],
			['second_o41.v_many', '0x10'],
			['second_o41.o_x_0', ''],
			['second_o41.v_x_0', 'on'],
			['second_o41.v_x_0', ''],
			['second_o41.o_limit', 'on'],
			['second_o41.v_limit', '+7'],
			['meta.description', '\ud83d\ude00word\u0422\u0435\u0441\u0442x\\y\t'],
			['view.step', ''],
			['view.tab', 'step']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {},
			nodes: [
				null,
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { x_7: 0.8 } },
				null,
				null,
				{
					id: 'agent\u00e9t\u00e9',
					type: 'generate.agent',
					enabled: false,
					config: {
						model: '1.5',
						reasoning_effort: { tenders: '\u0391\u03a3\u0000\u00e9t\u00e9' },
						extra: 'abc'
					}
				},
				{ id: 'decision', type: 'policy.decisions', enabled: true, config: { limit: 1 } },
				{
					id: 'second_o41',
					type: 'tool.second_opinion',
					enabled: false,
					config: { model: '1.5', required: '0x10', many: '0x10', limit: '+7' }
				}
			]
		},
		same: false,
		view: { step: '', tab: 'step' }
	},
	{
		p: 6,
		r: 4,
		pairs: [
			['agent.present', '1'],
			['agent.enabled', 'on'],
			['agent.v_model', '\u0661\u0662'],
			['agent.v_model', '1e400'],
			['agent.o_max_tokens', ''],
			['agent.k_max_tokens', 'tenders'],
			['agent.v_max_tokens', '1_000'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', 'abc'],
			['agent.o_x_8', 'on'],
			['read_doc.present', '1'],
			['read_doc.v_max_chars', ' 4000 '],
			['read_doc.v_x_1', 'a\rb\r'],
			['find_in_.present', '1'],
			['find_in_.enabled', 'on'],
			['find_in_.o_x_1', ''],
			['find_in_.v_x_1', '1e400'],
			['find_ent.present', '1'],
			['find_ent.enabled', ''],
			['find_ent.v_limit', '\u0661.\u0665'],
			['find_ent.o_by_meaning', ''],
			['find_ent.v_by_meaning', '85\u0391\u03a3\u00e9t\u00e9\u0391\u03a3'],
			['find_ent.o_extra', ''],
			['find_ent.v_extra', ' 4000 '],
			['get_entr.present', '1'],
			['get_entr.v_limit', ' '],
			['get_entr.v_limit', '1.5'],
			['working_.present', '1'],
			['working_.enabled', ''],
			['second_o.o_model', ''],
			['second_o.v_model', '0.8'],
			['second_o.v_model', '1e400'],
			['second_o.v_max_tokens', 'a\rb\r'],
			['second_o.v_max_tokens', 'a & b'],
			['second_o.v_required', '\u20071\u2007'],
			['second_o.o_many', 'on'],
			['second_o.v_many', '\u0661.\u0665'],
			['decision.present', '1'],
			['decision.v_auto', '\u20071\u2007'],
			['decision.o_suggest', ''],
			['decision.v_suggest', 'abc'],
			['decision.o_limit', 'on'],
			['decision.k_limit', 'tenders'],
			['decision.t_limit', '\r\n'],
			['decision.k_limit', "a'b"],
			['decision.t_limit', '\u0391\u03a3say "hi"'],
			['decision.v_limit', '1e400'],
			['decision.v_limit', '1_000'],
			['decision.o_extra', 'on'],
			['decision.v_extra', 'nan'],
			['decision.v_extra', '\u0661\u0662'],
			['savetenders.present', '1'],
			['savetenders.o_extra', 'on'],
			['savetenders.v_extra', 'abc'],
			['meta.present', '1'],
			['meta.name', ''],
			[
				'meta.description',
				'worda & b\u202811a & b\n\ud83d\ude00say "hi"\u0000it\'s\u00e9t\u00e9\n<b>x</b>'
			],
			[
				'view.step',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
			],
			['view.tab', 'step']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {
				name: '',
				description:
					'worda & b\u202811a & b\n\ud83d\ude00say "hi"\u0000it\'s\u00e9t\u00e9\n<b>x</b>'
			},
			nodes: [
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { max_tokens: {}, prompt: 'abc' }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: false, config: {} },
				{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: { x_1: '1e400' } },
				{
					id: 'find_ent',
					type: 'tool.find_entries',
					enabled: true,
					config: { by_meaning: true, extra: true }
				},
				{ id: 'get_entr', type: 'tool.get_entry', enabled: false, config: {} },
				null,
				null,
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { suggest: 'abc', limit: true, extra: '\u0661\u0662' }
				},
				{ id: 'savetenders', type: 'output.save', enabled: true, config: { extra: 'abc' } },
				null
			]
		},
		same: false,
		view: {
			step: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
			tab: 'step'
		}
	},
	{
		p: 7,
		r: 6,
		pairs: [
			['find_in_.present', '1'],
			['find_ent.o_by_meaning', 'on'],
			['document.v_extra', ' 4000 '],
			['find_in_.t_limit', ''],
			['meta.description', ' a\r\nb '],
			['agent.k_type_instructions', ''],
			['agent.present', '1'],
			['agent.o_prompt', 'on'],
			['agent.v_reasoning_effort', 'nan'],
			['agent.o_model', 'on'],
			['find_in_.k_limit', ''],
			['meta.present', '1'],
			['decision.v_limit', '.5'],
			['agent.enabled', 'on'],
			['decision.v_auto', '1e400'],
			['get_entr.present', '1'],
			['find_in_.enabled', 'on'],
			['agent.o_max_tokens', 'on'],
			['find_ent.v_by_meaning', '0,8'],
			['agent.v_model', '-0'],
			['agent.t_type_instructions', ' x\r\ny '],
			['document.v_limit', 'nan'],
			['budget.present', '1'],
			['document.v_pdf_text_threshold', ''],
			['agent.v_model', '0x10'],
			['find_in_.v_limit', 'a\rb\r'],
			['find_ent.v_x_1', ' x\r\ny '],
			['get_entr.o_extra', 'on'],
			['view.step', ''],
			['find_ent.o_x_1', 'on'],
			['document.v_use_file_name', '.5'],
			['agent.o_reasoning_effort', 'on'],
			['find_ent.enabled', 'on'],
			['find_in_.k_limit', '48a & b'],
			['view.tab', '<b>x</b>\u2028<b>x</b>'],
			['agent.o_type_instructions', ''],
			['document.o_extra', 'on'],
			['document.present', '1'],
			['agent.v_prompt', '0.8'],
			['decision.v_limit', '0.8'],
			['find_ent.present', '1'],
			['get_entr.enabled', 'on'],
			['find_in_.t_limit', 'well'],
			['find_in_.v_limit', 'nan']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: 'a\nb' },
			nodes: [
				null,
				{
					id: 'find_ent',
					type: 'tool.find_entries',
					enabled: true,
					config: { by_meaning: true, x_1: 'x\ny' }
				},
				null,
				null,
				null,
				null,
				null,
				{ id: 'document', type: 'input.document', enabled: true, config: { extra: '4000' } },
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: false,
					config: { model: '0x10', reasoning_effort: 'nan', prompt: '0.8', type_instructions: {} }
				}
			]
		},
		same: false,
		view: { step: '', tab: '<b>x</b>\u2028<b>x</b>' }
	},
	{
		p: 8,
		r: 2,
		pairs: [
			['second_o.v_required', '1.5'],
			['budget.v_extra', '1.0'],
			['second_o.o_many', ''],
			['second_o.v_x_0', ' 4000 '],
			['decision.present', '1'],
			['budget.v_max_turns', ' \r\n x \r'],
			['budget.o_attempts', 'on'],
			['decision.v_limit', '-inf'],
			['document.v_use_file_name', ' 4000 '],
			['document.present', '1'],
			['budget.o_max_turns', 'on'],
			['agenttenders.t_reasoning_effort', '\r\n'],
			['second_o.present', '1'],
			['second_o.o_model', 'on'],
			['agenttenders.present', '1'],
			['agenttenders.k_reasoning_effort', ''],
			['agenttenders.v_extra', '-inf'],
			['budget.present', '1'],
			['budget.o_max_cost', 'on'],
			['document.o_use_file_name', 'on'],
			['second_o.v_required', '1.0'],
			['document.v_pdf_text_threshold', '-0'],
			['agenttenders.k_reasoning_effort', '\u0391\u03a3\u0000\u0000\u0422\u0435\u0441\u0442'],
			['second_o.o_max_tokens', ''],
			['decision.o_x_0', 'on'],
			['document.v_head_chars', '1.5'],
			['agenttenders.v_prompt', '1e400'],
			['meta.name', '  Reader  '],
			['document.enabled', ''],
			['agenttenders.v_model', ' 4000 '],
			['agenttenders.t_reasoning_effort', ' x\r\ny '],
			['decision.enabled', 'on'],
			['budget.v_attempts', '\u0661\u0662'],
			['agenttenders.t_reasoning_effort', ''],
			['second_o.o_limit', 'on'],
			['second_o.v_many', 'on'],
			['second_o.o_required', ''],
			['second_o.v_many', '1e400'],
			['save.present', '1'],
			['decision.v_suggest', ''],
			['meta.present', '1'],
			['second_o.o_x_0', ''],
			['document.v_pdf_text_threshold', '4000'],
			['second_o.enabled', ''],
			['second_o.v_model', ' x\r\ny '],
			['second_o.v_max_tokens', '-0'],
			['agenttenders.k_reasoning_effort', "a'b"],
			['document.o_use_path', 'on'],
			['decision.o_suggest', 'on']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				null,
				null,
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: true,
					config: { max_turns: 'x', attempts: 12 }
				},
				null,
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { use_file_name: '4000', use_path: false }
				},
				{ id: 'agenttenders', type: 'generate.agent', enabled: true, config: {} },
				{ id: 'decision', type: 'policy.decisions', enabled: true, config: {} },
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { model: 'x\ny', max_tokens: 0, required: '1.0', many: '1e400', x_0: 4000 }
				},
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 9,
		r: 4,
		pairs: [
			['save.enabled', ''],
			['decision.v_suggest', '\n\ta & bsay "hi"'],
			['working_.present', '1'],
			['agent.k_prompt', ''],
			['agent.t_prompt', '\r\n'],
			['second_o.v_many', '\u0661\u0662'],
			['get_entr.o_limit', 'on'],
			['agent.t_prompt', ' x\r\ny '],
			['agent.k_prompt', "a'b"],
			['read_doc\tword.enabled', 'on'],
			['second_o.present', '1'],
			['find_ent.v_extra', 'on'],
			['agent.v_prompt', '1e400'],
			['find_ent.present', '1'],
			['find_in_\u00e9t\u00e9.present', '1'],
			['agent.o_x_8', 'on'],
			['agent.present', '1'],
			['agent.v_max_tokens', '1.5'],
			['read_doc\tword.present', '1'],
			['decision.v_extra', '\u0661\u0662'],
			['find_in_\u00e9t\u00e9.k_x_1', 'tenders'],
			['decision.v_limit', '-0'],
			['agent.v_model', '\u20071\u2007'],
			['working_.enabled', ''],
			['decision.present', '1'],
			['second_o.o_max_tokens', ''],
			['save.v_extra', 'on'],
			['save.v_extra', ''],
			['find_in_\u00e9t\u00e9.t_x_1', ''],
			['find_ent.v_limit', '0x10'],
			['decision.enabled', ''],
			['save.present', '1'],
			['read_doc\tword.o_x_1', 'on'],
			['get_entr.v_limit', ''],
			['second_o.v_required', '4000'],
			['find_in_\u00e9t\u00e9.o_x_1', ''],
			['get_entr.enabled', 'on'],
			['find_ent.v_by_meaning', 'on'],
			['agent.enabled', ''],
			['second_o.enabled', 'on'],
			['decision.v_suggest', ' '],
			['find_in_\u00e9t\u00e9.t_x_1', ''],
			['agent.o_model', 'on'],
			['find_ent.o_extra', 'on'],
			['meta.present', '1'],
			['agent.o_prompt', 'on'],
			['second_o.v_model', ' 4000 '],
			['find_ent.v_by_meaning', '4000'],
			['meta.name', ''],
			['find_ent.enabled', ''],
			['agent.v_max_tokens', 'nan'],
			['get_entr.present', '1'],
			['find_in_\u00e9t\u00e9.k_x_1', 'tenders'],
			['decision.o_auto', 'on'],
			[
				'meta.description',
				'\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\r\ny'
			]
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {
				name: '',
				description:
					'\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\ny'
			},
			nodes: [
				null,
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { model: '1', prompt: '1e400' }
				},
				{ id: 'read_doc\tword', type: 'tool.read_document', enabled: true, config: {} },
				{ id: 'find_in_\u00e9t\u00e9', type: 'tool.find_in_document', enabled: false, config: {} },
				{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: { extra: true } },
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
				null,
				{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: {} },
				{ id: 'decision', type: 'policy.decisions', enabled: true, config: {} },
				{ id: 'save', type: 'output.save', enabled: true, config: {} }
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 10,
		r: 3,
		pairs: [
			['decision.v_auto', '-0'],
			['get_entr.k_extra', ''],
			['save.present', '1'],
			['second_o.k_extra', "a'b"],
			['second_o.enabled', ''],
			['second_o.t_extra', ''],
			['second_o.v_required', '0.8'],
			['meta.description', ' a\r\nb '],
			['decision.o_auto', 'on'],
			['working_.v_limit', ''],
			['read_doc.o_limit', ''],
			['find_ent.present', '1'],
			['second_o.v_extra', '0,8'],
			['second_o.v_prompt', '-0'],
			['second_o.o_many', 'on'],
			['view.tab', ''],
			['second_o.o_model', ''],
			['working_.enabled', 'on'],
			['meta.name', ''],
			['meta.present', '1'],
			['get_entr.k_extra', "a'b"],
			['get_entr.enabled', 'on'],
			['second_o.k_extra', '\ntenders'],
			['decision.o_extra', 'on'],
			['get_entr.v_extra', '1e3'],
			['second_o.present', '1'],
			['read_doc.present', '1'],
			['second_o.t_extra', ' x\r\ny '],
			['get_entr.o_extra', ''],
			['save.enabled', 'on'],
			['second_o.v_model', '0,8'],
			['second_o.t_extra', 'well'],
			['get_entr.k_extra', ' tenders '],
			['decision.enabled', ''],
			['get_entr.t_extra', ' x\r\ny '],
			['read_doc.v_limit', ''],
			['second_o.k_extra', '\u001ctenders'],
			['read_doc.v_max_chars', ' 4000 '],
			['second_o.v_required', '\u0661.\u0665'],
			['view.step', ''],
			['working_.v_limit', '0x10'],
			['read_doc.o_max_chars', 'on'],
			['get_entr.present', '1'],
			['save.v_x_2', ' '],
			['working_.present', '1'],
			['second_o.v_extra', '<b>x</b>'],
			['get_entr.t_extra', '\r\n']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: 'a\nb' },
			nodes: [
				{
					id: 'read_doc',
					type: 'tool.read_document',
					enabled: false,
					config: { max_chars: 4000, limit: true }
				},
				null,
				{ id: 'find_ent', type: 'tool.find_entries', enabled: false, config: {} },
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { extra: '1e3' } },
				{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
				{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: { model: '0,8' } },
				null,
				null,
				{ id: 'save', type: 'output.save', enabled: true, config: {} }
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 11,
		r: 3,
		pairs: [
			['decision<b>x</b>.v_auto', '1e400'],
			['second_o.present', '1'],
			['second_o.o_required', 'on'],
			['view.step', ''],
			['budget.v_max_turns', '0x10'],
			['view.tab', 'step'],
			['decision<b>x</b>.v_extra', '\u0661.\u0665'],
			['budget.o_max_cost', 'on'],
			['read_doc sp .o_max_chars', 'on'],
			['decision<b>x</b>.present', '1'],
			['read_doc sp .v_limit', '0,8'],
			['save.k_x_2', ' tenders '],
			['budget.present', '1'],
			['budget.o_x_2', ''],
			['second_o.v_extra', '0,8'],
			['find_ent.present', '1'],
			['budget.v_x_6', '9007199254740993'],
			['save.v_x_2', ''],
			['budget.v_max_cost', '\u2028wordtenders'],
			['save.k_x_2', '\u001ctenders'],
			['budget.o_x_6', 'on'],
			['find_ent.v_by_meaning', '-0'],
			['budget.v_attempts', ' 4000 '],
			['save.t_x_2', ''],
			['find_in_.enabled', 'on'],
			['second_o.o_many', 'on'],
			['read_doc sp .present', '1'],
			['second_o.v_model', '\u20071\u2007'],
			['view.tab', ''],
			['second_o.v_many', '\u0661.\u0665'],
			['view.step', 'agent'],
			['meta.description', ''],
			['save.k_x_2', '\u001ctenders'],
			['save.t_x_2', 'well'],
			['find_ent.v_by_meaning', '9007199254740993'],
			['decision<b>x</b>.o_extra', ''],
			['save.present', '1'],
			['budget.v_x_2', '1_000'],
			['find_ent.enabled', ''],
			['budget.v_x_2', ' 4000 '],
			['second_o.enabled', ''],
			['read_doc sp .o_limit', ''],
			['find_in_.present', '1'],
			['second_o.o_prompt', 'on'],
			['budget.o_max_turns', ''],
			['second_o.v_prompt', '\u20071\u2007'],
			['save.t_x_2', "it's\t\u00e9t\u00e9"]
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: null,
			nodes: [
				{ id: 'read_doc sp ', type: 'tool.read_document', enabled: false, config: { limit: true } },
				null,
				{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: {} },
				null,
				null,
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { prompt: true, required: false, many: '\u0661.\u0665' }
				},
				{
					id: 'decision<b>x</b>',
					type: 'policy.decisions',
					enabled: false,
					config: { extra: '\u0661.\u0665' }
				},
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: false,
					config: { max_turns: '0x10', max_cost: 'wordtenders', x_2: 4000, x_6: '9007199254740993' }
				},
				null
			]
		},
		same: false,
		view: { step: 'agent', tab: '' }
	},
	{
		p: 12,
		r: 8,
		pairs: [
			['input.enabled', ''],
			['input.o_nullfirst', 'on'],
			['input.v_nullfirst', '1e400'],
			['input.v_nullfirst', ' 4000 '],
			['input.o_both', 'on'],
			['input.k_both', "a'b"],
			['input.t_both', '\u0391\u03a3<b>x</b>'],
			['input.v_both', '0x10'],
			['input.o_typeless', 'on'],
			['input.v_typeless', '1.0'],
			['input.v_typeless', '1_000'],
			['input.o_minonly', 'on'],
			['input.v_minonly', ' 4000 '],
			['input.o_listwidget', 'on'],
			['input.v_listwidget', ' '],
			['input.o_nulltitle', 'on'],
			['input.v_nulltitle', ' '],
			['input.o_emptytarget', 'on'],
			['input.v_emptytarget', ' x\r\ny '],
			['input.v_ratio', '+7'],
			['agent.present', '1'],
			['agent.v_model', '-inf'],
			['agent.o_prompt', 'on'],
			['agent.o_types', 'on'],
			['agent.k_types', ' tenders '],
			['agent.t_types', '\u0422\u0435\u0441\u0442word'],
			['agent.v_types', '0x10'],
			['agent.o_effort', 'on'],
			['agent.v_effort', '0x10'],
			['agent.v_effort', '-0'],
			['agent.k_count', '\u001ctenders'],
			['agent.t_count', '\twordx\\y'],
			['agent.k_count', 'tenders'],
			['agent.t_count', '\r\n'],
			['agent.k_count', 'tenders'],
			['agent.t_count', '\t\u0422\u0435\u0441\u0442\u0422\u0435\u0441\u0442'],
			['agent.v_count', 'abc'],
			['agent.v_pick', '-inf'],
			['agent.v_pick', '-0'],
			['find.present', '1'],
			['find.enabled', ''],
			['meta.name', 'word sp a & b'],
			[
				'meta.description',
				'\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\r\ny'
			],
			['view.step', ''],
			['view.tab', '\nit\'ssay "hi"'],
			['view.step', ''],
			['view.tab', 'step']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: true, description: 'x' },
			nodes: [
				null,
				null,
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { types: { tenders: '\u0422\u0435\u0441\u0442word' }, effort: '-0' }
				},
				{ id: 'find', type: 'tool.find_entries', enabled: true, config: {} }
			]
		},
		same: false,
		view: { step: '', tab: 'step' }
	},
	{
		p: 13,
		r: 9,
		pairs: [
			['other.present', '1'],
			['other.enabled', ''],
			['other.v_model', '0x10'],
			['other.v_model', '1_000'],
			['meta.name', '\u00e9t\u00e9'],
			['meta.description', ' a\r\nb '],
			['view.step', 'x\\y\u0000\u0422\u0435\u0441\u0442\u0391\u03a3\t<b>x</b>'],
			['view.tab', ''],
			['view.step', ''],
			['view.tab', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {},
			nodes: [null, null, null, { id: 'other', type: 'tool.other', enabled: true, config: {} }]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 0,
		r: 6,
		pairs: [
			['find_in_.present', '1'],
			['find_in_.enabled', 'on'],
			['find_in_.o_limit', 'on'],
			['working_.present', '1'],
			['working_.v_limit', '-0'],
			['decision.present', '1'],
			['decision.enabled', ''],
			['decision.o_auto', 'on'],
			['decision.v_auto', 'nan'],
			['decision.v_auto', 'on'],
			['decision.o_limit', 'on'],
			['decision.v_limit', '\u2028say "hi"'],
			['second_o.present', '1'],
			['second_o.enabled', ''],
			['second_o.o_max_tokens', 'on'],
			['second_o.o_prompt', ''],
			['second_o.v_prompt', 'on'],
			['second_o.v_required', '+7'],
			['second_o.o_many', 'on'],
			['second_o.v_many', '1_000'],
			['read_doc.present', '1'],
			['read_doc.enabled', ''],
			['agent.present', '1'],
			['agent.enabled', 'on'],
			['agent.o_model', ''],
			['agent.v_model', "\tit's\u0391\u03a3\tx\\y"],
			['agent.o_max_tokens', 'on'],
			['agent.v_max_tokens', '-inf'],
			['agent.o_reasoning_effort', 'on'],
			['agent.v_reasoning_effort', 'a\rb\r'],
			['agent.v_reasoning_effort', '1_000'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', '0x10'],
			['agent.o_type_instructions', 'on'],
			['agent.k_type_instructions', ''],
			['agent.t_type_instructions', ' x\r\ny '],
			['agent.k_type_instructions', 'tenders'],
			['agent.t_type_instructions', ' x\r\ny '],
			['agent.k_type_instructions', ' tenders '],
			['agent.t_type_instructions', ' x\r\ny '],
			['agent.v_type_instructions', '9007199254740993'],
			['meta.present', '1'],
			['meta.description', ''],
			['view.step', 'agent'],
			['view.tab', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: { limit: false } },
				null,
				null,
				null,
				{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
				null,
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { auto: 'on', limit: 'say "hi"' }
				},
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { prompt: 'on', many: 1000 }
				},
				null,
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: false,
					config: {
						model: "it's\u0391\u03a3\tx\\y",
						max_tokens: '-inf',
						reasoning_effort: '1_000',
						prompt: '0x10',
						type_instructions: { tenders: 'x\ny' }
					}
				}
			]
		},
		same: false,
		view: { step: 'agent', tab: '' }
	},
	{
		p: 1,
		r: 0,
		pairs: [
			['document.present', '1'],
			['document.v_head_chars', '\u0661.\u0665'],
			['document.o_pdf_text_threshold', 'on'],
			['document.v_pdf_text_threshold', ' 4000 '],
			['document.v_use_file_name', '0,8'],
			['document.o_use_path', 'on'],
			['document.v_use_path', '0,8'],
			['agent.present', '1'],
			['agent.enabled', 'on'],
			['agent.o_model', 'on'],
			['agent.v_model', '-inf'],
			['agent.o_max_tokens', 'on'],
			['agent.v_max_tokens', '0,8'],
			['agent.o_reasoning_effort', 'on'],
			['agent.v_reasoning_effort', '-inf'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', '0x10'],
			['agent.o_type_instructions', 'on'],
			['agent.k_type_instructions', "a'b"],
			['agent.t_type_instructions', '\r\n'],
			['agent.k_type_instructions', ''],
			['agent.t_type_instructions', ''],
			['agent.k_type_instructions', 'tenders'],
			['agent.t_type_instructions', ''],
			['agent.v_type_instructions', '1e400'],
			['agent.v_type_instructions', 'a\rb\r'],
			['agent.v_extra', ' '],
			['agent.v_extra', '\u20071\u2007'],
			['find_in_.present', '1'],
			['find_in_.enabled', 'on'],
			['find_ent.present', '1'],
			['find_ent.enabled', ''],
			['find_ent.o_limit', ''],
			['find_ent.v_limit', ' x\r\ny '],
			['find_ent.o_by_meaning', ''],
			['find_ent.v_by_meaning', ' \r\n x \r'],
			['find_ent.v_by_meaning', ' \r\n x \r'],
			['working_.present', '1'],
			['working_.v_extra', 'a & b'],
			['working_.v_extra', '-0'],
			['decision.present', '1'],
			['decision.o_auto', 'on'],
			['decision.v_auto', '0x10'],
			['decision.o_suggest', 'on'],
			['decision.v_suggest', '\u20071\u2007'],
			['decision.v_suggest', '-inf'],
			['decision.k_limit', ''],
			['decision.t_limit', '\r\n'],
			['decision.v_limit', '\u0661\u0662'],
			['savex\\y.present', '1'],
			['savex\\y.v_limit', '.5'],
			['meta.present', '1'],
			['meta.name', '27word\t\t\u00e9t\u00e9\ud83d\ude00\nx\\y'],
			['view.step', ''],
			['view.tab', 'step'],
			['view.step', '65a & b\u2028 sp '],
			['view.tab', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '27word\t\t\u00e9t\u00e9\ud83d\ude00\nx\\y', description: '' },
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { pdf_text_threshold: 4000, use_path: true }
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: {
						model: '-inf',
						max_tokens: '0,8',
						reasoning_effort: '-inf',
						prompt: '0x10',
						type_instructions: {}
					}
				},
				null,
				null,
				{
					id: 'find_ent',
					type: 'tool.find_entries',
					enabled: true,
					config: { limit: 'x\ny', by_meaning: true }
				},
				null,
				null,
				null,
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { auto: '0x10', suggest: '-inf' }
				},
				null,
				null,
				null
			]
		},
		same: false,
		view: { step: '65a & b\u2028 sp ', tab: '' }
	},
	{
		p: 2,
		r: 3,
		pairs: [
			['read_doc.present', '1'],
			['read_doc.enabled', 'on'],
			['read_doc.o_max_chars', 'on'],
			['read_doc.v_max_chars', '1e400'],
			['read_doc.v_max_chars', '\u0661.\u0665'],
			['read_doc.o_limit', 'on'],
			['find_in_.present', '1'],
			['find_in_.enabled', 'on'],
			['find_ent.present', '1'],
			['find_ent.o_by_meaning', 'on'],
			['working_.enabled', 'on'],
			['working_.v_limit', ' '],
			['working_.o_x_4', ''],
			['working_.v_x_4', ' \r\n x \r'],
			['second_o.o_prompt', 'on'],
			['second_o.v_prompt', ' '],
			['second_o.o_required', 'on'],
			['second_o.v_required', '+7'],
			['second_o.v_many', '1.0'],
			['second_o.v_extra', ' x\r\ny '],
			['meta.name', '<b>x</b>'],
			['view.step', 'x\\ya & b\u0422\u0435\u0441\u0442'],
			['view.tab', ''],
			[
				'view.step',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
			],
			['view.tab', 'step']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: null,
			nodes: [
				{
					id: 'read_doc',
					type: 'tool.read_document',
					enabled: true,
					config: { max_chars: '\u0661.\u0665', limit: false }
				},
				null,
				{
					id: 'find_ent',
					type: 'tool.find_entries',
					enabled: false,
					config: { by_meaning: false }
				},
				null,
				null,
				null,
				null
			]
		},
		same: false,
		view: {
			step: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
			tab: 'step'
		}
	},
	{
		p: 3,
		r: 4,
		pairs: [
			['documentword.present', '1'],
			['documentword.o_head_chars', 'on'],
			['documentword.v_head_chars', '0x10'],
			['documentword.k_pdf_text_threshold', "a'b"],
			['documentword.t_pdf_text_threshold', ''],
			['documentword.v_pdf_text_threshold', '0,8'],
			['documentword.v_use_file_name', ''],
			['documentword.v_use_path', ''],
			['documentword.o_x_3', 'on'],
			['documentword.v_x_3', ' \r\n x \r'],
			['read_doc.present', '1'],
			['read_doc.enabled', ''],
			['read_doc.o_x_1', 'on'],
			['find_ent.present', '1'],
			['find_ent.enabled', ''],
			['find_ent.o_limit', 'on'],
			['find_ent.v_limit', 'on'],
			['find_ent.o_by_meaning', 'on'],
			['find_ent.k_by_meaning', '\n'],
			['find_ent.t_by_meaning', '\r\n'],
			['find_ent.k_by_meaning', ' tenders '],
			['find_ent.t_by_meaning', ''],
			['find_ent.k_by_meaning', "a'b"],
			['find_ent.t_by_meaning', '\r\n'],
			['find_ent.o_extra', 'on'],
			['find_ent.v_extra', '1_000'],
			['get_entr.present', '1'],
			['get_entr.enabled', 'on'],
			['get_entr.v_limit', '+7'],
			['get_entr.v_limit', '1_000'],
			['working_.present', '1'],
			['decision.present', '1'],
			['decision.v_auto', ' x\r\ny '],
			['decision.o_suggest', 'on'],
			['decision.v_suggest', '\u0661\u0662'],
			['decision.o_limit', 'on'],
			['decision.v_limit', '1e3'],
			['decision.o_extra', 'on'],
			['decision.v_extra', '1.5'],
			['save.present', '1'],
			['save.o_extra', ''],
			['save.v_extra', '1e3'],
			['save.v_extra', '\u0661.\u0665'],
			['meta.name', ''],
			['meta.description', ' a\r\nb '],
			['view.step', 'agent'],
			['view.tab', '\u0422\u0435\u0441\u0442say "hi"'],
			['view.step', ''],
			['view.tab', 'step']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {},
			nodes: [
				{
					id: 'documentword',
					type: 'input.document',
					enabled: true,
					config: { head_chars: '0x10', x_3: 'x' }
				},
				null,
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: {} },
				{
					id: 'find_ent',
					type: 'tool.find_entries',
					enabled: true,
					config: { limit: 'on', by_meaning: false, extra: true }
				},
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
				{ id: 'working_', type: 'tool.working_set', enabled: false, config: {} },
				null,
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { suggest: 12, limit: true, extra: '1.5' }
				},
				{ id: 'save', type: 'output.save', enabled: true, config: { extra: '\u0661.\u0665' } }
			]
		},
		same: false,
		view: { step: '', tab: 'step' }
	},
	{
		p: 4,
		r: 0,
		pairs: [
			['save.present', '1'],
			['save.o_limit', 'on'],
			['save.v_limit', '1_000'],
			['save.v_limit', '-inf'],
			['find_in_.present', '1'],
			['find_in_.enabled', ''],
			['agent\u2028.present', '1'],
			['agent\u2028.enabled', ''],
			['agent\u2028.v_model', '.5'],
			['agent\u2028.v_max_tokens', '1.5'],
			['agent\u2028.v_reasoning_effort', '4000'],
			['agent\u2028.v_prompt', '0,8'],
			['agent\u2028.v_prompt', '0x10'],
			['agent\u2028.o_type_instructions', 'on'],
			['agent\u2028.k_type_instructions', '27'],
			['agent\u2028.t_type_instructions', 'well'],
			['agent\u2028.k_type_instructions', "a'b"],
			['agent\u2028.t_type_instructions', ''],
			['agent\u2028.k_type_instructions', ''],
			['agent\u2028.t_type_instructions', "wordit's"],
			['find_ent.present', '1'],
			['find_ent.v_limit', '1.5'],
			['find_ent.o_by_meaning', 'on'],
			['find_ent.v_by_meaning', '1e3'],
			['find_ent.v_by_meaning', '\u202849say "hi"'],
			['decision.present', '1'],
			['decision.enabled', ''],
			['decision.o_auto', ''],
			['decision.v_auto', '\u0661.\u0665'],
			['decision.v_suggest', '1.0'],
			['decision.o_limit', 'on'],
			['decision.k_limit', "a'b"],
			['decision.t_limit', '\r\n'],
			['decision.k_limit', '\n\n'],
			['decision.t_limit', ' sp \u0000tenders'],
			['decision.v_limit', '0x10'],
			['get_entr.present', '1'],
			['get_entr.o_extra', 'on'],
			['get_entr.v_extra', '0x10'],
			['document.present', '1'],
			['document.enabled', ''],
			['document.o_head_chars', 'on'],
			['document.v_head_chars', '1.0'],
			['document.o_pdf_text_threshold', 'on'],
			['document.o_use_file_name', 'on'],
			['document.v_use_file_name', '4000'],
			['document.o_use_path', 'on'],
			['document.v_use_path', 'a\rb\r'],
			['meta.present', '1'],
			['meta.description', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				null,
				{ id: 'save', type: 'output.save', enabled: false, config: { limit: '-inf' } },
				{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: {} },
				{
					id: 'agent\u2028',
					type: 'generate.agent',
					enabled: false,
					config: { type_instructions: { '27': 'well' } }
				},
				null,
				{ id: 'find_ent', type: 'tool.find_entries', enabled: false, config: { by_meaning: true } },
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { auto: 1.5, limit: {} }
				},
				{ id: 'get_entr', type: 'tool.get_entry', enabled: false, config: { extra: '0x10' } },
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { head_chars: '1.0', use_file_name: true, use_path: true }
				}
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 5,
		r: 2,
		pairs: [
			['working_a & b.present', '1'],
			['working_a & b.o_x_4', 'on'],
			['working_a & b.v_x_4', 'on'],
			['get_entr.present', '1'],
			['get_entr.o_extra', ''],
			['get_entr.k_extra', "a'b"],
			['get_entr.t_extra', '\r\n'],
			['get_entr.k_extra', ''],
			['get_entr.t_extra', '\na & b'],
			['get_entr.k_extra', "a'b"],
			['get_entr.t_extra', ''],
			['get_entr.v_extra', ' 4000 '],
			['get_entr.v_extra', '\u0661.\u0665'],
			['get_entr.v_x_7', ' x\r\ny '],
			['get_entr.v_x_7', '\u0661\u0662'],
			['document.enabled', ''],
			['document.v_head_chars', '1e3'],
			['document.v_head_chars', ' x\r\ny '],
			['document.o_pdf_text_threshold', ''],
			['document.v_pdf_text_threshold', '1_000'],
			['document.o_use_file_name', ''],
			['document.v_use_file_name', '1.5'],
			['document.o_use_path', 'on'],
			['document.v_use_path', '1e3'],
			['find_ent.present', '1'],
			['find_ent.v_limit', ' x\r\ny '],
			['find_ent.v_by_meaning', '0,8'],
			['agent\u00e9t\u00e9.present', '1'],
			['agent\u00e9t\u00e9.enabled', ''],
			['agent\u00e9t\u00e9.v_model', '1.5'],
			['agent\u00e9t\u00e9.v_max_tokens', '1.5'],
			['agent\u00e9t\u00e9.v_max_tokens', 'a\rb\r'],
			['agent\u00e9t\u00e9.k_reasoning_effort', ''],
			['agent\u00e9t\u00e9.t_reasoning_effort', ''],
			['agent\u00e9t\u00e9.k_reasoning_effort', "a'b"],
			['agent\u00e9t\u00e9.k_reasoning_effort', 'tenders'],
			['agent\u00e9t\u00e9.t_reasoning_effort', '\r\n'],
			['agent\u00e9t\u00e9.v_reasoning_effort', ' '],
			['agent\u00e9t\u00e9.v_prompt', '1.0'],
			['agent\u00e9t\u00e9.v_extra', 'word\u2028word'],
			['decision.present', '1'],
			['decision.o_suggest', 'on'],
			['decision.v_suggest', ''],
			['decision.o_x_0', 'on'],
			['decision.v_x_0', 'a\rb\r'],
			['decision.v_limit', '-0'],
			['second_o41.enabled', ''],
			['second_o41.o_model', 'on'],
			['second_o41.v_model', '0.8'],
			['second_o41.o_max_tokens', 'on'],
			['second_o41.v_max_tokens', ' 4000 '],
			['second_o41.v_required', ' x\r\ny '],
			['second_o41.o_many', ''],
			['second_o41.o_x_0', 'on'],
			['second_o41.k_x_0', ' tenders '],
			['second_o41.t_x_0', '\r\n'],
			['second_o41.k_x_0', '\u0000'],
			['second_o41.t_x_0', '\r\n'],
			['second_o41.v_limit', '\u0661.\u0665'],
			['meta.present', '1'],
			['meta.name', ''],
			['meta.description', ' a\r\nb ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: 'a\nb' },
			nodes: [
				{ id: 'working_a & b', type: 'tool.working_set', enabled: true, config: { x_4: 'on' } },
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { extra: 1.5 } },
				null,
				{ id: 'find_ent', type: 'tool.find_entries', enabled: false, config: {} },
				{ id: 'agent\u00e9t\u00e9', type: 'generate.agent', enabled: false, config: {} },
				{ id: 'decision', type: 'policy.decisions', enabled: false, config: { x_0: 'a\rb' } },
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 6,
		r: 4,
		pairs: [
			['second_o.k_max_tokens', '\u001ctenders'],
			['meta.description', ' a\r\nb '],
			['decision.v_auto', '.5'],
			['find_ent.v_limit', 'a\rb\r'],
			['savetenders.o_extra', 'on'],
			['agent.o_model', 'on'],
			['second_o.enabled', ''],
			['working_.enabled', ''],
			['agent.present', '1'],
			['second_o.t_max_tokens', ''],
			['second_o.v_max_tokens', '0x10'],
			['read_doc.v_max_chars', '.5'],
			['savetenders.v_extra', ' \r\n x \r'],
			['decision.v_suggest', '0x10'],
			['savetenders.present', '1'],
			['find_ent.v_by_meaning', '-0'],
			['find_ent.o_by_meaning', 'on'],
			['decision.o_auto', 'on'],
			['second_o.t_max_tokens', ''],
			['agent.v_prompt', ' '],
			['second_o.t_max_tokens', 'well'],
			['find_ent.o_limit', ''],
			['decision.v_limit', '1_000'],
			['read_doc.o_x_1', 'on'],
			['find_ent.present', '1'],
			['working_.present', '1'],
			['meta.present', '1'],
			['savetenders.v_extra', "\t\u2028\tit's\u0391\u03a3"],
			['second_o.v_model', '+7'],
			['get_entr.enabled', ''],
			['second_o.k_max_tokens', '\nword'],
			['second_o.present', '1'],
			['meta.name', '<b>x</b>'],
			['agent.v_max_tokens', '\u0661\u0662'],
			['second_o.k_max_tokens', "a'b"],
			['second_o.o_required', ''],
			['get_entr.present', '1'],
			['second_o.o_model', ''],
			['agent.v_model', '.5'],
			['read_doc.present', '1'],
			['decision.present', '1'],
			['agent.o_max_tokens', 'on'],
			['second_o.v_many', ''],
			['decision.o_limit', 'on'],
			['find_ent.v_extra', '0x10'],
			['agent.v_prompt', '.5'],
			['read_doc.v_max_chars', '0,8'],
			['agent.v_x_8', 'nan'],
			['agent.enabled', ''],
			['decision.enabled', ''],
			['get_entr.v_limit', 'a\rb\r'],
			['get_entr.v_limit', '\u0661\u0662'],
			['find_ent.enabled', 'on'],
			['decision.v_extra', '.5'],
			['savetenders.enabled', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '<b>x</b>', description: 'a\nb' },
			nodes: [
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { model: '.5', max_tokens: {} }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: false, config: {} },
				null,
				{
					id: 'find_ent',
					type: 'tool.find_entries',
					enabled: true,
					config: { limit: 'a\rb', by_meaning: true }
				},
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
				null,
				{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: { model: 7 } },
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { auto: 0.5, limit: true }
				},
				{
					id: 'savetenders',
					type: 'output.save',
					enabled: true,
					config: { extra: "it's\u0391\u03a3" }
				},
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 7,
		r: 6,
		pairs: [
			['second_o\n\u0391\u03a3.k_model', ' tenders '],
			['decision.o_limit', ''],
			['find_in_.v_limit', '\u0661\u0662'],
			['document.o_pdf_text_threshold', ''],
			['second_o\n\u0391\u03a3.v_max_tokens', '1.0'],
			['decision.v_limit', 'on'],
			['decision.present', '1'],
			['get_entr.o_extra', 'on'],
			['second_o\n\u0391\u03a3.t_prompt', '\u0422\u0435\u0441\u0442'],
			['second_o\n\u0391\u03a3.v_prompt', 'nan'],
			['second_o\n\u0391\u03a3.t_model', ''],
			['second_o\n\u0391\u03a3.o_prompt', 'on'],
			['decision.v_limit', '.5'],
			['budget.present', '1'],
			['second_o\n\u0391\u03a3.k_prompt', ''],
			['document.o_limit', ''],
			['decision.v_auto', 'on'],
			['second_o\n\u0391\u03a3.v_required', ' '],
			['second_o\n\u0391\u03a3.o_model', 'on'],
			['second_o\n\u0391\u03a3.present', '1'],
			['decision.o_auto', 'on'],
			['second_o\n\u0391\u03a3.k_prompt', ' tenders '],
			['second_o\n\u0391\u03a3.enabled', 'on'],
			[
				'meta.description',
				'\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\u00e9\r\ny'
			],
			['read_doc.present', '1'],
			['get_entr.present', '1'],
			['decision.v_auto', '+7'],
			['second_o\n\u0391\u03a3.k_prompt', ''],
			['document.v_extra', '7'],
			['find_in_.v_limit', '1e400'],
			['second_o\n\u0391\u03a3.v_model', '\u0661\u0662'],
			['second_o\n\u0391\u03a3.v_many', '1e3'],
			['get_entr.enabled', ''],
			['second_o\n\u0391\u03a3.t_prompt', 'well'],
			['get_entr.v_extra', '1.0'],
			['find_in_.present', '1'],
			['second_o\n\u0391\u03a3.o_max_tokens', 'on'],
			['meta.name', '  Reader  '],
			['get_entr.v_extra', 'abc'],
			['document.v_pdf_text_threshold', '0x10'],
			['find_in_.o_limit', 'on'],
			['document.enabled', 'on']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: 'say "hi"\ta & b\tsay "hi"word\ud83d\ude00<b>x</b>' },
			nodes: [
				{
					id: 'second_o\n\u0391\u03a3',
					type: 'tool.second_opinion',
					enabled: true,
					config: { model: true, max_tokens: '1.0', prompt: 'nan' }
				},
				null,
				{ id: 'read_doc', type: 'tool.read_document', enabled: false, config: {} },
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { auto: 7, limit: 0.5 }
				},
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { extra: 'abc' } },
				null,
				{ id: 'find_in_', type: 'tool.find_in_document', enabled: false, config: { limit: true } },
				null,
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 8,
		r: 2,
		pairs: [
			['working_.present', '1'],
			['working_.o_x_4', ''],
			['get_entr.present', '1'],
			['get_entr.enabled', 'on'],
			['get_entr.o_extra', 'on'],
			['get_entr.o_x_7', 'on'],
			['get_entr.v_x_7', '1e3'],
			['save.present', '1'],
			['save.enabled', 'on'],
			['agenttenders.present', '1'],
			['agenttenders.v_max_tokens', ' x\r\ny '],
			['agenttenders.v_max_tokens', '0,8'],
			['agenttenders.k_reasoning_effort', '\u001ctenders'],
			['agenttenders.t_reasoning_effort', ''],
			['agenttenders.k_reasoning_effort', ' tenders '],
			['agenttenders.t_reasoning_effort', '\u00e9t\u00e9x\\yword'],
			['agenttenders.k_reasoning_effort', 'tenders'],
			['agenttenders.v_reasoning_effort', '0.8'],
			['agenttenders.o_prompt', ''],
			['agenttenders.o_extra', 'on'],
			['agenttenders.v_extra', '\u20071\u2007'],
			['agenttenders.v_extra', 'a\rb\r'],
			['decision.present', '1'],
			['decision.enabled', 'on'],
			['decision.v_suggest', '0,8'],
			['decision.v_x_0', 'a\rb\r'],
			['decision.o_limit', 'on'],
			['decision.v_limit', 'on'],
			['second_o.present', '1'],
			['second_o.enabled', 'on'],
			['second_o.v_max_tokens', 'a\rb\r'],
			['second_o.o_many', 'on'],
			['second_o.v_many', '0.8'],
			['read_doc.present', '1'],
			['read_doc.o_max_chars', 'on'],
			['read_doc.v_max_chars', ' \r\n x \r'],
			['read_doc.v_limit', 'a\rb\r'],
			[
				'meta.description',
				'\ud83d\ude00\ud83d\ude00 sp a & btenders\u2028\u2028\t\u0391\u03a3a & b\u00e9t\u00e9word\na & b'
			]
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: "it's" },
			nodes: [
				null,
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { x_7: 1000.0 } },
				null,
				null,
				null,
				{ id: 'agenttenders', type: 'generate.agent', enabled: true, config: { extra: 'a\rb' } },
				{ id: 'decision', type: 'policy.decisions', enabled: true, config: { limit: 'on' } },
				{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: { many: '0.8' } },
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { max_chars: 'x' } }
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 9,
		r: 4,
		pairs: [
			['document.o_head_chars', ''],
			['find_ent.v_extra', '1.5'],
			['document.o_pdf_text_threshold', ''],
			['document.present', '1'],
			['read_doc\tword.present', '1'],
			['decision.v_suggest', '1.5'],
			['get_entr.o_limit', ''],
			['decision.o_limit', 'on'],
			['document.o_x_3', 'on'],
			['find_ent.enabled', ''],
			['read_doc\tword.k_max_chars', 'tenders'],
			['find_in_\u00e9t\u00e9.k_x_1', 'tenders'],
			['find_ent.v_limit', '1.5'],
			['meta.name', '\n\u0000x\\y\n\t sp it\'s<b>x</b>\u2028say "hi"'],
			['document.v_use_path', 'abc'],
			['document.v_x_3', ' '],
			['decision.v_extra', '.5'],
			['read_doc\tword.t_max_chars', "it's88word"],
			['document.v_head_chars', ' x\r\ny '],
			['second_o.o_required', ''],
			['read_doc\tword.o_x_1', 'on'],
			['decision.v_limit', ' \r\n x \r'],
			['decision.o_auto', 'on'],
			['meta.description', ' sp \n sp \u0000\u0391\u03a3word\ttenders'],
			['decision.v_extra', ' 4000 '],
			['document.v_pdf_text_threshold', ' '],
			['meta.present', '1'],
			['document.v_use_file_name', '.5'],
			['second_o.k_max_tokens', '\u001ctenders'],
			['second_o.o_many', 'on'],
			['find_in_\u00e9t\u00e9.o_x_1', 'on'],
			['decision.v_auto', 'x\\y<b>x</b>'],
			['find_in_\u00e9t\u00e9.present', '1'],
			['document.o_use_file_name', ''],
			['find_ent.v_by_meaning', '1e3'],
			['find_ent.present', '1'],
			['second_o.v_model', '-inf'],
			['document.o_use_path', ''],
			['read_doc\tword.k_max_chars', ''],
			['find_in_\u00e9t\u00e9.v_x_1', 'a\rb\r'],
			['read_doc\tword.v_max_chars', ' '],
			['get_entr.present', '1'],
			['find_ent.v_by_meaning', '1.0'],
			['find_in_\u00e9t\u00e9.v_x_1', ' '],
			['second_o.enabled', ''],
			['find_in_\u00e9t\u00e9.t_x_1', 'well'],
			['second_o.t_max_tokens', ' x\r\ny '],
			['second_o.k_max_tokens', 'tenders'],
			['decision.present', '1'],
			['read_doc\tword.v_x_1', '0,8'],
			['working_.enabled', 'on'],
			['second_o.v_model', '-inf'],
			['second_o.t_max_tokens', '<b>x</b>'],
			['decision.enabled', ''],
			['second_o.present', '1'],
			['working_.present', '1'],
			['read_doc\tword.enabled', 'on'],
			['second_o.v_required', '0x10'],
			['save.v_extra', '9007199254740993'],
			['second_o.v_max_tokens', '\u0661\u0662'],
			['get_entr.enabled', 'on'],
			['read_doc\tword.v_x_1', '\u20071\u2007'],
			['second_o.o_model', 'on']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {
				name: '\u0000x\\y\n\t sp it\'s<b>x</b>\u2028say "hi"',
				description: 'sp \n sp \u0000\u0391\u03a3word\ttenders'
			},
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { head_chars: 'x\ny', use_file_name: true, use_path: true }
				},
				null,
				{ id: 'read_doc\tword', type: 'tool.read_document', enabled: true, config: { x_1: 1.0 } },
				{ id: 'find_in_\u00e9t\u00e9', type: 'tool.find_in_document', enabled: false, config: {} },
				null,
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
				null,
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { model: '-inf', required: '0x10' }
				},
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { auto: 'x\\y<b>x</b>', limit: true }
				},
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: true,
					config: { max_turns: 'abc', max_cost: 0.8, attempts: 1000 }
				},
				{ id: 'save', type: 'output.save', enabled: true, config: {} },
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { head_chars: { tenders: 'Read it\nwell', "a'b": 'x' } }
				},
				{ id: 'agenttenders', type: 'generate.agent', enabled: true, config: {} },
				{ id: 'decision', type: 'policy.decisions', enabled: true, config: {} },
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { many: 1, x_0: 12 }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { limit: '-0' } }
			]
		},
		r: 2,
		pairs: [
			['working_.enabled', 'on'],
			['working_.v_x_4', '\u0661.\u0665'],
			['budget.present', '1'],
			['budget.enabled', ''],
			['budget.o_max_turns', ''],
			['budget.v_max_turns', 'on'],
			['budget.v_max_turns', 'abc'],
			['budget.o_max_cost', ''],
			['budget.v_max_cost', '0x10'],
			['budget.v_max_cost', '0.8'],
			['budget.o_attempts', 'on'],
			['budget.v_attempts', '0.8'],
			['budget.v_attempts', '1_000'],
			['budget.o_extra', 'on'],
			['budget.v_extra', ''],
			['save.present', '1'],
			['save.enabled', ''],
			['agenttenders.present', '1'],
			['agenttenders.v_model', 'abc'],
			['agenttenders.k_reasoning_effort', 'say "hi"'],
			['agenttenders.t_reasoning_effort', ''],
			['agenttenders.v_reasoning_effort', ' '],
			['agenttenders.v_reasoning_effort', '.5'],
			['agenttenders.o_extra', 'on'],
			['agenttenders.v_extra', ' '],
			['decision.present', '1'],
			['decision.enabled', ''],
			['decision.v_suggest', '1e400'],
			['decision.v_x_0', '-0'],
			['second_o.present', '1'],
			['second_o.enabled', 'on'],
			['second_o.o_max_tokens', ''],
			['second_o.v_required', '9007199254740993'],
			['second_o.v_required', ' '],
			['second_o.o_many', 'on'],
			['second_o.v_many', '\u20071\u2007'],
			['second_o.o_x_0', 'on'],
			['second_o.v_x_0', '\u0661.\u0665'],
			['second_o.v_x_0', '\u0661\u0662'],
			['second_o.v_limit', '1.5'],
			['read_doc.present', '1'],
			['read_doc.enabled', ''],
			['read_doc.o_max_chars', ''],
			['read_doc.o_limit', 'on'],
			['read_doc.v_limit', '-0'],
			['meta.present', '1'],
			['meta.name', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [null, null, null, null, null, null, null, null, null]
		},
		same: true,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				{ id: 'input', type: 'input.document', enabled: true, config: {} },
				{ id: 'mystery', type: 'unknown.step', enabled: true, config: {} },
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { prompt: '.5', effort: '1e400', count: '-inf' }
				},
				{ id: 'find', type: 'tool.find_entries', enabled: true, config: {} }
			]
		},
		r: 8,
		pairs: [
			['agent.present', '1'],
			['agent.enabled', ''],
			['agent.v_model', '\u0661\u0662'],
			['agent.o_prompt', ''],
			['agent.v_prompt', '.5'],
			['agent.v_types', '+7'],
			['agent.o_effort', ''],
			['agent.v_effort', '0,8'],
			['agent.v_effort', '1e400'],
			['agent.o_count', 'on'],
			['agent.v_count', '-inf'],
			['agent.o_pick', ''],
			['find.present', '1'],
			['find.enabled', 'on'],
			['meta.present', '1'],
			['meta.name', ''],
			['meta.description', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [null, null, null, null]
		},
		same: true,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: 'a\nb' },
			nodes: [
				{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: true,
					config: { max_turns: 1, attempts: 12, extra: 1.0 }
				},
				{ id: 'save', type: 'output.save', enabled: true, config: {} },
				{ id: 'document', type: 'input.document', enabled: true, config: { head_chars: 'on' } },
				{
					id: 'agenttenders',
					type: 'generate.agent',
					enabled: true,
					config: { reasoning_effort: { "a'b": 'x\ny' }, extra: 'x' }
				},
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: false,
					config: { x_0: "\u2028it's<b>x</b>" }
				},
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { max_tokens: { tenders: 'Read it\nwell', "a'b": 'x' }, limit: {} }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { max_chars: 1000 } }
			]
		},
		r: 2,
		pairs: [
			['agenttenders.k_extra', "a'b"],
			['agenttenders.k_reasoning_effort', ''],
			['agenttenders.t_reasoning_effort', 'well'],
			['budget.v_max_turns', '\u20071\u2007'],
			['document.v_use_path', '1.5'],
			['document.present', '1'],
			['get_entr.present', '1'],
			['read_doc.v_max_chars', '1e400'],
			['save.present', '1'],
			['read_doc.v_max_chars', ' '],
			['agenttenders.t_extra', ' x\r\ny '],
			['agenttenders.t_reasoning_effort', ' x\r\ny '],
			['agenttenders.k_reasoning_effort', "a'b"],
			['budget.v_max_cost', '0x10'],
			['agenttenders.k_extra', "a'b"],
			['budget.o_max_turns', 'on'],
			['agenttenders.v_max_tokens', ' '],
			['budget.o_extra', 'on'],
			['budget.o_attempts', 'on'],
			['meta.description', ' a\r\nb '],
			['budget.present', '1'],
			['get_entr.o_extra', 'on'],
			['read_doc.enabled', ''],
			['agenttenders.v_model', '\u0661.\u0665'],
			['get_entr.v_x_7', ' '],
			['agenttenders.t_extra', ''],
			['get_entr.v_extra', ' '],
			['agenttenders.t_extra', 'well'],
			['document.v_use_file_name', 'on'],
			['agenttenders.k_reasoning_effort', "a'b"],
			['agenttenders.present', '1'],
			['document.o_head_chars', ''],
			['agenttenders.k_extra', ' tenders '],
			['document.enabled', ''],
			['agenttenders.o_extra', 'on'],
			['budget.enabled', ''],
			['document.v_head_chars', 'on'],
			['agenttenders.o_max_tokens', ''],
			['budget.v_attempts', '\u0661\u0662'],
			['agenttenders.v_prompt', '1.0'],
			['agenttenders.o_reasoning_effort', 'on'],
			['document.o_pdf_text_threshold', ''],
			['get_entr.enabled', 'on'],
			['agenttenders.v_extra', ' \r\n x \r'],
			['document.v_use_path', '.5'],
			['meta.present', '1'],
			['read_doc.v_limit', ''],
			['budget.v_extra', '1.0']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: 'a\nb' },
			nodes: [null, null, null, null, null, null, null, null, null]
		},
		same: true,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: {
				name: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				description: ''
			},
			nodes: [
				{ id: 'gen', type: 'policy.gen', enabled: true, config: {} },
				{ id: 'agent', type: 'generate.agent', enabled: true, config: { model: 'agent/model' } },
				{ id: 'review', type: 'tool.second_opinion', enabled: true, config: {} },
				{ id: 'other', type: 'tool.other', enabled: true, config: {} }
			]
		},
		r: 9,
		pairs: [
			['gen.present', '1'],
			['gen.enabled', 'on'],
			['gen.o_model', 'on'],
			['review.enabled', ''],
			['review.o_model', 'on'],
			['review.v_model', '9007199254740993'],
			['review.o_max_tokens', 'on'],
			['review.v_max_tokens', '1e400'],
			['other.present', '1'],
			['other.enabled', ''],
			['other.o_model', 'on'],
			['meta.present', '1'],
			[
				'meta.name',
				' \ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
			],
			['view.step', 'wordtenders'],
			['view.tab', 'step']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {
				name: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				description: ''
			},
			nodes: [null, null, null, null]
		},
		same: true,
		view: { step: 'wordtenders', tab: 'step' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{ id: 'agent', type: 'generate.agent', enabled: true, config: {} },
				{ id: 'budget', type: 'policy.budget', enabled: true, config: { max_cost: 1.0 } }
			]
		},
		r: 10,
		pairs: [
			['agent.present', '1'],
			['agent.o_max_tokens', ''],
			['agent.v_max_tokens', '5000']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{ id: 'agent', type: 'generate.agent', enabled: true, config: { max_tokens: 5000 } },
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{ id: 'agent', type: 'generate.agent', enabled: true, config: {} },
				{ id: 'budget', type: 'policy.budget', enabled: true, config: { max_cost: 1.0 } }
			]
		},
		r: 10,
		pairs: [
			['agent.present', '1'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', ' a\rb\r\n ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{ id: 'agent', type: 'generate.agent', enabled: true, config: { prompt: ' a\rb\n ' } },
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{ id: 'agent', type: 'generate.agent', enabled: true, config: {} },
				{ id: 'budget', type: 'policy.budget', enabled: true, config: { max_cost: 1.0 } }
			]
		},
		r: 10,
		pairs: [
			['meta.present', '1'],
			['meta.name', ' a\rb '],
			['meta.description', ' a\rb\r\n\r ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'a\rb', description: 'a\rb' },
			nodes: [null, null]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{ id: 'agent', type: 'generate.agent', enabled: true, config: {} },
				{ id: 'budget', type: 'policy.budget', enabled: true, config: { max_cost: 1.0 } }
			]
		},
		r: 10,
		pairs: [
			['budget.present', '1'],
			['budget.o_max_cost', 'on'],
			['budget.v_max_cost', '1'],
			['agent.present', '1'],
			['agent.o_type_instructions', 'on'],
			['agent.k_type_instructions', 'a'],
			['agent.t_type_instructions', ' x\ry ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { type_instructions: { a: 'x\ry' } }
				},
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{ id: 'agent', type: 'generate.agent', enabled: true, config: {} },
				{ id: 'budget', type: 'policy.budget', enabled: true, config: { max_cost: 1.0 } }
			]
		},
		r: 10,
		pairs: [
			['agent.present', '1'],
			['agent.o_type_instructions', 'on'],
			['agent.k_type_instructions', 'a'],
			['agent.k_type_instructions', 'b'],
			['agent.t_type_instructions', 'x']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { type_instructions: { a: 'x' } }
				},
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{
					id: 'find',
					type: 'tool.find_entries',
					enabled: true,
					config: { by_meaning: true, limit: 5 }
				},
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: true,
					config: { max_cost: 1.5, max_turns: 3 }
				}
			]
		},
		r: 10,
		pairs: [
			['meta.present', '1'],
			['meta.name', 'Reader'],
			['meta.description', ''],
			['find.present', '1'],
			['find.enabled', 'on'],
			['find.o_limit', 'on'],
			['find.v_limit', '5'],
			['find.o_by_meaning', 'on'],
			['find.v_by_meaning', 'on'],
			['budget.present', '1'],
			['budget.enabled', 'on'],
			['budget.o_max_turns', 'on'],
			['budget.v_max_turns', '3'],
			['budget.o_max_cost', 'on'],
			['budget.v_max_cost', '1.5']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [null, null]
		},
		same: true,
		view: { step: '', tab: '' }
	}
] as unknown as Sent[];
const PROBLEMS = [
	[422, { detail: {} }, 'None', []],
	[409, { detail: {} }, 'None', []],
	[404, { detail: {} }, 'None', []],
	[409, { detail: [{ loc: ['body', 'x'], msg: 'bad' }] }, 'The pipeline refused it (409).', []],
	[503, 'not json', 'The pipeline refused it (503).', []],
	[
		404,
		{ detail: { code: 'stale_revision', message: 'old' } },
		'The draft was changed meanwhile, in another tab or by another admin: it is shown as it is now. Make your change again.',
		[]
	],
	[500, { detail: { code: '', message: '' } }, '', []],
	[503, { other: 1 }, 'The pipeline refused it (503).', []],
	[400, 'not json', 'The pipeline refused it (400).', []],
	[409, { detail: { code: 0, message: 'say "hi"' } }, 'say "hi"', []],
	[
		422,
		{
			detail: {
				code: 'invalid',
				message: '\u00e9t\u00e9x\\y',
				issues: [{ message: '8\n sp ', severity: 'error', code: 'c', node_id: null, field: null }]
			}
		},
		'\u00e9t\u00e9x\\y',
		[{ message: '8\n sp ', severity: 'error', code: 'c', node_id: null, field: null }]
	],
	[404, { other: 1 }, 'The pipeline refused it (404).', []],
	[422, { detail: { code: 'x', message: '' } }, 'x', []],
	[422, { detail: { code: 'y', message: 0 } }, 'y', []],
	[422, { detail: { code: 'z', message: false } }, 'z', []],
	[422, { detail: { code: null, message: null } }, 'None', []],
	[422, { detail: { code: 'w', message: [] } }, 'w', []]
] as unknown as [number, unknown, string, AgentIssue[]][];
const CANVASES = [
	[[], { at: {}, handles: {}, edges: [], kinds: [], width: 200, height: 60 }],
	[
		[['n0', 'policy', false]],
		{
			at: { n0: [600, 100] },
			handles: { n0: ['left'] },
			edges: [],
			kinds: [],
			width: 800,
			height: 160
		}
	],
	[
		[
			['n0', 'input', false],
			['n1', 'policy', false]
		],
		{
			at: { n0: [300, 0], n1: [600, 100] },
			handles: { n0: ['top', 'bottom'], n1: ['left'] },
			edges: [],
			kinds: [],
			width: 800,
			height: 160
		}
	],
	[
		[
			['n0', 'tool', false],
			['n1', 'generate', false],
			['n2', 'policy', false]
		],
		{
			at: { n1: [300, 0], n0: [600, 50], n2: [600, 150] },
			handles: { n1: ['top', 'bottom', 'right'], n0: ['left'], n2: ['left'] },
			edges: ['M 500 30 C 550 30, 550 80, 600 80', 'M 500 30 C 550 30, 550 180, 600 180'],
			kinds: ['uses', 'uses'],
			width: 800,
			height: 210
		}
	],
	[
		[
			['n0', 'generate', true],
			['n1', 'route', false],
			['n2', 'tool', false],
			['n3', 'tool', true]
		],
		{
			at: { n0: [300, 0], n3: [0, 100], n1: [600, 50], n2: [600, 150] },
			handles: {
				n0: ['top', 'bottom', 'left', 'right'],
				n3: ['right'],
				n1: ['left'],
				n2: ['left']
			},
			edges: [
				'M 300 30 C 250 30, 250 130, 200 130',
				'M 500 30 C 550 30, 550 80, 600 80',
				'M 500 30 C 550 30, 550 180, 600 180'
			],
			kinds: ['uses', 'uses', 'uses'],
			width: 800,
			height: 210
		}
	],
	[
		[
			['n0', 'policy', true],
			['n1', 'route', false],
			['n2', 'generate', true],
			['n3', 'policy', true],
			['n4', 'tool', true]
		],
		{
			at: { n2: [300, 0], n0: [0, 0], n3: [0, 100], n4: [0, 200], n1: [600, 100] },
			handles: {
				n2: ['top', 'bottom', 'left', 'right'],
				n0: ['right'],
				n3: ['right'],
				n4: ['right'],
				n1: ['left']
			},
			edges: [
				'M 300 30 C 250 30, 250 30, 200 30',
				'M 300 30 C 250 30, 250 130, 200 130',
				'M 300 30 C 250 30, 250 230, 200 230',
				'M 500 30 C 550 30, 550 130, 600 130'
			],
			kinds: ['uses', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'output', false],
			['n1', 'policy', true],
			['n2', 'policy', false],
			['n3', 'output', true],
			['n4', 'input', true],
			['n5', 'input', true]
		],
		{
			at: {
				n4: [300, 0],
				n5: [300, 100],
				n0: [300, 200],
				n3: [300, 200],
				n1: [0, 100],
				n2: [600, 100]
			},
			handles: {
				n4: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n0: ['top', 'bottom'],
				n3: ['top', 'bottom'],
				n1: ['right'],
				n2: ['left']
			},
			edges: ['M 400 60 L 400 100', 'M 400 160 L 400 200', 'M 400 260 L 400 200'],
			kinds: ['flow', 'flow', 'flow'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'route', true],
			['n1', 'output', false],
			['n2', 'generate', false],
			['n3', 'generate', false],
			['n4', 'output', false],
			['n5', 'generate', false],
			['n6', 'generate', true]
		],
		{
			at: {
				n2: [300, 0],
				n3: [300, 100],
				n5: [300, 200],
				n6: [300, 200],
				n1: [300, 200],
				n4: [300, 200],
				n0: [0, 100]
			},
			handles: {
				n2: ['top', 'bottom', 'left'],
				n3: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n6: ['top', 'bottom'],
				n1: ['top', 'bottom'],
				n4: ['top', 'bottom'],
				n0: ['right']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 300 30 C 250 30, 250 130, 200 130'
			],
			kinds: ['flow', 'flow', 'flow', 'flow', 'flow', 'uses'],
			width: 500,
			height: 260
		}
	],
	[
		[
			['n0', 'route', false],
			['n1', 'tool', false],
			['n2', 'tool', true],
			['n3', 'generate', false],
			['n4', 'output', true],
			['n5', 'output', false],
			['n6', 'policy', true],
			['n7', 'policy', true]
		],
		{
			at: {
				n3: [300, 0],
				n4: [300, 100],
				n5: [300, 200],
				n2: [0, 0],
				n6: [0, 100],
				n7: [0, 200],
				n0: [600, 50],
				n1: [600, 150]
			},
			handles: {
				n3: ['top', 'bottom', 'left', 'right'],
				n4: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n2: ['right'],
				n6: ['right'],
				n7: ['right'],
				n0: ['left'],
				n1: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 300 30 C 250 30, 250 30, 200 30',
				'M 300 30 C 250 30, 250 130, 200 130',
				'M 300 30 C 250 30, 250 230, 200 230',
				'M 500 30 C 550 30, 550 80, 600 80',
				'M 500 30 C 550 30, 550 180, 600 180'
			],
			kinds: ['flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'policy', false],
			['n1', 'tool', false],
			['n2', 'output', false],
			['n3', 'input', true],
			['n4', 'generate', true],
			['n5', 'generate', true],
			['n6', 'policy', true],
			['n7', 'route', true],
			['n8', 'route', true]
		],
		{
			at: {
				n3: [300, 0],
				n4: [300, 100],
				n5: [300, 200],
				n2: [300, 200],
				n6: [0, 0],
				n7: [0, 100],
				n8: [0, 200],
				n0: [600, 50],
				n1: [600, 150]
			},
			handles: {
				n3: ['top', 'bottom'],
				n4: ['top', 'bottom', 'left', 'right'],
				n5: ['top', 'bottom'],
				n2: ['top', 'bottom'],
				n6: ['right'],
				n7: ['right'],
				n8: ['right'],
				n0: ['left'],
				n1: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 300 130 C 250 130, 250 30, 200 30',
				'M 300 130 C 250 130, 250 130, 200 130',
				'M 300 130 C 250 130, 250 230, 200 230',
				'M 500 130 C 550 130, 550 80, 600 80',
				'M 500 130 C 550 130, 550 180, 600 180'
			],
			kinds: ['flow', 'flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'output', false],
			['n1', 'tool', true],
			['n2', 'policy', false],
			['n3', 'input', false],
			['n4', 'tool', false],
			['n5', 'policy', true],
			['n6', 'policy', true],
			['n7', 'input', false],
			['n8', 'generate', false],
			['n9', 'tool', true]
		],
		{
			at: {
				n3: [300, 0],
				n7: [300, 150],
				n8: [300, 300],
				n0: [300, 300],
				n1: [0, 0],
				n5: [0, 100],
				n6: [0, 200],
				n9: [0, 300],
				n2: [600, 100],
				n4: [600, 200]
			},
			handles: {
				n3: ['top', 'bottom'],
				n7: ['top', 'bottom'],
				n8: ['top', 'bottom', 'left', 'right'],
				n0: ['top', 'bottom'],
				n1: ['right'],
				n5: ['right'],
				n6: ['right'],
				n9: ['right'],
				n2: ['left'],
				n4: ['left']
			},
			edges: [
				'M 400 60 L 400 150',
				'M 400 210 L 400 300',
				'M 400 360 L 400 300',
				'M 300 330 C 250 330, 250 30, 200 30',
				'M 300 330 C 250 330, 250 130, 200 130',
				'M 300 330 C 250 330, 250 230, 200 230',
				'M 300 330 C 250 330, 250 330, 200 330',
				'M 500 330 C 550 330, 550 130, 600 130',
				'M 500 330 C 550 330, 550 230, 600 230'
			],
			kinds: ['flow', 'flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
			width: 800,
			height: 360
		}
	],
	[
		[
			['n0', 'input', true],
			['n1', 'policy', false],
			['n2', 'route', true],
			['n3', 'tool', false],
			['n4', 'generate', false],
			['n5', 'output', false],
			['n6', 'tool', false],
			['n7', 'route', true],
			['n8', 'tool', false],
			['n9', 'tool', true],
			['n10', 'generate', true]
		],
		{
			at: {
				n0: [300, 0],
				n4: [300, 150],
				n10: [300, 300],
				n5: [300, 300],
				n2: [0, 50],
				n7: [0, 150],
				n9: [0, 250],
				n1: [600, 0],
				n3: [600, 100],
				n6: [600, 200],
				n8: [600, 300]
			},
			handles: {
				n0: ['top', 'bottom'],
				n4: ['top', 'bottom', 'left', 'right'],
				n10: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n2: ['right'],
				n7: ['right'],
				n9: ['right'],
				n1: ['left'],
				n3: ['left'],
				n6: ['left'],
				n8: ['left']
			},
			edges: [
				'M 400 60 L 400 150',
				'M 400 210 L 400 300',
				'M 400 360 L 400 300',
				'M 300 180 C 250 180, 250 80, 200 80',
				'M 300 180 C 250 180, 250 180, 200 180',
				'M 300 180 C 250 180, 250 280, 200 280',
				'M 500 180 C 550 180, 550 30, 600 30',
				'M 500 180 C 550 180, 550 130, 600 130',
				'M 500 180 C 550 180, 550 230, 600 230',
				'M 500 180 C 550 180, 550 330, 600 330'
			],
			kinds: ['flow', 'flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
			width: 800,
			height: 360
		}
	],
	[
		[
			['n0', 'output', false],
			['n1', 'route', true],
			['n2', 'generate', true],
			['n3', 'generate', false],
			['n4', 'input', false],
			['n5', 'output', false],
			['n6', 'policy', true],
			['n7', 'output', false],
			['n8', 'generate', true],
			['n9', 'route', false],
			['n10', 'generate', true],
			['n11', 'input', false]
		],
		{
			at: {
				n4: [300, 0],
				n11: [300, 100],
				n2: [300, 200],
				n3: [300, 200],
				n8: [300, 200],
				n10: [300, 200],
				n0: [300, 200],
				n5: [300, 200],
				n7: [300, 200],
				n1: [0, 50],
				n6: [0, 150],
				n9: [600, 100]
			},
			handles: {
				n4: ['top', 'bottom'],
				n11: ['top', 'bottom'],
				n2: ['top', 'bottom', 'left', 'right'],
				n3: ['top', 'bottom'],
				n8: ['top', 'bottom'],
				n10: ['top', 'bottom'],
				n0: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n7: ['top', 'bottom'],
				n1: ['right'],
				n6: ['right'],
				n9: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 300 230 C 250 230, 250 80, 200 80',
				'M 300 230 C 250 230, 250 180, 200 180',
				'M 500 230 C 550 230, 550 130, 600 130'
			],
			kinds: [
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'uses',
				'uses',
				'uses'
			],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'tool', true],
			['n1', 'output', true],
			['n2', 'route', true],
			['n3', 'generate', true],
			['n4', 'generate', true],
			['n5', 'route', true],
			['n6', 'policy', false],
			['n7', 'route', false],
			['n8', 'tool', true],
			['n9', 'tool', true],
			['n10', 'route', false],
			['n11', 'policy', false],
			['n12', 'generate', true],
			['n13', 'tool', false]
		],
		{
			at: {
				n3: [300, 0],
				n4: [300, 200],
				n12: [300, 400],
				n1: [300, 400],
				n0: [0, 0],
				n2: [0, 100],
				n5: [0, 200],
				n8: [0, 300],
				n9: [0, 400],
				n6: [600, 0],
				n7: [600, 100],
				n10: [600, 200],
				n11: [600, 300],
				n13: [600, 400]
			},
			handles: {
				n3: ['top', 'bottom', 'left', 'right'],
				n4: ['top', 'bottom'],
				n12: ['top', 'bottom'],
				n1: ['top', 'bottom'],
				n0: ['right'],
				n2: ['right'],
				n5: ['right'],
				n8: ['right'],
				n9: ['right'],
				n6: ['left'],
				n7: ['left'],
				n10: ['left'],
				n11: ['left'],
				n13: ['left']
			},
			edges: [
				'M 400 60 L 400 200',
				'M 400 260 L 400 400',
				'M 400 460 L 400 400',
				'M 300 30 C 250 30, 250 30, 200 30',
				'M 300 30 C 250 30, 250 130, 200 130',
				'M 300 30 C 250 30, 250 230, 200 230',
				'M 300 30 C 250 30, 250 330, 200 330',
				'M 300 30 C 250 30, 250 430, 200 430',
				'M 500 30 C 550 30, 550 30, 600 30',
				'M 500 30 C 550 30, 550 130, 600 130',
				'M 500 30 C 550 30, 550 230, 600 230',
				'M 500 30 C 550 30, 550 330, 600 330',
				'M 500 30 C 550 30, 550 430, 600 430'
			],
			kinds: [
				'flow',
				'flow',
				'flow',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses'
			],
			width: 800,
			height: 460
		}
	],
	[
		[
			['n0', 'output', false],
			['n1', 'policy', false],
			['n2', 'route', false],
			['n3', 'policy', false],
			['n4', 'generate', true],
			['n5', 'generate', true],
			['n6', 'input', false]
		],
		{
			at: {
				n6: [300, 0],
				n4: [300, 100],
				n5: [300, 200],
				n0: [300, 200],
				n1: [600, 0],
				n2: [600, 100],
				n3: [600, 200]
			},
			handles: {
				n6: ['top', 'bottom'],
				n4: ['top', 'bottom', 'right'],
				n5: ['top', 'bottom'],
				n0: ['top', 'bottom'],
				n1: ['left'],
				n2: ['left'],
				n3: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 500 130 C 550 130, 550 30, 600 30',
				'M 500 130 C 550 130, 550 130, 600 130',
				'M 500 130 C 550 130, 550 230, 600 230'
			],
			kinds: ['flow', 'flow', 'flow', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'route', false],
			['n1', 'policy', true],
			['n2', 'output', true],
			['n3', 'route', false],
			['n4', 'generate', true],
			['n5', 'generate', false],
			['n6', 'output', false]
		],
		{
			at: {
				n4: [300, 0],
				n5: [300, 100],
				n2: [300, 200],
				n6: [300, 200],
				n1: [0, 100],
				n0: [600, 50],
				n3: [600, 150]
			},
			handles: {
				n4: ['top', 'bottom', 'left', 'right'],
				n5: ['top', 'bottom'],
				n2: ['top', 'bottom'],
				n6: ['top', 'bottom'],
				n1: ['right'],
				n0: ['left'],
				n3: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 300 30 C 250 30, 250 130, 200 130',
				'M 500 30 C 550 30, 550 80, 600 80',
				'M 500 30 C 550 30, 550 180, 600 180'
			],
			kinds: ['flow', 'flow', 'flow', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'tool', false],
			['n1', 'output', false],
			['n2', 'input', false]
		],
		{
			at: { n2: [300, 0], n1: [300, 100], n0: [600, 100] },
			handles: { n2: ['top', 'bottom'], n1: ['top', 'bottom'], n0: ['left'] },
			edges: ['M 400 60 L 400 100'],
			kinds: ['flow'],
			width: 800,
			height: 160
		}
	],
	[
		[
			['n0', 'tool', false],
			['n1', 'input', false],
			['n2', 'route', false],
			['n3', 'policy', true],
			['n4', 'route', false],
			['n5', 'generate', false],
			['n6', 'generate', false],
			['n7', 'generate', true],
			['n8', 'route', true],
			['n9', 'generate', false],
			['n10', 'generate', false],
			['n11', 'policy', true],
			['n12', 'tool', false]
		],
		{
			at: {
				n1: [300, 0],
				n5: [300, 150],
				n6: [300, 300],
				n7: [300, 300],
				n9: [300, 300],
				n10: [300, 300],
				n3: [0, 50],
				n8: [0, 150],
				n11: [0, 250],
				n0: [600, 0],
				n2: [600, 100],
				n4: [600, 200],
				n12: [600, 300]
			},
			handles: {
				n1: ['top', 'bottom'],
				n5: ['top', 'bottom', 'left', 'right'],
				n6: ['top', 'bottom'],
				n7: ['top', 'bottom'],
				n9: ['top', 'bottom'],
				n10: ['top', 'bottom'],
				n3: ['right'],
				n8: ['right'],
				n11: ['right'],
				n0: ['left'],
				n2: ['left'],
				n4: ['left'],
				n12: ['left']
			},
			edges: [
				'M 400 60 L 400 150',
				'M 400 210 L 400 300',
				'M 400 360 L 400 300',
				'M 400 360 L 400 300',
				'M 400 360 L 400 300',
				'M 300 180 C 250 180, 250 80, 200 80',
				'M 300 180 C 250 180, 250 180, 200 180',
				'M 300 180 C 250 180, 250 280, 200 280',
				'M 500 180 C 550 180, 550 30, 600 30',
				'M 500 180 C 550 180, 550 130, 600 130',
				'M 500 180 C 550 180, 550 230, 600 230',
				'M 500 180 C 550 180, 550 330, 600 330'
			],
			kinds: [
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses'
			],
			width: 800,
			height: 360
		}
	],
	[
		[
			['n0', 'tool', true],
			['n1', 'route', false],
			['n2', 'input', false],
			['n3', 'output', true],
			['n4', 'policy', false]
		],
		{
			at: { n2: [300, 0], n3: [300, 100], n0: [0, 100], n1: [600, 50], n4: [600, 150] },
			handles: {
				n2: ['top', 'bottom'],
				n3: ['top', 'bottom'],
				n0: ['right'],
				n1: ['left'],
				n4: ['left']
			},
			edges: ['M 400 60 L 400 100'],
			kinds: ['flow'],
			width: 800,
			height: 210
		}
	],
	[
		[
			['n0', 'route', true],
			['n1', 'input', true],
			['n2', 'tool', false],
			['n3', 'policy', false],
			['n4', 'generate', true],
			['n5', 'output', false],
			['n6', 'generate', true],
			['n7', 'generate', true],
			['n8', 'generate', true],
			['n9', 'input', true],
			['n10', 'tool', false],
			['n11', 'generate', true],
			['n12', 'input', true],
			['n13', 'route', true]
		],
		{
			at: {
				n1: [300, 0],
				n9: [300, 100],
				n12: [300, 200],
				n4: [300, 200],
				n6: [300, 200],
				n7: [300, 200],
				n8: [300, 200],
				n11: [300, 200],
				n5: [300, 200],
				n0: [0, 50],
				n13: [0, 150],
				n2: [600, 0],
				n3: [600, 100],
				n10: [600, 200]
			},
			handles: {
				n1: ['top', 'bottom'],
				n9: ['top', 'bottom'],
				n12: ['top', 'bottom'],
				n4: ['top', 'bottom', 'left', 'right'],
				n6: ['top', 'bottom'],
				n7: ['top', 'bottom'],
				n8: ['top', 'bottom'],
				n11: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n0: ['right'],
				n13: ['right'],
				n2: ['left'],
				n3: ['left'],
				n10: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 300 230 C 250 230, 250 80, 200 80',
				'M 300 230 C 250 230, 250 180, 200 180',
				'M 500 230 C 550 230, 550 30, 600 30',
				'M 500 230 C 550 230, 550 130, 600 130',
				'M 500 230 C 550 230, 550 230, 600 230'
			],
			kinds: [
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses'
			],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'input', false],
			['n1', 'route', true],
			['n2', 'route', false],
			['n3', 'generate', true],
			['n4', 'policy', false],
			['n5', 'output', false],
			['n6', 'tool', false],
			['n7', 'input', true],
			['n8', 'route', true],
			['n9', 'generate', false],
			['n10', 'policy', false],
			['n11', 'generate', false],
			['n12', 'generate', false],
			['n13', 'route', false]
		],
		{
			at: {
				n0: [300, 0],
				n7: [300, 200],
				n3: [300, 400],
				n9: [300, 400],
				n11: [300, 400],
				n12: [300, 400],
				n5: [300, 400],
				n1: [0, 150],
				n8: [0, 250],
				n2: [600, 0],
				n4: [600, 100],
				n6: [600, 200],
				n10: [600, 300],
				n13: [600, 400]
			},
			handles: {
				n0: ['top', 'bottom'],
				n7: ['top', 'bottom'],
				n3: ['top', 'bottom', 'left', 'right'],
				n9: ['top', 'bottom'],
				n11: ['top', 'bottom'],
				n12: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n1: ['right'],
				n8: ['right'],
				n2: ['left'],
				n4: ['left'],
				n6: ['left'],
				n10: ['left'],
				n13: ['left']
			},
			edges: [
				'M 400 60 L 400 200',
				'M 400 260 L 400 400',
				'M 400 460 L 400 400',
				'M 400 460 L 400 400',
				'M 400 460 L 400 400',
				'M 400 460 L 400 400',
				'M 300 430 C 250 430, 250 180, 200 180',
				'M 300 430 C 250 430, 250 280, 200 280',
				'M 500 430 C 550 430, 550 30, 600 30',
				'M 500 430 C 550 430, 550 130, 600 130',
				'M 500 430 C 550 430, 550 230, 600 230',
				'M 500 430 C 550 430, 550 330, 600 330',
				'M 500 430 C 550 430, 550 430, 600 430'
			],
			kinds: [
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'flow',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses'
			],
			width: 800,
			height: 460
		}
	],
	[
		[
			['n0', 'generate', false],
			['n1', 'input', false]
		],
		{
			at: { n1: [300, 0], n0: [300, 100] },
			handles: { n1: ['top', 'bottom'], n0: ['top', 'bottom'] },
			edges: ['M 400 60 L 400 100'],
			kinds: ['flow'],
			width: 500,
			height: 160
		}
	],
	[
		[
			['n0', 'policy', true],
			['n1', 'generate', true],
			['n2', 'policy', false],
			['n3', 'generate', false],
			['n4', 'route', false],
			['n5', 'generate', true],
			['n6', 'policy', true],
			['n7', 'policy', false],
			['n8', 'policy', true],
			['n9', 'generate', false],
			['n10', 'route', false],
			['n11', 'input', true],
			['n12', 'policy', false]
		],
		{
			at: {
				n11: [300, 0],
				n1: [300, 200],
				n3: [300, 400],
				n5: [300, 400],
				n9: [300, 400],
				n0: [0, 100],
				n6: [0, 200],
				n8: [0, 300],
				n2: [600, 0],
				n4: [600, 100],
				n7: [600, 200],
				n10: [600, 300],
				n12: [600, 400]
			},
			handles: {
				n11: ['top', 'bottom'],
				n1: ['top', 'bottom', 'left', 'right'],
				n3: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n9: ['top', 'bottom'],
				n0: ['right'],
				n6: ['right'],
				n8: ['right'],
				n2: ['left'],
				n4: ['left'],
				n7: ['left'],
				n10: ['left'],
				n12: ['left']
			},
			edges: [
				'M 400 60 L 400 200',
				'M 400 260 L 400 400',
				'M 400 460 L 400 400',
				'M 400 460 L 400 400',
				'M 300 230 C 250 230, 250 130, 200 130',
				'M 300 230 C 250 230, 250 230, 200 230',
				'M 300 230 C 250 230, 250 330, 200 330',
				'M 500 230 C 550 230, 550 30, 600 30',
				'M 500 230 C 550 230, 550 130, 600 130',
				'M 500 230 C 550 230, 550 230, 600 230',
				'M 500 230 C 550 230, 550 330, 600 330',
				'M 500 230 C 550 230, 550 430, 600 430'
			],
			kinds: [
				'flow',
				'flow',
				'flow',
				'flow',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses',
				'uses'
			],
			width: 800,
			height: 460
		}
	],
	[
		[
			['n0', 'tool', true],
			['n1', 'generate', true],
			['n2', 'tool', true],
			['n3', 'generate', true],
			['n4', 'generate', false],
			['n5', 'generate', false]
		],
		{
			at: {
				n1: [300, 0],
				n3: [300, 100],
				n4: [300, 200],
				n5: [300, 200],
				n0: [0, 50],
				n2: [0, 150]
			},
			handles: {
				n1: ['top', 'bottom', 'left'],
				n3: ['top', 'bottom'],
				n4: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n0: ['right'],
				n2: ['right']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 300 30 C 250 30, 250 80, 200 80',
				'M 300 30 C 250 30, 250 180, 200 180'
			],
			kinds: ['flow', 'flow', 'flow', 'uses', 'uses'],
			width: 500,
			height: 260
		}
	],
	[
		[
			['n0', 'tool', true],
			['n1', 'output', false],
			['n2', 'route', false],
			['n3', 'output', false],
			['n4', 'generate', false],
			['n5', 'input', false],
			['n6', 'tool', true]
		],
		{
			at: {
				n5: [300, 0],
				n4: [300, 100],
				n1: [300, 200],
				n3: [300, 200],
				n0: [0, 50],
				n6: [0, 150],
				n2: [600, 100]
			},
			handles: {
				n5: ['top', 'bottom'],
				n4: ['top', 'bottom', 'left', 'right'],
				n1: ['top', 'bottom'],
				n3: ['top', 'bottom'],
				n0: ['right'],
				n6: ['right'],
				n2: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 300 130 C 250 130, 250 80, 200 80',
				'M 300 130 C 250 130, 250 180, 200 180',
				'M 500 130 C 550 130, 550 130, 600 130'
			],
			kinds: ['flow', 'flow', 'flow', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	]
] as unknown as [[string, string, boolean][], Drawn][];

const editorOf = (p: Page) =>
	editor.editorOf(REGISTRIES[p.r], p.reader, p.base, p.draft, p.step, p.tab);

/** The layout as _canvas gave it: each edge an SVG path, from where our edges meet the cards. */
function drawnOf(layout: Layout): Drawn {
	const { at, handles, width, height } = layout;
	const half = CARD_H / 2;
	const edges = layout.edges.map((e) => {
		const [sx, sy] = at[e.source];
		const [tx, ty] = at[e.target];
		if (e.kind === 'flow') {
			expect([e.sourceHandle, e.targetHandle]).toEqual(['bottom', 'top']);
			return `M ${sx + CARD_W / 2} ${sy + CARD_H} L ${tx + CARD_W / 2} ${ty}`;
		}
		const ax = e.sourceHandle === 'left' ? sx : sx + CARD_W;
		const bx = e.targetHandle === 'right' ? tx + CARD_W : tx;
		const bend = Math.floor((ax + bx) / 2);
		return `M ${ax} ${sy + half} C ${bend} ${sy + half}, ${bend} ${ty + half}, ${bx} ${ty + half}`;
	});
	return { at, handles, edges, kinds: layout.edges.map((e) => e.kind), width, height };
}

describe('the editor, as _context made it', () => {
	it('opens the tab and step Python opened, counts the issues, says what publishing changes', () => {
		for (const p of PAGES) {
			const e = editorOf(p);
			const w = p.want;
			expect([
				e.tab,
				e.selected,
				e.revision,
				e.errors,
				e.warnings,
				e.models,
				e.changes,
				e.groups.map((g) => [g.category, g.steps])
			]).toEqual([
				w.tab,
				w.selected,
				w.revision,
				w.errors,
				w.warnings,
				w.models,
				w.changes,
				w.groups
			]);
		}
	});

	it('shows each step and its settings as _fields did', () => {
		for (const p of PAGES) {
			const steps = editorOf(p).steps.map((s) => ({
				id: s.id,
				category: s.category,
				chip: s.chip,
				errors: s.errors,
				warnings: s.warnings,
				issues: s.issues.map((i) => i.message),
				fields: s.fields.map((f) => [
					f.name,
					f.title,
					f.widget,
					f.target,
					f.own,
					f.value,
					f.inherited,
					f.inherited_text,
					f.min,
					f.max,
					f.decimal,
					f.choices,
					f.text,
					f.issue,
					f.rows,
					f.range
				])
			}));
			expect(steps).toEqual(p.want.steps);
		}
	});

	it('first holds in each control what _editor.html drew', () => {
		for (const p of PAGES) {
			const e = editorOf(p);
			const model = editor.modelOf(e);
			const fields = e.steps.flatMap((s) =>
				s.fields.map((f) => {
					const set = model.steps[s.id].settings[f.name];
					const held =
						f.widget === 'bool'
							? { checked: set.checked }
							: f.widget === 'type_map'
								? { rows: set.rows.map((r) => [r.key, r.text]) }
								: f.widget === 'choice'
									? { choose: editor.choosing(f), value: set.value }
									: f.widget === 'model'
										? { ...editor.modelChoices(f, e.models), value: set.value }
										: { value: set.value };
					return [s.id, f.name, held];
				})
			);
			const line = editor.revisionLine(e.reader);
			const saved =
				line.saved === null
					? ''
					: `, saved ${line.saved}${line.by === null ? '' : ` by ${line.by}`}`;
			expect({
				fields,
				title: editor.titleOf(e),
				name: model.name,
				description: model.description,
				line: `Draft revision ${line.revision}${saved}.`,
				enabled: e.steps.map((s) => [s.id, model.steps[s.id].enabled])
			}).toEqual(p.want.drawn);
		}
	});

	it('lays its cards out as _canvas did', () => {
		for (const p of PAGES) {
			const steps: Placed[] = editorOf(p).steps.map((s) => ({
				id: s.id,
				category: s.category,
				toggleable: s.nt.toggleable
			}));
			expect(drawnOf(layOut(steps))).toEqual(p.want.canvas);
		}
	});
});

describe('the canvas, as _canvas laid it out', () => {
	it('puts each card, its handles and its edges where Python did', () => {
		for (const [nodes, want] of CANVASES) {
			const placed = nodes.map(([id, category, toggleable]) => ({ id, category, toggleable }));
			expect(drawnOf(layOut(placed))).toEqual(want);
		}
	});
});

describe('the draft, as _graph_from_form read the form', () => {
	const formOf = (pairs: [string, string][]) => {
		const data = new FormData();
		for (const [key, value] of pairs) data.append(key, value);
		return editor.formOf(data);
	};

	const storedOf = (f: Sent) => f.draft ?? PAGES[f.p ?? -1].reader.draft;
	const graphOf = (f: Sent) =>
		editor.graphFromForm(
			storedOf(f),
			new Map(REGISTRIES[f.r].node_types.map((nt) => [nt.type, nt])),
			formOf(f.pairs)
		);

	it('sets what the form carries and keeps the rest as stored', () => {
		for (const f of FORMS) {
			const stored = storedOf(f);
			const want = { ...f.graph, nodes: f.graph.nodes.map((n, i) => n ?? stored.nodes[i]) };
			expect(graphOf(f)).toEqual(want);
		}
	});

	it('finds the draft unchanged where Python’s == did', () => {
		for (const f of FORMS) expect(editor.isUnchanged(graphOf(f), storedOf(f))).toBe(f.same);
	});

	it('reads the step and tab the page had open as _view did', () => {
		for (const f of FORMS) expect(editor.viewOf(formOf(f.pairs).get)).toEqual(f.view);
	});

	// A deliberate difference: Python sent a whole number past 2^53 as it was and failed on NaN or
	// an infinity; JSON here cannot carry them, so they are kept as text, as a text that is no
	// number was (the check then says what is wrong with it).
	it('keeps as text a number JSON cannot carry', () => {
		const types = new Map(REGISTRIES[10].node_types.map((nt) => [nt.type, nt]));
		const stored = {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{ id: 'agent', type: 'generate.agent', enabled: true, config: {} },
				{ id: 'budget', type: 'policy.budget', enabled: true, config: {} }
			]
		};
		const read = (step: string, name: string, text: string) =>
			(editor
				.graphFromForm(
					stored,
					types,
					formOf([
						[`${step}.present`, '1'],
						[`${step}.o_${name}`, 'on'],
						[`${step}.v_${name}`, text]
					])
				)
				.nodes.find((n) => n.id === step)?.config ?? {})[name];
		expect(read('agent', 'max_tokens', '9007199254740991')).toBe(9007199254740991);
		expect(read('agent', 'max_tokens', '-9007199254740991')).toBe(-9007199254740991);
		expect(read('agent', 'max_tokens', '9007199254740992')).toBe('9007199254740992');
		expect(read('agent', 'max_tokens', '-9007199254740992')).toBe('-9007199254740992');
		expect(read('budget', 'max_cost', '1e308')).toBe(1e308);
		for (const text of ['inf', '-Infinity', 'nan', '1e309'])
			expect(read('budget', 'max_cost', text), text).toBe(text);
	});
});

describe('a refusal, as _problem read it', () => {
	it('says what the pipeline said, and the issues it named', () => {
		for (const [status, body, text, issues] of PROBLEMS)
			expect(editor.problemOf(status, body)).toEqual([text, issues]);
	});
});
