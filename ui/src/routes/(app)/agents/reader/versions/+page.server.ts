// The Versions tab's own address (web/routers/agents.py versions_pane, htmx's fragment): the
// editor with the tab open, for an admin (refused in place for anyone else).
import { redirect } from '@sveltejs/kit';
import { at } from '#lib/paths.ts';
import { needRole } from '#lib/server/clients.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	needRole(locals, 'admin');
	redirect(303, at('/agents/reader?tab=versions'));
};
