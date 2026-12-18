import { stepTexts } from '#lib/server/activity.ts';
import type { RequestHandler } from './$types';

/** A step's whole texts, as JSON: the run's page asks when the step is first opened. */
export const GET: RequestHandler = ({ locals, params }) =>
	stepTexts(locals, params.run_id, params.step_id);
