// The AI calls (web/routers/pipeline.py ai_interactions_panel), for the filters and the page in
// the address.
import { callsPage } from '#lib/server/ai.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => callsPage(locals, url);
