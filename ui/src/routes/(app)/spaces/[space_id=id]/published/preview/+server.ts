// What agents would get of what the publication form asks for, as the form changes (`preview`;
// htmx's fragment there, JSON here): null when it is no choice that can be published. Nothing is
// published.
import { json } from '@sveltejs/kit';
import { ruleOf } from '#lib/levels/publishing.ts';
import { kbOf } from '#lib/server/clients.ts';
import { findPlace } from '#lib/server/levels.ts';
import { previewOf, publishing } from '#lib/server/publishing.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, params, request }) => {
	const kb = kbOf(locals);
	const place = publishing(await findPlace(kb, params.space_id), { change: true });
	return json({ seen: await previewOf(kb, place, ruleOf(await request.formData())) });
};
