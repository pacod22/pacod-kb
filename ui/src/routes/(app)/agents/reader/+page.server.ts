// The reading agent's editor (web/routers/agents.py reader_page), its Save (save), "Inherit
// everything" (readopt), Deploy to dev (deploy_dev), Publish (publish), and the Versions tab's
// Roll back (rollback) and Load into draft (load_version); the Test tab's Run (start_test), a test
// reading, which is billed.
import {
	adoptDraft,
	deployDraft,
	editorPage,
	loadVersion,
	publishDraft,
	rollBack,
	saveDraft
} from '#lib/server/agents.ts';
import { startTest } from '#lib/server/agent-test.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => editorPage(locals, url);

export const actions: Actions = {
	save: async ({ locals, request }) => saveDraft(locals, await request.formData()),
	adopt: async ({ locals, request }) => adoptDraft(locals, await request.formData()),
	deploy: async ({ locals, request }) => deployDraft(locals, await request.formData()),
	publish: async ({ locals, request }) => publishDraft(locals, await request.formData()),
	rollback: async ({ locals, request }) => rollBack(locals, await request.formData()),
	load: async ({ locals, request }) => loadVersion(locals, await request.formData()),
	test: async ({ locals, request }) => startTest(locals, await request.formData())
};
