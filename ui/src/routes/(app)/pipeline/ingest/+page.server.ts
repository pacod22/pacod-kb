import { ingestMany, ingestOne, ingestPage, queryOf } from '#lib/server/ingest.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) =>
	ingestPage(locals, url, queryOf(url, 'where'), queryOf(url, 'supersedes'));

// The shared project's forms: an editor's, as the gate holds any POST in the pipeline's area. A
// space's forms post to spaces/<id>/files and /pages, which a person with spaces alone may use.
export const actions = {
	ingest: async ({ locals, request }) => ingestOne(locals, await request.formData()),
	urls: async ({ locals, request }) => ingestMany(locals, await request.formData())
} satisfies Actions;
