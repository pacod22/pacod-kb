// A test reading's result's own address (web/routers/agents.py test_result, htmx's fragment): the
// editor with the Test tab open on that document, for an admin. The tab's script asks the same
// address for JSON while the reading is under way (`+server.ts`).
import { redirect } from '@sveltejs/kit';
import { testAddress } from '#lib/agents/testing.ts';
import { needRole } from '#lib/server/clients.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	needRole(locals, 'admin');
	redirect(303, testAddress(url));
};
