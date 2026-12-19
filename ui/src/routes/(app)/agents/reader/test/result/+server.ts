// A document's test reading again, as JSON, while it is under way (web/routers/agents.py
// test_result): the Test tab asks every 4 s.
import { json } from '@sveltejs/kit';
import { lookAgain } from '#lib/server/agent-test.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => json(await lookAgain(locals, url));
