// One AI call (web/routers/pipeline.py ai_interaction_detail): a page of its own, which the calls'
// list also opens in a dialog. An address that names no call is the shell's 404.
import { callPage } from '#lib/server/ai.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => callPage(locals, params.interaction_id);
