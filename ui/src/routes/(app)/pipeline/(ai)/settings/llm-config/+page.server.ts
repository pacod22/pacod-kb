// The Models panel's own address (web/routers/pipeline.py llm_config_panel), which htmx asked
// again after the gateway changed: an admin who opens it goes to the page that shows the panel.
import { modelsPanel } from '#lib/server/ai.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => modelsPanel(locals);
