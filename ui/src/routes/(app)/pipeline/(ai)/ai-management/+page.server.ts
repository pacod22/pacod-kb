// The AI gateway and the models (web/routers/pipeline.py ai_management, ping_gateway,
// save_gateway_config, reset_gateway_config, update_llm_config): the page and its four forms.
import { gatewayPage, ping, resetGateway, saveGateway, saveModels } from '#lib/server/ai.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => gatewayPage(locals);

export const actions: Actions = {
	ping: async ({ locals, request }) => ping(locals, await request.formData()),
	gateway: async ({ locals, request }) => saveGateway(locals, await request.formData()),
	reset: ({ locals }) => resetGateway(locals),
	models: async ({ locals, request }) => saveModels(locals, await request.formData())
};
