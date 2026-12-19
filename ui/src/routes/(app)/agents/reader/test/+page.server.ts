// The Test tab's own address (web/routers/agents.py test_pane, htmx's fragment): the editor with
// the tab open and the space and document asked for, for an admin (refused in place for anyone
// else). The tab's script asks the same address for JSON (`+server.ts`: Kit answers a request
// that does not prefer HTML there).
import { redirect } from '@sveltejs/kit';
import { testAddress } from '#lib/agents/testing.ts';
import { needRole } from '#lib/server/clients.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	needRole(locals, 'admin');
	redirect(303, testAddress(url));
};
