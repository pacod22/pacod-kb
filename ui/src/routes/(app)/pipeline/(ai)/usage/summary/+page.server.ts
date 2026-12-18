// Usage and costs (web/routers/pipeline.py usage_summary_panel), for the filters in the address.
import { usagePage } from '#lib/server/ai.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => usagePage(locals, url);
