// A space's files' address of old: Ingest's form posted here. It is Ingest's own now, with the
// space chosen (and the file a new version is of): no form is drawn at a space's address.
import { redirect } from '@sveltejs/kit';
import { at } from '#lib/paths.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params, url }) => {
	const query = new URLSearchParams({ where: params.space_id });
	const replaces = url.searchParams.getAll('replaces').at(-1);
	if (replaces) query.set('replaces', replaces);
	redirect(303, at(`/pipeline/ingest?${query}`));
};
