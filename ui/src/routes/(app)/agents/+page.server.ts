// The Agent editor's own address (web/routers/agents.py home): the reading agent's page, for an
// admin (refused in place for anyone else).
import { redirect } from '@sveltejs/kit';
import { at } from '#lib/paths.ts';
import { needRole } from '#lib/server/clients.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	needRole(locals, 'admin');
	redirect(303, at('/agents/reader'));
};
