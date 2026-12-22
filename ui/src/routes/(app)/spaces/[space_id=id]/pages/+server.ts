// A space's web pages' address of old: Ingest's form posted here. It is Ingest's own now, with
// the space chosen: no form is drawn at a space's address.
import { redirect } from '@sveltejs/kit';
import { at } from '#lib/paths.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ params }) => {
	redirect(303, at(`/pipeline/ingest?${new URLSearchParams({ where: params.space_id })}`));
};
