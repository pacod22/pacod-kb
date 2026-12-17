// Whether the AI agents that work for the person read their private space (`own_agents`,
// `switch`; kb_api/own_agents.py).
import type { OwnAgents } from '#lib/api/levels.ts';
import { lastText } from '#lib/levels/publishing.ts';
import { kbOf } from '#lib/server/clients.ts';
import { back, findPlace, got } from '#lib/server/levels.ts';
import { ownSpace } from '#lib/server/publishing.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, parent }) => {
	const place = ownSpace((await parent()).place);
	const seen = await got<OwnAgents>(
		kbOf(locals).GET('/v1/spaces/{space_id}/agents', { params: { path: { space_id: place.id } } })
	);
	return { seen };
};

export const actions: Actions = {
	switch: async ({ locals, params, request }) => {
		const kb = kbOf(locals);
		const place = ownSpace(await findPlace(kb, params.space_id));
		const on = lastText(await request.formData(), 'on') === 'yes';
		await got(
			kb.PUT('/v1/spaces/{space_id}/agents', {
				params: { path: { space_id: place.id } },
				body: { on }
			})
		);
		back(`/${place.id}/agents`, on ? 'agents-on' : 'agents-off');
	}
};
