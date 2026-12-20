// Ingest: where documents are added, always to a space, through kb-api. Its forms post to
// spaces/<id>/files and /pages, which a person with spaces alone may use; the shared project's own
// forms of old (`?/ingest`, `?/urls`) are gone (pacod-main proposals/pacod-kb.md, phase 4).
import { ingestPage, queryOf } from '#lib/server/ingest.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) =>
	ingestPage(locals, url, queryOf(url, 'where'), queryOf(url, 'replaces'));
