// Adding an organisation to the knowledge base: one pacod-id has (another product uses it), or a
// new one. For pacod-id's administrators; kb-api refuses anyone else.
import { fail } from '@sveltejs/kit';
import type { AvailableOrganisation, Space } from '#lib/api/levels.ts';
import { kbOf } from '#lib/server/clients.ts';
import { attempt, back, got, textOf } from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const { organisations } = await got<{ organisations: AvailableOrganisation[] }>(
		kbOf(locals).GET('/v1/organisations')
	);
	return { available: organisations };
};

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const form = await request.formData();
		const organisation = textOf(form, 'organisation');
		const name = textOf(form, 'name');
		const slug = textOf(form, 'slug');
		const answer = await attempt<Space>(
			kbOf(locals).POST('/v1/organisations', {
				body: organisation ? { id: organisation } : { name, slug }
			}),
			{ everything: true }
		);
		if (!answer.ok) return fail(answer.status, { ...answer.refused, name, slug });
		back(`/${answer.data.id}/members`, 'organisation');
	}
};
