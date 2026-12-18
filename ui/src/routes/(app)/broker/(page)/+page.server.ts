// The Broker page's search (web/routers/broker.py broker_search, its results in the page) and
// the connection's forms (save_config, reset_config, test_connection).
import { brokerSearch, resetConfig, saveConfig, testConnection } from '#lib/server/broker.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => brokerSearch(locals, url);

export const actions: Actions = {
	config: async ({ locals, request }) => saveConfig(locals, await request.formData()),
	reset: ({ locals }) => resetConfig(locals),
	test: ({ locals }) => testConnection(locals)
};
