import { ofCall } from '#lib/server/activity.ts';
import type { PageServerLoad } from './$types';

/** The run a model's call was made in (AI Management's calls link here): a page whose load always
 * goes on (a 303), so an address that names no call is the shell's 404, not Kit's bare page. */
export const load: PageServerLoad = ({ locals, params }) => ofCall(locals, params.interaction_id);
