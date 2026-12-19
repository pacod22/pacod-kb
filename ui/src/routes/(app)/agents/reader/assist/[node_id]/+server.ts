// The AI assistant's texts for a step of the draft as the editor's form has it, unsaved
// (web/routers/agents.py assist): the suggestion as JSON, which the page draws for Apply. It calls
// a model, which is billed.
import { json } from '@sveltejs/kit';
import { assistStep } from '#lib/server/agents.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, params, request }) =>
	json(await assistStep(locals, params.node_id, await request.formData()));
