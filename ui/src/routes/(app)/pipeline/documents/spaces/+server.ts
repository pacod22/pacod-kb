// The spaces' rows of Documents alone (web/routers/ingest.py space_documents), as JSON: the page
// looks at them every 3 s while any is being read or erased, so what is ticked or typed above them
// stays, and the pipeline is not asked meanwhile. When kb-api refuses, the rows shown stay.
import { error, json } from '@sveltejs/kit';
import { spaceRows, spacesShown, statusOf } from '#lib/server/documents.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
	const { rows, trouble } = await spaceRows(locals, statusOf(url));
	if (trouble) error(503, trouble);
	return json(spacesShown(rows));
};
