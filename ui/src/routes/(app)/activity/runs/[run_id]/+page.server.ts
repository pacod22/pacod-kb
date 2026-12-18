import { runPage } from '#lib/server/activity.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => runPage(locals, params.run_id);
