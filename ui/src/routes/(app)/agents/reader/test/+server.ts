// What the Test tab shows (web/routers/agents.py test_pane), as JSON for the tab's script: asked
// when the tab is first shown without it, and as a space or a document is chosen.
import { json } from '@sveltejs/kit';
import { testPane } from '#lib/server/agent-test.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => json(await testPane(locals, url));
