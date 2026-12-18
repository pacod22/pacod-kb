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
						head_chars: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '',
							'x-widget': 'choice',
							'x-target': 'reading.review_model'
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
						extra: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 1.0 }, { type: 'null' }],
							title: '<b>x</b>'
						}
					},
					title: 'DocumentConfig',
					type: 'object'
				}
			},
			{
				type: 'generate.agent',
				label: '\u0391\u03a3',
				category: 'generate',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: { type: 'number', title: 'Model', 'x-target': 'prompt.reader_agent_system' },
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
							type: 'boolean',
							title: 'Model',
							'x-widget': 'choice',
							'x-target': 'reading.reasoning_effort'
						},
						x_5: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							'x-widget': 'type_map',
							'x-target': 'plain'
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
							title: '\n\ud83d\ude00a & b',
							'x-target': 'reading.type_instructions'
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
						x_4: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 100.0 }, { type: 'null' }],
							title: '',
							'x-target': 'prompt.reader_agent_system'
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
						by_meaning: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Search by meaning too, not only by words',
							'x-target': 'kb_api.find_by_meaning'
						},
						x_0: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 0.5 }, { type: 'null' }],
							'x-widget': 'prompt',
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
						x_4: { type: 'boolean', title: '', 'x-target': '' },
						x_7: {
							type: 'boolean',
							title: 'Model',
							'x-widget': 'choice',
							'x-target': 'prompt.missing'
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
						x_1: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '',
							'x-target': 'reading.review_max_tokens'
						},
						limit: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 100.0 }, { type: 'null' }],
							title: '\u0422\u0435\u0441\u0442x\\yx\\y\tsay "hi"x\\y',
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
						model: { anyOf: [{ type: 'object' }, { type: 'null' }], title: '', 'x-widget': '' },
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
						x_4: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							'x-widget': 'choice',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: 'say "hi"\u0422\u0435\u0441\u0442',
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
						extra: {
							anyOf: [{ type: 'string', enum: ["it's", 'medium'] }, { type: 'null' }],
							title: 'say "hi"\u00e9t\u00e9\n\u0391\u03a3\n93',
							'x-widget': 'prompt',
							'x-target': 'other.thing'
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
						max_turns: { type: 'string', title: '', 'x-target': 'reading.type_instructions' },
						max_cost: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: "\u0391\u03a3\u00e9t\u00e9a & b sp it's",
							'x-target': 'plain'
						},
						attempts: {
							anyOf: [{ maximum: 5, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'Tries of a turn that fails',
							'x-target': 'kb_api.attempts'
						},
						extra: {
							anyOf: [{ type: 'string', enum: ['low'] }, { type: 'null' }],
							'x-widget': 'choice'
						}
					},
					title: 'BudgetConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_agent_system: {
				label: "it'sa & b",
				description: '\u2028',
				default: '\u00e9t\u00e9\u0000\u0391\u03a3tendersx\\yx\\y\u00e9t\u00e9\n19 sp ',
				value: ' sp '
			},
			other: { label: 'x\\y', description: '\u2028\u00e9t\u00e9<b>x</b>', default: '', value: '' }
		},
		models: [
			{ id: 'azure/gpt-5.4', kind: 'chat' },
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
				category: 'route',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						head_chars: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: '\nx\\y\u2028x\\y\n\u000046',
							'x-target': 'plain'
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
						},
						limit: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: '\u0391\u03a3word\u0422\u0435\u0441\u0442\ud83d\ude00x\\ytenders',
							'x-target': 'reading.review_max_tokens'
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
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 100.0 }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'model',
							'x-target': 'plain'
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
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 0.5 }, { type: 'null' }],
							title: "\twordword\u0000a & b4x\\yit's",
							'x-target': 'kb_api.auto_confidence'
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
							type: 'string',
							enum: ['none'],
							title: 'Model',
							'x-widget': '',
							'x-target': 'reading.type_instructions'
						},
						x_6: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: 'wordsay "hi"',
							'x-widget': 'model',
							'x-target': 'prompt.reader_agent_system'
						},
						x_1: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 100.0 }, { type: 'null' }],
							title: ''
						}
					},
					title: 'ReadConfig',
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
					properties: {
						limit: {
							anyOf: [{ type: 'integer', minimum: 1, maximum: 5 }, { type: 'null' }],
							title: 'Model',
							'x-target': 'other.thing'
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
				toggleable: false,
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
						x_5: {
							type: 'integer',
							minimum: 0,
							maximum: 5,
							title: '',
							'x-target': 'reading.reasoning_effort'
						},
						extra: {
							anyOf: [{ type: 'number' }, { type: 'null' }],
							'x-widget': 'type_map',
							'x-target': 'reading.review_max_tokens'
						}
					},
					title: 'ReviewConfig',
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
						max_cost: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: '',
							'x-target': 'kb_api.max_cost'
						},
						attempts: {
							anyOf: [{ maximum: 5, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'Tries of a turn that fails',
							'x-target': 'kb_api.attempts'
						},
						extra: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'prompt.reader_agent_system'
						},
						limit: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 200000 }, { type: 'null' }],
							'x-widget': 'bool',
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
						limit: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'choice',
							'x-target': 'reading.review_model'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_agent_system: {
				label: " sp \u0000it's",
				description: '\u0000\u00e9t\u00e9\n',
				default: '',
				value: ''
			},
			reader_second_opinion_system: {
				label: "it's",
				description: 'x\\ysay "hi"',
				default: '',
				value: ''
			},
			other: {
				label: '<b>x</b>',
				description: 'x\\y',
				default: '<b>x</b>',
				value: 'it\'s\nsay "hi"'
			}
		},
		models: [
			{ id: 'anthropic/claude', kind: 'chat' },
			{ id: 'm<1>', kind: 'chat' }
		]
	},
	{
		template: 'reader',
		node_types: [
			{
				type: 'tool.get_entry',
				label: 'Looking at an entry',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						x_1: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 5 }, { type: 'null' }],
							title: '',
							'x-widget': 'prompt',
							'x-target': 'reading.review_max_tokens'
						}
					},
					title: 'EmptyConfig',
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
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'other.thing'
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
						},
						limit: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							'x-widget': 'prompt',
							'x-target': 'prompt.missing'
						}
					},
					title: 'ReviewConfig',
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
							anyOf: [{ type: 'integer', minimum: 1, maximum: 200000 }, { type: 'null' }],
							title: "72\u2028\nit'sword",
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
				type: 'tool.read_document',
				label: 'Reading on',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_chars: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: 'x\\y<b>x</b>',
							'x-widget': 'type_map',
							'x-target': 'reading.review_max_tokens'
						},
						limit: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'it\'ssay "hi"',
							'x-target': 'prompt.missing'
						},
						extra: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							'x-target': 'runtime.extract_model'
						}
					},
					title: 'ReadConfig',
					type: 'object'
				}
			},
			{
				type: 'input.document',
				label: '<b>x</b>',
				category: 'input',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						head_chars: {
							anyOf: [{ type: 'integer', minimum: 1, maximum: 200000 }, { type: 'null' }],
							'x-target': 'reading.type_instructions'
						},
						use_file_name: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 0.5 }, { type: 'null' }],
							'x-target': 'reading.reasoning_effort'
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
				type: 'policy.budget',
				label: '\nsay "hi"',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_turns: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							'x-widget': 'model',
							'x-target': 'reading.review_model'
						},
						max_cost: {
							anyOf: [{ maximum: 100.0, minimum: 0.01, type: 'number' }, { type: 'null' }],
							title: 'Cost of a reading in USD, at most',
							'x-target': 'kb_api.max_cost'
						},
						attempts: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							'x-target': 'prompt.missing'
						},
						x_5: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							'x-target': 'prompt.reader_agent_system'
						},
						x_7: {
							type: 'string',
							enum: ['none', 'low', "it's"],
							'x-target': 'reading.review_model'
						}
					},
					title: 'BudgetConfig',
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
						max_tokens: {
							anyOf: [{ type: 'number' }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'choice',
							'x-target': 'kb_api.max_cost'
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
							type: 'integer',
							minimum: 1,
							maximum: 200000,
							'x-widget': 'type_map',
							'x-target': 'reading.review_max_tokens'
						},
						extra: {
							type: 'number',
							minimum: 0.0,
							maximum: 100.0,
							title: 'Model',
							'x-target': 'kb_api.auto_confidence'
						}
					},
					title: 'AgentConfig',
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
							type: 'number',
							minimum: 0.0,
							maximum: 100.0,
							title: '',
							'x-target': 'runtime.extract_model'
						},
						suggest: {
							anyOf: [{ maximum: 1.0, minimum: 0.0, type: 'number' }, { type: 'null' }],
							title:
								'Below the first, a person is asked from this confidence on; below it, only reported (0 to 1)',
							'x-target': 'kb_api.suggest_confidence'
						},
						x_8: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							'x-target': 'reading.type_instructions'
						}
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			}
		],
		models: [
			{ id: 'anthropic/claude', kind: 'chat' },
			{ id: "it's", kind: 'chat' }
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
						head_chars: { anyOf: [{ type: 'string' }, { type: 'null' }], 'x-target': 'plain' },
						pdf_text_threshold: {
							anyOf: [{ maximum: 100000, minimum: 0, type: 'integer' }, { type: 'null' }],
							title: 'A PDF with less text than this goes to the model as it is',
							'x-target': 'reading.pdf_text_threshold'
						},
						use_file_name: {
							anyOf: [{ type: 'integer', minimum: 1, maximum: 5 }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'choice'
						},
						use_path: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 5 }, { type: 'null' }],
							'x-widget': 'choice',
							'x-target': 'plain'
						},
						extra: { anyOf: [{ type: 'boolean' }, { type: 'null' }], title: 'Model' },
						limit: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 1.0 }, { type: 'null' }],
							title: '',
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
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						max_tokens: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: 'say "hi"x\\y',
							'x-widget': 'type_map',
							'x-target': 'reading.type_instructions'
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
							anyOf: [{ type: 'integer' }, { type: 'null' }],
							title: 'Model',
							'x-target': ''
						},
						limit: { type: 'integer', 'x-widget': 'bool' }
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
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 5 }, { type: 'null' }],
							title: 'Model'
						},
						x_7: {
							type: 'integer',
							minimum: 1,
							maximum: 5,
							'x-widget': 'type_map',
							'x-target': 'other.thing'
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
						limit: {
							type: 'integer',
							minimum: 1,
							maximum: 5,
							title: '',
							'x-target': 'kb_api.max_cost'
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
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						by_meaning: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Search by meaning too, not only by words',
							'x-target': 'kb_api.find_by_meaning'
						},
						limit: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: '',
							'x-widget': 'type_map',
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
						x_4: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: '11word\u0422\u0435\u0441\u0442\u2028say "hi"',
							'x-widget': 'prompt'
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
							anyOf: [{ maxLength: 255, type: 'string' }, { type: 'null' }],
							title: "Model (blank: the agent's)",
							'x-target': 'reading.review_model',
							'x-widget': 'model'
						},
						max_tokens: {
							anyOf: [{ type: 'integer', minimum: 0, maximum: 200000 }, { type: 'null' }],
							title: '\u0000\n\u0391\u03a367\u2028word',
							'x-widget': 'type_map'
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
						extra: {
							anyOf: [{ type: 'integer', minimum: 1, maximum: 200000 }, { type: 'null' }],
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			},
			{
				type: 'policy.decisions',
				label: "x\\y\t\ud83d\ude00\tit's\ud83d\ude00tenders",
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
						extra: {
							anyOf: [{ type: 'string', enum: ['none', 'low', null, 'medium'] }, { type: 'null' }],
							title: '85say "hi"\n\u0391\u03a3x\\y<b>x</b>',
							'x-widget': 'model',
							'x-target': 'kb_api.max_cost'
						},
						limit: {
							anyOf: [{ type: 'number' }, { type: 'null' }],
							title: '<b>x</b>say "hi"',
							'x-widget': 'bool',
							'x-target': 'reading.reasoning_effort'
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
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: 'tenders',
							'x-target': 'reading.review_max_tokens'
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
			}
		],
		prompts: {
			reader_agent_system: {
				label: '\u2028\u0391\u03a3\u0422\u0435\u0441\u0442',
				description: '\u00e9t\u00e9<b>x</b>',
				default: '\u0422\u0435\u0441\u0442<b>x</b>\n sp \u0422\u0435\u0441\u0442',
				value: '\u0422\u0435\u0441\u0442\u00e9t\u00e9\ud83d\ude00tendersword\n\t\ud83d\ude00'
			},
			other: {
				label: 'tenders',
				description: '\n\ud83d\ude00\ud83d\ude00\n\t\u0391\u03a3\u0422\u0435\u0441\u0442',
				default: '\u0422\u0435\u0441\u0442say "hi"<b>x</b>',
				value: ''
			}
		},
		models: [
			{ id: 'anthropic/claude', kind: 'chat' },
			{ id: 'm<1>', kind: 'chat' }
		]
	},
	{
		template: 'reader',
		node_types: [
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
							type: 'boolean',
							title: '\u0422\u0435\u0441\u0442\u0000\ud83d\ude00<b>x</b>\u0391\u03a3\t<b>x</b>',
							'x-target': 'reading.type_instructions'
						},
						suggest: {
							anyOf: [{ type: 'integer', minimum: 0, maximum: 5 }, { type: 'null' }],
							'x-widget': 'bool'
						},
						limit: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							'x-widget': '',
							'x-target': 'kb_api.auto_confidence'
						},
						extra: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'type_map'
						}
					},
					title: 'DecisionConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_entries',
				label: '\u0391\u03a3 sp tenders',
				category: 'tool',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							type: 'string',
							title: '',
							'x-widget': '',
							'x-target': 'kb_api.auto_confidence'
						},
						x_6: {
							type: 'string',
							enum: ['low'],
							title: '30\u2028\u0422\u0435\u0441\u0442tenders66\u0422\u0435\u0441\u0442',
							'x-target': 'other.thing'
						}
					},
					title: 'FindConfig',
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
							anyOf: [{ type: 'integer' }, { type: 'null' }],
							'x-widget': 'prompt',
							'x-target': 'plain'
						}
					},
					title: 'EmptyConfig',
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
						x_3: {
							anyOf: [{ type: 'number' }, { type: 'null' }],
							title: '',
							'x-widget': 'choice',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'ReadConfig',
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
							anyOf: [{ type: 'integer', minimum: 1, maximum: 200000 }, { type: 'null' }],
							title: '',
							'x-target': 'kb_api.max_cost'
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
						limit: { type: 'object', title: '', 'x-target': 'kb_api.auto_confidence' }
					},
					title: 'DocumentConfig',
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
							'x-widget': 'bool',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'BudgetConfig',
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
							type: 'integer',
							minimum: 1000,
							maximum: 200000,
							title: 'Model',
							'x-widget': 'choice',
							'x-target': ''
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.find_in_document',
				label: 'Finding in the document',
				category: 'tool',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						x_5: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 200000 }, { type: 'null' }],
							title: '',
							'x-target': 'reading.reasoning_effort'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'generate.agent',
				label: 'The agent',
				category: '',
				toggleable: false,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ type: 'number' }, { type: 'null' }],
							'x-target': 'kb_api.auto_confidence'
						},
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Max output tokens of a turn',
							'x-target': 'runtime.extract_max_tokens'
						},
						reasoning_effort: {
							type: 'number',
							minimum: 0.0,
							maximum: 1.0,
							'x-widget': 'type_map',
							'x-target': 'reading.review_max_tokens'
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
						extra: { type: 'object', title: 'Model', 'x-widget': 'bool' }
					},
					title: 'AgentConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: 'tenders',
				category: 'tool',
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'runtime.extract_model'
						},
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: "Max output tokens (blank: the agent's)",
							'x-target': 'reading.review_max_tokens'
						},
						prompt: {
							type: 'object',
							title: '',
							'x-widget': 'model',
							'x-target': 'reading.type_instructions'
						},
						x_1: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 100.0 }, { type: 'null' }],
							title: '',
							'x-widget': 'bool',
							'x-target': 'prompt.reader_agent_system'
						}
					},
					title: 'ReviewConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_agent_system: {
				label: ' sp ',
				description: 'tenders',
				default: ' sp tenders',
				value: 'tenders\u00e9t\u00e9\u0000\ta & ba & b\ud83d\ude00wordtenders'
			},
			reader_second_opinion_system: {
				label: 'x\\y\u0000',
				description: '<b>x</b>',
				default: '',
				value: ''
			},
			other: {
				label: '\u0422\u0435\u0441\u0442',
				description: 'x\\y sp ',
				default: '',
				value: '\u0422\u0435\u0441\u0442<b>x</b>'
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
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 0.5 }, { type: 'null' }],
							title: 'Model',
							'x-target': 'runtime.extract_model'
						},
						pdf_text_threshold: {
							anyOf: [{ maximum: 100000, minimum: 0, type: 'integer' }, { type: 'null' }],
							title: 'A PDF with less text than this goes to the model as it is',
							'x-target': 'reading.pdf_text_threshold'
						},
						use_file_name: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 1.0 }, { type: 'null' }],
							'x-widget': 'choice',
							'x-target': 'reading.reasoning_effort'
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
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '\u0000',
							'x-widget': 'prompt',
							'x-target': 'kb_api.max_cost'
						},
						max_tokens: {
							anyOf: [{ maximum: 200000, minimum: 1000, type: 'integer' }, { type: 'null' }],
							title: 'Max output tokens of a turn',
							'x-target': 'runtime.extract_max_tokens'
						},
						prompt: { anyOf: [{ type: 'boolean' }, { type: 'null' }], title: ' sp a & b' },
						type_instructions: {
							type: 'number',
							'x-widget': 'choice',
							'x-target': 'prompt.missing'
						},
						extra: {
							type: 'integer',
							'x-widget': 'type_map',
							'x-target': 'reading.reasoning_effort'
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
						x_9: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'plain'
						},
						extra: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'other.thing'
						}
					},
					title: 'ReadConfig',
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
							type: 'object',
							title: "\u00e9t\u00e9\u00e9t\u00e9it's",
							'x-widget': 'prompt',
							'x-target': 'reading.review_max_tokens'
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
							anyOf: [{ type: 'string', enum: ['high', "it's", null] }, { type: 'null' }],
							'x-target': 'other.thing'
						},
						x_7: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'runtime.extract_model'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.second_opinion',
				label: '\tword',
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
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '\t sp \u00e9t\u00e9\ud83d\ude00\u0000word sp ',
							'x-widget': '',
							'x-target': 'reading.review_max_tokens'
						},
						required: { anyOf: [{ type: 'object' }, { type: 'null' }], 'x-target': 'plain' },
						extra: {
							anyOf: [{ type: 'string' }, { type: 'null' }],
							title: '',
							'x-widget': '',
							'x-target': 'prompt.reader_agent_system'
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
						limit: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: '',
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
						attempts: {
							anyOf: [{ type: 'number', minimum: 0.0, maximum: 100.0 }, { type: 'null' }],
							title: '\tx\\yx\\yx\\y',
							'x-target': ''
						},
						extra: { type: 'object', title: '', 'x-target': 'reading.type_instructions' }
					},
					title: 'BudgetConfig',
					type: 'object'
				}
			},
			{
				type: 'output.save',
				label: 'Saving',
				category: 'route',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 200000 }, { type: 'null' }],
							'x-widget': 'model',
							'x-target': 'prompt.missing'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_second_opinion_system: {
				label: 'say "hi"',
				description: 'a & b',
				default: '',
				value: ''
			},
			other: { label: '\t\n', description: '\nword\u00e9t\u00e9', default: '', value: '' }
		},
		models: [{ id: 'anthropic/claude', kind: 'chat' }]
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
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'plain'
						},
						use_file_name: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the file name',
							'x-target': 'reading.use_file_name'
						},
						use_path: {
							type: 'number',
							minimum: 0.0,
							maximum: 1.0,
							'x-widget': 'model',
							'x-target': 'reading.review_model'
						},
						limit: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 0.5 }, { type: 'null' }],
							title: '',
							'x-widget': 'type_map',
							'x-target': 'reading.review_model'
						},
						extra: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							'x-widget': 'type_map',
							'x-target': 'reading.type_instructions'
						}
					},
					title: 'DocumentConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.read_document',
				label: 'x\\y\u0000say "hi"',
				category: 'tool',
				toggleable: false,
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
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: "x\\y\u0391\u03a3it's\u00e9t\u00e9x\\y\nit's",
							'x-widget': 'choice',
							'x-target': 'prompt.missing'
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
						limit: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 100.0 }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'prompt'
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
						by_meaning: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: 'Model',
							'x-widget': 'model',
							'x-target': 'prompt.reader_agent_system'
						},
						x_3: { type: 'string', 'x-widget': 'choice', 'x-target': 'reading.type_instructions' }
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
						model: { type: 'boolean', title: 'tenders', 'x-target': 'plain' },
						max_tokens: {
							anyOf: [{ type: 'number', minimum: 0.01, maximum: 1.0 }, { type: 'null' }],
							title: 'a & bword sp say "hi"',
							'x-widget': 'choice',
							'x-target': 'reading.review_model'
						},
						prompt: {
							anyOf: [{ maxLength: 20000, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Instructions',
							'x-prompt-id': 'reader_second_opinion_system',
							'x-target': 'prompt.reader_second_opinion_system',
							'x-widget': 'prompt'
						},
						required: { anyOf: [{ type: 'number', minimum: 0.0, maximum: 1.0 }, { type: 'null' }] },
						limit: { anyOf: [{ type: 'string' }, { type: 'null' }], 'x-target': '' }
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
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: "tendersit's",
							'x-widget': ''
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
						attempts: {
							anyOf: [{ maximum: 5, minimum: 1, type: 'integer' }, { type: 'null' }],
							title: 'Tries of a turn that fails',
							'x-target': 'kb_api.attempts'
						},
						limit: { type: 'boolean', 'x-target': 'prompt.reader_agent_system' },
						x_9: {
							anyOf: [{ type: 'string', enum: [null, 'medium'] }, { type: 'null' }],
							title: '<b>x</b>tenders',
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
					properties: {},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_agent_system: {
				label: "it's\u0391\u03a3a & b",
				description: '',
				default: "x\\y65it's\u0422\u0435\u0441\u0442",
				value: ''
			},
			reader_second_opinion_system: {
				label: 'x\\y',
				description: '\u00e9t\u00e9',
				default: '',
				value: "\u00e9t\u00e9it's\ud83d\ude00\n\u0422\u0435\u0441\u0442 sp tenders"
			},
			other: {
				label: 'word89\u0422\u0435\u0441\u0442',
				description: 'a & b',
				default: '',
				value: ' sp say "hi"'
			}
		},
		models: []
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
							anyOf: [{ type: 'integer' }, { type: 'null' }],
							title: 'a & b\u0000a & b\n\ud83d\ude0086\ud83d\ude00\t',
							'x-target': 'other.thing'
						},
						pdf_text_threshold: {
							anyOf: [{ maximum: 100000, minimum: 0, type: 'integer' }, { type: 'null' }],
							title: 'A PDF with less text than this goes to the model as it is',
							'x-target': 'reading.pdf_text_threshold'
						},
						use_file_name: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: 'Model',
							'x-target': 'prompt.missing'
						},
						use_path: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: 'Read the folder path',
							'x-target': 'reading.use_path'
						},
						x_7: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: '',
							'x-widget': 'model',
							'x-target': 'reading.type_instructions'
						},
						extra: {
							type: 'string',
							title: '',
							'x-widget': 'model',
							'x-target': 'reading.type_instructions'
						}
					},
					title: 'DocumentConfig',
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
						x_2: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: '',
							'x-widget': 'bool',
							'x-target': 'other.thing'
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
							anyOf: [{ type: 'object' }, { type: 'null' }],
							'x-widget': 'prompt',
							'x-target': 'reading.review_max_tokens'
						},
						extra: { anyOf: [{ type: 'string', enum: ['none'] }, { type: 'null' }], title: '' }
					},
					title: 'FindConfig',
					type: 'object'
				}
			},
			{
				type: 'tool.get_entry',
				label: '\u2028\ud83d\ude00',
				category: '',
				toggleable: true,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						limit: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							'x-target': 'kb_api.max_cost'
						},
						x_0: {
							anyOf: [{ type: 'boolean' }, { type: 'null' }],
							title: '',
							'x-widget': 'model',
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
				toggleable: true,
				where: 'pipeline',
				config_schema: {
					additionalProperties: false,
					properties: {
						model: { type: 'string', 'x-widget': 'model', 'x-target': 'kb_api.max_cost' },
						prompt: {
							anyOf: [{ maxLength: 20000, minLength: 1, type: 'string' }, { type: 'null' }],
							title: 'Instructions',
							'x-prompt-id': 'reader_second_opinion_system',
							'x-target': 'prompt.reader_second_opinion_system',
							'x-widget': 'prompt'
						},
						required: {
							anyOf: [{ type: 'string', enum: ['none', 'high'] }, { type: 'null' }],
							title: '<b>x</b>',
							'x-widget': 'bool'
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
				label: '\u2028a & bx\\y',
				category: 'policy',
				toggleable: false,
				where: 'kb-api',
				config_schema: {
					additionalProperties: false,
					properties: {
						auto: {
							anyOf: [{ type: 'object' }, { type: 'null' }],
							title: '\u0000 sp ',
							'x-widget': 'bool',
							'x-target': ''
						},
						suggest: {
							anyOf: [{ type: 'integer', minimum: 1, maximum: 200000 }, { type: 'null' }],
							title: 'Model',
							'x-target': 'prompt.missing'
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
						max_turns: { type: 'string', title: 'Model', 'x-target': 'prompt.missing' },
						attempts: { anyOf: [{ type: 'object' }, { type: 'null' }] },
						limit: {
							anyOf: [{ type: 'integer', minimum: 1000, maximum: 5 }, { type: 'null' }],
							'x-widget': 'type_map'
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
						extra: {
							type: 'object',
							title: "\u0391\u03a3it's\u0422\u0435\u0441\u044242x\\yx\\y",
							'x-widget': 'type_map',
							'x-target': 'plain'
						}
					},
					title: 'EmptyConfig',
					type: 'object'
				}
			}
		],
		prompts: {
			reader_agent_system: {
				label: '93\u0422\u0435\u0441\u0442',
				description: "it's",
				default: '',
				value: '77a & btenders\u0000a & b\u2028 sp a & b'
			},
			reader_second_opinion_system: {
				label: 'say "hi"',
				description: '\u0422\u0435\u0441\u0442a & b',
				default: '\u00e9t\u00e9\tit\'s\n14\u0422\u0435\u0441\u0442\u2028\t\u0000say "hi"',
				value: ''
			},
			other: {
				label: "it's\t",
				description: '\u0000\u0422\u0435\u0441\u0442 sp ',
				default: '',
				value: 'a & bx\\y'
			}
		},
		models: []
	}
] as unknown as AgentRegistry[];
const PAGES = [
	{
		r: 1,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: { name: '', description: '' },
				nodes: [
					{
						id: 'read_doc\n',
						type: 'tool.read_document',
						enabled: true,
						config: { x_6: { "\tit's": '\u00e9t\u00e9' } }
					},
					{ id: 'savetenders', type: 'output.save', enabled: true, config: {} },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { model: -3, max_tokens: 1000, prompt: { n: 3 }, extra: { n: 3 } }
					},
					{
						id: 'budget',
						type: 'policy.budget',
						enabled: false,
						config: { attempts: true, limit: {} }
					},
					{
						id: 'get_entr\u0422\u0435\u0441\u0442',
						type: 'tool.get_entry',
						enabled: true,
						config: {}
					},
					{ id: 'agent', type: 'generate.agent', enabled: false, config: null },
					{
						id: 'find_ent\u00e9t\u00e9',
						type: 'tool.find_entries',
						enabled: false,
						config: { by_meaning: 2.5 }
					},
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{ id: 'step', type: 'unknown.step', enabled: true, config: {} }
				]
			},
			revision: 8,
			published: null,
			dev: null,
			updated_at: '2026-12-18T09:15:42.123+00:00',
			updated_by: 'sub-1',
			issues: [
				{
					code: 'x',
					message: "it's\u0000\n sp ",
					node_id: 'budget',
					field: 'attempts',
					severity: 'error'
				},
				{
					code: 'x',
					message: "it's\u0391\u03a3\u0391\u03a3 sp ",
					node_id: 'agent',
					field: 'prompt',
					severity: 'error'
				},
				{
					code: 'x',
					message: '\u0422\u0435\u0441\u0442say "hi"',
					node_id: 'get_entr\u0422\u0435\u0441\u0442',
					field: 'nope',
					severity: 'warning'
				}
			]
		},
		base: null,
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ step: 'tool.find_entries', on: false },
				{
					target: 'kb_api.review_required',
					value: { tenders: 'Read it\nwell', "a'b": 'x' },
					prod: false
				},
				{ step: 'output.save', on: true },
				{ meta: 'name', value: 'tenders', prod: null }
			]
		},
		step: 'working_',
		tab: 'other',
		want: {
			tab: 'step',
			selected: 'working_',
			revision: 8,
			errors: 2,
			warnings: 1,
			models: ['anthropic/claude', 'm<1>'],
			changes: [
				'Searching the knowledge base: turned off',
				"Second opinion: Required before finishing: never, when a decision is unsure, when much was staged, or always: off \u2192 {'tenders': 'Read it\\nwell', \"a'b\": 'x'}",
				'Saving: turned on',
				"The agent's name: changed"
			],
			groups: [
				['tool', ['read_doc\n']],
				['output', ['savetenders']],
				['tool', ['second_o']],
				['policy', ['budget']],
				['tool', ['get_entr\u0422\u0435\u0441\u0442']],
				['generate', ['agent']],
				['tool', ['find_ent\u00e9t\u00e9', 'working_']]
			],
			steps: [
				{
					id: 'read_doc\n',
					category: 'tool',
					chip: "{\"\\tit's\": '\u00e9t\u00e9'}",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_chars',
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
							['none'],
							false,
							null,
							[],
							null
						],
						[
							'x_6',
							'wordsay "hi"',
							'model',
							'prompt.reader_agent_system',
							true,
							{ "\tit's": '\u00e9t\u00e9' },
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
							'x_1',
							'x_1',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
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
					id: 'savetenders',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Model',
							'choice',
							'reading.review_model',
							false,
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
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: '-3',
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							"Model (blank: the agent's)",
							'model',
							'reading.review_model',
							true,
							-3,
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
							'x_5',
							'x_5',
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
							'extra',
							'extra',
							'type_map',
							'reading.review_max_tokens',
							true,
							{ n: 3 },
							"the agent's limit",
							'',
							null,
							null,
							true,
							[],
							true,
							null,
							[['n', 3]],
							null
						]
					]
				},
				{
					id: 'budget',
					category: 'policy',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_cost',
							'max_cost',
							'bool',
							'kb_api.max_cost',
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
							'attempts',
							'Tries of a turn that fails',
							'number',
							'kb_api.attempts',
							true,
							true,
							'none \u00b7 the default',
							'',
							1,
							5,
							false,
							[],
							false,
							"it's\u0000\n sp ",
							[],
							'From 1 to 5.'
						],
						[
							'extra',
							'Model',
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
						],
						[
							'limit',
							'limit',
							'bool',
							'runtime.extract_model',
							true,
							{},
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
						]
					]
				},
				{
					id: 'get_entr\u0422\u0435\u0441\u0442',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: [],
					fields: [
						[
							'limit',
							'Model',
							'number',
							'other.thing',
							false,
							null,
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
						]
					]
				},
				{
					id: 'agent',
					category: 'generate',
					chip: null,
					errors: 1,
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
							'Model',
							'model',
							'plain',
							false,
							null,
							'none \u00b7 the default',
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
							"it's\u0391\u03a3\u0391\u03a3 sp ",
							[],
							null
						],
						[
							'type_instructions',
							"\twordword\u0000a & b4x\\yit's",
							'number',
							'kb_api.auto_confidence',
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
					id: 'find_ent\u00e9t\u00e9',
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
				}
			],
			canvas: {
				at: {
					agent: [300, 0],
					savetenders: [300, 100],
					'read_doc\n': [0, 0],
					'get_entr\u0422\u0435\u0441\u0442': [0, 100],
					'find_ent\u00e9t\u00e9': [0, 200],
					second_o: [600, 0],
					budget: [600, 100],
					working_: [600, 200]
				},
				handles: {
					agent: ['top', 'bottom', 'left', 'right'],
					savetenders: ['top', 'bottom'],
					'read_doc\n': ['right'],
					'get_entr\u0422\u0435\u0441\u0442': ['right'],
					'find_ent\u00e9t\u00e9': ['right'],
					second_o: ['left'],
					budget: ['left'],
					working_: ['left']
				},
				edges: [
					'M 400 60 L 400 100',
					'M 300 30 C 250 30, 250 30, 200 30',
					'M 300 30 C 250 30, 250 130, 200 130',
					'M 300 30 C 250 30, 250 230, 200 230',
					'M 500 30 C 550 30, 550 30, 600 30',
					'M 500 30 C 550 30, 550 130, 600 130',
					'M 500 30 C 550 30, 550 230, 600 230'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 260
			},
			drawn: {
				fields: [
					['read_doc\n', 'max_chars', { value: '' }],
					[
						'read_doc\n',
						'x_6',
						{
							choose: false,
							other: "{\"\\tit's\": '\u00e9t\u00e9'}",
							value: "{\"\\tit's\": '\u00e9t\u00e9'}"
						}
					],
					['read_doc\n', 'x_1', { value: '' }],
					['savetenders', 'limit', { choose: true, value: '' }],
					['second_o', 'model', { choose: false, other: '-3', value: '-3' }],
					['second_o', 'max_tokens', { value: '1000' }],
					['second_o', 'prompt', { value: "{'n': 3}" }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'x_5', { value: '' }],
					[
						'second_o',
						'extra',
						{
							rows: [
								['n', '3'],
								['', '']
							]
						}
					],
					['budget', 'max_cost', { checked: false }],
					['budget', 'attempts', { value: 'True' }],
					['budget', 'extra', { value: '' }],
					['budget', 'limit', { checked: false }],
					['get_entr\u0422\u0435\u0441\u0442', 'limit', { value: '' }],
					['agent', 'model', { choose: true, other: null, value: '' }],
					['agent', 'max_tokens', { choose: true, other: null, value: '' }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: '' }],
					['agent', 'type_instructions', { value: '' }],
					['find_ent\u00e9t\u00e9', 'by_meaning', { checked: true }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 8, saved 2026-12-18 09:15 by sub-1.',
				enabled: [
					['read_doc\n', true],
					['savetenders', true],
					['second_o', true],
					['budget', false],
					['get_entr\u0422\u0435\u0441\u0442', true],
					['agent', false],
					['find_ent\u00e9t\u00e9', false],
					['working_', true]
				]
			}
		}
	},
	{
		r: 1,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: { name: 'a & b', description: 'word\u0000' },
				nodes: [
					{
						id: 'document',
						type: 'input.document',
						enabled: true,
						config: { head_chars: null, pdf_text_threshold: null, use_path: {}, limit: null }
					},
					{ id: 'agent', type: 'generate.agent', enabled: false, config: null },
					{
						id: 'read_doc',
						type: 'tool.read_document',
						enabled: true,
						config: { max_chars: null }
					},
					{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: null },
					{ id: 'working_\u00e9t\u00e9', type: 'tool.working_set', enabled: false, config: {} },
					{
						id: 'second_o<b>x</b>',
						type: 'tool.second_opinion',
						enabled: true,
						config: { max_tokens: 0, extra: 0.0 }
					},
					{ id: 'budget', type: 'policy.budget', enabled: false, config: { limit: 1 } },
					{ id: 'save', type: 'output.save', enabled: true, config: {} }
				]
			},
			revision: 30,
			published: {
				id: 3,
				number: 19,
				kind: 'release',
				revision: 4,
				note: '\nword',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: null,
			updated_at: '2026-12-18',
			updated_by: '\u0391\u03a3word',
			issues: [
				{
					code: 'x',
					message: "\u0391\u03a3\u0000x\\ya & bit's",
					node_id: 'read_doc',
					field: 'max_chars',
					severity: 'warning'
				},
				{ code: 'x', message: 'a & b', node_id: null, field: null, severity: 'error' },
				{ code: 'x', message: 'a & b', node_id: 'budget', field: 'max_cost', severity: 'error' },
				{
					code: 'x',
					message: '\t\u0422\u0435\u0441\u044258a & b',
					node_id: 'document',
					field: 'pdf_text_threshold',
					severity: 'error'
				},
				{
					code: 'x',
					message: '\u0000\u00e9t\u00e9\u2028a & b\ud83d\ude00',
					node_id: 'budget',
					field: null,
					severity: 'warning'
				}
			]
		},
		base: null,
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ target: 'reading.use_file_name', text: true },
				{ target: 'reading.review_max_tokens', text: true }
			]
		},
		step: 'find_ent',
		tab: 'Step',
		want: {
			tab: 'step',
			selected: 'find_ent',
			revision: 30,
			errors: 3,
			warnings: 2,
			models: ['anthropic/claude', 'm<1>'],
			changes: ['Document: Read the file name: changed', 'Second opinion: : changed'],
			groups: [
				['route', ['document']],
				['generate', ['agent']],
				['tool', ['read_doc', 'find_ent', 'get_entr', 'working_\u00e9t\u00e9', 'second_o<b>x</b>']],
				['policy', ['budget']],
				['output', ['save']]
			],
			steps: [
				{
					id: 'document',
					category: 'route',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'\nx\\y\u2028x\\y\n\u000046',
							'text',
							'plain',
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
							'pdf_text_threshold',
							'A PDF with less text than this goes to the model as it is',
							'number',
							'reading.pdf_text_threshold',
							true,
							null,
							'none \u00b7 the default',
							'',
							0,
							100000,
							false,
							[],
							false,
							'\t\u0422\u0435\u0441\u044258a & b',
							[],
							'From 0 to 100000.'
						],
						[
							'use_file_name',
							'Read the file name',
							'bool',
							'reading.use_file_name',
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
							'use_path',
							'Read the folder path',
							'bool',
							'reading.use_path',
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
							'limit',
							'\u0391\u03a3word\u0422\u0435\u0441\u0442\ud83d\ude00x\\ytenders',
							'bool',
							'reading.review_max_tokens',
							true,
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
							'Model',
							'model',
							'plain',
							false,
							null,
							'none \u00b7 the default',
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
							'type_instructions',
							"\twordword\u0000a & b4x\\yit's",
							'number',
							'kb_api.auto_confidence',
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
					id: 'read_doc',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: [],
					fields: [
						[
							'max_chars',
							'Model',
							'text',
							'reading.type_instructions',
							true,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['none'],
							false,
							"\u0391\u03a3\u0000x\\ya & bit's",
							[],
							null
						],
						[
							'x_6',
							'wordsay "hi"',
							'model',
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
							'x_1',
							'x_1',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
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
							'limit',
							'Model',
							'number',
							'other.thing',
							false,
							null,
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
						]
					]
				},
				{
					id: 'working_\u00e9t\u00e9',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: []
				},
				{
					id: 'second_o<b>x</b>',
					category: 'tool',
					chip: null,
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
						],
						[
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							true,
							0,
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
							'x_5',
							'x_5',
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
							'extra',
							'extra',
							'type_map',
							'reading.review_max_tokens',
							true,
							0.0,
							"the agent's limit",
							'',
							null,
							null,
							true,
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
					errors: 1,
					warnings: 1,
					issues: ['\u0000\u00e9t\u00e9\u2028a & b\ud83d\ude00'],
					fields: [
						[
							'max_cost',
							'max_cost',
							'bool',
							'kb_api.max_cost',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							false,
							'a & b',
							[],
							null
						],
						[
							'attempts',
							'Tries of a turn that fails',
							'number',
							'kb_api.attempts',
							false,
							null,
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
							'extra',
							'Model',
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
						],
						[
							'limit',
							'limit',
							'bool',
							'runtime.extract_model',
							true,
							1,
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
							'Model',
							'choice',
							'reading.review_model',
							false,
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
				at: {
					agent: [300, 0],
					save: [300, 150],
					read_doc: [0, 50],
					find_ent: [0, 150],
					get_entr: [0, 250],
					document: [600, 0],
					'working_\u00e9t\u00e9': [600, 100],
					'second_o<b>x</b>': [600, 200],
					budget: [600, 300]
				},
				handles: {
					agent: ['top', 'bottom', 'left', 'right'],
					save: ['top', 'bottom'],
					read_doc: ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					document: ['left'],
					'working_\u00e9t\u00e9': ['left'],
					'second_o<b>x</b>': ['left'],
					budget: ['left']
				},
				edges: [
					'M 400 60 L 400 150',
					'M 300 30 C 250 30, 250 80, 200 80',
					'M 300 30 C 250 30, 250 180, 200 180',
					'M 300 30 C 250 30, 250 280, 200 280',
					'M 500 30 C 550 30, 550 30, 600 30',
					'M 500 30 C 550 30, 550 130, 600 130',
					'M 500 30 C 550 30, 550 230, 600 230',
					'M 500 30 C 550 30, 550 330, 600 330'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 360
			},
			drawn: {
				fields: [
					['document', 'head_chars', { value: '' }],
					['document', 'pdf_text_threshold', { value: '' }],
					['document', 'use_file_name', { checked: false }],
					['document', 'use_path', { checked: false }],
					['document', 'limit', { checked: false }],
					['agent', 'model', { choose: true, other: null, value: '' }],
					['agent', 'max_tokens', { choose: true, other: null, value: '' }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: '' }],
					['agent', 'type_instructions', { value: '' }],
					['read_doc', 'max_chars', { value: '' }],
					['read_doc', 'x_6', { choose: true, other: null, value: '' }],
					['read_doc', 'x_1', { value: '' }],
					['find_ent', 'by_meaning', { checked: false }],
					['get_entr', 'limit', { value: '' }],
					['second_o<b>x</b>', 'model', { choose: true, other: null, value: '' }],
					['second_o<b>x</b>', 'max_tokens', { value: '0' }],
					['second_o<b>x</b>', 'prompt', { value: '' }],
					['second_o<b>x</b>', 'required', { choose: true, value: '' }],
					['second_o<b>x</b>', 'x_5', { value: '' }],
					['second_o<b>x</b>', 'extra', { rows: [['', '']] }],
					['budget', 'max_cost', { checked: false }],
					['budget', 'attempts', { value: '' }],
					['budget', 'extra', { value: '' }],
					['budget', 'limit', { checked: true }],
					['save', 'limit', { choose: true, value: '' }]
				],
				title: 'a & b',
				name: 'a & b',
				description: 'word\u0000',
				line: 'Draft revision 30, saved 2026-12-18 by \u0391\u03a3word.',
				enabled: [
					['document', true],
					['agent', false],
					['read_doc', true],
					['find_ent', true],
					['get_entr', true],
					['working_\u00e9t\u00e9', false],
					['second_o<b>x</b>', true],
					['budget', false],
					['save', true]
				]
			}
		}
	},
	{
		r: 1,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: null,
				nodes: [
					{
						id: 'document',
						type: 'input.document',
						enabled: true,
						config: {
							use_path: { tenders: 'Read it\nwell', "a'b": 'x' },
							limit: { 'say "hi"': '\u0000\u0422\u0435\u0441\u0442\u0391\u03a3' }
						}
					},
					{
						id: 'agent',
						type: 'generate.agent',
						enabled: true,
						config: {
							model: 'x\\y\u0000',
							reasoning_effort: '',
							type_instructions: { tenders: 'Read it\nwell', "a'b": 'x' }
						}
					},
					{
						id: 'get_entr',
						type: 'tool.get_entry',
						enabled: false,
						config: { limit: { '\u0422\u0435\u0441\u0442\tx\\y': 'word' } }
					},
					{ id: 'working_', type: 'tool.working_set', enabled: false, config: {} },
					{
						id: 'second_ox\\y',
						type: 'tool.second_opinion',
						enabled: true,
						config: { max_tokens: { n: 3 }, x_5: { n: 3 }, extra: { 'x\\y': '\nsay "hi"' } }
					},
					{ id: 'budget', type: 'policy.budget', enabled: true, config: { attempts: { n: 3 } } },
					{ id: 'save', type: 'output.save', enabled: true, config: {} }
				]
			},
			revision: 13,
			published: {
				id: 3,
				number: 8,
				kind: 'release',
				revision: 4,
				note: 'word',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: {
				id: 3,
				number: 8,
				kind: 'release',
				revision: 4,
				note: '\u0422\u0435\u0441\u0442',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: '2026-12-18',
			updated_by: '\u2028\n',
			issues: [
				{ code: 'x', message: "it's", node_id: 'agent', field: 'nope', severity: 'error' },
				{
					code: 'x',
					message: '\u0422\u0435\u0441\u0442x\\y\u2028\ttenders',
					node_id: 'working_',
					field: null,
					severity: 'error'
				},
				{ code: 'x', message: '\n', node_id: 'budget', field: null, severity: 'error' },
				{
					code: 'x',
					message: 'tenders',
					node_id: 'second_ox\\y',
					field: 'max_tokens',
					severity: 'error'
				}
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				plain: 2.5,
				'reading.pdf_text_threshold': 1000,
				'runtime.extract_model': '<b>x</b>',
				'prompt.reader_agent_system': ['a', 'x\\y'],
				'kb_api.auto_confidence': ['a', 'x\\y'],
				'reading.type_instructions': { n: 3 },
				'kb_api.find_by_meaning': 2.5,
				'other.thing': 1,
				'reading.review_model': {},
				'kb_api.max_cost': null,
				'kb_api.attempts': null
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ step: 'tool.second_opinion', on: false },
				{ meta: 'description', value: '', prod: null },
				{ meta: 'description', value: '\u0391\u03a3', prod: null }
			]
		},
		step: '',
		tab: 'agent',
		want: {
			tab: 'agent',
			selected: null,
			revision: 13,
			errors: 4,
			warnings: 0,
			models: ['anthropic/claude', 'm<1>'],
			changes: [
				'Second opinion: turned off',
				"The agent's description: changed",
				"The agent's description: changed"
			],
			groups: [
				['route', ['document']],
				['generate', ['agent']],
				['tool', ['get_entr', 'working_', 'second_ox\\y']],
				['policy', ['budget']],
				['output', ['save']]
			],
			steps: [
				{
					id: 'document',
					category: 'route',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'\nx\\y\u2028x\\y\n\u000046',
							'text',
							'plain',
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
							'pdf_text_threshold',
							'A PDF with less text than this goes to the model as it is',
							'number',
							'reading.pdf_text_threshold',
							false,
							1000,
							'1000 \u00b7 the default',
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
							'use_path',
							'Read the folder path',
							'bool',
							'reading.use_path',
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
							'limit',
							'\u0391\u03a3word\u0422\u0435\u0441\u0442\ud83d\ude00x\\ytenders',
							'bool',
							'reading.review_max_tokens',
							true,
							{ 'say "hi"': '\u0000\u0422\u0435\u0441\u0442\u0391\u03a3' },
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
					id: 'agent',
					category: 'generate',
					chip: 'x\\y\u0000',
					errors: 1,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'model',
							'runtime.extract_model',
							true,
							'x\\y\u0000',
							'<b>x</b> \u00b7 AI Management',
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
							'model',
							'plain',
							false,
							2.5,
							'2.5 \u00b7 the default',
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
							'reasoning_effort',
							"Reasoning effort (blank: the model's own)",
							'choice',
							'reading.reasoning_effort',
							true,
							'',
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
							'Instructions',
							'prompt',
							'prompt.reader_agent_system',
							false,
							['a', 'x\\y'],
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
							'type_instructions',
							"\twordword\u0000a & b4x\\yit's",
							'number',
							'kb_api.auto_confidence',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"['a', 'x\\\\y'] \u00b7 the default",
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
					id: 'get_entr',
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
							'other.thing',
							true,
							{ '\u0422\u0435\u0441\u0442\tx\\y': 'word' },
							'1 \u00b7 the default',
							'',
							1,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 5.'
						]
					]
				},
				{
					id: 'working_',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: ['\u0422\u0435\u0441\u0442x\\y\u2028\ttenders'],
					fields: []
				},
				{
					id: 'second_ox\\y',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							"Model (blank: the agent's)",
							'model',
							'reading.review_model',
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
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							true,
							{ n: 3 },
							"the agent's limit",
							'',
							1000,
							200000,
							false,
							[],
							false,
							'tenders',
							[],
							'From 1000 to 200000.'
						],
						[
							'prompt',
							'Instructions',
							'prompt',
							'prompt.reader_second_opinion_system',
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
							'x_5',
							'x_5',
							'number',
							'reading.reasoning_effort',
							true,
							{ n: 3 },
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
							'extra',
							'extra',
							'type_map',
							'reading.review_max_tokens',
							true,
							{ 'x\\y': '\nsay "hi"' },
							"the agent's limit",
							'',
							null,
							null,
							true,
							[],
							true,
							null,
							[['x\\y', '\nsay "hi"']],
							null
						]
					]
				},
				{
					id: 'budget',
					category: 'policy',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: ['\n'],
					fields: [
						[
							'max_cost',
							'max_cost',
							'bool',
							'kb_api.max_cost',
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
							'attempts',
							'Tries of a turn that fails',
							'number',
							'kb_api.attempts',
							true,
							{ n: 3 },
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
							'extra',
							'Model',
							'text',
							'prompt.reader_agent_system',
							false,
							['a', 'x\\y'],
							"['a', 'x\\\\y'] \u00b7 AI Management's Prompts",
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
							'bool',
							'runtime.extract_model',
							false,
							'<b>x</b>',
							'<b>x</b> \u00b7 AI Management',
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
					id: 'save',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Model',
							'choice',
							'reading.review_model',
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
						]
					]
				}
			],
			canvas: {
				at: {
					agent: [300, 0],
					save: [300, 150],
					get_entr: [0, 150],
					document: [600, 0],
					working_: [600, 100],
					'second_ox\\y': [600, 200],
					budget: [600, 300]
				},
				handles: {
					agent: ['top', 'bottom', 'left', 'right'],
					save: ['top', 'bottom'],
					get_entr: ['right'],
					document: ['left'],
					working_: ['left'],
					'second_ox\\y': ['left'],
					budget: ['left']
				},
				edges: [
					'M 400 60 L 400 150',
					'M 300 30 C 250 30, 250 180, 200 180',
					'M 500 30 C 550 30, 550 30, 600 30',
					'M 500 30 C 550 30, 550 130, 600 130',
					'M 500 30 C 550 30, 550 230, 600 230',
					'M 500 30 C 550 30, 550 330, 600 330'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 360
			},
			drawn: {
				fields: [
					['document', 'head_chars', { value: '2.5' }],
					['document', 'pdf_text_threshold', { value: '1000' }],
					['document', 'use_file_name', { checked: false }],
					['document', 'use_path', { checked: true }],
					['document', 'limit', { checked: true }],
					['agent', 'model', { choose: false, other: 'x\\y\u0000', value: 'x\\y\u0000' }],
					['agent', 'max_tokens', { choose: false, other: '2.5', value: '2.5' }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: "['a', 'x\\\\y']" }],
					['agent', 'type_instructions', { value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}" }],
					['get_entr', 'limit', { value: "{'\u0422\u0435\u0441\u0442\\tx\\\\y': 'word'}" }],
					['second_ox\\y', 'model', { choose: true, other: null, value: '' }],
					['second_ox\\y', 'max_tokens', { value: "{'n': 3}" }],
					['second_ox\\y', 'prompt', { value: '' }],
					['second_ox\\y', 'required', { choose: true, value: '' }],
					['second_ox\\y', 'x_5', { value: "{'n': 3}" }],
					[
						'second_ox\\y',
						'extra',
						{
							rows: [
								['x\\y', '\nsay "hi"'],
								['', '']
							]
						}
					],
					['budget', 'max_cost', { checked: false }],
					['budget', 'attempts', { value: "{'n': 3}" }],
					['budget', 'extra', { value: "['a', 'x\\\\y']" }],
					['budget', 'limit', { checked: true }],
					['save', 'limit', { choose: true, value: '' }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 13, saved 2026-12-18 by \u2028\n.',
				enabled: [
					['document', true],
					['agent', true],
					['get_entr', false],
					['working_', false],
					['second_ox\\y', true],
					['budget', true],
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
				meta: { name: '', description: '<b>x</b>\u00e9t\u00e9x\\y<b>x</b><b>x</b>' },
				nodes: [
					{ id: 'document', type: 'input.document', enabled: true, config: null },
					{
						id: 'agent',
						type: 'generate.agent',
						enabled: true,
						config: {
							reasoning_effort: { tenders: 'Read it\nwell', "a'b": 'x' },
							x_5: { '\na & b': '\t' }
						}
					},
					{
						id: 'read_doc',
						type: 'tool.read_document',
						enabled: true,
						config: { max_chars: { n: 3 } }
					},
					{
						id: 'find_entsay "hi"',
						type: 'tool.find_entries',
						enabled: true,
						config: { x_0: true }
					},
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: null },
					{
						id: 'working_\u0422\u0435\u0441\u0442',
						type: 'tool.working_set',
						enabled: false,
						config: {}
					},
					{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: null },
					{ id: 'decision<b>x</b>', type: 'policy.decisions', enabled: true, config: {} },
					{ id: 'step', type: 'unknown.step', enabled: false, config: {} }
				]
			},
			revision: 17,
			published: null,
			dev: null,
			updated_at: null,
			updated_by: 'say "hi"',
			issues: [
				{
					code: 'x',
					message: 'tendersa & b',
					node_id: 'decision<b>x</b>',
					field: null,
					severity: 'error'
				},
				{
					code: 'x',
					message: '\u00e9t\u00e9tenders',
					node_id: 'get_entr',
					field: 'nope',
					severity: 'error'
				},
				{
					code: 'x',
					message: 'a & b\u0391\u03a3',
					node_id: 'decision<b>x</b>',
					field: null,
					severity: 'warning'
				},
				{
					code: 'x',
					message: '\ud83d\ude00\u2028\ntendersx\\y',
					node_id: 'get_entr',
					field: 'nope',
					severity: 'warning'
				}
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'reading.review_model': {},
				'reading.pdf_text_threshold': -7,
				'reading.use_file_name': { tenders: 'x\\y' },
				'prompt.reader_agent_system': '',
				'runtime.extract_max_tokens': { '\t': "it'sit's" },
				'reading.reasoning_effort': { tenders: 'Read it\nwell', "a'b": 'x' },
				plain: 2.5,
				'kb_api.find_by_meaning': {},
				'prompt.missing': 2,
				'kb_api.review_required': '\u0391\u03a3tenders\u0000\u0422\u0435\u0441\u0442',
				'kb_api.suggest_confidence': 1e-5,
				'other.thing': ['a', '\n\u0000'],
				'kb_api.attempts': { n: 3 }
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ meta: 'description', value: 'tenders', prod: null },
				{ step: 'input.document', on: false }
			]
		},
		step: 'find_entsay "hi"',
		tab: '',
		want: {
			tab: 'step',
			selected: 'find_entsay "hi"',
			revision: 17,
			errors: 2,
			warnings: 2,
			models: ['azure/gpt-5.4', 'm<1>', 'anthropic/claude'],
			changes: ["The agent's description: changed", 'Document: turned off'],
			groups: [
				['input', ['document']],
				['generate', ['agent']],
				[
					'tool',
					[
						'read_doc',
						'find_entsay "hi"',
						'get_entr',
						'working_\u0422\u0435\u0441\u0442',
						'second_o'
					]
				],
				['policy', ['decision<b>x</b>']]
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
							'choice',
							'reading.review_model',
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
							'pdf_text_threshold',
							'A PDF with less text than this goes to the model as it is',
							'number',
							'reading.pdf_text_threshold',
							false,
							-7,
							'-7 \u00b7 the default',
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
							{ tenders: 'x\\y' },
							"{'tenders': 'x\\\\y'} \u00b7 the default",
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
							'<b>x</b>',
							'number',
							'',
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
							'number',
							'prompt.reader_agent_system',
							false,
							'',
							" \u00b7 AI Management's Prompts",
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
							'max_tokens',
							'Max output tokens of a turn',
							'number',
							'runtime.extract_max_tokens',
							false,
							{ '\t': "it'sit's" },
							"{'\\t': \"it'sit's\"} \u00b7 AI Management",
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
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 the default",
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
							'Instructions',
							'prompt',
							'prompt.reader_agent_system',
							false,
							' sp ',
							"the text in AI Management's Prompts",
							' sp ',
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
							'type_instructions',
							'Model',
							'choice',
							'reading.reasoning_effort',
							false,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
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
						],
						[
							'x_5',
							'x_5',
							'type_map',
							'plain',
							true,
							{ '\na & b': '\t' },
							'2.5 \u00b7 the default',
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[['\na & b', '\t']],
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
							'\n\ud83d\ude00a & b',
							'number',
							'reading.type_instructions',
							true,
							{ n: 3 },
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
					id: 'find_entsay "hi"',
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
							'x_0',
							'x_0',
							'prompt',
							'',
							true,
							true,
							"the text in AI Management's Prompts",
							'',
							0.01,
							0.5,
							true,
							[],
							true,
							null,
							[],
							'From 0.01 to 0.5.'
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
							'x_4',
							'x_4',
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
							'x_7',
							'Model',
							'choice',
							'prompt.missing',
							false,
							2,
							"2 \u00b7 AI Management's Prompts",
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
					id: 'working_\u0422\u0435\u0441\u0442',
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
							'reading.review_max_tokens',
							false,
							{ '\t': "it'sit's" },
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
							'limit',
							'\u0422\u0435\u0441\u0442x\\yx\\y\tsay "hi"x\\y',
							'number',
							'prompt.reader_agent_system',
							false,
							'',
							" \u00b7 AI Management's Prompts",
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
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'model',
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
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							false,
							{ '\t': "it'sit's" },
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
							'\u0391\u03a3tenders\u0000\u0422\u0435\u0441\u0442',
							'\u0391\u03a3tenders\u0000\u0422\u0435\u0441\u0442 \u00b7 the default',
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
							'x_4',
							'x_4',
							'choice',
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
					id: 'decision<b>x</b>',
					category: 'policy',
					chip: null,
					errors: 1,
					warnings: 1,
					issues: ['tendersa & b', 'a & b\u0391\u03a3'],
					fields: [
						[
							'suggest',
							'Below the first, a person is asked from this confidence on; below it, only reported (0 to 1)',
							'number',
							'kb_api.suggest_confidence',
							false,
							1e-5,
							'1e-05 \u00b7 the default',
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
							'extra',
							'say "hi"\u00e9t\u00e9\n\u0391\u03a3\n93',
							'prompt',
							'other.thing',
							false,
							['a', '\n\u0000'],
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							["it's", 'medium'],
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
					agent: [300, 150],
					read_doc: [0, 0],
					'find_entsay "hi"': [0, 100],
					get_entr: [0, 200],
					'decision<b>x</b>': [0, 300],
					'working_\u0422\u0435\u0441\u0442': [600, 100],
					second_o: [600, 200]
				},
				handles: {
					document: ['top', 'bottom'],
					agent: ['top', 'bottom', 'left', 'right'],
					read_doc: ['right'],
					'find_entsay "hi"': ['right'],
					get_entr: ['right'],
					'decision<b>x</b>': ['right'],
					'working_\u0422\u0435\u0441\u0442': ['left'],
					second_o: ['left']
				},
				edges: [
					'M 400 60 L 400 150',
					'M 300 180 C 250 180, 250 30, 200 30',
					'M 300 180 C 250 180, 250 130, 200 130',
					'M 300 180 C 250 180, 250 230, 200 230',
					'M 300 180 C 250 180, 250 330, 200 330',
					'M 500 180 C 550 180, 550 130, 600 130',
					'M 500 180 C 550 180, 550 230, 600 230'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 360
			},
			drawn: {
				fields: [
					['document', 'head_chars', { choose: true, value: '' }],
					['document', 'pdf_text_threshold', { value: '-7' }],
					['document', 'use_file_name', { checked: true }],
					['document', 'extra', { value: '' }],
					['agent', 'model', { value: '' }],
					['agent', 'max_tokens', { value: "{'\\t': \"it'sit's\"}" }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: ' sp ' }],
					['agent', 'type_instructions', { choose: true, value: '' }],
					[
						'agent',
						'x_5',
						{
							rows: [
								['\na & b', '\t'],
								['', '']
							]
						}
					],
					['read_doc', 'max_chars', { value: "{'n': 3}" }],
					['find_entsay "hi"', 'by_meaning', { checked: false }],
					['find_entsay "hi"', 'x_0', { value: 'True' }],
					['get_entr', 'x_4', { checked: false }],
					['get_entr', 'x_7', { choose: true, value: '' }],
					['working_\u0422\u0435\u0441\u0442', 'x_1', { value: "{'\\t': \"it'sit's\"}" }],
					['working_\u0422\u0435\u0441\u0442', 'limit', { value: '' }],
					['second_o', 'model', { value: '' }],
					['second_o', 'max_tokens', { value: "{'\\t': \"it'sit's\"}" }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'x_4', { choose: true, value: '' }],
					['decision<b>x</b>', 'suggest', { value: '1e-05' }],
					['decision<b>x</b>', 'extra', { value: "['a', '\\n\\x00']" }]
				],
				title: 'Reader',
				name: '',
				description: '<b>x</b>\u00e9t\u00e9x\\y<b>x</b><b>x</b>',
				line: 'Draft revision 17.',
				enabled: [
					['document', true],
					['agent', true],
					['read_doc', true],
					['find_entsay "hi"', true],
					['get_entr', true],
					['working_\u0422\u0435\u0441\u0442', false],
					['second_o', true],
					['decision<b>x</b>', true]
				]
			}
		}
	},
	{
		r: 7,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: null,
				nodes: [
					{ id: 'document', type: 'input.document', enabled: true, config: { head_chars: 1000 } },
					{ id: 'read_doc', type: 'tool.read_document', enabled: false, config: {} },
					{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: {} },
					{
						id: 'find_ent',
						type: 'tool.find_entries',
						enabled: true,
						config: { limit: { tenders: 'Read it\nwell', "a'b": 'x' } }
					},
					{
						id: 'get_entrsay "hi"',
						type: 'tool.get_entry',
						enabled: true,
						config: { limit: {}, x_0: { tenders: 'Read it\nwell', "a'b": 'x' } }
					},
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { prompt: 2.5, many: [1, 'a'] }
					},
					{ id: 'budget', type: 'policy.budget', enabled: true, config: {} }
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
					message: "68\u2028\u0000it's",
					node_id: 'find_ent',
					field: 'limit',
					severity: 'warning'
				},
				{
					code: 'x',
					message: '\u0391\u03a3\u00e9t\u00e9\u0000a & b',
					node_id: 'budget',
					field: 'attempts',
					severity: 'warning'
				},
				{ code: 'x', message: '1430', node_id: 'budget', field: null, severity: 'error' }
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'other.thing': null,
				'reading.pdf_text_threshold': 2.5,
				'prompt.missing': '',
				'reading.use_path': { n: 3 },
				'reading.type_instructions': ['a', 'x\\y'],
				'kb_api.find_limit': 1,
				'reading.review_max_tokens': { tenders: '\u00e9t\u00e9' },
				'prompt.reader_second_opinion_system': true,
				'kb_api.review_many': 128000,
				plain: { tenders: '9096\ud83d\ude00\u0422\u0435\u0441\u0442' }
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ step: 'policy.decisions', on: true },
				{ target: 'plain', value: {}, prod: null },
				{ target: 'kb_api.review_many', text: true }
			]
		},
		step: 'read_doc',
		tab: 'test',
		want: {
			tab: 'test',
			selected: 'read_doc',
			revision: 0,
			errors: 1,
			warnings: 2,
			models: [],
			changes: [
				'\u2028a & bx\\y: turned on',
				"Saving: \u0391\u03a3it's\u0422\u0435\u0441\u044242x\\yx\\y: none \u2192 none",
				'Second opinion: What counts as much: entries and links staged: changed'
			],
			groups: [
				['input', ['document']],
				['tool', ['read_doc', 'find_in_', 'find_ent', 'get_entrsay "hi"', 'second_o']],
				['policy', ['budget']]
			],
			steps: [
				{
					id: 'document',
					category: 'input',
					chip: "['a', 'x\\\\y']",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'a & b\u0000a & b\n\ud83d\ude0086\ud83d\ude00\t',
							'number',
							'other.thing',
							true,
							1000,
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
							false,
							2.5,
							'2.5 \u00b7 the default',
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
							'Model',
							'text',
							'prompt.missing',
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
							'use_path',
							'Read the folder path',
							'bool',
							'reading.use_path',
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
							'x_7',
							'x_7',
							'model',
							'reading.type_instructions',
							false,
							['a', 'x\\y'],
							"['a', 'x\\\\y'] \u00b7 the default",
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
							'model',
							'reading.type_instructions',
							false,
							['a', 'x\\y'],
							"['a', 'x\\\\y'] \u00b7 the default",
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
							'Characters one call reads, at most',
							'number',
							'kb_api.read_max_chars',
							false,
							null,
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
							'x_2',
							'x_2',
							'bool',
							'other.thing',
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
					warnings: 1,
					issues: [],
					fields: [
						[
							'limit',
							'Entries one search finds, at most',
							'number',
							'kb_api.find_limit',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							'1 \u00b7 the default',
							'',
							1,
							50,
							false,
							[],
							false,
							"68\u2028\u0000it's",
							[],
							'From 1 to 50.'
						],
						[
							'by_meaning',
							'by_meaning',
							'prompt',
							'reading.review_max_tokens',
							false,
							{ tenders: '\u00e9t\u00e9' },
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
							'extra',
							'extra',
							'text',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['none'],
							false,
							null,
							[],
							null
						]
					]
				},
				{
					id: 'get_entrsay "hi"',
					category: 'tool',
					chip: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'limit',
							'bool',
							'kb_api.max_cost',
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
							'x_0',
							'x_0',
							'model',
							'reading.type_instructions',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"['a', 'x\\\\y'] \u00b7 the default",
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
							'model',
							'model',
							'kb_api.max_cost',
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
							'Instructions',
							'prompt',
							'prompt.reader_second_opinion_system',
							true,
							2.5,
							"the text in AI Management's Prompts",
							'\u00e9t\u00e9\tit\'s\n14\u0422\u0435\u0441\u0442\u2028\t\u0000say "hi"',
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
							'<b>x</b>',
							'bool',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['none', 'high'],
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
							[1, 'a'],
							'128000 \u00b7 the default',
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
					id: 'budget',
					category: 'policy',
					chip: null,
					errors: 1,
					warnings: 1,
					issues: ['1430'],
					fields: [
						[
							'max_turns',
							'Model',
							'text',
							'prompt.missing',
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
							'attempts',
							'attempts',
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
							'\u0391\u03a3\u00e9t\u00e9\u0000a & b',
							[],
							null
						],
						[
							'limit',
							'limit',
							'type_map',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							1000,
							5,
							false,
							[],
							true,
							null,
							[],
							'From 1000 to 5.'
						]
					]
				}
			],
			canvas: {
				at: {
					document: [300, 0],
					read_doc: [0, 0],
					find_ent: [0, 100],
					'get_entrsay "hi"': [0, 200],
					second_o: [0, 300],
					budget: [0, 400],
					find_in_: [600, 200]
				},
				handles: {
					document: ['top', 'bottom'],
					read_doc: ['right'],
					find_ent: ['right'],
					'get_entrsay "hi"': ['right'],
					second_o: ['right'],
					budget: ['right'],
					find_in_: ['left']
				},
				edges: [],
				kinds: [],
				width: 800,
				height: 460
			},
			drawn: {
				fields: [
					['document', 'head_chars', { value: '1000' }],
					['document', 'pdf_text_threshold', { value: '2.5' }],
					['document', 'use_file_name', { value: '' }],
					['document', 'use_path', { checked: true }],
					[
						'document',
						'x_7',
						{ choose: false, other: "['a', 'x\\\\y']", value: "['a', 'x\\\\y']" }
					],
					[
						'document',
						'extra',
						{ choose: false, other: "['a', 'x\\\\y']", value: "['a', 'x\\\\y']" }
					],
					['read_doc', 'max_chars', { value: '' }],
					['read_doc', 'x_2', { checked: false }],
					['find_ent', 'limit', { value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}" }],
					['find_ent', 'by_meaning', { value: "{'tenders': '\u00e9t\u00e9'}" }],
					['find_ent', 'extra', { value: '' }],
					['get_entrsay "hi"', 'limit', { checked: false }],
					[
						'get_entrsay "hi"',
						'x_0',
						{
							choose: false,
							other: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}",
							value: "{'tenders': 'Read it\\nwell', \"a'b\": 'x'}"
						}
					],
					['second_o', 'model', { choose: true, other: null, value: '' }],
					['second_o', 'prompt', { value: '2.5' }],
					['second_o', 'required', { checked: false }],
					['second_o', 'many', { value: "[1, 'a']" }],
					['budget', 'max_turns', { value: '' }],
					['budget', 'attempts', { value: '' }],
					['budget', 'limit', { rows: [['', '']] }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 0.',
				enabled: [
					['document', true],
					['read_doc', false],
					['find_in_', true],
					['find_ent', true],
					['get_entrsay "hi"', true],
					['second_o', true],
					['budget', true]
				]
			}
		}
	},
	{
		r: 1,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: {
					name: "\nit's\u0422\u0435\u0441\u0442",
					description: 'say "hi"96a & b\t\u2028tenders\ud83d\ude00\u0391\u03a3'
				},
				nodes: [
					{
						id: 'document',
						type: 'input.document',
						enabled: true,
						config: { use_path: ['a', ''], limit: '' }
					},
					{ id: 'agent', type: 'generate.agent', enabled: true, config: {} },
					{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { x_6: false } },
					{ id: 'get_entra & b', type: 'tool.get_entry', enabled: true, config: { limit: 1 } },
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { x_5: "it's\n", extra: { tenders: 'Read it\nwell', "a'b": 'x' } }
					},
					{
						id: 'budget',
						type: 'policy.budget',
						enabled: true,
						config: { max_cost: { 'x\\y\ud83d\ude00': '\u0000\t\u202896' } }
					},
					{ id: 'save', type: 'output.save', enabled: true, config: { limit: ['a', '3'] } },
					{ id: 'step', type: 'unknown.step', enabled: true, config: {} }
				]
			},
			revision: 1,
			published: null,
			dev: {
				id: 3,
				number: 14,
				kind: 'release',
				revision: 4,
				note: 'a & b',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: '2026-12-18T09:15:42.123+00:00',
			updated_by: '',
			issues: [
				{ code: 'x', message: '\nsay "hi"', node_id: 'working_', field: null, severity: 'error' },
				{
					code: 'x',
					message: 'say "hi"a & b',
					node_id: 'second_o',
					field: 'prompt',
					severity: 'warning'
				},
				{ code: 'x', message: 'tenders\n', node_id: 'step', field: null, severity: 'error' },
				{
					code: 'x',
					message: '\u2028\u00e9t\u00e9\u0000\u2028\ud83d\ude00a & bx\\y',
					node_id: null,
					field: null,
					severity: 'error'
				},
				{
					code: 'x',
					message: "it's sp \u0391\u03a3word",
					node_id: 'read_doc',
					field: null,
					severity: 'error'
				}
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				plain: { word: '' },
				'reading.pdf_text_threshold': ['a', '\u0000'],
				'reading.use_file_name': { '<b>x</b>': '\u2028 sp \ud83d\ude0045' },
				'reading.use_path': 2.5,
				'reading.review_max_tokens': false,
				'reading.reasoning_effort': { tenders: 'Read it\nwell', "a'b": 'x' },
				'kb_api.auto_confidence': 1e-5,
				'reading.type_instructions': null,
				'kb_api.find_by_meaning': 2.5,
				'other.thing': [1, 'a'],
				'reading.review_model': null,
				'prompt.reader_second_opinion_system': [1, 'a'],
				'kb_api.review_required': '',
				'kb_api.attempts': 4000
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ meta: 'name', value: '\u0000', prod: null },
				{ target: 'reading.review_model', value: { '\ud83d\ude00a & b': '' }, prod: {} },
				{ step: 'tool.working_set', on: true },
				{ target: 'prompt.x', text: true }
			]
		},
		step: 'working_',
		tab: 'Step',
		want: {
			tab: 'step',
			selected: 'working_',
			revision: 1,
			errors: 4,
			warnings: 1,
			models: ['anthropic/claude', 'm<1>'],
			changes: [
				"The agent's name: changed",
				"Saving: Model: none \u2192 {'\ud83d\ude00a & b': ''}",
				'Staging: turned on',
				'prompt.x: changed'
			],
			groups: [
				['route', ['document']],
				['generate', ['agent']],
				['tool', ['read_doc', 'get_entra & b', 'working_', 'second_o']],
				['policy', ['budget']],
				['output', ['save']]
			],
			steps: [
				{
					id: 'document',
					category: 'route',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'\nx\\y\u2028x\\y\n\u000046',
							'text',
							'plain',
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
						],
						[
							'pdf_text_threshold',
							'A PDF with less text than this goes to the model as it is',
							'number',
							'reading.pdf_text_threshold',
							false,
							['a', '\u0000'],
							"['a', '\\x00'] \u00b7 the default",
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
							{ '<b>x</b>': '\u2028 sp \ud83d\ude0045' },
							"{'<b>x</b>': '\\u2028 sp \ud83d\ude0045'} \u00b7 the default",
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
							['a', ''],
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
							'limit',
							'\u0391\u03a3word\u0422\u0435\u0441\u0442\ud83d\ude00x\\ytenders',
							'bool',
							'reading.review_max_tokens',
							true,
							'',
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
					id: 'agent',
					category: 'generate',
					chip: "{'word': ''}",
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
							'Model',
							'model',
							'plain',
							false,
							{ word: '' },
							"{'word': ''} \u00b7 the default",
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
							'reasoning_effort',
							"Reasoning effort (blank: the model's own)",
							'choice',
							'reading.reasoning_effort',
							false,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 the default",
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
							'type_instructions',
							"\twordword\u0000a & b4x\\yit's",
							'number',
							'kb_api.auto_confidence',
							false,
							1e-5,
							'1e-05 \u00b7 the default',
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
					id: 'read_doc',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: ["it's sp \u0391\u03a3word"],
					fields: [
						[
							'max_chars',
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
							['none'],
							false,
							null,
							[],
							null
						],
						[
							'x_6',
							'wordsay "hi"',
							'model',
							'prompt.reader_agent_system',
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
						],
						[
							'x_1',
							'x_1',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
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
					id: 'get_entra & b',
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
							'other.thing',
							true,
							1,
							"[1, 'a'] \u00b7 the default",
							'',
							1,
							5,
							false,
							[],
							false,
							null,
							[],
							'From 1 to 5.'
						]
					]
				},
				{
					id: 'working_',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: ['\nsay "hi"'],
					fields: []
				},
				{
					id: 'second_o',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: [],
					fields: [
						[
							'model',
							"Model (blank: the agent's)",
							'model',
							'reading.review_model',
							false,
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
						],
						[
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							false,
							false,
							'off \u00b7 the default',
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
							[1, 'a'],
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							[],
							true,
							'say "hi"a & b',
							[],
							null
						],
						[
							'required',
							'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'choice',
							'kb_api.review_required',
							false,
							'',
							' \u00b7 the default',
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
							'x_5',
							'x_5',
							'number',
							'reading.reasoning_effort',
							true,
							"it's\n",
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 the default",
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
							'extra',
							'extra',
							'type_map',
							'reading.review_max_tokens',
							true,
							{ tenders: 'Read it\nwell', "a'b": 'x' },
							'off \u00b7 the default',
							'',
							null,
							null,
							true,
							[],
							true,
							null,
							[
								["a'b", 'x'],
								['tenders', 'Read it\nwell']
							],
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
							'max_cost',
							'max_cost',
							'bool',
							'kb_api.max_cost',
							true,
							{ 'x\\y\ud83d\ude00': '\u0000\t\u202896' },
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
							'attempts',
							'Tries of a turn that fails',
							'number',
							'kb_api.attempts',
							false,
							4000,
							'4000 \u00b7 the default',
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
						],
						[
							'limit',
							'limit',
							'bool',
							'runtime.extract_model',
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
							'Model',
							'choice',
							'reading.review_model',
							true,
							['a', '3'],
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
				at: {
					agent: [300, 0],
					save: [300, 150],
					read_doc: [0, 100],
					'get_entra & b': [0, 200],
					document: [600, 0],
					working_: [600, 100],
					second_o: [600, 200],
					budget: [600, 300]
				},
				handles: {
					agent: ['top', 'bottom', 'left', 'right'],
					save: ['top', 'bottom'],
					read_doc: ['right'],
					'get_entra & b': ['right'],
					document: ['left'],
					working_: ['left'],
					second_o: ['left'],
					budget: ['left']
				},
				edges: [
					'M 400 60 L 400 150',
					'M 300 30 C 250 30, 250 130, 200 130',
					'M 300 30 C 250 30, 250 230, 200 230',
					'M 500 30 C 550 30, 550 30, 600 30',
					'M 500 30 C 550 30, 550 130, 600 130',
					'M 500 30 C 550 30, 550 230, 600 230',
					'M 500 30 C 550 30, 550 330, 600 330'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 360
			},
			drawn: {
				fields: [
					['document', 'head_chars', { value: "{'word': ''}" }],
					['document', 'pdf_text_threshold', { value: "['a', '\\x00']" }],
					['document', 'use_file_name', { checked: true }],
					['document', 'use_path', { checked: true }],
					['document', 'limit', { checked: false }],
					['agent', 'model', { choose: true, other: null, value: '' }],
					['agent', 'max_tokens', { choose: false, other: "{'word': ''}", value: "{'word': ''}" }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: '' }],
					['agent', 'type_instructions', { value: '1e-05' }],
					['read_doc', 'max_chars', { value: '' }],
					['read_doc', 'x_6', { choose: true, other: null, value: '' }],
					['read_doc', 'x_1', { value: '' }],
					['get_entra & b', 'limit', { value: '1' }],
					['second_o', 'model', { choose: true, other: null, value: '' }],
					['second_o', 'max_tokens', { value: 'False' }],
					['second_o', 'prompt', { value: "[1, 'a']" }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'x_5', { value: "it's\n" }],
					[
						'second_o',
						'extra',
						{
							rows: [
								["a'b", 'x'],
								['tenders', 'Read it\nwell'],
								['', '']
							]
						}
					],
					['budget', 'max_cost', { checked: true }],
					['budget', 'attempts', { value: '4000' }],
					['budget', 'extra', { value: '' }],
					['budget', 'limit', { checked: false }],
					['save', 'limit', { choose: true, value: '' }]
				],
				title: "\nit's\u0422\u0435\u0441\u0442",
				name: "\nit's\u0422\u0435\u0441\u0442",
				description: 'say "hi"96a & b\t\u2028tenders\ud83d\ude00\u0391\u03a3',
				line: 'Draft revision 1, saved 2026-12-18 09:15.',
				enabled: [
					['document', true],
					['agent', true],
					['read_doc', true],
					['get_entra & b', true],
					['working_', true],
					['second_o', true],
					['budget', true],
					['save', true]
				]
			}
		}
	},
	{
		r: 1,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: null,
				nodes: [
					{
						id: 'document',
						type: 'input.document',
						enabled: true,
						config: { head_chars: true, use_file_name: '1\u00e9t\u00e9say "hi"' }
					},
					{ id: 'agent', type: 'generate.agent', enabled: true, config: { max_tokens: '' } },
					{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: {} },
					{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { limit: { n: 3 } } },
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { max_tokens: '', x_5: 4000, extra: {} }
					},
					{ id: 'budget', type: 'policy.budget', enabled: false, config: {} },
					{ id: 'save', type: 'output.save', enabled: false, config: { limit: false } }
				]
			},
			revision: 18,
			published: {
				id: 3,
				number: 2,
				kind: 'release',
				revision: 4,
				note: '',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: {
				id: 3,
				number: 18,
				kind: 'release',
				revision: 4,
				note: "\u0000it's",
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: 'T1T2T3',
			updated_by: '',
			issues: [
				{ code: 'x', message: '\n<b>x</b>', node_id: 'get_entr', field: 'limit', severity: 'error' }
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'reading.pdf_text_threshold': 0,
				'reading.use_file_name': { tenders: 'Read it\nwell', "a'b": 'x' },
				'reading.use_path': { '\u0000': "it'stenders" },
				'reading.review_max_tokens': { 'x\\y': '\u0422\u0435\u0441\u0442' },
				'runtime.extract_model': '',
				'reading.reasoning_effort': 2.5,
				'prompt.reader_agent_system': {},
				'kb_api.auto_confidence': 2.75,
				'other.thing': false,
				'reading.review_model': null,
				'prompt.reader_second_opinion_system': 2.5,
				'kb_api.attempts': { 'a & b\u0422\u0435\u0441\u0442': '\u0422\u0435\u0441\u0442' }
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ target: 'reading.reasoning_effort', value: { '20': 'x\\y sp 98' }, prod: ['a', ' sp '] },
				{ target: 'other.thing', value: [1, 'a'], prod: 1000 },
				{ target: 'kb_api.review_required', value: 0, prod: true }
			]
		},
		step: 'agent',
		tab: 'step',
		want: {
			tab: 'step',
			selected: 'agent',
			revision: 18,
			errors: 1,
			warnings: 0,
			models: ['anthropic/claude', 'm<1>'],
			changes: [
				"Second opinion: : ['a', ' sp '] \u2192 {'20': 'x\\\\y sp 98'}",
				"Looking at an entry: Model: 1000 \u2192 [1, 'a']",
				'Second opinion: Required before finishing: never, when a decision is unsure, when much was staged, or always: on \u2192 0'
			],
			groups: [
				['route', ['document']],
				['generate', ['agent']],
				['tool', ['read_doc', 'find_ent', 'get_entr', 'working_', 'second_o']],
				['policy', ['budget']],
				['output', ['save']]
			],
			steps: [
				{
					id: 'document',
					category: 'route',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'\nx\\y\u2028x\\y\n\u000046',
							'text',
							'plain',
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
							'pdf_text_threshold',
							'A PDF with less text than this goes to the model as it is',
							'number',
							'reading.pdf_text_threshold',
							false,
							0,
							'0 \u00b7 the default',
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
							'1\u00e9t\u00e9say "hi"',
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
						],
						[
							'use_path',
							'Read the folder path',
							'bool',
							'reading.use_path',
							false,
							{ '\u0000': "it'stenders" },
							"{'\\x00': \"it'stenders\"} \u00b7 the default",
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
							'\u0391\u03a3word\u0422\u0435\u0441\u0442\ud83d\ude00x\\ytenders',
							'bool',
							'reading.review_max_tokens',
							false,
							{ 'x\\y': '\u0422\u0435\u0441\u0442' },
							"{'x\\\\y': '\u0422\u0435\u0441\u0442'} \u00b7 the default",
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
							'',
							' \u00b7 AI Management',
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
							'model',
							'plain',
							true,
							'',
							'none \u00b7 the default',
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
							'reasoning_effort',
							"Reasoning effort (blank: the model's own)",
							'choice',
							'reading.reasoning_effort',
							false,
							2.5,
							'2.5 \u00b7 the default',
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
							'type_instructions',
							"\twordword\u0000a & b4x\\yit's",
							'number',
							'kb_api.auto_confidence',
							false,
							2.75,
							'2.75 \u00b7 the default',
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
							'text',
							'reading.type_instructions',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['none'],
							false,
							null,
							[],
							null
						],
						[
							'x_6',
							'wordsay "hi"',
							'model',
							'prompt.reader_agent_system',
							false,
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
						],
						[
							'x_1',
							'x_1',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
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
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Model',
							'number',
							'other.thing',
							true,
							{ n: 3 },
							'off \u00b7 the default',
							'',
							1,
							5,
							false,
							[],
							false,
							'\n<b>x</b>',
							[],
							'From 1 to 5.'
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
							"Model (blank: the agent's)",
							'model',
							'reading.review_model',
							false,
							'',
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
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							true,
							'',
							"{'x\\\\y': '\u0422\u0435\u0441\u0442'} \u00b7 the default",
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
							2.5,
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
							'x_5',
							'x_5',
							'number',
							'reading.reasoning_effort',
							true,
							4000,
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
						],
						[
							'extra',
							'extra',
							'type_map',
							'reading.review_max_tokens',
							true,
							{},
							"{'x\\\\y': '\u0422\u0435\u0441\u0442'} \u00b7 the default",
							'',
							null,
							null,
							true,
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
							'max_cost',
							'max_cost',
							'bool',
							'kb_api.max_cost',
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
							'attempts',
							'Tries of a turn that fails',
							'number',
							'kb_api.attempts',
							false,
							{ 'a & b\u0422\u0435\u0441\u0442': '\u0422\u0435\u0441\u0442' },
							"{'a & b\u0422\u0435\u0441\u0442': '\u0422\u0435\u0441\u0442'} \u00b7 the default",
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
							'text',
							'prompt.reader_agent_system',
							false,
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
						],
						[
							'limit',
							'limit',
							'bool',
							'runtime.extract_model',
							false,
							'',
							' \u00b7 AI Management',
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
					id: 'save',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Model',
							'choice',
							'reading.review_model',
							true,
							false,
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
				at: {
					agent: [300, 0],
					save: [300, 150],
					read_doc: [0, 50],
					find_ent: [0, 150],
					get_entr: [0, 250],
					document: [600, 0],
					working_: [600, 100],
					second_o: [600, 200],
					budget: [600, 300]
				},
				handles: {
					agent: ['top', 'bottom', 'left', 'right'],
					save: ['top', 'bottom'],
					read_doc: ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					document: ['left'],
					working_: ['left'],
					second_o: ['left'],
					budget: ['left']
				},
				edges: [
					'M 400 60 L 400 150',
					'M 300 30 C 250 30, 250 80, 200 80',
					'M 300 30 C 250 30, 250 180, 200 180',
					'M 300 30 C 250 30, 250 280, 200 280',
					'M 500 30 C 550 30, 550 30, 600 30',
					'M 500 30 C 550 30, 550 130, 600 130',
					'M 500 30 C 550 30, 550 230, 600 230',
					'M 500 30 C 550 30, 550 330, 600 330'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 360
			},
			drawn: {
				fields: [
					['document', 'head_chars', { value: 'True' }],
					['document', 'pdf_text_threshold', { value: '0' }],
					['document', 'use_file_name', { checked: true }],
					['document', 'use_path', { checked: true }],
					['document', 'limit', { checked: true }],
					['agent', 'model', { choose: true, other: null, value: '' }],
					['agent', 'max_tokens', { choose: true, other: null, value: '' }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: '' }],
					['agent', 'type_instructions', { value: '2.75' }],
					['read_doc', 'max_chars', { value: '' }],
					['read_doc', 'x_6', { choose: true, other: null, value: '' }],
					['read_doc', 'x_1', { value: '' }],
					['find_ent', 'by_meaning', { checked: false }],
					['get_entr', 'limit', { value: "{'n': 3}" }],
					['second_o', 'model', { choose: true, other: null, value: '' }],
					['second_o', 'max_tokens', { value: '' }],
					['second_o', 'prompt', { value: '2.5' }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'x_5', { value: '4000' }],
					['second_o', 'extra', { rows: [['', '']] }],
					['budget', 'max_cost', { checked: false }],
					[
						'budget',
						'attempts',
						{ value: "{'a & b\u0422\u0435\u0441\u0442': '\u0422\u0435\u0441\u0442'}" }
					],
					['budget', 'extra', { value: '{}' }],
					['budget', 'limit', { checked: false }],
					['save', 'limit', { choose: true, value: '' }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 18, saved  1 2 3.',
				enabled: [
					['document', true],
					['agent', true],
					['read_doc', true],
					['find_ent', true],
					['get_entr', true],
					['working_', true],
					['second_o', true],
					['budget', false],
					['save', false]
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
					{ id: 'decision', type: 'policy.decisions', enabled: true, config: null },
					{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
					{ id: 'budget<b>x</b>', type: 'policy.budget', enabled: true, config: {} },
					{
						id: 'agent67x\\y',
						type: 'generate.agent',
						enabled: true,
						config: { max_tokens: true, reasoning_effort: {}, extra: 4 }
					},
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: { model: { tenders: 'Read it\nwell', "a'b": 'x' } }
					},
					{
						id: 'read_doc',
						type: 'tool.read_document',
						enabled: true,
						config: { max_chars: 0, x_3: -3.0 }
					},
					{ id: 'document', type: 'input.document', enabled: false, config: {} }
				]
			},
			revision: 3,
			published: null,
			dev: {
				id: 3,
				number: 8,
				kind: 'release',
				revision: 4,
				note: 'x\\ysay "hi"',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: 'T1T2T3',
			updated_by: '',
			issues: [
				{
					code: 'x',
					message: "\u0000\u2028\u2028it'sword",
					node_id: 'read_doc',
					field: null,
					severity: 'error'
				},
				{
					code: 'x',
					message: '\u0391\u03a3word\n\u2028\ud83d\ude00',
					node_id: 'read_doc',
					field: null,
					severity: 'warning'
				},
				{
					code: 'x',
					message: 'say "hi"\t',
					node_id: 'agent67x\\y',
					field: null,
					severity: 'error'
				},
				{
					code: 'x',
					message: '\u0391\u03a3\u0422\u0435\u0441\u0442a & b',
					node_id: 'budget<b>x</b>',
					field: 'max_turns',
					severity: 'error'
				},
				{ code: 'x', message: 'x\\y', node_id: 'agent67x\\y', field: null, severity: 'error' }
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'other.thing': null,
				plain: 4000,
				'kb_api.read_max_chars': null,
				'prompt.reader_agent_system': ['a', 'tenders'],
				'reading.head_chars': false,
				'reading.use_file_name': '',
				'kb_api.max_turns': 128000,
				'reading.reasoning_effort': 1000,
				'runtime.extract_max_tokens': -2
			}
		},
		draft: { source: 'draft', version: null, values: {}, diff_vs_prod: [] },
		step: 'get_entr',
		tab: 'agent',
		want: {
			tab: 'agent',
			selected: 'get_entr',
			revision: 3,
			errors: 4,
			warnings: 1,
			models: ['m<1>', 'anthropic/claude'],
			changes: [],
			groups: [
				['policy', ['decision']],
				['tool', ['find_in_', 'get_entr']],
				['policy', ['budget<b>x</b>']],
				['generate', ['agent67x\\y']],
				['tool', ['working_', 'second_o', 'read_doc']],
				['input', ['document']]
			],
			steps: [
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
							'\u0422\u0435\u0441\u0442\u0000\ud83d\ude00<b>x</b>\u0391\u03a3\t<b>x</b>',
							'bool',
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
							'suggest',
							'suggest',
							'bool',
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
						],
						[
							'limit',
							'limit',
							'text',
							'kb_api.auto_confidence',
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
							'x_5',
							'x_5',
							'number',
							'reading.reasoning_effort',
							false,
							1000,
							'1000 \u00b7 the default',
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
							'limit',
							'Model',
							'choice',
							'',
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
						]
					]
				},
				{
					id: 'budget<b>x</b>',
					category: 'policy',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: [],
					fields: [
						[
							'max_turns',
							'Turns of the model, at most',
							'number',
							'kb_api.max_turns',
							false,
							128000,
							'128000 \u00b7 the default',
							'',
							3,
							200,
							false,
							[],
							false,
							'\u0391\u03a3\u0422\u0435\u0441\u0442a & b',
							[],
							'From 3 to 200.'
						],
						[
							'max_cost',
							'Cost of a reading in USD, at most',
							'number',
							'kb_api.max_cost',
							false,
							null,
							'none \u00b7 the default',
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
							'attempts',
							'bool',
							'prompt.reader_agent_system',
							false,
							['a', 'tenders'],
							"['a', 'tenders'] \u00b7 AI Management's Prompts",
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
					id: 'agent67x\\y',
					category: 'generate',
					chip: null,
					errors: 2,
					warnings: 0,
					issues: ['say "hi"\t', 'x\\y'],
					fields: [
						[
							'model',
							'model',
							'number',
							'kb_api.auto_confidence',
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
						],
						[
							'max_tokens',
							'Max output tokens of a turn',
							'number',
							'runtime.extract_max_tokens',
							true,
							true,
							'-2 \u00b7 AI Management',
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
							'reading.review_max_tokens',
							true,
							{},
							"the agent's limit",
							'',
							0.0,
							1.0,
							true,
							[],
							true,
							null,
							[],
							'From 0.0 to 1.0.'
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
							'Model',
							'bool',
							'',
							true,
							4,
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
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'extra',
							'extra',
							'prompt',
							'plain',
							false,
							4000,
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
							'bool',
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
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							false,
							true,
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
							'prompt',
							'model',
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
							'x_1',
							'x_1',
							'bool',
							'prompt.reader_agent_system',
							false,
							['a', 'tenders'],
							"['a', 'tenders'] \u00b7 AI Management's Prompts",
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
					id: 'read_doc',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 1,
					issues: ["\u0000\u2028\u2028it'sword", '\u0391\u03a3word\n\u2028\ud83d\ude00'],
					fields: [
						[
							'max_chars',
							'Characters one call reads, at most',
							'number',
							'kb_api.read_max_chars',
							true,
							0,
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
							'x_3',
							'x_3',
							'choice',
							'prompt.reader_agent_system',
							true,
							-3.0,
							"['a', 'tenders'] \u00b7 AI Management's Prompts",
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
							false,
							'off \u00b7 the default',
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
							'number',
							'kb_api.max_cost',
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
							'use_file_name',
							'Read the file name',
							'bool',
							'reading.use_file_name',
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
						],
						[
							'limit',
							'limit',
							'text',
							'kb_api.auto_confidence',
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
					'agent67x\\y': [300, 150],
					get_entr: [0, 50],
					second_o: [0, 150],
					read_doc: [0, 250],
					decision: [600, 0],
					find_in_: [600, 100],
					'budget<b>x</b>': [600, 200],
					working_: [600, 300]
				},
				handles: {
					document: ['top', 'bottom'],
					'agent67x\\y': ['top', 'bottom', 'left', 'right'],
					get_entr: ['right'],
					second_o: ['right'],
					read_doc: ['right'],
					decision: ['left'],
					find_in_: ['left'],
					'budget<b>x</b>': ['left'],
					working_: ['left']
				},
				edges: [
					'M 400 60 L 400 150',
					'M 300 180 C 250 180, 250 80, 200 80',
					'M 300 180 C 250 180, 250 180, 200 180',
					'M 300 180 C 250 180, 250 280, 200 280',
					'M 500 180 C 550 180, 550 30, 600 30',
					'M 500 180 C 550 180, 550 130, 600 130',
					'M 500 180 C 550 180, 550 230, 600 230',
					'M 500 180 C 550 180, 550 330, 600 330'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 360
			},
			drawn: {
				fields: [
					['decision', 'auto', { checked: false }],
					['decision', 'suggest', { checked: false }],
					['decision', 'limit', { value: '' }],
					['decision', 'extra', { rows: [['', '']] }],
					['find_in_', 'x_5', { value: '1000' }],
					['get_entr', 'limit', { choose: true, value: '' }],
					['budget<b>x</b>', 'max_turns', { value: '128000' }],
					['budget<b>x</b>', 'max_cost', { value: '' }],
					['budget<b>x</b>', 'attempts', { checked: true }],
					['agent67x\\y', 'model', { value: '' }],
					['agent67x\\y', 'max_tokens', { value: 'True' }],
					['agent67x\\y', 'reasoning_effort', { rows: [['', '']] }],
					['agent67x\\y', 'type_instructions', { rows: [['', '']] }],
					['agent67x\\y', 'extra', { checked: true }],
					['working_', 'extra', { value: '4000' }],
					['second_o', 'model', { checked: true }],
					['second_o', 'max_tokens', { value: 'True' }],
					['second_o', 'prompt', { choose: true, other: null, value: '' }],
					['second_o', 'x_1', { checked: true }],
					['read_doc', 'max_chars', { value: '0' }],
					['read_doc', 'x_3', { choose: true, value: '' }],
					['document', 'head_chars', { value: 'False' }],
					['document', 'pdf_text_threshold', { value: '' }],
					['document', 'use_file_name', { checked: false }],
					['document', 'use_path', { checked: false }],
					['document', 'limit', { value: '' }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 3, saved  1 2 3.',
				enabled: [
					['decision', true],
					['find_in_', true],
					['get_entr', true],
					['budget<b>x</b>', true],
					['agent67x\\y', true],
					['working_', true],
					['second_o', true],
					['read_doc', true],
					['document', false]
				]
			}
		}
	},
	{
		r: 7,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: { name: '\u000028\u2028', description: 'a & b sp ' },
				nodes: [
					{ id: 'savetenders', type: 'output.save', enabled: true, config: {} },
					{ id: 'document\ud83d\ude00', type: 'input.document', enabled: true, config: null },
					{ id: 'find_in_\u0000', type: 'tool.find_in_document', enabled: true, config: {} },
					{ id: 'read_doc', type: 'tool.read_document', enabled: false, config: {} },
					{
						id: 'find_ent sp ',
						type: 'tool.find_entries',
						enabled: true,
						config: { limit: true, by_meaning: { '\u0000\t': '\u0000\u2028x\\y' }, extra: true }
					},
					{ id: 'decision', type: 'policy.decisions', enabled: true, config: { suggest: 3 } },
					{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: { many: -7 } }
				]
			},
			revision: 11,
			published: {
				id: 3,
				number: 13,
				kind: 'release',
				revision: 4,
				note: 'word\u0422\u0435\u0441\u0442',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: null,
			updated_at: '',
			updated_by: 'sub-1',
			issues: [
				{
					code: 'x',
					message: '\ud83d\ude00\u0000word',
					node_id: null,
					field: null,
					severity: 'warning'
				},
				{
					code: 'x',
					message: "x\\y\u0422\u0435\u0441\u0442\ud83d\ude00it's",
					node_id: 'find_ent sp ',
					field: 'extra',
					severity: 'error'
				},
				{
					code: 'x',
					message: 'x\\y\u0000\u0391\u03a3 sp ',
					node_id: 'decision',
					field: 'auto',
					severity: 'error'
				},
				{ code: 'x', message: "it's", node_id: 'find_ent sp ', field: null, severity: 'warning' },
				{
					code: 'x',
					message: 'tenders',
					node_id: 'find_in_\u0000',
					field: 'nope',
					severity: 'error'
				}
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'prompt.missing': false,
				'reading.use_path': true,
				'reading.type_instructions': '',
				'kb_api.read_max_chars': -4,
				'kb_api.find_limit': null,
				'reading.review_max_tokens': {},
				'kb_api.max_cost': '',
				'prompt.reader_second_opinion_system': 2.5,
				'kb_api.review_many': { tenders: 'Read it\nwell', "a'b": 'x' },
				plain: { tenders: '\ud83d\ude00\u2028\u00e9t\u00e9' }
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ target: 'kb_api.max_cost', value: 2.5, prod: 2.5 },
				{ meta: 'name', value: '', prod: null },
				{ step: 'tool.get_entry', on: false },
				{ target: 'reading.review_max_tokens', value: true, prod: null },
				{ target: 'kb_api.find_limit', text: true }
			]
		},
		step: 'nope',
		tab: 'Step',
		want: {
			tab: 'agent',
			selected: null,
			revision: 11,
			errors: 3,
			warnings: 2,
			models: [],
			changes: [
				'Second opinion: : 2.5 \u2192 2.5',
				"The agent's name: changed",
				'\u2028\ud83d\ude00: turned off',
				'Searching the knowledge base: : none \u2192 on',
				'Searching the knowledge base: Entries one search finds, at most: changed'
			],
			groups: [
				['output', ['savetenders']],
				['input', ['document\ud83d\ude00']],
				['tool', ['find_in_\u0000', 'read_doc', 'find_ent sp ']],
				['policy', ['decision']],
				['tool', ['second_o']]
			],
			steps: [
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
							"\u0391\u03a3it's\u0422\u0435\u0441\u044242x\\yx\\y",
							'type_map',
							'plain',
							false,
							{ tenders: '\ud83d\ude00\u2028\u00e9t\u00e9' },
							"{'tenders': '\ud83d\ude00\\u2028\u00e9t\u00e9'} \u00b7 the default",
							'',
							null,
							null,
							false,
							[],
							true,
							null,
							[['tenders', '\ud83d\ude00\u2028\u00e9t\u00e9']],
							null
						]
					]
				},
				{
					id: 'document\ud83d\ude00',
					category: 'input',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'a & b\u0000a & b\n\ud83d\ude0086\ud83d\ude00\t',
							'number',
							'other.thing',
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
							false,
							null,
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
							'Model',
							'text',
							'prompt.missing',
							false,
							false,
							"off \u00b7 AI Management's Prompts",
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
							'x_7',
							'x_7',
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
							'extra',
							'extra',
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
						]
					]
				},
				{
					id: 'find_in_\u0000',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: [],
					fields: []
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
							'Characters one call reads, at most',
							'number',
							'kb_api.read_max_chars',
							false,
							-4,
							'-4 \u00b7 the default',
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
							'x_2',
							'x_2',
							'bool',
							'other.thing',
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
					id: 'find_ent sp ',
					category: 'tool',
					chip: null,
					errors: 1,
					warnings: 1,
					issues: ["it's"],
					fields: [
						[
							'limit',
							'Entries one search finds, at most',
							'number',
							'kb_api.find_limit',
							true,
							true,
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
							'by_meaning',
							'prompt',
							'reading.review_max_tokens',
							true,
							{ '\u0000\t': '\u0000\u2028x\\y' },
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
							'extra',
							'extra',
							'text',
							'',
							true,
							true,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['none'],
							false,
							"x\\y\u0422\u0435\u0441\u0442\ud83d\ude00it's",
							[],
							null
						]
					]
				},
				{
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 1,
					warnings: 0,
					issues: [],
					fields: [
						[
							'auto',
							'\u0000 sp ',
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
							'x\\y\u0000\u0391\u03a3 sp ',
							[],
							null
						],
						[
							'suggest',
							'Model',
							'number',
							'prompt.missing',
							true,
							3,
							"off \u00b7 AI Management's Prompts",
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
					id: 'second_o',
					category: 'tool',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							'model',
							'model',
							'kb_api.max_cost',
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
							'prompt',
							'Instructions',
							'prompt',
							'prompt.reader_second_opinion_system',
							false,
							'\u00e9t\u00e9\tit\'s\n14\u0422\u0435\u0441\u0442\u2028\t\u0000say "hi"',
							"the text in AI Management's Prompts",
							'\u00e9t\u00e9\tit\'s\n14\u0422\u0435\u0441\u0442\u2028\t\u0000say "hi"',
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
							'<b>x</b>',
							'bool',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['none', 'high'],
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
							-7,
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 the default",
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
				}
			],
			canvas: {
				at: {
					'document\ud83d\ude00': [300, 0],
					savetenders: [300, 100],
					read_doc: [0, 0],
					'find_ent sp ': [0, 100],
					second_o: [0, 200],
					'find_in_\u0000': [600, 50],
					decision: [600, 150]
				},
				handles: {
					'document\ud83d\ude00': ['top', 'bottom'],
					savetenders: ['top', 'bottom'],
					read_doc: ['right'],
					'find_ent sp ': ['right'],
					second_o: ['right'],
					'find_in_\u0000': ['left'],
					decision: ['left']
				},
				edges: ['M 400 60 L 400 100'],
				kinds: ['flow'],
				width: 800,
				height: 260
			},
			drawn: {
				fields: [
					[
						'savetenders',
						'extra',
						{
							rows: [
								['tenders', '\ud83d\ude00\u2028\u00e9t\u00e9'],
								['', '']
							]
						}
					],
					['document\ud83d\ude00', 'head_chars', { value: '' }],
					['document\ud83d\ude00', 'pdf_text_threshold', { value: '' }],
					['document\ud83d\ude00', 'use_file_name', { value: 'False' }],
					['document\ud83d\ude00', 'use_path', { checked: true }],
					['document\ud83d\ude00', 'x_7', { choose: true, other: null, value: '' }],
					['document\ud83d\ude00', 'extra', { choose: true, other: null, value: '' }],
					['read_doc', 'max_chars', { value: '-4' }],
					['read_doc', 'x_2', { checked: false }],
					['find_ent sp ', 'limit', { value: 'True' }],
					['find_ent sp ', 'by_meaning', { value: "{'\\x00\\t': '\\x00\\u2028x\\\\y'}" }],
					['find_ent sp ', 'extra', { value: 'True' }],
					['decision', 'auto', { checked: false }],
					['decision', 'suggest', { value: '3' }],
					['second_o', 'model', { choose: true, other: null, value: '' }],
					[
						'second_o',
						'prompt',
						{ value: '\u00e9t\u00e9\tit\'s\n14\u0422\u0435\u0441\u0442\u2028\t\u0000say "hi"' }
					],
					['second_o', 'required', { checked: false }],
					['second_o', 'many', { value: '-7' }]
				],
				title: '\u000028\u2028',
				name: '\u000028\u2028',
				description: 'a & b sp ',
				line: 'Draft revision 11.',
				enabled: [
					['savetenders', true],
					['document\ud83d\ude00', true],
					['find_in_\u0000', true],
					['read_doc', false],
					['find_ent sp ', true],
					['decision', true],
					['second_o', true]
				]
			}
		}
	},
	{
		r: 1,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: {},
				nodes: [
					{
						id: 'document',
						type: 'input.document',
						enabled: true,
						config: { head_chars: "it'sa & b", pdf_text_threshold: false }
					},
					{
						id: 'agent',
						type: 'generate.agent',
						enabled: true,
						config: { prompt: '\ud83d\ude00\ud83d\ude0097<b>x</b>' }
					},
					{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { max_chars: {} } },
					{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: null },
					{ id: 'working_', type: 'tool.working_set', enabled: false, config: {} },
					{
						id: 'second_o',
						type: 'tool.second_opinion',
						enabled: true,
						config: {
							model: { '\u0422\u0435\u0441\u0442': '\ud83d\ude00' },
							required: 2.5,
							x_5: -7
						}
					},
					{ id: 'budget', type: 'policy.budget', enabled: true, config: { limit: 3 } },
					{ id: 'save<b>x</b>', type: 'output.save', enabled: true, config: {} }
				]
			},
			revision: 18,
			published: null,
			dev: null,
			updated_at: null,
			updated_by: null,
			issues: []
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'reading.pdf_text_threshold': 1,
				'reading.use_file_name': false,
				'reading.use_path': ['a', ''],
				'reading.review_max_tokens': { '\t': '' },
				'runtime.extract_model': {},
				'prompt.reader_agent_system': {},
				'kb_api.auto_confidence': [1, 'a'],
				'reading.type_instructions': true,
				'kb_api.find_by_meaning': "\u0000\tit'sa & b",
				'other.thing': '',
				'reading.review_model': false,
				'prompt.reader_second_opinion_system': false,
				'kb_api.max_cost': 2.5,
				'kb_api.attempts': 1000
			}
		},
		draft: null,
		step: '',
		tab: 'Step',
		want: {
			tab: 'agent',
			selected: null,
			revision: 18,
			errors: 0,
			warnings: 0,
			models: ['anthropic/claude', 'm<1>'],
			changes: null,
			groups: [
				['route', ['document']],
				['generate', ['agent']],
				['tool', ['read_doc', 'find_ent', 'working_', 'second_o']],
				['policy', ['budget']],
				['output', ['save<b>x</b>']]
			],
			steps: [
				{
					id: 'document',
					category: 'route',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'\nx\\y\u2028x\\y\n\u000046',
							'text',
							'plain',
							true,
							"it'sa & b",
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
							'1 \u00b7 the default',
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
							['a', ''],
							"['a', ''] \u00b7 the default",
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
							'\u0391\u03a3word\u0422\u0435\u0441\u0442\ud83d\ude00x\\ytenders',
							'bool',
							'reading.review_max_tokens',
							false,
							{ '\t': '' },
							"{'\\t': ''} \u00b7 the default",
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
							'Model',
							'model',
							'plain',
							false,
							null,
							'none \u00b7 the default',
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
							'Instructions',
							'prompt',
							'prompt.reader_agent_system',
							true,
							'\ud83d\ude00\ud83d\ude0097<b>x</b>',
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
							'type_instructions',
							"\twordword\u0000a & b4x\\yit's",
							'number',
							'kb_api.auto_confidence',
							false,
							[1, 'a'],
							"[1, 'a'] \u00b7 the default",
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
							'text',
							'reading.type_instructions',
							true,
							{},
							'on \u00b7 the default',
							'',
							null,
							null,
							false,
							['none'],
							false,
							null,
							[],
							null
						],
						[
							'x_6',
							'wordsay "hi"',
							'model',
							'prompt.reader_agent_system',
							false,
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
						],
						[
							'x_1',
							'x_1',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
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
							"\u0000\tit'sa & b",
							"\u0000\tit'sa & b \u00b7 the default",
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
					chip: "{'\u0422\u0435\u0441\u0442': '\ud83d\ude00'}",
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'model',
							"Model (blank: the agent's)",
							'model',
							'reading.review_model',
							true,
							{ '\u0422\u0435\u0441\u0442': '\ud83d\ude00' },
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
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							false,
							{ '\t': '' },
							"{'\\t': ''} \u00b7 the default",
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
							false,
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
							'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'choice',
							'kb_api.review_required',
							true,
							2.5,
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
							'x_5',
							'x_5',
							'number',
							'reading.reasoning_effort',
							true,
							-7,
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
							'extra',
							'extra',
							'type_map',
							'reading.review_max_tokens',
							false,
							{ '\t': '' },
							"{'\\t': ''} \u00b7 the default",
							'',
							null,
							null,
							true,
							[],
							true,
							null,
							[['\t', '']],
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
							'max_cost',
							'max_cost',
							'bool',
							'kb_api.max_cost',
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
							'attempts',
							'Tries of a turn that fails',
							'number',
							'kb_api.attempts',
							false,
							1000,
							'1000 \u00b7 the default',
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
							'text',
							'prompt.reader_agent_system',
							false,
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
						],
						[
							'limit',
							'limit',
							'bool',
							'runtime.extract_model',
							true,
							3,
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
						]
					]
				},
				{
					id: 'save<b>x</b>',
					category: 'output',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'limit',
							'Model',
							'choice',
							'reading.review_model',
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
				}
			],
			canvas: {
				at: {
					agent: [300, 0],
					'save<b>x</b>': [300, 150],
					read_doc: [0, 100],
					find_ent: [0, 200],
					document: [600, 0],
					working_: [600, 100],
					second_o: [600, 200],
					budget: [600, 300]
				},
				handles: {
					agent: ['top', 'bottom', 'left', 'right'],
					'save<b>x</b>': ['top', 'bottom'],
					read_doc: ['right'],
					find_ent: ['right'],
					document: ['left'],
					working_: ['left'],
					second_o: ['left'],
					budget: ['left']
				},
				edges: [
					'M 400 60 L 400 150',
					'M 300 30 C 250 30, 250 130, 200 130',
					'M 300 30 C 250 30, 250 230, 200 230',
					'M 500 30 C 550 30, 550 30, 600 30',
					'M 500 30 C 550 30, 550 130, 600 130',
					'M 500 30 C 550 30, 550 230, 600 230',
					'M 500 30 C 550 30, 550 330, 600 330'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 360
			},
			drawn: {
				fields: [
					['document', 'head_chars', { value: "it'sa & b" }],
					['document', 'pdf_text_threshold', { value: 'False' }],
					['document', 'use_file_name', { checked: false }],
					['document', 'use_path', { checked: true }],
					['document', 'limit', { checked: true }],
					['agent', 'model', { choose: true, other: null, value: '' }],
					['agent', 'max_tokens', { choose: true, other: null, value: '' }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: '\ud83d\ude00\ud83d\ude0097<b>x</b>' }],
					['agent', 'type_instructions', { value: "[1, 'a']" }],
					['read_doc', 'max_chars', { value: '{}' }],
					['read_doc', 'x_6', { choose: true, other: null, value: '' }],
					['read_doc', 'x_1', { value: '' }],
					['find_ent', 'by_meaning', { checked: true }],
					[
						'second_o',
						'model',
						{
							choose: false,
							other: "{'\u0422\u0435\u0441\u0442': '\ud83d\ude00'}",
							value: "{'\u0422\u0435\u0441\u0442': '\ud83d\ude00'}"
						}
					],
					['second_o', 'max_tokens', { value: "{'\\t': ''}" }],
					['second_o', 'prompt', { value: '' }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'x_5', { value: '-7' }],
					[
						'second_o',
						'extra',
						{
							rows: [
								['\t', ''],
								['', '']
							]
						}
					],
					['budget', 'max_cost', { checked: true }],
					['budget', 'attempts', { value: '1000' }],
					['budget', 'extra', { value: '{}' }],
					['budget', 'limit', { checked: true }],
					['save<b>x</b>', 'limit', { choose: true, value: '' }]
				],
				title: 'Reader',
				name: '',
				description: '',
				line: 'Draft revision 18.',
				enabled: [
					['document', true],
					['agent', true],
					['read_doc', true],
					['find_ent', true],
					['working_', false],
					['second_o', true],
					['budget', true],
					['save<b>x</b>', true]
				]
			}
		}
	},
	{
		r: 1,
		reader: {
			id: 'reader',
			template: 'reader',
			draft: {
				schema_version: 1,
				template: 'reader',
				meta: {
					name: '\tword<b>x</b>',
					description: '\u00e9t\u00e9<b>x</b>\ud83d\ude00\u0000<b>x</b> sp '
				},
				nodes: [
					{ id: 'documenta & b', type: 'input.document', enabled: true, config: null },
					{
						id: 'agent',
						type: 'generate.agent',
						enabled: true,
						config: { reasoning_effort: { tenders: '' }, type_instructions: 1e-5 }
					},
					{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: {} },
					{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: {} },
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
					{ id: 'second_o', type: 'tool.second_opinion', enabled: false, config: { required: {} } },
					{ id: 'save', type: 'output.save', enabled: true, config: null }
				]
			},
			revision: 18,
			published: {
				id: 3,
				number: 11,
				kind: 'release',
				revision: 4,
				note: '<b>x</b>',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: {
				id: 3,
				number: 15,
				kind: 'release',
				revision: 4,
				note: '51',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: '2026-12-18T09:15:42.123+00:00',
			updated_by: '',
			issues: [
				{
					code: 'x',
					message: '58\u0000x\\y\u0422\u0435\u0441\u0442\n96',
					node_id: 'agent',
					field: null,
					severity: 'warning'
				}
			]
		},
		base: null,
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ target: 'plain', value: '', prod: null },
				{ step: 'output.save', on: true },
				{
					target: 'reading.use_file_name',
					value: { "it's\t\u00e9t\u00e9": 'word' },
					prod: ['a', 'word']
				},
				{ meta: 'name', value: 'x\\y\t<b>x</b>', prod: null },
				{ target: 'reading.review_model', text: true }
			]
		},
		step: 'agent',
		tab: 'step',
		want: {
			tab: 'step',
			selected: 'agent',
			revision: 18,
			errors: 0,
			warnings: 1,
			models: ['anthropic/claude', 'm<1>'],
			changes: [
				'The agent: Model: none \u2192 ',
				'Saving: turned on',
				"Document: Read the file name: ['a', 'word'] \u2192 {\"it's\\t\u00e9t\u00e9\": 'word'}",
				"The agent's name: changed",
				'Saving: Model: changed'
			],
			groups: [
				['route', ['documenta & b']],
				['generate', ['agent']],
				['tool', ['read_doc', 'find_ent', 'get_entr', 'working_', 'second_o']],
				['output', ['save']]
			],
			steps: [
				{
					id: 'documenta & b',
					category: 'route',
					chip: null,
					errors: 0,
					warnings: 0,
					issues: [],
					fields: [
						[
							'head_chars',
							'\nx\\y\u2028x\\y\n\u000046',
							'text',
							'plain',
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
							false,
							null,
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
							'Read the file name',
							'bool',
							'reading.use_file_name',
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
						],
						[
							'limit',
							'\u0391\u03a3word\u0422\u0435\u0441\u0442\ud83d\ude00x\\ytenders',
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
						]
					]
				},
				{
					id: 'agent',
					category: 'generate',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: ['58\u0000x\\y\u0422\u0435\u0441\u0442\n96'],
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
							'Model',
							'model',
							'plain',
							false,
							null,
							'none \u00b7 the default',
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
							'reasoning_effort',
							"Reasoning effort (blank: the model's own)",
							'choice',
							'reading.reasoning_effort',
							true,
							{ tenders: '' },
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
							'type_instructions',
							"\twordword\u0000a & b4x\\yit's",
							'number',
							'kb_api.auto_confidence',
							true,
							1e-5,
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
							'text',
							'reading.type_instructions',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['none'],
							false,
							null,
							[],
							null
						],
						[
							'x_6',
							'wordsay "hi"',
							'model',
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
							'x_1',
							'x_1',
							'number',
							'',
							false,
							null,
							'none \u00b7 the default',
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
							'limit',
							'Model',
							'number',
							'other.thing',
							false,
							null,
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
							"Model (blank: the agent's)",
							'model',
							'reading.review_model',
							false,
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
							'required',
							'Required before finishing: never, when a decision is unsure, when much was staged, or always',
							'choice',
							'kb_api.review_required',
							true,
							{},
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
							'x_5',
							'x_5',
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
							'extra',
							'extra',
							'type_map',
							'reading.review_max_tokens',
							false,
							null,
							"the agent's limit",
							'',
							null,
							null,
							true,
							[],
							true,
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
							'Model',
							'choice',
							'reading.review_model',
							false,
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
				at: {
					agent: [300, 0],
					save: [300, 100],
					read_doc: [0, 0],
					find_ent: [0, 100],
					get_entr: [0, 200],
					'documenta & b': [600, 0],
					working_: [600, 100],
					second_o: [600, 200]
				},
				handles: {
					agent: ['top', 'bottom', 'left', 'right'],
					save: ['top', 'bottom'],
					read_doc: ['right'],
					find_ent: ['right'],
					get_entr: ['right'],
					'documenta & b': ['left'],
					working_: ['left'],
					second_o: ['left']
				},
				edges: [
					'M 400 60 L 400 100',
					'M 300 30 C 250 30, 250 30, 200 30',
					'M 300 30 C 250 30, 250 130, 200 130',
					'M 300 30 C 250 30, 250 230, 200 230',
					'M 500 30 C 550 30, 550 30, 600 30',
					'M 500 30 C 550 30, 550 130, 600 130',
					'M 500 30 C 550 30, 550 230, 600 230'
				],
				kinds: ['flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 260
			},
			drawn: {
				fields: [
					['documenta & b', 'head_chars', { value: '' }],
					['documenta & b', 'pdf_text_threshold', { value: '' }],
					['documenta & b', 'use_file_name', { checked: false }],
					['documenta & b', 'use_path', { checked: false }],
					['documenta & b', 'limit', { checked: false }],
					['agent', 'model', { choose: true, other: null, value: '' }],
					['agent', 'max_tokens', { choose: true, other: null, value: '' }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: '' }],
					['agent', 'type_instructions', { value: '1e-05' }],
					['read_doc', 'max_chars', { value: '' }],
					['read_doc', 'x_6', { choose: true, other: null, value: '' }],
					['read_doc', 'x_1', { value: '' }],
					['find_ent', 'by_meaning', { checked: false }],
					['get_entr', 'limit', { value: '' }],
					['second_o', 'model', { choose: true, other: null, value: '' }],
					['second_o', 'max_tokens', { value: '' }],
					['second_o', 'prompt', { value: '' }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'x_5', { value: '' }],
					['second_o', 'extra', { rows: [['', '']] }],
					['save', 'limit', { choose: true, value: '' }]
				],
				title: '\tword<b>x</b>',
				name: '\tword<b>x</b>',
				description: '\u00e9t\u00e9<b>x</b>\ud83d\ude00\u0000<b>x</b> sp ',
				line: 'Draft revision 18, saved 2026-12-18 09:15.',
				enabled: [
					['documenta & b', true],
					['agent', true],
					['read_doc', true],
					['find_ent', true],
					['get_entr', true],
					['working_', true],
					['second_o', false],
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
				meta: { name: '', description: 'word\u0391\u03a3tenders<b>x</b>' },
				nodes: [
					{
						id: 'agent',
						type: 'generate.agent',
						enabled: true,
						config: { model: 100.0, max_tokens: 2.5 }
					},
					{
						id: 'find_ent\u0422\u0435\u0441\u0442',
						type: 'tool.find_entries',
						enabled: true,
						config: { x_0: '\u0391\u03a3say "hi"' }
					},
					{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
					{ id: 'working_', type: 'tool.working_set', enabled: true, config: { limit: false } },
					{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: null },
					{ id: 'decision', type: 'policy.decisions', enabled: true, config: {} },
					{ id: 'budget', type: 'policy.budget', enabled: true, config: { max_turns: null } }
				]
			},
			revision: 24,
			published: {
				id: 3,
				number: 3,
				kind: 'release',
				revision: 4,
				note: '44',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			dev: {
				id: 3,
				number: 6,
				kind: 'release',
				revision: 4,
				note: '\t\u00e9t\u00e9',
				created_at: '2026-12-18T10:00:00+00:00',
				created_by: 'x',
				retired: false
			},
			updated_at: null,
			updated_by: '',
			issues: [
				{ code: 'x', message: '\u0000\t<b>x</b>', node_id: null, field: null, severity: 'error' },
				{
					code: 'x',
					message: '\nsay "hi"\t sp ',
					node_id: 'second_o',
					field: null,
					severity: 'error'
				},
				{
					code: 'x',
					message: "68it's\u0422\u0435\u0441\u0442",
					node_id: 'decision',
					field: null,
					severity: 'warning'
				},
				{
					code: 'x',
					message: 'tenders\ud83d\ude00\t sp 21',
					node_id: 'agent',
					field: 'model',
					severity: 'warning'
				}
			]
		},
		base: {
			source: 'base',
			version: null,
			values: {
				'reading.review_model': null,
				'reading.use_file_name': { n: 3 },
				'prompt.reader_agent_system': { tenders: 'Read it\nwell', "a'b": 'x' },
				'runtime.extract_max_tokens': 2.5,
				'reading.reasoning_effort': null,
				'reading.type_instructions': true,
				'kb_api.find_by_meaning': { n: 3 },
				'prompt.missing': {},
				'kb_api.review_required': 1,
				'kb_api.suggest_confidence': { '\u0000\u0422\u0435\u0441\u0442': '43' },
				'other.thing': 'tendersword sp ',
				'kb_api.attempts': { n: 3 }
			}
		},
		draft: {
			source: 'draft',
			version: null,
			values: {},
			diff_vs_prod: [
				{ target: 'kb_api.review_required', text: true },
				{ step: 'tool.read_document', on: true },
				{ target: 'runtime.extract_max_tokens', value: {}, prod: {} },
				{ step: 'tool.find_entries', on: false }
			]
		},
		step: 'working_',
		tab: 'agent',
		want: {
			tab: 'agent',
			selected: 'working_',
			revision: 24,
			errors: 2,
			warnings: 2,
			models: ['azure/gpt-5.4', 'm<1>', 'anthropic/claude'],
			changes: [
				'Second opinion: Required before finishing: never, when a decision is unsure, when much was staged, or always: changed',
				'Reading on: turned on',
				'\u0391\u03a3: Max output tokens of a turn: none \u2192 none',
				'Searching the knowledge base: turned off'
			],
			groups: [
				['generate', ['agent']],
				['tool', ['find_ent\u0422\u0435\u0441\u0442', 'get_entr', 'working_', 'second_o']],
				['policy', ['decision', 'budget']]
			],
			steps: [
				{
					id: 'agent',
					category: 'generate',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: [],
					fields: [
						[
							'model',
							'Model',
							'number',
							'prompt.reader_agent_system',
							true,
							100.0,
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 AI Management's Prompts",
							'',
							null,
							null,
							true,
							[],
							false,
							'tenders\ud83d\ude00\t sp 21',
							[],
							null
						],
						[
							'max_tokens',
							'Max output tokens of a turn',
							'number',
							'runtime.extract_max_tokens',
							true,
							2.5,
							'2.5 \u00b7 AI Management',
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
							'Instructions',
							'prompt',
							'prompt.reader_agent_system',
							false,
							' sp ',
							"the text in AI Management's Prompts",
							' sp ',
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
							'type_instructions',
							'Model',
							'choice',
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
						],
						[
							'x_5',
							'x_5',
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
					id: 'find_ent\u0422\u0435\u0441\u0442',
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
							'x_0',
							'x_0',
							'prompt',
							'',
							true,
							'\u0391\u03a3say "hi"',
							"the text in AI Management's Prompts",
							'',
							0.01,
							0.5,
							true,
							[],
							true,
							null,
							[],
							'From 0.01 to 0.5.'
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
							'x_4',
							'x_4',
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
							'x_7',
							'Model',
							'choice',
							'prompt.missing',
							false,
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
					fields: [
						[
							'x_1',
							'x_1',
							'text',
							'reading.review_max_tokens',
							false,
							2.5,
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
							'limit',
							'\u0422\u0435\u0441\u0442x\\yx\\y\tsay "hi"x\\y',
							'number',
							'prompt.reader_agent_system',
							true,
							false,
							"{'tenders': 'Read it\\nwell', \"a'b\": 'x'} \u00b7 AI Management's Prompts",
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
					errors: 1,
					warnings: 0,
					issues: ['\nsay "hi"\t sp '],
					fields: [
						[
							'model',
							'model',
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
							'max_tokens',
							"Max output tokens (blank: the agent's)",
							'number',
							'reading.review_max_tokens',
							false,
							2.5,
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
							1,
							'1 \u00b7 the default',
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
							'x_4',
							'x_4',
							'choice',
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
					id: 'decision',
					category: 'policy',
					chip: null,
					errors: 0,
					warnings: 1,
					issues: ["68it's\u0422\u0435\u0441\u0442"],
					fields: [
						[
							'suggest',
							'Below the first, a person is asked from this confidence on; below it, only reported (0 to 1)',
							'number',
							'kb_api.suggest_confidence',
							false,
							{ '\u0000\u0422\u0435\u0441\u0442': '43' },
							"{'\\x00\u0422\u0435\u0441\u0442': '43'} \u00b7 the default",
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
							'extra',
							'say "hi"\u00e9t\u00e9\n\u0391\u03a3\n93',
							'prompt',
							'other.thing',
							false,
							'tendersword sp ',
							"the text in AI Management's Prompts",
							'',
							null,
							null,
							false,
							["it's", 'medium'],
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
							'max_turns',
							'text',
							'reading.type_instructions',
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
						],
						[
							'max_cost',
							"\u0391\u03a3\u00e9t\u00e9a & b sp it's",
							'text',
							'plain',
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
							'attempts',
							'Tries of a turn that fails',
							'number',
							'kb_api.attempts',
							false,
							{ n: 3 },
							"{'n': 3} \u00b7 the default",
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
							'extra',
							'choice',
							'',
							false,
							null,
							'none \u00b7 the default',
							'',
							null,
							null,
							false,
							['low'],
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
					agent: [300, 0],
					'find_ent\u0422\u0435\u0441\u0442': [0, 0],
					get_entr: [0, 100],
					decision: [0, 200],
					working_: [600, 0],
					second_o: [600, 100],
					budget: [600, 200]
				},
				handles: {
					agent: ['top', 'bottom', 'left', 'right'],
					'find_ent\u0422\u0435\u0441\u0442': ['right'],
					get_entr: ['right'],
					decision: ['right'],
					working_: ['left'],
					second_o: ['left'],
					budget: ['left']
				},
				edges: [
					'M 300 30 C 250 30, 250 30, 200 30',
					'M 300 30 C 250 30, 250 130, 200 130',
					'M 300 30 C 250 30, 250 230, 200 230',
					'M 500 30 C 550 30, 550 30, 600 30',
					'M 500 30 C 550 30, 550 130, 600 130',
					'M 500 30 C 550 30, 550 230, 600 230'
				],
				kinds: ['uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
				width: 800,
				height: 260
			},
			drawn: {
				fields: [
					['agent', 'model', { value: '100.0' }],
					['agent', 'max_tokens', { value: '2.5' }],
					['agent', 'reasoning_effort', { choose: true, value: '' }],
					['agent', 'prompt', { value: ' sp ' }],
					['agent', 'type_instructions', { choose: true, value: '' }],
					['agent', 'x_5', { rows: [['', '']] }],
					['find_ent\u0422\u0435\u0441\u0442', 'by_meaning', { checked: true }],
					['find_ent\u0422\u0435\u0441\u0442', 'x_0', { value: '\u0391\u03a3say "hi"' }],
					['get_entr', 'x_4', { checked: false }],
					['get_entr', 'x_7', { choose: true, value: '' }],
					['working_', 'x_1', { value: '2.5' }],
					['working_', 'limit', { value: 'False' }],
					['second_o', 'model', { value: '' }],
					['second_o', 'max_tokens', { value: '2.5' }],
					['second_o', 'required', { choose: true, value: '' }],
					['second_o', 'x_4', { choose: true, value: '' }],
					['decision', 'suggest', { value: "{'\\x00\u0422\u0435\u0441\u0442': '43'}" }],
					['decision', 'extra', { value: 'tendersword sp ' }],
					['budget', 'max_turns', { value: '' }],
					['budget', 'max_cost', { value: '' }],
					['budget', 'attempts', { value: "{'n': 3}" }],
					['budget', 'extra', { choose: true, value: '' }]
				],
				title: 'Reader',
				name: '',
				description: 'word\u0391\u03a3tenders<b>x</b>',
				line: 'Draft revision 24.',
				enabled: [
					['agent', true],
					['find_ent\u0422\u0435\u0441\u0442', true],
					['get_entr', true],
					['working_', true],
					['second_o', true],
					['decision', true],
					['budget', true]
				]
			}
		}
	}
] as unknown as Page[];
const FORMS = [
	{
		p: 0,
		r: 1,
		pairs: [
			['second_o.v_required', '\u0661\u0662'],
			['view.tab', 'step'],
			['second_o.present', '1'],
			['second_o.t_required', ''],
			['second_o.v_x_5', '0.8'],
			['working_.enabled', 'on'],
			['agent.t_max_tokens', '\r\n'],
			['second_o.k_required', '\u001ctenders'],
			['find_ent\u00e9t\u00e9.o_by_meaning', 'on'],
			['meta.name', 'a & btendersx\\y sp 77x\\y\u0422\u0435\u0441\u0442'],
			['get_entr\u0422\u0435\u0441\u0442.enabled', ''],
			['find_ent\u00e9t\u00e9.k_by_meaning', ''],
			['agent.enabled', 'on'],
			['second_o.k_required', 'tenders'],
			['agent.o_max_tokens', 'on'],
			['working_.present', '1'],
			['read_doc\n.o_x_6', 'on'],
			['agent.v_model', '1.0'],
			['read_doc\n.v_x_6', '4000'],
			['view.step', 'agent'],
			['second_o.t_extra', '\r\n'],
			['second_o.k_extra', ' tenders '],
			['find_ent\u00e9t\u00e9.enabled', ''],
			['agent.v_type_instructions', "\ud83d\ude00\n\u0422\u0435\u0441\u0442it's"],
			['find_ent\u00e9t\u00e9.k_by_meaning', ''],
			['agent.t_max_tokens', ' x\r\ny '],
			['agent.v_type_instructions', '4000'],
			['second_o.t_required', 'well'],
			['read_doc\n.present', '1'],
			['agent.k_max_tokens', ''],
			['second_o.o_extra', 'on'],
			['second_o.v_prompt', '0.8'],
			['agent.present', '1'],
			['get_entr\u0422\u0435\u0441\u0442.v_limit', 'on'],
			['read_doc\n.v_x_6', '9007199254740993'],
			['read_doc\n.v_max_chars', ' '],
			['second_o.o_x_5', 'on'],
			['read_doc\n.o_max_chars', 'on'],
			['find_ent\u00e9t\u00e9.t_by_meaning', '\u2028\u2028'],
			['savetenders.v_limit', ''],
			['agent.o_model', 'on'],
			['second_o.enabled', ''],
			['find_ent\u00e9t\u00e9.t_by_meaning', 'well'],
			['read_doc\n.v_x_1', ' '],
			['agent.o_reasoning_effort', 'on'],
			['view.step', ''],
			['agent.k_max_tokens', ''],
			['second_o.v_extra', '1e400'],
			['second_o.o_prompt', 'on'],
			['agent.o_prompt', 'on'],
			['second_o.k_required', '\u001ctenders'],
			['second_o.v_model', ''],
			['read_doc\n.v_x_1', '1_000'],
			['second_o.k_extra', 'tenders'],
			['second_o.t_required', 'well'],
			['agent.t_max_tokens', '\r\n'],
			['view.tab', ''],
			['second_o.v_max_tokens', ' 4000 '],
			['agent.k_max_tokens', '\u0422\u0435\u0441\u0442'],
			['agent.v_prompt', '9007199254740993'],
			['savetenders.v_limit', '+7'],
			['second_o.t_extra', '\r\n']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				{
					id: 'read_doc\n',
					type: 'tool.read_document',
					enabled: false,
					config: { x_6: '9007199254740993' }
				},
				null,
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { prompt: '0.8', x_5: '0.8', extra: {} }
				},
				null,
				null,
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: false,
					config: { model: '1.0', prompt: '9007199254740993' }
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
		p: 1,
		r: 1,
		pairs: [
			['read_doc.v_x_1', 'nan'],
			['budget.k_max_cost', ''],
			['second_o<b>x</b>.present', '1'],
			['read_doc.v_max_chars', 'on'],
			['read_doc.v_x_6', '0x10'],
			['second_o<b>x</b>.k_extra', 'tenders'],
			['find_ent.v_by_meaning', '1_000'],
			['agent.present', '1'],
			['read_doc.present', '1'],
			['budget.v_limit', 'nan'],
			['view.step', ''],
			['view.step', 'agent'],
			['agent.v_reasoning_effort', ' 4000 '],
			['read_doc.enabled', 'on'],
			['budget.enabled', ''],
			['read_doc.o_max_chars', 'on'],
			['read_doc.o_x_1', 'on'],
			['agent.o_model', 'on'],
			['budget.v_extra', '0x10'],
			['second_o<b>x</b>.o_model', 'on'],
			['agent.o_prompt', 'on'],
			['document.v_head_chars', ' 4000 '],
			['get_entr.present', '1'],
			['second_o<b>x</b>.v_prompt', '1.0'],
			['budget.v_limit', ' x\r\ny '],
			['second_o<b>x</b>.v_model', '1e400'],
			['document.present', '1'],
			['find_ent.present', '1'],
			['second_o<b>x</b>.v_extra', '-inf'],
			['document.o_head_chars', 'on'],
			['budget.present', '1'],
			['view.tab', 'step'],
			['second_o<b>x</b>.t_extra', ''],
			['document.o_use_path', 'on'],
			['budget.o_max_cost', 'on'],
			['agent.v_prompt', '0x10'],
			['agent.v_reasoning_effort', '-inf'],
			['document.enabled', ''],
			['meta.name', '  Reader  '],
			['second_o<b>x</b>.v_required', '-0'],
			['budget.t_max_cost', ''],
			['budget.t_max_cost', ' x\r\ny '],
			['budget.o_extra', 'on'],
			['budget.k_max_cost', ' tenders '],
			['meta.present', '1'],
			['find_ent.enabled', 'on'],
			['get_entr.o_limit', 'on'],
			['working_\u00e9t\u00e9.present', '1'],
			['second_o<b>x</b>.v_max_tokens', ' 4000 '],
			['document.v_use_file_name', '1.5'],
			['document.o_use_file_name', 'on'],
			['read_doc.v_max_chars', '0,8'],
			['get_entr.v_limit', '+7'],
			['view.tab', 'step'],
			['budget.k_max_cost', '\u001ctenders'],
			['budget.v_max_cost', '0.8'],
			['read_doc.v_x_1', '1.0'],
			['budget.v_attempts', '1e3'],
			['document.o_pdf_text_threshold', 'on'],
			['document.v_limit', '\u0661\u0662'],
			['agent.v_type_instructions', '0,8'],
			['agent.enabled', ''],
			['agent.v_max_tokens', ' 4000 ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '' },
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { head_chars: '4000', use_file_name: true, use_path: false }
				},
				{ id: 'agent', type: 'generate.agent', enabled: false, config: { prompt: '0x10' } },
				{
					id: 'read_doc',
					type: 'tool.read_document',
					enabled: true,
					config: { max_chars: '0,8', x_1: 1.0 }
				},
				null,
				{ id: 'get_entr', type: 'tool.get_entry', enabled: false, config: { limit: 7 } },
				null,
				{
					id: 'second_o<b>x</b>',
					type: 'tool.second_opinion',
					enabled: true,
					config: { model: '1e400' }
				},
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: false,
					config: { max_cost: true, extra: '0x10' }
				},
				null
			]
		},
		same: false,
		view: { step: 'agent', tab: 'step' }
	},
	{
		p: 2,
		r: 1,
		pairs: [
			['document.present', '1'],
			['document.enabled', ''],
			['document.o_head_chars', 'on'],
			['document.o_pdf_text_threshold', 'on'],
			['document.v_pdf_text_threshold', '4000'],
			['document.o_use_file_name', 'on'],
			['document.v_use_file_name', 'nan'],
			['document.o_use_path', 'on'],
			['document.v_use_path', '+7'],
			['document.o_limit', 'on'],
			['agent.present', '1'],
			['agent.enabled', 'on'],
			['agent.o_model', 'on'],
			['agent.v_model', ' '],
			['agent.v_model', ' x\r\ny '],
			['agent.o_max_tokens', 'on'],
			['agent.v_reasoning_effort', '1.0'],
			['agent.v_prompt', '1_000'],
			['agent.o_type_instructions', 'on'],
			['agent.v_type_instructions', '4000'],
			['get_entr.enabled', 'on'],
			['get_entr.o_limit', 'on'],
			['working_.present', '1'],
			['budget.present', '1'],
			['budget.o_max_cost', 'on'],
			['budget.o_attempts', 'on'],
			['budget.k_attempts', '\u001ctenders'],
			['budget.t_attempts', 'well'],
			['budget.o_extra', 'on'],
			['budget.v_extra', 'on'],
			['budget.o_limit', 'on'],
			['save.present', '1'],
			['save.enabled', 'on'],
			['meta.present', '1'],
			['view.step', ''],
			['view.tab', ''],
			['view.step', ''],
			['view.tab', '\u0391\u03a3\u2028x\\y<b>x</b>']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { pdf_text_threshold: 4000, use_file_name: true, use_path: true, limit: false }
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { model: 'x\ny', type_instructions: 4000.0 }
				},
				null,
				null,
				null,
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: true,
					config: { max_cost: false, extra: 'on' }
				},
				null
			]
		},
		same: false,
		view: { step: '', tab: '\u0391\u03a3\u2028x\\y<b>x</b>' }
	},
	{
		p: 3,
		r: 0,
		pairs: [
			['document.present', '1'],
			['document.o_head_chars', 'on'],
			['document.v_head_chars', '4000'],
			['document.v_pdf_text_threshold', 'nan'],
			['document.v_pdf_text_threshold', '0.8'],
			['document.o_use_file_name', 'on'],
			['document.v_use_file_name', ' x\r\ny '],
			['document.v_use_file_name', '9007199254740993'],
			['document.o_extra', 'on'],
			['document.v_extra', '9007199254740993'],
			['agent.present', '1'],
			['agent.enabled', 'on'],
			['agent.v_max_tokens', '0.8'],
			['agent.o_reasoning_effort', 'on'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', '1_000'],
			['agent.v_prompt', '1.0'],
			['agent.o_type_instructions', 'on'],
			['agent.v_type_instructions', '+7'],
			['agent.v_type_instructions', '-inf'],
			['agent.o_x_5', 'on'],
			['agent.k_x_5', ''],
			['agent.t_x_5', 'well'],
			['agent.v_x_5', 'nan'],
			['agent.v_x_5', '\u0661\u0662'],
			['read_doc.present', '1'],
			['read_doc.o_max_chars', 'on'],
			['read_doc.v_max_chars', '0x10'],
			['find_entsay "hi".present', '1'],
			['find_entsay "hi".v_by_meaning', '\u0661\u0662'],
			['find_entsay "hi".v_x_0', '\u0661\u0662'],
			['find_entsay "hi".v_x_0', ''],
			['get_entr.present', '1'],
			['get_entr.enabled', ''],
			['get_entr.v_x_4', ' '],
			['get_entr.v_x_4', '\u20071\u2007'],
			['get_entr.v_x_7', '\u20071\u2007'],
			['get_entr.v_x_7', 'on'],
			['working_\u0422\u0435\u0441\u0442.present', '1'],
			['working_\u0422\u0435\u0441\u0442.o_x_1', 'on'],
			['working_\u0422\u0435\u0441\u0442.v_x_1', '.5'],
			['working_\u0422\u0435\u0441\u0442.o_limit', 'on'],
			['working_\u0422\u0435\u0441\u0442.v_limit', '0x10'],
			['second_o.present', '1'],
			['second_o.o_max_tokens', 'on'],
			['second_o.v_max_tokens', '0x10'],
			['second_o.o_required', 'on'],
			['second_o.v_required', '0.8'],
			['second_o.o_x_4', 'on'],
			['second_o.v_x_4', '1.5'],
			['second_o.v_x_4', ''],
			['decision<b>x</b>.present', '1'],
			['decision<b>x</b>.enabled', ''],
			['decision<b>x</b>.o_suggest', 'on'],
			['decision<b>x</b>.v_suggest', '\u20071\u2007'],
			['decision<b>x</b>.o_extra', 'on'],
			['meta.present', '1'],
			['meta.name', '\u2028\u0391\u03a3\u0422\u0435\u0441\u0442\u2028'],
			['view.step', ''],
			['view.tab', 'step'],
			['view.step', 'agent'],
			['view.tab', 'step']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '\u0391\u03a3\u0422\u0435\u0441\u0442', description: '' },
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { head_chars: '4000', use_file_name: true, extra: 9007199254740992.0 }
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { prompt: '1.0', type_instructions: true, x_5: {} }
				},
				{
					id: 'read_doc',
					type: 'tool.read_document',
					enabled: false,
					config: { max_chars: '0x10' }
				},
				{ id: 'find_entsay "hi"', type: 'tool.find_entries', enabled: false, config: {} },
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
				{
					id: 'working_\u0422\u0435\u0441\u0442',
					type: 'tool.working_set',
					enabled: false,
					config: { x_1: '.5', limit: '0x10' }
				},
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { max_tokens: '0x10', required: '0.8', x_4: true }
				},
				{
					id: 'decision<b>x</b>',
					type: 'policy.decisions',
					enabled: true,
					config: { suggest: 1.0 }
				},
				null
			]
		},
		same: false,
		view: { step: 'agent', tab: 'step' }
	},
	{
		p: 4,
		r: 7,
		pairs: [
			['document.present', '1'],
			['document.enabled', ''],
			['document.v_head_chars', '1e400'],
			['document.o_pdf_text_threshold', 'on'],
			['document.v_pdf_text_threshold', '1.5'],
			['document.v_use_path', '1.0'],
			['document.v_x_7', '.5'],
			['document.o_extra', 'on'],
			['document.v_extra', 'a & b'],
			['read_doc.present', '1'],
			['read_doc.v_max_chars', '1.0'],
			['read_doc.v_max_chars', '+7'],
			['read_doc.v_x_2', '0,8'],
			['read_doc.v_x_2', ' 4000 '],
			['find_in_.present', '1'],
			['find_ent.present', '1'],
			['find_ent.enabled', ''],
			['find_ent.k_by_meaning', ''],
			['find_ent.t_by_meaning', '\r\n'],
			['find_ent.k_by_meaning', 'tenders'],
			['find_ent.t_by_meaning', 'well'],
			['find_ent.k_by_meaning', "a'b"],
			['find_ent.t_by_meaning', 'well'],
			['find_ent.v_extra', '0,8'],
			['meta.name', '  Reader  '],
			['meta.description', ' a\r\nb ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: null,
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { pdf_text_threshold: '1.5', extra: 'a & b' }
				},
				null,
				null,
				{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: {} },
				null,
				null,
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 5,
		r: 1,
		pairs: [
			['read_doc.t_x_1', '\u0391\u03a3tenders'],
			['agent.o_reasoning_effort', 'on'],
			['second_o.o_x_5', 'on'],
			['document.v_use_file_name', '1e400'],
			['get_entra & b.enabled', 'on'],
			['view.tab', 'step'],
			['budget.o_attempts', 'on'],
			['agent.v_prompt', '1_000'],
			['document.o_use_file_name', 'on'],
			['second_o.v_required', '0x10'],
			['document.present', '1'],
			['budget.present', '1'],
			['meta.description', ' a\r\nb '],
			['agent.v_type_instructions', '0,8'],
			['document.v_limit', '0.8'],
			['second_o.present', '1'],
			['budget.v_max_cost', '-0'],
			['budget.o_max_cost', 'on'],
			['agent.o_model', 'on'],
			['save.enabled', 'on'],
			['get_entra & b.o_limit', 'on'],
			['read_doc.v_x_1', '\u0391\u03a3'],
			['get_entra & b.present', '1'],
			['second_o.o_prompt', 'on'],
			['get_entra & b.v_limit', '0,8'],
			['document.v_use_path', ''],
			['budget.v_attempts', '-0'],
			['agent.o_prompt', 'on'],
			['read_doc.v_x_1', 'abc'],
			['second_o.v_x_5', '0.8'],
			['view.step', 'word\n\u0422\u0435\u0441\u0442wordtenders'],
			['document.v_pdf_text_threshold', '1.0'],
			['document.v_use_path', '9007199254740993'],
			['second_o.o_required', 'on'],
			['second_o.v_model', ' x\r\ny '],
			['second_o.v_x_5', '4000'],
			['view.step', ''],
			['agent.v_reasoning_effort', ''],
			['second_o.k_extra', '\u001ctenders'],
			['budget.v_extra', '4000'],
			['document.v_head_chars', '0x10'],
			['working_.present', '1'],
			['read_doc.v_max_chars', '\u0661.\u0665'],
			['read_doc.o_max_chars', 'on'],
			['meta.present', '1'],
			['agent.present', '1'],
			['read_doc.v_x_6', '1e3'],
			['view.tab', "x\\yit's\u0000"],
			['read_doc.k_x_1', '\u001ctenders'],
			['second_o.t_extra', '\r\n'],
			['agent.o_max_tokens', 'on'],
			['document.o_head_chars', 'on'],
			['agent.v_reasoning_effort', '9007199254740993'],
			['read_doc.present', '1'],
			['budget.v_limit', ' x\r\ny '],
			['document.enabled', 'on'],
			['working_.enabled', 'on'],
			['get_entra & b.v_limit', ' 4000 ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: 'a\nb' },
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { head_chars: '0x10', use_file_name: true }
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { reasoning_effort: '9007199254740993', prompt: '1_000' }
				},
				{
					id: 'read_doc',
					type: 'tool.read_document',
					enabled: false,
					config: { max_chars: '\u0661.\u0665' }
				},
				{ id: 'get_entra & b', type: 'tool.get_entry', enabled: true, config: { limit: 4000 } },
				null,
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { required: '0x10', x_5: 4000 }
				},
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: true,
					config: { max_cost: true, attempts: 0 }
				},
				null,
				null
			]
		},
		same: false,
		view: { step: '', tab: "x\\yit's\u0000" }
	},
	{
		p: 6,
		r: 1,
		pairs: [
			['document.present', '1'],
			['document.enabled', 'on'],
			['document.o_head_chars', 'on'],
			['document.v_head_chars', '1_000'],
			['document.k_pdf_text_threshold', 'tenders'],
			['document.k_pdf_text_threshold', ''],
			['document.t_pdf_text_threshold', 'well'],
			['document.v_pdf_text_threshold', '1_000'],
			['document.v_use_file_name', '1e400'],
			['document.o_use_path', 'on'],
			['document.o_limit', 'on'],
			['document.v_limit', ' '],
			['document.v_limit', '1e3'],
			['agent.present', '1'],
			['agent.enabled', 'on'],
			['agent.v_model', '\u0661\u0662'],
			['agent.o_max_tokens', 'on'],
			['agent.v_max_tokens', '0,8'],
			['agent.v_reasoning_effort', '9007199254740993'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', '0,8'],
			['agent.v_prompt', '1e3'],
			['agent.o_type_instructions', 'on'],
			['agent.k_type_instructions', 'say "hi"'],
			['agent.t_type_instructions', 'well'],
			['read_doc.present', '1'],
			['read_doc.enabled', ''],
			['read_doc.o_max_chars', 'on'],
			['read_doc.v_max_chars', ''],
			['read_doc.v_max_chars', '1.0'],
			['read_doc.o_x_1', 'on'],
			['read_doc.v_x_1', 'on'],
			['find_ent.present', '1'],
			['find_ent.enabled', 'on'],
			['find_ent.v_by_meaning', '1_000'],
			['find_ent.v_by_meaning', '+7'],
			['get_entr.present', '1'],
			['get_entr.enabled', ''],
			['get_entr.v_limit', '.5'],
			['working_.present', '1'],
			['second_o.enabled', 'on'],
			['second_o.o_model', 'on'],
			['second_o.v_model', '-inf'],
			['second_o.v_max_tokens', '\u0661\u0662'],
			['second_o.o_prompt', 'on'],
			['second_o.o_required', 'on'],
			['second_o.v_required', '9007199254740993'],
			['second_o.k_extra', ''],
			['second_o.t_extra', ''],
			['second_o.k_extra', 'tenders'],
			['second_o.t_extra', '\u00e9t\u00e9a & b'],
			['second_o.k_extra', ' tenders '],
			['second_o.t_extra', ' x\r\ny '],
			['budget.present', '1'],
			['budget.enabled', ''],
			['budget.o_max_cost', 'on'],
			['budget.v_max_cost', '0x10'],
			['budget.v_attempts', '0,8'],
			['budget.o_extra', 'on'],
			['budget.v_extra', '4000'],
			['budget.o_limit', 'on'],
			['budget.k_limit', ''],
			['budget.t_limit', ' x\r\ny '],
			['budget.k_limit', "a'b"],
			['budget.t_limit', ' x\r\ny '],
			['meta.present', '1'],
			['meta.description', '\u0422\u0435\u0441\u0442\u0000\u0000\u00e9t\u00e9\u000057\ud83d\ude00'],
			['view.step', 'agent'],
			['view.tab', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {
				name: '',
				description: '\u0422\u0435\u0441\u0442\u0000\u0000\u00e9t\u00e9\u000057\ud83d\ude00'
			},
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { head_chars: '1_000', use_path: false, limit: true }
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { max_tokens: 0.8, prompt: '1e3' }
				},
				{
					id: 'read_doc',
					type: 'tool.read_document',
					enabled: true,
					config: { max_chars: '1.0', x_1: 'on' }
				},
				null,
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
				null,
				null,
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: false,
					config: { max_cost: true, extra: '4000' }
				},
				null
			]
		},
		same: false,
		view: { step: 'agent', tab: '' }
	},
	{
		p: 7,
		r: 4,
		pairs: [
			['find_in_.present', '1'],
			['find_in_.enabled', ''],
			['find_in_.o_x_5', 'on'],
			['find_in_.v_x_5', '1_000'],
			['agent67x\\y.enabled', 'on'],
			['agent67x\\y.o_model', 'on'],
			['agent67x\\y.v_model', '1e3'],
			['agent67x\\y.o_max_tokens', 'on'],
			['agent67x\\y.v_max_tokens', '0.8'],
			['agent67x\\y.k_reasoning_effort', 'word'],
			['agent67x\\y.t_reasoning_effort', ''],
			['agent67x\\y.k_reasoning_effort', '<b>x</b>'],
			['agent67x\\y.t_reasoning_effort', ' x\r\ny '],
			['agent67x\\y.k_reasoning_effort', 'tenders'],
			['agent67x\\y.t_reasoning_effort', 'well'],
			['agent67x\\y.v_reasoning_effort', '9007199254740993'],
			['agent67x\\y.v_reasoning_effort', '9007199254740993'],
			['agent67x\\y.o_type_instructions', 'on'],
			['working_.present', '1'],
			['working_.enabled', ''],
			['working_.o_extra', 'on'],
			['working_.v_extra', '-0'],
			['second_o.present', '1'],
			['second_o.enabled', 'on'],
			['second_o.o_model', 'on'],
			['second_o.v_model', ' 4000 '],
			['second_o.v_max_tokens', '4000'],
			['second_o.v_prompt', '\u0661\u0662'],
			['second_o.o_x_1', 'on'],
			['second_o.v_x_1', '1e3'],
			['read_doc.present', '1'],
			['read_doc.enabled', ''],
			['read_doc.k_max_chars', '\u001ctenders'],
			['read_doc.t_max_chars', 'well'],
			['read_doc.k_max_chars', ' tenders '],
			['read_doc.t_max_chars', '\r\n'],
			['read_doc.k_max_chars', 'tenders'],
			['read_doc.o_x_3', 'on'],
			['read_doc.v_x_3', 'abc'],
			['document.present', '1'],
			['document.enabled', 'on'],
			['document.o_pdf_text_threshold', 'on'],
			['document.v_pdf_text_threshold', 'nan'],
			['document.v_pdf_text_threshold', '-0'],
			['document.o_use_file_name', 'on'],
			['document.v_use_file_name', ''],
			['document.o_use_path', 'on'],
			['document.v_limit', '0x10']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {},
			nodes: [
				null,
				{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: { x_5: 1000 } },
				null,
				null,
				null,
				{ id: 'working_', type: 'tool.working_set', enabled: true, config: { extra: '-0' } },
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { model: true, x_1: 1000.0 }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { x_3: 'abc' } },
				{
					id: 'document',
					type: 'input.document',
					enabled: false,
					config: { pdf_text_threshold: 0, use_file_name: true, use_path: false }
				}
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 8,
		r: 7,
		pairs: [
			['savetenders.present', '1'],
			['savetenders.enabled', ''],
			['savetenders.o_extra', 'on'],
			['savetenders.k_extra', "a'b"],
			['savetenders.t_extra', 'well'],
			['savetenders.v_extra', '0,8'],
			['document\ud83d\ude00.present', '1'],
			['document\ud83d\ude00.enabled', ''],
			['document\ud83d\ude00.o_head_chars', 'on'],
			['document\ud83d\ude00.v_head_chars', '4000'],
			['document\ud83d\ude00.k_pdf_text_threshold', ' tenders '],
			['document\ud83d\ude00.t_pdf_text_threshold', 'well'],
			['document\ud83d\ude00.k_pdf_text_threshold', ' tenders '],
			['document\ud83d\ude00.v_pdf_text_threshold', '\u20071\u2007'],
			['document\ud83d\ude00.o_use_file_name', 'on'],
			['document\ud83d\ude00.v_use_file_name', '1.5'],
			['document\ud83d\ude00.v_use_path', '+7'],
			['document\ud83d\ude00.o_x_7', 'on'],
			['document\ud83d\ude00.v_x_7', ' sp '],
			['document\ud83d\ude00.o_extra', 'on'],
			['find_in_\u0000.present', '1'],
			['find_in_\u0000.enabled', 'on'],
			['read_doc.present', '1'],
			['read_doc.enabled', ''],
			['read_doc.o_max_chars', 'on'],
			['read_doc.v_max_chars', '\u0422\u0435\u0441\u0442\t5a & b'],
			['read_doc.o_x_2', 'on'],
			['find_ent sp .present', '1'],
			['find_ent sp .v_limit', '1e400'],
			['find_ent sp .o_by_meaning', 'on'],
			['find_ent sp .o_extra', 'on'],
			['find_ent sp .v_extra', ''],
			['meta.present', '1'],
			['meta.name', '\u0422\u0435\u0441\u0442\u0391\u03a3\n sp \u0000\ud83d\ude00tenders']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {
				name: '\u0422\u0435\u0441\u0442\u0391\u03a3\n sp \u0000\ud83d\ude00tenders',
				description: ''
			},
			nodes: [
				{
					id: 'savetenders',
					type: 'output.save',
					enabled: true,
					config: { extra: { "a'b": 'well' } }
				},
				{
					id: 'document\ud83d\ude00',
					type: 'input.document',
					enabled: true,
					config: { head_chars: 4000, use_file_name: '1.5', x_7: true }
				},
				null,
				{
					id: 'read_doc',
					type: 'tool.read_document',
					enabled: true,
					config: { max_chars: '\u0422\u0435\u0441\u0442\t5a & b', x_2: false }
				},
				{ id: 'find_ent sp ', type: 'tool.find_entries', enabled: false, config: {} },
				null,
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 9,
		r: 1,
		pairs: [
			['document.present', '1'],
			['document.enabled', 'on'],
			['document.v_head_chars', 'x\\y<b>x</b>'],
			['document.o_pdf_text_threshold', 'on'],
			['document.v_pdf_text_threshold', '+7'],
			['document.o_use_file_name', 'on'],
			['document.o_use_path', 'on'],
			['document.v_use_path', '\u0661.\u0665'],
			['document.v_limit', 'abc'],
			['agent.v_model', 'nan'],
			['agent.o_max_tokens', 'on'],
			['agent.v_max_tokens', '1e3'],
			['agent.o_reasoning_effort', 'on'],
			['agent.v_prompt', '\u20071\u2007'],
			['agent.v_type_instructions', '0x10'],
			['read_doc.enabled', ''],
			['read_doc.o_max_chars', 'on'],
			['read_doc.v_max_chars', '0,8'],
			['read_doc.o_x_6', 'on'],
			['read_doc.v_x_6', '9007199254740993'],
			['read_doc.o_x_1', 'on'],
			['read_doc.v_x_1', '1.0'],
			['working_.enabled', ''],
			['second_o.present', '1'],
			['second_o.v_model', '0x10'],
			['second_o.o_max_tokens', 'on'],
			['second_o.v_max_tokens', '.5'],
			['second_o.o_prompt', 'on'],
			['second_o.v_prompt', '0.8'],
			['second_o.v_required', '0x10'],
			['second_o.v_required', '-0'],
			['second_o.o_x_5', 'on'],
			['second_o.v_x_5', '\u0661.\u0665'],
			['second_o.o_extra', 'on'],
			['second_o.k_extra', "a'b"],
			['second_o.t_extra', '\r\n'],
			['second_o.k_extra', ' tenders '],
			['second_o.t_extra', 'well'],
			['second_o.v_extra', '\u0661\u0662'],
			['meta.present', '1']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { pdf_text_threshold: 7, use_file_name: false, use_path: true }
				},
				null,
				null,
				null,
				null,
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: {
						max_tokens: '.5',
						prompt: '0.8',
						x_5: '\u0661.\u0665',
						extra: { tenders: 'well' }
					}
				},
				null,
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 10,
		r: 1,
		pairs: [
			['meta.present', '1'],
			['get_entr.v_limit', ' '],
			['get_entr.present', '1'],
			['save.present', '1'],
			['documenta & b.o_limit', 'on'],
			['documenta & b.v_use_file_name', ' '],
			['save.enabled', ''],
			['documenta & b.v_head_chars', 'on'],
			['find_ent.present', '1'],
			['documenta & b.v_use_file_name', 'abc'],
			['read_doc.enabled', ''],
			['save.v_limit', '1e400'],
			['documenta & b.v_limit', '1.5'],
			['read_doc.v_max_chars', '-inf'],
			['meta.name', ''],
			['get_entr.v_limit', 'nan'],
			['save.v_limit', ' '],
			['documenta & b.present', '1'],
			['documenta & b.v_pdf_text_threshold', 'on'],
			['read_doc.present', '1'],
			['save.o_limit', 'on'],
			['documenta & b.enabled', ''],
			['read_doc.v_x_6', ' x\r\ny '],
			['find_ent.enabled', 'on']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				{ id: 'documenta & b', type: 'input.document', enabled: true, config: { limit: true } },
				null,
				null,
				null,
				{ id: 'get_entr', type: 'tool.get_entry', enabled: false, config: {} },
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
		r: 0,
		pairs: [
			['second_o.v_x_4', '1.5'],
			['view.step', ''],
			['decision.t_extra', 'well'],
			['decision.enabled', 'on'],
			['view.tab', 'a & b\u0391\u03a3\ud83d\ude00\u0391\u03a3a & bsay "hi"'],
			['second_o.v_required', '-inf'],
			['second_o.o_model', 'on'],
			['second_o.present', '1'],
			['second_o.enabled', ''],
			['get_entr.o_x_4', 'on'],
			['second_o.o_required', 'on'],
			['second_o.o_x_4', 'on'],
			['decision.v_suggest', ' x\r\ny '],
			['decision.k_extra', 'tenders'],
			['view.step', ''],
			['decision.v_extra', '1.5'],
			['view.tab', 'a & b\u0000<b>x</b>\ud83d\ude00\u0000 sp '],
			['second_o.v_max_tokens', 'on'],
			['decision.t_extra', 'well'],
			['second_o.v_required', '.5'],
			['get_entr.present', '1'],
			['get_entr.enabled', 'on'],
			['get_entr.v_x_7', '1.0'],
			['meta.name', ''],
			['second_o.v_model', '0x10'],
			['decision.k_extra', ' tenders ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: 'word\u0391\u03a3tenders<b>x</b>' },
			nodes: [
				null,
				null,
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { x_4: false } },
				null,
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { model: '0x10', required: '.5', x_4: true }
				},
				null,
				null
			]
		},
		same: false,
		view: { step: '', tab: 'a & b\u0000<b>x</b>\ud83d\ude00\u0000 sp ' }
	},
	{
		p: 0,
		r: 1,
		pairs: [
			['get_entr\u0422\u0435\u0441\u0442.present', '1'],
			['budget.k_max_cost', "a'b"],
			['budget.k_max_cost', "a'b"],
			['find_ent\u00e9t\u00e9.enabled', ''],
			['savetenders.v_limit', '1e400'],
			['budget.k_max_cost', ''],
			['savetenders.present', '1'],
			['read_doc\n.v_x_1', 'abc'],
			['agent.o_model', 'on'],
			['read_doc\n.o_x_6', 'on'],
			['budget.v_attempts', '\u0661.\u0665'],
			['budget.v_limit', '1_000'],
			['budget.o_extra', 'on'],
			['agent.o_prompt', 'on'],
			['find_ent\u00e9t\u00e9.v_by_meaning', '0x10'],
			['read_doc\n.v_max_chars', ' x\r\ny '],
			['agent.v_max_tokens', '\u0661\u0662'],
			['get_entr\u0422\u0435\u0441\u0442.o_limit', 'on'],
			['agent.v_prompt', '1e400'],
			['agent.enabled', ''],
			['read_doc\n.v_x_6', '0x10'],
			['agent.present', '1'],
			[
				'view.step',
				'\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
			],
			['agent.v_prompt', '+7'],
			['budget.present', '1'],
			['budget.t_max_cost', 'well'],
			['budget.t_max_cost', ' x\r\ny '],
			['read_doc\n.present', '1'],
			['agent.v_max_tokens', ' 4000 '],
			['read_doc\n.v_max_chars', '1e3'],
			['find_ent\u00e9t\u00e9.v_by_meaning', '1.5'],
			['agent.v_model', '0.8'],
			['meta.present', '1'],
			['agent.o_type_instructions', 'on'],
			['budget.enabled', 'on'],
			['budget.o_limit', 'on'],
			['budget.o_max_cost', 'on'],
			['read_doc\n.v_x_1', '+7'],
			['read_doc\n.o_max_chars', 'on'],
			['agent.v_type_instructions', "\u00e9t\u00e9it's<b>x</b>"],
			['view.tab', ''],
			['find_ent\u00e9t\u00e9.present', '1'],
			['agent.v_model', '4000']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				{
					id: 'read_doc\n',
					type: 'tool.read_document',
					enabled: false,
					config: { max_chars: '1e3', x_6: '0x10' }
				},
				null,
				null,
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: false,
					config: { max_cost: false, limit: 1000 }
				},
				{
					id: 'get_entr\u0422\u0435\u0441\u0442',
					type: 'tool.get_entry',
					enabled: false,
					config: {}
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: false,
					config: { model: '4000', prompt: '+7', type_instructions: "\u00e9t\u00e9it's<b>x</b>" }
				},
				{ id: 'find_ent\u00e9t\u00e9', type: 'tool.find_entries', enabled: true, config: {} },
				null,
				null
			]
		},
		same: false,
		view: {
			step: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
			tab: ''
		}
	},
	{
		p: 1,
		r: 1,
		pairs: [
			['document.present', '1'],
			['document.enabled', ''],
			['document.v_head_chars', 'on'],
			['document.o_use_file_name', 'on'],
			['document.v_use_file_name', ' 4000 '],
			['document.o_use_path', 'on'],
			['document.v_use_path', '1.5'],
			['document.v_limit', ' '],
			['agent.present', '1'],
			['agent.enabled', 'on'],
			['agent.o_model', 'on'],
			['agent.v_model', '0.8'],
			['agent.o_max_tokens', 'on'],
			['agent.o_reasoning_effort', 'on'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', '\u0661\u0662'],
			['agent.o_type_instructions', 'on'],
			['agent.v_type_instructions', '1.0'],
			['read_doc.present', '1'],
			['read_doc.enabled', ''],
			['read_doc.v_max_chars', 'on'],
			['read_doc.v_x_6', 'abc'],
			['read_doc.v_x_6', '1.0'],
			['read_doc.v_x_1', '1.0'],
			['get_entr.present', '1'],
			['get_entr.enabled', 'on'],
			['get_entr.o_limit', 'on'],
			['get_entr.v_limit', ' 4000 '],
			['working_\u00e9t\u00e9.enabled', ''],
			['second_o<b>x</b>.present', '1'],
			['second_o<b>x</b>.o_model', 'on'],
			['second_o<b>x</b>.v_model', '0.8'],
			['second_o<b>x</b>.v_model', '4000'],
			['second_o<b>x</b>.o_prompt', 'on'],
			['second_o<b>x</b>.o_required', 'on'],
			['second_o<b>x</b>.v_required', '\u0661.\u0665'],
			['second_o<b>x</b>.v_required', ' x\r\ny '],
			['second_o<b>x</b>.o_x_5', 'on'],
			['second_o<b>x</b>.o_extra', 'on'],
			['second_o<b>x</b>.k_extra', 'tenders'],
			['second_o<b>x</b>.t_extra', '\u2028\ud83d\ude00'],
			['second_o<b>x</b>.v_extra', '9007199254740993'],
			['budget.present', '1'],
			['budget.o_max_cost', 'on'],
			['budget.o_attempts', 'on'],
			['budget.v_attempts', '+7'],
			['budget.o_extra', 'on'],
			['budget.v_extra', 'on'],
			['budget.o_limit', 'on'],
			['budget.v_limit', '4000'],
			['save.present', '1'],
			['save.o_limit', 'on'],
			['save.v_limit', '-inf'],
			['meta.name', ''],
			['meta.description', ' a\r\nb '],
			['view.step', ''],
			['view.tab', 'step']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'a & b', description: 'word\u0000' },
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { use_file_name: true, use_path: true }
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: false,
					config: { model: '0.8', prompt: '\u0661\u0662', type_instructions: 1.0 }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: {} },
				null,
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { limit: 4000 } },
				null,
				{
					id: 'second_o<b>x</b>',
					type: 'tool.second_opinion',
					enabled: true,
					config: { model: '4000', required: 'x\ny', extra: { tenders: '\ud83d\ude00' } }
				},
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: false,
					config: { max_cost: false, attempts: 7, extra: 'on', limit: 4000 }
				},
				{ id: 'save', type: 'output.save', enabled: true, config: { limit: '-inf' } }
			]
		},
		same: false,
		view: { step: '', tab: 'step' }
	},
	{
		p: 2,
		r: 1,
		pairs: [
			['agent.present', '1'],
			['agent.o_max_tokens', 'on'],
			['agent.k_max_tokens', 'tenders'],
			['agent.t_max_tokens', '\r\n'],
			['agent.v_max_tokens', ' '],
			['agent.v_reasoning_effort', ''],
			['agent.v_reasoning_effort', '4000'],
			['agent.v_prompt', '\u0661\u0662'],
			['agent.o_type_instructions', 'on'],
			['agent.v_type_instructions', '1_000'],
			['working_.present', '1'],
			['meta.present', '1'],
			['meta.name', ''],
			['view.step', 'agent'],
			['view.tab', '\u0000\u00e9t\u00e9it\'ssay "hi"a & b']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				null,
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { type_instructions: 1000.0 }
				},
				null,
				null,
				null,
				null,
				null
			]
		},
		same: false,
		view: { step: 'agent', tab: '\u0000\u00e9t\u00e9it\'ssay "hi"a & ' }
	},
	{
		p: 3,
		r: 0,
		pairs: [
			['agent.present', '1'],
			['agent.enabled', ''],
			['agent.v_model', '+7'],
			['agent.v_model', '-0'],
			['agent.o_max_tokens', 'on'],
			['agent.v_max_tokens', '1e400'],
			['agent.v_max_tokens', '0x10'],
			['agent.v_reasoning_effort', '+7'],
			['agent.v_prompt', '1.5'],
			['agent.o_x_5', 'on'],
			['agent.k_x_5', 'tenders'],
			['agent.t_x_5', '\r\n'],
			['agent.v_x_5', '\u20071\u2007'],
			['agent.v_x_5', '1.5'],
			['read_doc.present', '1'],
			['read_doc.enabled', 'on'],
			['read_doc.v_max_chars', '0x10'],
			['read_doc.v_max_chars', ' x\r\ny '],
			['get_entr.present', '1'],
			['get_entr.enabled', ''],
			['get_entr.v_x_4', '\u0661\u0662'],
			['get_entr.o_x_7', 'on'],
			['get_entr.v_x_7', 'word'],
			['working_\u0422\u0435\u0441\u0442.present', '1'],
			['working_\u0422\u0435\u0441\u0442.enabled', ''],
			['working_\u0422\u0435\u0441\u0442.v_x_1', '.5'],
			['second_o.present', '1'],
			['second_o.enabled', ''],
			['second_o.v_model', ''],
			['second_o.v_max_tokens', 'say "hi"'],
			['second_o.v_max_tokens', ' x\r\ny '],
			['second_o.v_required', '0x10'],
			['second_o.v_required', 'on'],
			['second_o.o_x_4', 'on'],
			['second_o.v_x_4', '0,8'],
			['meta.present', '1']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				null,
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { max_tokens: '0x10', x_5: {} }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: {} },
				null,
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { x_7: true } },
				null,
				{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: { x_4: true } },
				null,
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 4,
		r: 7,
		pairs: [
			['document.o_pdf_text_threshold', 'on'],
			['document.v_pdf_text_threshold', ' 4000 '],
			['document.o_use_file_name', 'on'],
			['document.v_use_file_name', ' 4000 '],
			['document.v_use_file_name', '0.8'],
			['document.o_use_path', 'on'],
			['document.v_use_path', ''],
			['document.o_x_7', 'on'],
			['document.v_x_7', '.5'],
			['document.v_extra', 'on'],
			['read_doc.present', '1'],
			['read_doc.o_max_chars', 'on'],
			['read_doc.v_max_chars', '1.0'],
			['read_doc.o_x_2', 'on'],
			['read_doc.v_x_2', 'nan'],
			['find_in_.present', '1'],
			['find_ent.present', '1'],
			['find_ent.enabled', ''],
			['find_ent.v_limit', '0,8'],
			['find_ent.o_by_meaning', 'on'],
			['find_ent.v_by_meaning', '4000'],
			['find_ent.v_by_meaning', '\u0661.\u0665'],
			['find_ent.v_extra', ' 4000 '],
			['get_entrsay "hi".present', '1'],
			['get_entrsay "hi".enabled', 'on'],
			['get_entrsay "hi".v_limit', '1_000'],
			['get_entrsay "hi".v_x_0', '.5'],
			['get_entrsay "hi".v_x_0', '0,8'],
			['second_o.present', '1'],
			['second_o.enabled', 'on'],
			['second_o.o_model', 'on'],
			['second_o.v_model', '\u20071\u2007'],
			['second_o.o_prompt', 'on'],
			['second_o.v_prompt', '0.8'],
			['second_o.v_prompt', '1e3'],
			['second_o.o_required', 'on'],
			['second_o.v_required', ' x\r\ny '],
			['meta.present', '1'],
			['meta.name', ''],
			['meta.description', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				null,
				{
					id: 'read_doc',
					type: 'tool.read_document',
					enabled: false,
					config: { max_chars: '1.0', x_2: true }
				},
				null,
				{
					id: 'find_ent',
					type: 'tool.find_entries',
					enabled: true,
					config: { by_meaning: '\u0661.\u0665' }
				},
				{ id: 'get_entrsay "hi"', type: 'tool.get_entry', enabled: true, config: {} },
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { model: '1', prompt: '1e3', required: 'x\ny' }
				},
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 5,
		r: 1,
		pairs: [
			['document.v_head_chars', '+7'],
			['document.v_head_chars', '1e3'],
			['document.o_pdf_text_threshold', 'on'],
			['document.v_pdf_text_threshold', '-inf'],
			['document.v_pdf_text_threshold', ''],
			['document.o_use_file_name', 'on'],
			['document.v_use_file_name', '4000'],
			['document.o_use_path', 'on'],
			['document.v_use_path', '1_000'],
			['document.o_limit', 'on'],
			['document.v_limit', '1.0'],
			['document.v_limit', 'nan'],
			['agent.present', '1'],
			['agent.enabled', ''],
			['agent.o_model', 'on'],
			['agent.v_model', '1e3'],
			['agent.v_model', 'on'],
			['agent.v_max_tokens', '\u0000\ttenders'],
			['agent.o_reasoning_effort', 'on'],
			['agent.v_reasoning_effort', '4000'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', '1e400'],
			['agent.o_type_instructions', 'on'],
			['agent.v_type_instructions', '0x10'],
			['agent.v_type_instructions', '1.5'],
			['read_doc.present', '1'],
			['read_doc.enabled', 'on'],
			['read_doc.o_x_6', 'on'],
			['read_doc.o_x_1', 'on'],
			['read_doc.v_x_1', '\u20071\u2007'],
			['get_entra & b.present', '1'],
			['get_entra & b.enabled', ''],
			['get_entra & b.o_limit', 'on'],
			['get_entra & b.v_limit', '1.5'],
			['working_.enabled', ''],
			['second_o.present', '1'],
			['second_o.enabled', ''],
			['second_o.o_model', 'on'],
			['second_o.v_model', '0,8'],
			['second_o.v_model', ''],
			['second_o.o_max_tokens', 'on'],
			['second_o.k_max_tokens', '\u001ctenders'],
			['second_o.t_max_tokens', '<b>x</b>'],
			['second_o.k_max_tokens', 'tenders'],
			['second_o.k_max_tokens', 'tenders'],
			['second_o.t_max_tokens', ''],
			['second_o.v_max_tokens', 'nan'],
			['second_o.v_max_tokens', '<b>x</b>'],
			['second_o.v_prompt', '0x10'],
			['second_o.v_prompt', '1e400'],
			['second_o.o_required', 'on'],
			['second_o.o_x_5', 'on'],
			['second_o.v_x_5', '-inf'],
			['second_o.v_extra', '1e400'],
			['second_o.v_extra', '1e400'],
			['budget.present', '1'],
			['budget.enabled', 'on'],
			['budget.v_max_cost', '1.0'],
			['budget.v_attempts', 'on'],
			['budget.v_extra', '0.8'],
			['budget.v_extra', '.5'],
			['budget.o_limit', 'on'],
			['budget.v_limit', '.5'],
			['save.present', '1'],
			['save.enabled', ''],
			['save.o_limit', 'on'],
			['save.v_limit', 'abc'],
			['save.v_limit', '-0'],
			['meta.present', '1'],
			['meta.name', '\ud83d\ude00it\'s\u0000say "hi"say "hi"\t\n'],
			['meta.description', ''],
			['view.step', '\u0000\u0000\u0422\u0435\u0441\u0442'],
			['view.tab', '\u0422\u0435\u0441\u0442x\\y\t\t'],
			['view.step', 'agent'],
			['view.tab', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '\ud83d\ude00it\'s\u0000say "hi"say "hi"', description: '' },
			nodes: [
				null,
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { model: 'on', reasoning_effort: '4000', prompt: '1e400', type_instructions: 1.5 }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { x_1: 1.0 } },
				{ id: 'get_entra & b', type: 'tool.get_entry', enabled: true, config: { limit: '1.5' } },
				null,
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { max_tokens: '<b>x</b>', x_5: '-inf' }
				},
				{ id: 'budget', type: 'policy.budget', enabled: true, config: { limit: '.5' } },
				{ id: 'save', type: 'output.save', enabled: true, config: { limit: '-0' } },
				null
			]
		},
		same: false,
		view: { step: 'agent', tab: '' }
	},
	{
		p: 6,
		r: 1,
		pairs: [
			['document.present', '1'],
			['document.enabled', 'on'],
			['document.o_head_chars', 'on'],
			['document.v_head_chars', '1.0'],
			['document.o_pdf_text_threshold', 'on'],
			['document.v_pdf_text_threshold', '0.8'],
			['document.o_use_file_name', 'on'],
			['document.v_use_file_name', ' x\r\ny '],
			['document.o_use_path', 'on'],
			['document.v_use_path', ' '],
			['document.o_limit', 'on'],
			['read_doc.enabled', 'on'],
			['read_doc.o_max_chars', 'on'],
			['read_doc.v_max_chars', '0.8'],
			['read_doc.v_max_chars', ' '],
			['read_doc.o_x_6', 'on'],
			['read_doc.v_x_6', '.5'],
			['read_doc.o_x_1', 'on'],
			['find_ent.present', '1'],
			['find_ent.enabled', ''],
			['find_ent.o_by_meaning', 'on'],
			['working_.present', '1'],
			['working_.enabled', 'on'],
			['second_o.present', '1'],
			['second_o.enabled', 'on'],
			['second_o.v_model', 'nan'],
			['second_o.v_max_tokens', ''],
			['second_o.v_prompt', '-inf'],
			['second_o.v_prompt', ' 4000 '],
			['second_o.o_required', 'on'],
			['second_o.o_x_5', 'on'],
			['second_o.v_x_5', '0x10'],
			['second_o.k_extra', 'tenders'],
			['second_o.t_extra', ' x\r\ny '],
			['second_o.k_extra', 'tenders'],
			['second_o.t_extra', 'well'],
			['second_o.k_extra', ''],
			['second_o.t_extra', '\t'],
			['budget.present', '1'],
			['budget.enabled', 'on'],
			['budget.o_max_cost', 'on'],
			['budget.v_max_cost', '0x10'],
			['budget.o_attempts', 'on'],
			['budget.o_extra', 'on'],
			['budget.v_extra', '.5'],
			['budget.v_limit', '1.0'],
			['save.present', '1'],
			['save.enabled', ''],
			['save.v_limit', '0,8'],
			['save.v_limit', ' '],
			['meta.present', '1'],
			[
				'meta.name',
				' \ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
			]
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {
				name: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				description: ''
			},
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: {
						head_chars: '1.0',
						pdf_text_threshold: '0.8',
						use_file_name: true,
						use_path: true,
						limit: false
					}
				},
				null,
				null,
				{ id: 'find_ent', type: 'tool.find_entries', enabled: true, config: { by_meaning: false } },
				null,
				null,
				{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: { x_5: '0x10' } },
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: false,
					config: { max_cost: true, extra: '.5' }
				},
				{ id: 'save', type: 'output.save', enabled: false, config: {} }
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 7,
		r: 4,
		pairs: [
			['decision.present', '1'],
			['decision.enabled', 'on'],
			['decision.v_auto', '-inf'],
			['decision.v_auto', '.5'],
			['decision.o_suggest', 'on'],
			['decision.v_suggest', '0,8'],
			['decision.v_limit', '0x10'],
			['decision.o_extra', 'on'],
			['decision.v_extra', '0,8'],
			['find_in_.present', '1'],
			['find_in_.enabled', 'on'],
			['find_in_.o_x_5', 'on'],
			['find_in_.v_x_5', '0.8'],
			['find_in_.v_x_5', '-0'],
			['get_entr.present', '1'],
			['get_entr.enabled', 'on'],
			['get_entr.o_limit', 'on'],
			['get_entr.v_limit', ' '],
			['budget<b>x</b>.present', '1'],
			['budget<b>x</b>.enabled', ''],
			['budget<b>x</b>.o_max_turns', 'on'],
			['budget<b>x</b>.v_max_turns', '1.0'],
			['budget<b>x</b>.v_max_turns', ''],
			['budget<b>x</b>.o_max_cost', 'on'],
			['budget<b>x</b>.v_max_cost', 'on'],
			['budget<b>x</b>.o_attempts', 'on'],
			['budget<b>x</b>.v_attempts', '4000'],
			['budget<b>x</b>.v_attempts', '9007199254740993'],
			['agent67x\\y.present', '1'],
			['agent67x\\y.enabled', ''],
			['agent67x\\y.o_model', 'on'],
			['agent67x\\y.v_model', ' x\r\ny '],
			['agent67x\\y.o_max_tokens', 'on'],
			['agent67x\\y.o_reasoning_effort', 'on'],
			['agent67x\\y.k_reasoning_effort', '\u001ctenders'],
			['agent67x\\y.t_reasoning_effort', 'well'],
			['agent67x\\y.k_reasoning_effort', '\u001ctenders'],
			['agent67x\\y.t_reasoning_effort', ''],
			['agent67x\\y.k_reasoning_effort', '\u001ctenders'],
			['agent67x\\y.t_reasoning_effort', 'well'],
			['agent67x\\y.v_reasoning_effort', '1e400'],
			['agent67x\\y.k_type_instructions', "a'b"],
			['agent67x\\y.t_type_instructions', ' x\r\ny '],
			['agent67x\\y.k_type_instructions', 'tenders'],
			['agent67x\\y.v_extra', ' 4000 '],
			['second_o.present', '1'],
			['second_o.enabled', 'on'],
			['second_o.o_max_tokens', 'on'],
			['second_o.v_max_tokens', ' '],
			['second_o.v_prompt', '+7'],
			['second_o.v_x_1', 'on'],
			['read_doc.present', '1'],
			['read_doc.enabled', ''],
			['read_doc.o_max_chars', 'on'],
			['read_doc.k_x_3', "a'b"],
			['read_doc.t_x_3', '\r\n'],
			['read_doc.k_x_3', ' tenders '],
			['read_doc.t_x_3', '\r\n'],
			['read_doc.k_x_3', "a'b"],
			['read_doc.t_x_3', ''],
			['read_doc.v_x_3', '9007199254740993'],
			['document.present', '1'],
			['document.v_head_chars', ' x\r\ny '],
			['document.o_pdf_text_threshold', 'on'],
			['document.v_use_file_name', '1.5'],
			['document.v_use_path', '1_000'],
			['meta.present', '1']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { suggest: '0,8', extra: {} }
				},
				{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: { x_5: 0 } },
				null,
				{
					id: 'budget<b>x</b>',
					type: 'policy.budget',
					enabled: true,
					config: { max_cost: 'on', attempts: '9007199254740993' }
				},
				{
					id: 'agent67x\\y',
					type: 'generate.agent',
					enabled: true,
					config: { model: 'x\ny', reasoning_effort: { tenders: 'well' } }
				},
				null,
				{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: {} },
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: {} },
				null
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 8,
		r: 7,
		pairs: [
			['find_ent sp .o_extra', 'on'],
			['second_o.v_model', '\u20071\u2007'],
			['second_o.v_prompt', '0,8'],
			['find_ent sp .present', '1'],
			['second_o.present', '1'],
			['document\ud83d\ude00.o_head_chars', 'on'],
			['second_o.v_prompt', ' '],
			['document\ud83d\ude00.v_use_path', ' 4000 '],
			['find_ent sp .o_limit', 'on'],
			['second_o.enabled', ''],
			['second_o.v_many', '1.5'],
			['find_ent sp .v_by_meaning', '1e400'],
			['second_o.o_required', 'on'],
			['document\ud83d\ude00.present', '1'],
			['document\ud83d\ude00.o_use_file_name', 'on'],
			['second_o.v_required', '0,8'],
			['view.step', ''],
			['document\ud83d\ude00.v_use_file_name', ''],
			['decision.present', '1'],
			['document\ud83d\ude00.t_head_chars', '\u0000<b>x</b>'],
			['savetenders.v_extra', 'on'],
			['find_ent sp .k_extra', 'x\\y36'],
			['second_o.v_many', ' 4000 '],
			['document\ud83d\ude00.v_extra', '\u0661.\u0665'],
			['read_doc.o_max_chars', 'on'],
			['document\ud83d\ude00.k_head_chars', '\u001ctenders'],
			['find_ent sp .t_extra', '\n\u2028'],
			['view.step', 'agent'],
			['read_doc.v_x_2', '\u0661.\u0665'],
			['read_doc.present', '1'],
			['second_o.o_many', 'on'],
			['view.tab', 'step'],
			['decision.v_auto', '0x10'],
			['meta.present', '1'],
			['find_ent sp .v_extra', '\u20071\u2007'],
			['document\ud83d\ude00.k_head_chars', ''],
			['read_doc.o_x_2', 'on'],
			['second_o.o_prompt', 'on'],
			['decision.o_auto', 'on'],
			['decision.enabled', ''],
			['meta.name', ''],
			['document\ud83d\ude00.v_use_file_name', 'nan'],
			['decision.o_suggest', 'on'],
			['find_ent sp .o_by_meaning', 'on'],
			['decision.v_suggest', '-inf'],
			['document\ud83d\ude00.v_x_7', '1.0'],
			['find_ent sp .t_extra', '\r\n'],
			['view.tab', ''],
			['find_ent sp .k_extra', "a'b"],
			['find_ent sp .v_limit', '1.5'],
			['second_o.v_required', '-inf'],
			['document\ud83d\ude00.enabled', 'on']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				null,
				{
					id: 'document\ud83d\ude00',
					type: 'input.document',
					enabled: true,
					config: { use_file_name: 'nan' }
				},
				null,
				{ id: 'read_doc', type: 'tool.read_document', enabled: false, config: { x_2: true } },
				{
					id: 'find_ent sp ',
					type: 'tool.find_entries',
					enabled: false,
					config: { limit: '1.5', by_meaning: '1e400', extra: '1' }
				},
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: true,
					config: { auto: '0x10', suggest: '-inf' }
				},
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { required: '-inf', many: 4000 }
				}
			]
		},
		same: false,
		view: { step: 'agent', tab: '' }
	},
	{
		p: 9,
		r: 1,
		pairs: [
			['second_o.v_prompt', '1e400'],
			['budget.k_attempts', 'tenders'],
			['agent.v_type_instructions', '1e3'],
			['agent.v_model', '4000'],
			['second_o.t_extra', ''],
			['read_doc.o_x_6', 'on'],
			['document.v_use_path', '1e3'],
			['second_o.v_x_5', '0.8'],
			['read_doc.v_max_chars', '0.8'],
			['agent.v_max_tokens', '+7'],
			['document.o_use_file_name', 'on'],
			['second_o.k_max_tokens', 'tenders'],
			['view.step', 'agent'],
			['second_o.v_extra', '-0'],
			['working_.present', '1'],
			['second_o.o_extra', 'on'],
			['budget.o_extra', 'on'],
			['agent.v_prompt', '\u0661\u0662'],
			['agent.v_prompt', ' '],
			['read_doc.o_max_chars', 'on'],
			['budget.v_limit', 'abc'],
			['second_o.v_max_tokens', '-0'],
			['agent.present', '1'],
			['agent.v_reasoning_effort', '1e3'],
			['document.v_head_chars', '1e3'],
			['second_o.t_max_tokens', ' x\r\ny '],
			['document.v_limit', 'nan'],
			['working_.enabled', 'on'],
			['budget.v_limit', 'abc'],
			['agent.o_prompt', 'on'],
			['second_o.t_max_tokens', '\r\n'],
			['document.o_head_chars', 'on'],
			['budget.v_attempts', '0,8'],
			['second_o.t_max_tokens', 'well'],
			['budget.present', '1'],
			['budget.v_extra', 'nan'],
			['second_o.k_max_tokens', ' tenders '],
			['second_o.k_max_tokens', '\u001ctenders'],
			['second_o.v_extra', ''],
			['budget.v_extra', ' 4000 '],
			['second_o.v_max_tokens', ' '],
			['view.tab', ''],
			['second_o.o_max_tokens', 'on'],
			['second_o.o_required', 'on'],
			['find_ent.present', '1'],
			['document.present', '1'],
			['budget.o_attempts', 'on'],
			['budget.t_attempts', "it's\t\u00001"],
			['document.v_limit', '1e400'],
			['read_doc.v_x_6', ''],
			['agent.o_reasoning_effort', 'on'],
			['second_o.present', '1'],
			['document.v_use_file_name', '+7'],
			['read_doc.present', '1'],
			['meta.present', '1'],
			['find_ent.o_by_meaning', 'on'],
			['meta.name', ''],
			['document.v_pdf_text_threshold', '1e400'],
			['second_o.k_extra', ' tenders '],
			['budget.enabled', ''],
			['agent.o_max_tokens', 'on']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { head_chars: '1e3', use_file_name: true }
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { max_tokens: 7.0, reasoning_effort: '1e3' }
				},
				{
					id: 'read_doc',
					type: 'tool.read_document',
					enabled: false,
					config: { max_chars: '0.8' }
				},
				{
					id: 'find_ent',
					type: 'tool.find_entries',
					enabled: false,
					config: { by_meaning: false }
				},
				null,
				{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: { extra: {} } },
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: true,
					config: { attempts: '0,8', extra: '4000' }
				},
				null
			]
		},
		same: false,
		view: { step: 'agent', tab: '' }
	},
	{
		p: 10,
		r: 1,
		pairs: [
			['agent.present', '1'],
			['agent.k_model', "a'b"],
			['agent.t_model', '\u0422\u0435\u0441\u0442'],
			['agent.k_model', 'tenders'],
			['agent.t_model', 'well'],
			['agent.v_model', ''],
			['agent.v_model', '4000'],
			['agent.o_max_tokens', 'on'],
			['agent.v_max_tokens', '0.8'],
			['agent.o_reasoning_effort', 'on'],
			['agent.v_reasoning_effort', '9007199254740993'],
			['agent.v_reasoning_effort', '0,8'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', 'nan'],
			['agent.o_type_instructions', 'on'],
			['agent.v_type_instructions', ' 4000 '],
			['read_doc.present', '1'],
			['read_doc.o_max_chars', 'on'],
			['read_doc.v_max_chars', '\u20071\u2007'],
			['read_doc.o_x_6', 'on'],
			['read_doc.v_x_6', 'nan'],
			['read_doc.o_x_1', 'on'],
			['read_doc.k_x_1', ' tenders '],
			['read_doc.t_x_1', '\r\n'],
			['read_doc.k_x_1', '\u001ctenders'],
			['read_doc.t_x_1', '\ud83d\ude008\u0391\u03a3\u0422\u0435\u0441\u0442'],
			['read_doc.k_x_1', '\u001ctenders'],
			['read_doc.t_x_1', ' x\r\ny '],
			['read_doc.v_x_1', '-inf'],
			['read_doc.v_x_1', '4000'],
			['find_ent.present', '1'],
			['find_ent.enabled', 'on'],
			['find_ent.v_by_meaning', 'abc'],
			['get_entr.present', '1'],
			['get_entr.enabled', ''],
			['get_entr.v_limit', '0x10'],
			['working_.present', '1'],
			['working_.enabled', 'on'],
			['second_o.present', '1'],
			['second_o.o_model', 'on'],
			['second_o.o_prompt', 'on'],
			['second_o.v_prompt', '\u0661.\u0665'],
			['second_o.v_prompt', '9007199254740993'],
			['second_o.v_required', '-0'],
			['second_o.v_x_5', '-inf'],
			['second_o.v_x_5', '1.0'],
			['second_o.o_extra', 'on'],
			['second_o.k_extra', ''],
			['second_o.t_extra', '\u0000a & b'],
			['second_o.k_extra', '\u001ctenders'],
			['second_o.t_extra', ' x\r\ny '],
			['second_o.k_extra', '\u001ctenders'],
			['save.present', '1'],
			['save.enabled', ''],
			['meta.present', '1'],
			['meta.name', '  Reader  '],
			['meta.description', ' a\r\nb ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: 'a\nb' },
			nodes: [
				null,
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: {
						max_tokens: 0.8,
						reasoning_effort: '0,8',
						prompt: 'nan',
						type_instructions: 4000.0
					}
				},
				{
					id: 'read_doc',
					type: 'tool.read_document',
					enabled: false,
					config: { max_chars: '1', x_6: 'nan', x_1: 4000.0 }
				},
				null,
				null,
				null,
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: false,
					config: { prompt: '9007199254740993', extra: { tenders: 'x\ny' } }
				},
				{ id: 'save', type: 'output.save', enabled: true, config: {} }
			]
		},
		same: false,
		view: { step: '', tab: '' }
	},
	{
		p: 11,
		r: 0,
		pairs: [
			['agent.enabled', ''],
			['agent.o_model', 'on'],
			['agent.o_max_tokens', 'on'],
			['agent.v_max_tokens', '1e400'],
			['agent.o_reasoning_effort', 'on'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', '9007199254740993'],
			['agent.k_type_instructions', "\tit's"],
			['agent.t_type_instructions', '\r\n'],
			['agent.k_type_instructions', 'say "hi"'],
			['agent.t_type_instructions', ''],
			['agent.o_x_5', 'on'],
			['agent.k_x_5', 'tenders'],
			['agent.k_x_5', "a'b"],
			['agent.t_x_5', '\r\n'],
			['agent.k_x_5', "a'b"],
			['agent.t_x_5', '\u0000tenders'],
			['find_ent\u0422\u0435\u0441\u0442.present', '1'],
			['find_ent\u0422\u0435\u0441\u0442.enabled', ''],
			['find_ent\u0422\u0435\u0441\u0442.o_by_meaning', 'on'],
			['find_ent\u0422\u0435\u0441\u0442.v_by_meaning', 'nan'],
			['find_ent\u0422\u0435\u0441\u0442.o_x_0', 'on'],
			['find_ent\u0422\u0435\u0441\u0442.v_x_0', ''],
			['get_entr.present', '1'],
			['get_entr.enabled', ''],
			['get_entr.o_x_4', 'on'],
			['get_entr.v_x_4', '1.0'],
			['get_entr.v_x_4', 'word sp '],
			['get_entr.o_x_7', 'on'],
			['second_o.present', '1'],
			['second_o.enabled', ''],
			['second_o.o_model', 'on'],
			['second_o.v_max_tokens', '13\u0000\u00e9t\u00e9\u2028\n\u2028\u00e9t\u00e9'],
			['second_o.v_max_tokens', '+7'],
			['second_o.o_required', 'on'],
			['second_o.v_required', '\u0661.\u0665'],
			['second_o.o_x_4', 'on'],
			['budget.present', '1'],
			['budget.o_max_turns', 'on'],
			['budget.v_max_turns', '1e3'],
			['budget.v_max_turns', '9007199254740993'],
			['budget.o_max_cost', 'on'],
			['budget.v_max_cost', '1e3'],
			['budget.o_attempts', 'on'],
			['budget.v_extra', 'nan'],
			['budget.v_extra', '4000'],
			['meta.present', '1'],
			['meta.name', '  Reader  '],
			['meta.description', ' a\r\nb ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: 'a\nb' },
			nodes: [
				null,
				{
					id: 'find_ent\u0422\u0435\u0441\u0442',
					type: 'tool.find_entries',
					enabled: true,
					config: { by_meaning: true }
				},
				{
					id: 'get_entr',
					type: 'tool.get_entry',
					enabled: true,
					config: { x_4: true, x_7: false }
				},
				null,
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { required: '\u0661.\u0665', x_4: false }
				},
				null,
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: true,
					config: { max_turns: '9007199254740993', max_cost: '1e3' }
				}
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
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: {
						use_path: { tenders: 'Read it\nwell', "a'b": 'x' },
						limit: { 'say "hi"': '\u0000\u0422\u0435\u0441\u0442\u0391\u03a3' }
					}
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { reasoning_effort: '1e3', prompt: '1.5' }
				},
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { limit: '-inf' } },
				{ id: 'working_', type: 'tool.working_set', enabled: false, config: {} },
				{
					id: 'second_ox\\y',
					type: 'tool.second_opinion',
					enabled: true,
					config: { max_tokens: '1e400', prompt: 'abc', x_5: 'x\ny', extra: { tenders: 'well' } }
				},
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: true,
					config: { max_cost: true, extra: '+7' }
				},
				{ id: 'save', type: 'output.save', enabled: true, config: {} }
			]
		},
		r: 1,
		pairs: [
			['agent.present', '1'],
			['agent.o_model', 'on'],
			['agent.v_model', ''],
			['agent.v_max_tokens', '\u0661\u0662'],
			['agent.o_reasoning_effort', 'on'],
			['agent.v_reasoning_effort', '1e3'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', '+7'],
			['agent.v_prompt', '1.5'],
			['agent.v_type_instructions', ' 4000 '],
			['get_entr.present', '1'],
			['get_entr.enabled', ''],
			['get_entr.o_limit', 'on'],
			['get_entr.v_limit', '0.8'],
			['get_entr.v_limit', '-inf'],
			['working_.present', '1'],
			['working_.enabled', 'on'],
			['second_ox\\y.present', '1'],
			['second_ox\\y.enabled', 'on'],
			['second_ox\\y.v_model', '0x10'],
			['second_ox\\y.o_max_tokens', 'on'],
			['second_ox\\y.v_max_tokens', '1e400'],
			['second_ox\\y.o_prompt', 'on'],
			['second_ox\\y.v_prompt', ' 4000 '],
			['second_ox\\y.v_prompt', 'abc'],
			['second_ox\\y.v_required', '4000'],
			['second_ox\\y.o_x_5', 'on'],
			['second_ox\\y.v_x_5', ' x\r\ny '],
			['second_ox\\y.o_extra', 'on'],
			['second_ox\\y.k_extra', ' tenders '],
			['second_ox\\y.k_extra', 'tenders'],
			['second_ox\\y.t_extra', 'well'],
			['second_ox\\y.v_extra', '0x10'],
			['budget.present', '1'],
			['budget.enabled', ''],
			['budget.o_max_cost', 'on'],
			['budget.v_max_cost', '0,8'],
			['budget.v_max_cost', '4000'],
			['budget.o_attempts', 'on'],
			['budget.o_extra', 'on'],
			['budget.v_extra', '+7'],
			['budget.v_limit', '1e400'],
			['save.present', '1'],
			['save.v_limit', '\u0661.\u0665'],
			['meta.present', '1'],
			['meta.name', ''],
			['meta.description', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: '' },
			nodes: [null, null, null, null, null, null, null]
		},
		same: true,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '\u0391\u03a3' },
			nodes: [
				{ id: 'decision', type: 'policy.decisions', enabled: true, config: { limit: '1e400' } },
				{ id: 'find_in_', type: 'tool.find_in_document', enabled: true, config: { x_5: 'nan' } },
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: { limit: 12 } },
				{ id: 'budget<b>x</b>', type: 'policy.budget', enabled: true, config: {} },
				{
					id: 'agent67x\\y',
					type: 'generate.agent',
					enabled: true,
					config: {
						max_tokens: '.5',
						reasoning_effort: {},
						type_instructions: { tenders: '\u0391\u03a3', '<b>x</b>': '\u00e9t\u00e9' },
						extra: '-0'
					}
				},
				{ id: 'working_', type: 'tool.working_set', enabled: true, config: { extra: '0x10' } },
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { max_tokens: '0.8' }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { x_3: 0.5 } },
				{
					id: 'document',
					type: 'input.document',
					enabled: false,
					config: { pdf_text_threshold: '\u0661.\u0665', use_path: 0 }
				}
			]
		},
		r: 4,
		pairs: [
			['decision.present', '1'],
			['decision.enabled', 'on'],
			['decision.v_auto', '0x10'],
			['decision.v_auto', '0,8'],
			['decision.v_suggest', ' 4000 '],
			['decision.o_limit', 'on'],
			['decision.v_limit', '1e400'],
			['decision.v_extra', '0,8'],
			['decision.v_extra', '0.8'],
			['find_in_.present', '1'],
			['find_in_.enabled', 'on'],
			['find_in_.o_x_5', 'on'],
			['find_in_.v_x_5', '1.5'],
			['find_in_.v_x_5', 'nan'],
			['get_entr.present', '1'],
			['get_entr.enabled', 'on'],
			['get_entr.o_limit', 'on'],
			['get_entr.k_limit', '\u001ctenders'],
			['get_entr.t_limit', '\t\ntenders'],
			['get_entr.k_limit', ' tenders '],
			['get_entr.v_limit', '\u0661\u0662'],
			['agent67x\\y.present', '1'],
			['agent67x\\y.enabled', 'on'],
			['agent67x\\y.v_model', '0x10'],
			['agent67x\\y.o_max_tokens', 'on'],
			['agent67x\\y.v_max_tokens', '.5'],
			['agent67x\\y.o_reasoning_effort', 'on'],
			['agent67x\\y.k_reasoning_effort', ''],
			['agent67x\\y.t_reasoning_effort', 'a & b'],
			['agent67x\\y.v_reasoning_effort', '.5'],
			['agent67x\\y.v_reasoning_effort', '1.0'],
			['agent67x\\y.o_type_instructions', 'on'],
			['agent67x\\y.k_type_instructions', ' tenders '],
			['agent67x\\y.t_type_instructions', '\u0391\u03a3'],
			['agent67x\\y.k_type_instructions', '<b>x</b>'],
			['agent67x\\y.t_type_instructions', '\u00e9t\u00e9'],
			['agent67x\\y.v_type_instructions', '\u20071\u2007'],
			['agent67x\\y.v_type_instructions', 'abc'],
			['agent67x\\y.o_extra', 'on'],
			['agent67x\\y.v_extra', '1e400'],
			['agent67x\\y.v_extra', '-0'],
			['working_.present', '1'],
			['working_.enabled', ''],
			['working_.o_extra', 'on'],
			['working_.v_extra', '0x10'],
			['second_o.present', '1'],
			['second_o.enabled', 'on'],
			['second_o.v_model', '1.5'],
			['second_o.v_model', '-0'],
			['second_o.o_max_tokens', 'on'],
			['second_o.v_max_tokens', '0.8'],
			['second_o.o_prompt', 'on'],
			['second_o.k_prompt', '\u001ctenders'],
			['second_o.t_prompt', '\r\n'],
			['second_o.k_prompt', '\u0000'],
			['second_o.t_prompt', '\r\n'],
			['second_o.k_prompt', ''],
			['second_o.t_prompt', 'x\\y<b>x</b>'],
			['read_doc.present', '1'],
			['read_doc.enabled', 'on'],
			['read_doc.o_x_3', 'on'],
			['read_doc.v_x_3', '.5'],
			['document.present', '1'],
			['document.v_head_chars', '1.0'],
			['document.o_pdf_text_threshold', 'on'],
			['document.v_pdf_text_threshold', '\u0661.\u0665'],
			['document.o_use_path', 'on'],
			['document.o_limit', 'on'],
			['meta.present', '1'],
			['meta.name', '  Reader  '],
			['meta.description', '\u0391\u03a3'],
			['view.step', 'agent'],
			['view.tab', ''],
			['view.step', "it's\n\u2028<b>x</b>tenders"],
			['view.tab', 'step']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: '\u0391\u03a3' },
			nodes: [
				null,
				null,
				null,
				null,
				null,
				null,
				null,
				null,
				{
					id: 'document',
					type: 'input.document',
					enabled: false,
					config: { pdf_text_threshold: '\u0661.\u0665', use_path: false }
				}
			]
		},
		same: true,
		view: { step: "it's\n\u2028<b>x</b>tenders", tab: 'step' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: 'a\nb' },
			nodes: [
				{ id: 'agent', type: 'generate.agent', enabled: true, config: { prompt: 'nan' } },
				{
					id: 'find_ent\u0422\u0435\u0441\u0442',
					type: 'tool.find_entries',
					enabled: false,
					config: { x_0: '+7' }
				},
				{ id: 'get_entr', type: 'tool.get_entry', enabled: true, config: {} },
				{ id: 'working_', type: 'tool.working_set', enabled: true, config: { limit: 0 } },
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { max_tokens: '1.5', x_4: true }
				},
				{
					id: 'decision',
					type: 'policy.decisions',
					enabled: false,
					config: { suggest: 9007199254740992.0 }
				},
				{
					id: 'budget',
					type: 'policy.budget',
					enabled: true,
					config: { max_turns: '-inf', max_cost: 'abc', extra: '-inf' }
				}
			]
		},
		r: 0,
		pairs: [
			['agent.present', '1'],
			['agent.o_model', 'on'],
			['agent.v_reasoning_effort', 'abc'],
			['agent.o_prompt', 'on'],
			['agent.v_prompt', 'nan'],
			['agent.v_type_instructions', 'nan'],
			['agent.k_x_5', '\u00e9t\u00e9'],
			['agent.t_x_5', 'well'],
			['agent.v_x_5', 'on'],
			['find_ent\u0422\u0435\u0441\u0442.present', '1'],
			['find_ent\u0422\u0435\u0441\u0442.o_x_0', 'on'],
			['find_ent\u0422\u0435\u0441\u0442.v_x_0', '+7'],
			['working_.o_x_1', 'on'],
			['working_.v_x_1', '0.8'],
			['working_.o_limit', 'on'],
			['working_.v_limit', '1e3'],
			['second_o.present', '1'],
			['second_o.v_model', '.5'],
			['second_o.o_max_tokens', 'on'],
			['second_o.v_max_tokens', '1.5'],
			['second_o.o_required', 'on'],
			['second_o.v_required', '0x10'],
			['second_o.v_required', ''],
			['second_o.o_x_4', 'on'],
			['second_o.v_x_4', '1_000'],
			['decision.present', '1'],
			['decision.o_suggest', 'on'],
			['decision.v_suggest', 'on'],
			['decision.v_suggest', '9007199254740993'],
			['decision.o_extra', 'on'],
			['budget.present', '1'],
			['budget.enabled', ''],
			['budget.o_max_turns', 'on'],
			['budget.v_max_turns', '-inf'],
			['budget.o_max_cost', 'on'],
			['budget.v_max_cost', 'abc'],
			['budget.o_attempts', 'on'],
			['budget.o_extra', 'on'],
			['budget.v_extra', '-inf'],
			['meta.present', '1'],
			['meta.description', ' a\r\nb ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: '', description: 'a\nb' },
			nodes: [null, null, null, null, null, null, null]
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
				{ id: 'savetenders', type: 'output.save', enabled: true, config: { extra: {} } },
				{ id: 'document\ud83d\ude00', type: 'input.document', enabled: true, config: {} },
				{ id: 'find_in_\u0000', type: 'tool.find_in_document', enabled: true, config: {} },
				{ id: 'read_doc', type: 'tool.read_document', enabled: false, config: {} },
				{
					id: 'find_ent sp ',
					type: 'tool.find_entries',
					enabled: true,
					config: { limit: 1, by_meaning: { '\u0000\t': '\u0000\u2028x\\y' }, extra: true }
				},
				{ id: 'decision', type: 'policy.decisions', enabled: true, config: { suggest: 3 } },
				{ id: 'second_o', type: 'tool.second_opinion', enabled: true, config: {} }
			]
		},
		r: 7,
		pairs: [
			['savetenders.present', '1'],
			['savetenders.enabled', 'on'],
			['savetenders.o_extra', 'on'],
			['savetenders.k_extra', 'tenders'],
			['savetenders.t_extra', ''],
			['document\ud83d\ude00.present', '1'],
			['document\ud83d\ude00.enabled', ''],
			['document\ud83d\ude00.v_head_chars', '0.8'],
			['document\ud83d\ude00.o_pdf_text_threshold', 'on'],
			['document\ud83d\ude00.v_pdf_text_threshold', ' '],
			['document\ud83d\ude00.v_use_file_name', '1e400'],
			['document\ud83d\ude00.v_use_path', '1.0'],
			['document\ud83d\ude00.v_x_7', '0x10'],
			['document\ud83d\ude00.v_extra', '\u0661.\u0665'],
			['find_in_\u0000.present', '1'],
			['find_in_\u0000.enabled', ''],
			['second_o.present', '1'],
			['second_o.enabled', ''],
			['second_o.k_model', ' tenders '],
			['second_o.t_model', '\r\n'],
			['second_o.k_model', ' tenders '],
			['second_o.t_model', ''],
			['second_o.k_model', "it's"],
			['second_o.t_model', 'say "hi"'],
			['second_o.v_prompt', '1_000'],
			['second_o.v_required', 'nan'],
			['meta.present', '1'],
			[
				'meta.name',
				' \ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00'
			],
			['view.step', ''],
			['view.tab', '']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: {
				name: '\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00\ud83d\ude00',
				description: ''
			},
			nodes: [null, null, null, null, null, null, null]
		},
		same: true,
		view: { step: '', tab: '' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: 'a\nb' },
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { pdf_text_threshold: '0,8', use_file_name: 1, use_path: 1, limit: 1 }
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: true,
					config: { max_tokens: -0.0, reasoning_effort: '.5' }
				},
				{ id: 'read_doc', type: 'tool.read_document', enabled: true, config: { x_6: false } },
				{ id: 'get_entra & b', type: 'tool.get_entry', enabled: true, config: { limit: 1 } },
				{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { model: '\u0661.\u0665', prompt: '4000', x_5: 4000 }
				},
				{ id: 'budget', type: 'policy.budget', enabled: true, config: { extra: '+7', limit: 0 } },
				{ id: 'save', type: 'output.save', enabled: true, config: {} },
				{ id: 'step', type: 'unknown.step', enabled: true, config: {} }
			]
		},
		r: 1,
		pairs: [
			['meta.name', '  Reader  '],
			['save.present', '1'],
			['read_doc.o_max_chars', 'on'],
			['read_doc.enabled', ''],
			['agent.v_prompt', '0,8'],
			['agent.o_reasoning_effort', 'on'],
			['read_doc.v_x_6', '-0'],
			['save.enabled', ''],
			['second_o.o_max_tokens', 'on'],
			['document.o_use_file_name', 'on'],
			['read_doc.o_x_6', 'on'],
			['document.o_limit', 'on'],
			['agent.v_prompt', '\t\u0000'],
			['second_o.v_model', '\u0661.\u0665'],
			['second_o.o_model', 'on'],
			['read_doc.v_x_1', '+7'],
			['agent.o_max_tokens', 'on'],
			['budget.v_limit', '-0'],
			['meta.present', '1'],
			['agent.v_reasoning_effort', 'word'],
			['document.o_use_path', 'on'],
			['document.v_limit', '.5'],
			['document.v_pdf_text_threshold', '0,8'],
			['second_o.enabled', 'on'],
			['second_o.present', '1'],
			['document.v_use_path', '\u2028tenders'],
			['agent.t_type_instructions', ''],
			['second_o.k_extra', ''],
			['second_o.o_x_5', 'on'],
			['second_o.v_extra', '1e3'],
			['second_o.t_extra', '\r\n'],
			['read_doc.v_x_1', ''],
			['budget.o_limit', 'on'],
			['agent.present', '1'],
			['document.v_use_file_name', '1_000'],
			['read_doc.o_x_1', 'on'],
			['meta.description', ' a\r\nb '],
			['agent.k_type_instructions', '\u2028<b>x</b>'],
			['agent.k_type_instructions', "a'b"],
			['document.o_pdf_text_threshold', 'on'],
			['budget.v_extra', '+7'],
			['budget.o_extra', 'on'],
			['budget.v_max_cost', '9007199254740993'],
			['budget.v_max_cost', ' 4000 '],
			['budget.present', '1'],
			['agent.v_reasoning_effort', '.5'],
			['document.v_head_chars', '-inf'],
			['save.v_limit', '-0'],
			['read_doc.v_max_chars', '\u20071\u2007'],
			['agent.v_max_tokens', '-0'],
			['second_o.v_prompt', '4000'],
			['view.tab', 'step'],
			['agent.v_type_instructions', '9007199254740993'],
			['document.v_head_chars', '\u00e9t\u00e9'],
			['budget.o_attempts', 'on'],
			['document.present', '1'],
			['agent.t_type_instructions', 'well'],
			['second_o.v_x_5', 'on'],
			['second_o.o_prompt', 'on'],
			['second_o.v_x_5', ' 4000 '],
			['view.step', ''],
			['second_o.v_required', ' 4000 ']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: 'Reader', description: 'a\nb' },
			nodes: [
				{
					id: 'document',
					type: 'input.document',
					enabled: true,
					config: { pdf_text_threshold: '0,8', use_file_name: true, use_path: true, limit: true }
				},
				null,
				null,
				null,
				null,
				null,
				null,
				null,
				null
			]
		},
		same: true,
		view: { step: '', tab: 'step' }
	},
	{
		draft: {
			schema_version: 1,
			template: 'reader',
			meta: { name: "sp a & bit's", description: 'say "hi"' },
			nodes: [
				{
					id: 'read_doc\n',
					type: 'tool.read_document',
					enabled: false,
					config: { max_chars: '-0', x_1: 0.8 }
				},
				{ id: 'savetenders', type: 'output.save', enabled: true, config: {} },
				{
					id: 'second_o',
					type: 'tool.second_opinion',
					enabled: true,
					config: { prompt: '\u0661.\u0665', x_5: 7 }
				},
				{ id: 'budget', type: 'policy.budget', enabled: false, config: { attempts: 1, limit: {} } },
				{
					id: 'get_entr\u0422\u0435\u0441\u0442',
					type: 'tool.get_entry',
					enabled: true,
					config: {}
				},
				{
					id: 'agent',
					type: 'generate.agent',
					enabled: false,
					config: { max_tokens: 'on', prompt: '1e3', type_instructions: 'on' }
				},
				{
					id: 'find_ent\u00e9t\u00e9',
					type: 'tool.find_entries',
					enabled: false,
					config: { by_meaning: 2.5 }
				},
				{ id: 'working_', type: 'tool.working_set', enabled: true, config: {} },
				{ id: 'step', type: 'unknown.step', enabled: true, config: {} }
			]
		},
		r: 1,
		pairs: [
			['second_o.present', '1'],
			['savetenders.enabled', ''],
			['agent.v_type_instructions', '4000'],
			['agent.v_reasoning_effort', 'on'],
			['read_doc\n.o_x_1', 'on'],
			['second_o.v_x_5', '+7'],
			['second_o.o_required', 'on'],
			['meta.present', '1'],
			['savetenders.v_limit', ''],
			['working_.present', '1'],
			['agent.o_type_instructions', 'on'],
			['second_o.v_extra', '4000'],
			['working_.enabled', 'on'],
			['get_entr\u0422\u0435\u0441\u0442.present', '1'],
			['agent.present', '1'],
			['agent.v_model', '\u0661.\u0665'],
			['read_doc\n.v_max_chars', '-0'],
			['view.step', 'a & b\ud83d\ude00\ud83d\ude00\u0391\u03a3x\\y\u00e9t\u00e9'],
			['get_entr\u0422\u0435\u0441\u0442.enabled', ''],
			['savetenders.present', '1'],
			['agent.o_prompt', 'on'],
			['agent.o_max_tokens', 'on'],
			['agent.v_type_instructions', 'on'],
			['agent.v_max_tokens', 'on'],
			['read_doc\n.v_x_1', ' '],
			['meta.description', 'say "hi"'],
			['read_doc\n.v_x_6', '+7'],
			['second_o.o_prompt', 'on'],
			['meta.name', " sp a & bit's"],
			['read_doc\n.o_max_chars', 'on'],
			['agent.v_prompt', '1e3'],
			['get_entr\u0422\u0435\u0441\u0442.v_limit', '-inf'],
			['second_o.t_extra', '\r\n'],
			['second_o.v_prompt', '\u0661.\u0665'],
			['second_o.v_model', '0,8'],
			['read_doc\n.present', '1'],
			['second_o.v_model', '4000'],
			['second_o.k_extra', 'tenders'],
			['view.tab', ''],
			['second_o.v_extra', '0.8'],
			['read_doc\n.v_x_1', '0.8'],
			['second_o.o_x_5', 'on'],
			['read_doc\n.v_x_6', 'on']
		],
		graph: {
			schema_version: 1,
			template: 'reader',
			meta: { name: "sp a & bit's", description: 'say "hi"' },
			nodes: [null, null, null, null, null, null, null, null, null]
		},
		same: true,
		view: { step: 'a & b\ud83d\ude00\ud83d\ude00\u0391\u03a3x\\y\u00e9t\u00e9', tab: '' }
	}
] as unknown as Sent[];
const PROBLEMS = [
	[
		404,
		{ detail: { code: 'stale_revision', message: 'old' } },
		'The draft was changed meanwhile, in another tab or by another admin: it is shown as it is now. Make your change again.',
		[]
	],
	[503, { detail: 'tenders' }, 'The pipeline refused it (503).', []],
	[422, { detail: 'a & b\u0391\u03a3\u0391\u03a3' }, 'The pipeline refused it (422).', []],
	[
		409,
		{ detail: { code: 'stale_revision', message: 'old' } },
		'The draft was changed meanwhile, in another tab or by another admin: it is shown as it is now. Make your change again.',
		[]
	],
	[
		500,
		{
			detail: {
				code: 'invalid',
				message: '9',
				issues: [
					{
						message: '\ud83d\ude00\u0422\u0435\u0441\u0442\t',
						severity: 'error',
						code: 'c',
						node_id: null,
						field: null
					}
				]
			}
		},
		'9',
		[
			{
				message: '\ud83d\ude00\u0422\u0435\u0441\u0442\t',
				severity: 'error',
				code: 'c',
				node_id: null,
				field: null
			}
		]
	],
	[
		400,
		{ detail: { code: 'stale_revision', message: 'old' } },
		'The draft was changed meanwhile, in another tab or by another admin: it is shown as it is now. Make your change again.',
		[]
	],
	[409, { detail: { code: '', message: 0 } }, '', []],
	[409, { detail: [{ loc: ['body', 'x'], msg: 'bad' }] }, 'The pipeline refused it (409).', []],
	[400, { detail: [{ loc: ['body', 'x'], msg: 'bad' }] }, 'The pipeline refused it (400).', []],
	[
		503,
		{ detail: { code: 'stale_revision', message: 'old' } },
		'The draft was changed meanwhile, in another tab or by another admin: it is shown as it is now. Make your change again.',
		[]
	],
	[
		404,
		{
			detail: {
				code: 'invalid',
				message: 'word\u0000a & b',
				issues: [{ message: '\n sp ', severity: 'error', code: 'c', node_id: null, field: null }]
			}
		},
		'word\u0000a & b',
		[{ message: '\n sp ', severity: 'error', code: 'c', node_id: null, field: null }]
	],
	[409, { other: 1 }, 'The pipeline refused it (409).', []]
] as unknown as [number, unknown, string, AgentIssue[]][];
const CANVASES = [
	[[], { at: {}, handles: {}, edges: [], kinds: [], width: 200, height: 60 }],
	[
		[['n0', 'policy', true]],
		{
			at: { n0: [0, 100] },
			handles: { n0: ['right'] },
			edges: [],
			kinds: [],
			width: 200,
			height: 160
		}
	],
	[
		[
			['n0', 'policy', true],
			['n1', 'input', false]
		],
		{
			at: { n1: [300, 0], n0: [0, 100] },
			handles: { n1: ['top', 'bottom'], n0: ['right'] },
			edges: [],
			kinds: [],
			width: 500,
			height: 160
		}
	],
	[
		[
			['n0', 'route', false],
			['n1', 'policy', true],
			['n2', 'input', false]
		],
		{
			at: { n2: [300, 0], n1: [0, 100], n0: [600, 100] },
			handles: { n2: ['top', 'bottom'], n1: ['right'], n0: ['left'] },
			edges: [],
			kinds: [],
			width: 800,
			height: 160
		}
	],
	[
		[
			['n0', 'generate', true],
			['n1', 'route', true],
			['n2', 'output', false],
			['n3', 'generate', true]
		],
		{
			at: { n0: [300, 0], n3: [300, 100], n2: [300, 200], n1: [0, 100] },
			handles: {
				n0: ['top', 'bottom', 'left'],
				n3: ['top', 'bottom'],
				n2: ['top', 'bottom'],
				n1: ['right']
			},
			edges: ['M 400 60 L 400 100', 'M 400 160 L 400 200', 'M 300 30 C 250 30, 250 130, 200 130'],
			kinds: ['flow', 'flow', 'uses'],
			width: 500,
			height: 260
		}
	],
	[
		[
			['n0', 'generate', false],
			['n1', 'tool', true],
			['n2', 'output', true],
			['n3', 'tool', true],
			['n4', 'input', true]
		],
		{
			at: { n4: [300, 0], n0: [300, 100], n2: [300, 200], n1: [0, 50], n3: [0, 150] },
			handles: {
				n4: ['top', 'bottom'],
				n0: ['top', 'bottom', 'left'],
				n2: ['top', 'bottom'],
				n1: ['right'],
				n3: ['right']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 300 130 C 250 130, 250 80, 200 80',
				'M 300 130 C 250 130, 250 180, 200 180'
			],
			kinds: ['flow', 'flow', 'uses', 'uses'],
			width: 500,
			height: 260
		}
	],
	[
		[
			['n0', 'route', true],
			['n1', 'output', true],
			['n2', 'route', false],
			['n3', 'route', true],
			['n4', 'tool', true],
			['n5', 'output', true]
		],
		{
			at: { n1: [300, 0], n5: [300, 100], n0: [0, 0], n3: [0, 100], n4: [0, 200], n2: [600, 100] },
			handles: {
				n1: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n0: ['right'],
				n3: ['right'],
				n4: ['right'],
				n2: ['left']
			},
			edges: ['M 400 60 L 400 100'],
			kinds: ['flow'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'generate', false],
			['n1', 'policy', true],
			['n2', 'tool', true],
			['n3', 'output', false],
			['n4', 'route', false],
			['n5', 'generate', false],
			['n6', 'policy', false]
		],
		{
			at: {
				n0: [300, 0],
				n5: [300, 100],
				n3: [300, 200],
				n1: [0, 50],
				n2: [0, 150],
				n4: [600, 50],
				n6: [600, 150]
			},
			handles: {
				n0: ['top', 'bottom', 'left', 'right'],
				n5: ['top', 'bottom'],
				n3: ['top', 'bottom'],
				n1: ['right'],
				n2: ['right'],
				n4: ['left'],
				n6: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 300 30 C 250 30, 250 80, 200 80',
				'M 300 30 C 250 30, 250 180, 200 180',
				'M 500 30 C 550 30, 550 80, 600 80',
				'M 500 30 C 550 30, 550 180, 600 180'
			],
			kinds: ['flow', 'flow', 'uses', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'input', false],
			['n1', 'policy', true],
			['n2', 'generate', true],
			['n3', 'route', true],
			['n4', 'route', false],
			['n5', 'output', true],
			['n6', 'input', true],
			['n7', 'generate', false]
		],
		{
			at: {
				n0: [300, 0],
				n6: [300, 100],
				n2: [300, 200],
				n7: [300, 200],
				n5: [300, 200],
				n1: [0, 50],
				n3: [0, 150],
				n4: [600, 100]
			},
			handles: {
				n0: ['top', 'bottom'],
				n6: ['top', 'bottom'],
				n2: ['top', 'bottom', 'left', 'right'],
				n7: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n1: ['right'],
				n3: ['right'],
				n4: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 300 230 C 250 230, 250 80, 200 80',
				'M 300 230 C 250 230, 250 180, 200 180',
				'M 500 230 C 550 230, 550 130, 600 130'
			],
			kinds: ['flow', 'flow', 'flow', 'flow', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'generate', false],
			['n1', 'generate', false],
			['n2', 'output', true],
			['n3', 'generate', true],
			['n4', 'input', false],
			['n5', 'generate', true],
			['n6', 'generate', false],
			['n7', 'input', true],
			['n8', 'generate', true]
		],
		{
			at: {
				n4: [300, 0],
				n7: [300, 100],
				n0: [300, 200],
				n1: [300, 200],
				n3: [300, 200],
				n5: [300, 200],
				n6: [300, 200],
				n8: [300, 200],
				n2: [300, 200]
			},
			handles: {
				n4: ['top', 'bottom'],
				n7: ['top', 'bottom'],
				n0: ['top', 'bottom'],
				n1: ['top', 'bottom'],
				n3: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n6: ['top', 'bottom'],
				n8: ['top', 'bottom'],
				n2: ['top', 'bottom']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200'
			],
			kinds: ['flow', 'flow', 'flow', 'flow', 'flow', 'flow', 'flow', 'flow'],
			width: 500,
			height: 260
		}
	],
	[
		[
			['n0', 'input', true],
			['n1', 'generate', true],
			['n2', 'input', true],
			['n3', 'input', false],
			['n4', 'input', true],
			['n5', 'input', false],
			['n6', 'generate', true],
			['n7', 'generate', true],
			['n8', 'output', false],
			['n9', 'generate', false]
		],
		{
			at: {
				n0: [300, 0],
				n2: [300, 100],
				n3: [300, 200],
				n4: [300, 200],
				n5: [300, 200],
				n1: [300, 200],
				n6: [300, 200],
				n7: [300, 200],
				n9: [300, 200],
				n8: [300, 200]
			},
			handles: {
				n0: ['top', 'bottom'],
				n2: ['top', 'bottom'],
				n3: ['top', 'bottom'],
				n4: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n1: ['top', 'bottom'],
				n6: ['top', 'bottom'],
				n7: ['top', 'bottom'],
				n9: ['top', 'bottom'],
				n8: ['top', 'bottom']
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
				'M 400 260 L 400 200'
			],
			kinds: ['flow', 'flow', 'flow', 'flow', 'flow', 'flow', 'flow', 'flow', 'flow'],
			width: 500,
			height: 260
		}
	],
	[
		[
			['n0', 'generate', false],
			['n1', 'route', false],
			['n2', 'tool', false],
			['n3', 'policy', false],
			['n4', 'output', true],
			['n5', 'input', false],
			['n6', 'route', false],
			['n7', 'generate', true],
			['n8', 'route', true],
			['n9', 'route', false],
			['n10', 'input', true]
		],
		{
			at: {
				n5: [300, 0],
				n10: [300, 200],
				n0: [300, 400],
				n7: [300, 400],
				n4: [300, 400],
				n8: [0, 200],
				n1: [600, 0],
				n2: [600, 100],
				n3: [600, 200],
				n6: [600, 300],
				n9: [600, 400]
			},
			handles: {
				n5: ['top', 'bottom'],
				n10: ['top', 'bottom'],
				n0: ['top', 'bottom', 'left', 'right'],
				n7: ['top', 'bottom'],
				n4: ['top', 'bottom'],
				n8: ['right'],
				n1: ['left'],
				n2: ['left'],
				n3: ['left'],
				n6: ['left'],
				n9: ['left']
			},
			edges: [
				'M 400 60 L 400 200',
				'M 400 260 L 400 400',
				'M 400 460 L 400 400',
				'M 400 460 L 400 400',
				'M 300 430 C 250 430, 250 230, 200 230',
				'M 500 430 C 550 430, 550 30, 600 30',
				'M 500 430 C 550 430, 550 130, 600 130',
				'M 500 430 C 550 430, 550 230, 600 230',
				'M 500 430 C 550 430, 550 330, 600 330',
				'M 500 430 C 550 430, 550 430, 600 430'
			],
			kinds: ['flow', 'flow', 'flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses', 'uses'],
			width: 800,
			height: 460
		}
	],
	[
		[
			['n0', 'route', false],
			['n1', 'generate', true],
			['n2', 'output', false],
			['n3', 'generate', false],
			['n4', 'output', true],
			['n5', 'generate', true],
			['n6', 'input', false],
			['n7', 'generate', true],
			['n8', 'input', false],
			['n9', 'generate', true],
			['n10', 'generate', false],
			['n11', 'route', true]
		],
		{
			at: {
				n6: [300, 0],
				n8: [300, 100],
				n1: [300, 200],
				n3: [300, 200],
				n5: [300, 200],
				n7: [300, 200],
				n9: [300, 200],
				n10: [300, 200],
				n2: [300, 200],
				n4: [300, 200],
				n11: [0, 100],
				n0: [600, 100]
			},
			handles: {
				n6: ['top', 'bottom'],
				n8: ['top', 'bottom'],
				n1: ['top', 'bottom', 'left', 'right'],
				n3: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n7: ['top', 'bottom'],
				n9: ['top', 'bottom'],
				n10: ['top', 'bottom'],
				n2: ['top', 'bottom'],
				n4: ['top', 'bottom'],
				n11: ['right'],
				n0: ['left']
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
				'M 400 260 L 400 200',
				'M 300 230 C 250 230, 250 130, 200 130',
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
				'flow',
				'uses',
				'uses'
			],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'generate', false],
			['n1', 'policy', true],
			['n2', 'output', false],
			['n3', 'generate', false],
			['n4', 'output', false],
			['n5', 'input', true],
			['n6', 'route', false],
			['n7', 'route', false],
			['n8', 'input', true],
			['n9', 'generate', false],
			['n10', 'route', true],
			['n11', 'input', false]
		],
		{
			at: {
				n5: [300, 0],
				n8: [300, 100],
				n11: [300, 200],
				n0: [300, 200],
				n3: [300, 200],
				n9: [300, 200],
				n2: [300, 200],
				n4: [300, 200],
				n1: [0, 50],
				n10: [0, 150],
				n6: [600, 50],
				n7: [600, 150]
			},
			handles: {
				n5: ['top', 'bottom'],
				n8: ['top', 'bottom'],
				n11: ['top', 'bottom'],
				n0: ['top', 'bottom', 'left', 'right'],
				n3: ['top', 'bottom'],
				n9: ['top', 'bottom'],
				n2: ['top', 'bottom'],
				n4: ['top', 'bottom'],
				n1: ['right'],
				n10: ['right'],
				n6: ['left'],
				n7: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 300 230 C 250 230, 250 80, 200 80',
				'M 300 230 C 250 230, 250 180, 200 180',
				'M 500 230 C 550 230, 550 80, 600 80',
				'M 500 230 C 550 230, 550 180, 600 180'
			],
			kinds: [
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
				'uses'
			],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'route', true],
			['n1', 'route', false],
			['n2', 'generate', false],
			['n3', 'route', true],
			['n4', 'generate', true],
			['n5', 'input', false],
			['n6', 'generate', true],
			['n7', 'route', true],
			['n8', 'input', true],
			['n9', 'output', true],
			['n10', 'input', false]
		],
		{
			at: {
				n5: [300, 0],
				n8: [300, 100],
				n10: [300, 200],
				n2: [300, 200],
				n4: [300, 200],
				n6: [300, 200],
				n9: [300, 200],
				n0: [0, 0],
				n3: [0, 100],
				n7: [0, 200],
				n1: [600, 100]
			},
			handles: {
				n5: ['top', 'bottom'],
				n8: ['top', 'bottom'],
				n10: ['top', 'bottom'],
				n2: ['top', 'bottom', 'left', 'right'],
				n4: ['top', 'bottom'],
				n6: ['top', 'bottom'],
				n9: ['top', 'bottom'],
				n0: ['right'],
				n3: ['right'],
				n7: ['right'],
				n1: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 300 230 C 250 230, 250 30, 200 30',
				'M 300 230 C 250 230, 250 130, 200 130',
				'M 300 230 C 250 230, 250 230, 200 230',
				'M 500 230 C 550 230, 550 130, 600 130'
			],
			kinds: ['flow', 'flow', 'flow', 'flow', 'flow', 'flow', 'uses', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'policy', true],
			['n1', 'output', false],
			['n2', 'tool', false],
			['n3', 'generate', false],
			['n4', 'input', true],
			['n5', 'tool', false],
			['n6', 'generate', true],
			['n7', 'output', true],
			['n8', 'tool', true],
			['n9', 'tool', false]
		],
		{
			at: {
				n4: [300, 0],
				n3: [300, 100],
				n6: [300, 200],
				n1: [300, 200],
				n7: [300, 200],
				n0: [0, 50],
				n8: [0, 150],
				n2: [600, 0],
				n5: [600, 100],
				n9: [600, 200]
			},
			handles: {
				n4: ['top', 'bottom'],
				n3: ['top', 'bottom', 'left', 'right'],
				n6: ['top', 'bottom'],
				n1: ['top', 'bottom'],
				n7: ['top', 'bottom'],
				n0: ['right'],
				n8: ['right'],
				n2: ['left'],
				n5: ['left'],
				n9: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 300 130 C 250 130, 250 80, 200 80',
				'M 300 130 C 250 130, 250 180, 200 180',
				'M 500 130 C 550 130, 550 30, 600 30',
				'M 500 130 C 550 130, 550 130, 600 130',
				'M 500 130 C 550 130, 550 230, 600 230'
			],
			kinds: ['flow', 'flow', 'flow', 'flow', 'uses', 'uses', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'generate', false],
			['n1', 'route', false],
			['n2', 'generate', false],
			['n3', 'route', false],
			['n4', 'route', false]
		],
		{
			at: { n0: [300, 0], n2: [300, 100], n1: [600, 0], n3: [600, 100], n4: [600, 200] },
			handles: {
				n0: ['top', 'bottom', 'right'],
				n2: ['top', 'bottom'],
				n1: ['left'],
				n3: ['left'],
				n4: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 500 30 C 550 30, 550 30, 600 30',
				'M 500 30 C 550 30, 550 130, 600 130',
				'M 500 30 C 550 30, 550 230, 600 230'
			],
			kinds: ['flow', 'uses', 'uses', 'uses'],
			width: 800,
			height: 260
		}
	],
	[
		[
			['n0', 'policy', false],
			['n1', 'generate', false],
			['n2', 'route', true]
		],
		{
			at: { n1: [300, 0], n2: [0, 100], n0: [600, 100] },
			handles: { n1: ['top', 'bottom', 'left', 'right'], n2: ['right'], n0: ['left'] },
			edges: ['M 300 30 C 250 30, 250 130, 200 130', 'M 500 30 C 550 30, 550 130, 600 130'],
			kinds: ['uses', 'uses'],
			width: 800,
			height: 160
		}
	],
	[
		[
			['n0', 'output', true],
			['n1', 'generate', false],
			['n2', 'generate', true],
			['n3', 'route', false],
			['n4', 'tool', true],
			['n5', 'policy', true],
			['n6', 'route', false],
			['n7', 'tool', true],
			['n8', 'tool', false],
			['n9', 'route', true],
			['n10', 'output', true],
			['n11', 'route', false]
		],
		{
			at: {
				n1: [300, 0],
				n2: [300, 150],
				n0: [300, 300],
				n10: [300, 300],
				n4: [0, 0],
				n5: [0, 100],
				n7: [0, 200],
				n9: [0, 300],
				n3: [600, 0],
				n6: [600, 100],
				n8: [600, 200],
				n11: [600, 300]
			},
			handles: {
				n1: ['top', 'bottom', 'left', 'right'],
				n2: ['top', 'bottom'],
				n0: ['top', 'bottom'],
				n10: ['top', 'bottom'],
				n4: ['right'],
				n5: ['right'],
				n7: ['right'],
				n9: ['right'],
				n3: ['left'],
				n6: ['left'],
				n8: ['left'],
				n11: ['left']
			},
			edges: [
				'M 400 60 L 400 150',
				'M 400 210 L 400 300',
				'M 400 360 L 400 300',
				'M 300 30 C 250 30, 250 30, 200 30',
				'M 300 30 C 250 30, 250 130, 200 130',
				'M 300 30 C 250 30, 250 230, 200 230',
				'M 300 30 C 250 30, 250 330, 200 330',
				'M 500 30 C 550 30, 550 30, 600 30',
				'M 500 30 C 550 30, 550 130, 600 130',
				'M 500 30 C 550 30, 550 230, 600 230',
				'M 500 30 C 550 30, 550 330, 600 330'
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
				'uses'
			],
			width: 800,
			height: 360
		}
	],
	[
		[
			['n0', 'generate', true],
			['n1', 'generate', false]
		],
		{
			at: { n0: [300, 0], n1: [300, 100] },
			handles: { n0: ['top', 'bottom'], n1: ['top', 'bottom'] },
			edges: ['M 400 60 L 400 100'],
			kinds: ['flow'],
			width: 500,
			height: 160
		}
	],
	[
		[
			['n0', 'generate', false],
			['n1', 'generate', false],
			['n2', 'tool', true],
			['n3', 'tool', true],
			['n4', 'generate', true],
			['n5', 'output', false],
			['n6', 'policy', true],
			['n7', 'input', false],
			['n8', 'policy', true],
			['n9', 'generate', false],
			['n10', 'tool', false],
			['n11', 'tool', false]
		],
		{
			at: {
				n7: [300, 0],
				n0: [300, 150],
				n1: [300, 300],
				n4: [300, 300],
				n9: [300, 300],
				n5: [300, 300],
				n2: [0, 0],
				n3: [0, 100],
				n6: [0, 200],
				n8: [0, 300],
				n10: [600, 100],
				n11: [600, 200]
			},
			handles: {
				n7: ['top', 'bottom'],
				n0: ['top', 'bottom', 'left', 'right'],
				n1: ['top', 'bottom'],
				n4: ['top', 'bottom'],
				n9: ['top', 'bottom'],
				n5: ['top', 'bottom'],
				n2: ['right'],
				n3: ['right'],
				n6: ['right'],
				n8: ['right'],
				n10: ['left'],
				n11: ['left']
			},
			edges: [
				'M 400 60 L 400 150',
				'M 400 210 L 400 300',
				'M 400 360 L 400 300',
				'M 400 360 L 400 300',
				'M 400 360 L 400 300',
				'M 300 180 C 250 180, 250 30, 200 30',
				'M 300 180 C 250 180, 250 130, 200 130',
				'M 300 180 C 250 180, 250 230, 200 230',
				'M 300 180 C 250 180, 250 330, 200 330',
				'M 500 180 C 550 180, 550 130, 600 130',
				'M 500 180 C 550 180, 550 230, 600 230'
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
				'uses'
			],
			width: 800,
			height: 360
		}
	],
	[
		[
			['n0', 'policy', true],
			['n1', 'generate', false],
			['n2', 'input', false]
		],
		{
			at: { n2: [300, 0], n1: [300, 100], n0: [0, 100] },
			handles: { n2: ['top', 'bottom'], n1: ['top', 'bottom', 'left'], n0: ['right'] },
			edges: ['M 400 60 L 400 100', 'M 300 130 C 250 130, 250 130, 200 130'],
			kinds: ['flow', 'uses'],
			width: 500,
			height: 160
		}
	],
	[
		[
			['n0', 'route', false],
			['n1', 'policy', false],
			['n2', 'tool', true],
			['n3', 'input', false],
			['n4', 'generate', false],
			['n5', 'tool', true],
			['n6', 'tool', true],
			['n7', 'tool', false],
			['n8', 'generate', true],
			['n9', 'generate', false],
			['n10', 'output', false],
			['n11', 'input', false]
		],
		{
			at: {
				n3: [300, 0],
				n11: [300, 100],
				n4: [300, 200],
				n8: [300, 200],
				n9: [300, 200],
				n10: [300, 200],
				n2: [0, 0],
				n5: [0, 100],
				n6: [0, 200],
				n0: [600, 0],
				n1: [600, 100],
				n7: [600, 200]
			},
			handles: {
				n3: ['top', 'bottom'],
				n11: ['top', 'bottom'],
				n4: ['top', 'bottom', 'left', 'right'],
				n8: ['top', 'bottom'],
				n9: ['top', 'bottom'],
				n10: ['top', 'bottom'],
				n2: ['right'],
				n5: ['right'],
				n6: ['right'],
				n0: ['left'],
				n1: ['left'],
				n7: ['left']
			},
			edges: [
				'M 400 60 L 400 100',
				'M 400 160 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 400 260 L 400 200',
				'M 300 230 C 250 230, 250 30, 200 30',
				'M 300 230 C 250 230, 250 130, 200 130',
				'M 300 230 C 250 230, 250 230, 200 230',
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
				'uses',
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
	[[], { at: {}, handles: {}, edges: [], kinds: [], width: 200, height: 60 }],
	[
		[['n0', 'route', false]],
		{
			at: { n0: [600, 100] },
			handles: { n0: ['left'] },
			edges: [],
			kinds: [],
			width: 800,
			height: 160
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
});

describe('a refusal, as _problem read it', () => {
	it('says what the pipeline said, and the issues it named', () => {
		for (const [status, body, text, issues] of PROBLEMS)
			expect(editor.problemOf(status, body)).toEqual([text, issues]);
	});
});
