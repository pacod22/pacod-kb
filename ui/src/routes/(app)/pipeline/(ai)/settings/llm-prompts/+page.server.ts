// The prompts (ai_management.html's last tab; web/routers/pipeline.py update_llm_prompt, which
// took the prompt from its address: here the form names it).
import { promptsPage, savePrompt } from '#lib/server/ai.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => promptsPage(locals);

export const actions: Actions = {
	prompt: async ({ locals, request }) => savePrompt(locals, await request.formData())
};
