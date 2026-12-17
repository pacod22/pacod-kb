// One proposal, as who decides on it sees it (web/routers/sharing.py proposal, approve, decline):
// `?type=` the type it is to have there, `?into=` the entry there it goes into. And withdrawing
// one, by who made it, from the entry's or document's page or from Review (`withdraw`): actions
// run no load, so the proposal's page being no page of theirs does not stand in the way.
import { error, fail } from '@sveltejs/kit';
import type { Approved } from '#lib/api/levels.ts';
import { lastText } from '#lib/levels/publishing.ts';
import { approvalOf, withdrawnTo } from '#lib/levels/sharing.ts';
import { kbOf } from '#lib/server/clients.ts';
import { NOT_FOUND, attempt, back, got } from '#lib/server/levels.ts';
import { decided, viewOf } from '#lib/server/sharing.ts';
import type { Actions, PageServerLoad } from './$types';

/** A query's value as FastAPI read it for the Python UI: the last one given. */
function lastParam(url: URL, name: string): string {
	return url.searchParams.getAll(name).at(-1) ?? '';
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const shown = await viewOf(
		kbOf(locals),
		params.proposal_id,
		lastParam(url, 'type'),
		lastParam(url, 'into')
	);
	if (!shown.ok) error(shown.status || 502, shown.refused.error);
	return { view: shown.view };
};

export const actions: Actions = {
	/** A conflict or a wrong value comes back to the page, with the proposal as it is now, for the
	 * type and the entry the form chose; it being decided meanwhile, to Review. */
	approve: async ({ locals, params, request }) => {
		const kb = kbOf(locals);
		const body = approvalOf(await request.formData());
		const made = await attempt<Approved>(
			kb.POST('/v1/proposals/{proposal_id}/approve', {
				params: { path: { proposal_id: params.proposal_id } },
				body
			}),
			{ everything: true }
		);
		if (made.ok)
			back(`/${made.data.kind === 'entry' ? 'entries' : 'documents'}/${made.data.id}`, 'approved');
		if (made.status !== 409 && made.status !== 422) decided(made);
		const again = await viewOf(kb, params.proposal_id, body.type, body.into);
		if (!again.ok) decided(again);
		return fail(made.status, { error: made.refused.error, view: again.view });
	},

	decline: async ({ locals, params, request }) => {
		const reason = lastText(await request.formData(), 'reason');
		const answer = await attempt(
			kbOf(locals).POST('/v1/proposals/{proposal_id}/decline', {
				params: { path: { proposal_id: params.proposal_id } },
				body: { reason }
			}),
			{ everything: true }
		);
		if (!answer.ok) decided(answer);
		back('/review', 'declined');
	},

	/** `to`: the entry or document whose page it was done on. A `to` that is no id is refused
	 * before anything is withdrawn, where the Python UI withdrew first. */
	withdraw: async ({ locals, params, request }) => {
		const to = withdrawnTo(lastText(await request.formData(), 'to'));
		if (to === null) error(404, NOT_FOUND);
		await got(
			kbOf(locals).DELETE('/v1/proposals/{proposal_id}', {
				params: { path: { proposal_id: params.proposal_id } }
			})
		);
		back(to, 'withdrawn');
	}
};
