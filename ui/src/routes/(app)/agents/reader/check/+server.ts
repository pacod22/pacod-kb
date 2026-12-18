// What would be wrong with the draft as the editor's form has it, unsaved (web/routers/agents.py
// check): the issues as JSON, which the page puts in their places.
import { json } from '@sveltejs/kit';
import { checkDraft } from '#lib/server/agents.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, request }) =>
	json(await checkDraft(locals, await request.formData()));
