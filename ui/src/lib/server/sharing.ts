/**
 * Sharing's pages on the server (web/routers/sharing.py): the share form and what it proposes, a
 * proposal as who decides on it sees it, and how a decision that came too late ends.
 */
import { error, fail } from '@sveltejs/kit';
import type { DocumentDetail, MadeProposals, Proposed } from '#lib/api/levels.ts';
import { here } from '#lib/entries/fields.ts';
import { alongOf, firstOf, proposalOf, type Along, type Source } from '#lib/levels/sharing.ts';
import type { KbApi } from './api.ts';
import { entryOf, placeAndNames } from './entries.ts';
import { NOT_FOUND, attempt, back, got, type Attempt } from './levels.ts';

export type Kind = 'entries' | 'documents';

const NOTHING: Along = { along: [], elsewhere: false, staying: [], files: [] };

async function pageOf(kb: KbApi, kind: Kind, found: Source & { space: string }) {
	if (!found.sharing.length) error(404, NOT_FOUND);
	const { place } = await placeAndNames(kb, found.space);
	const source: Source = { id: found.id, title: found.title, sharing: found.sharing };
	return { kind, source, place, first: firstOf(found.sharing), ...NOTHING };
}

/** The share page (`_share`): only for who may change it, and only where it can go somewhere. */
export async function shareOf(kb: KbApi, kind: Kind, id: string) {
	if (kind === 'documents') {
		const doc = await got<DocumentDetail>(
			kb.GET('/v1/documents/{document_id}', { params: { path: { document_id: id } } })
		);
		// A document's title is often blank: its name, then.
		return pageOf(kb, kind, { ...doc, title: doc.title || doc.name });
	}
	const entry = await entryOf(kb, id);
	const shown = await pageOf(kb, kind, entry);
	return { ...shown, ...alongOf(entry, shown.place) };
}

/** The share form sent: kb-api's refusal for the form to say, with what was typed; or on to the
 * proposal when the person decides there themselves, else back to what was proposed. */
export async function propose(kb: KbApi, kind: Kind, id: string, form: FormData) {
	const body = proposalOf(form, id);
	const made = await attempt<MadeProposals>(kb.POST('/v1/proposals', { body }));
	if (!made.ok) return fail(made.status, { error: made.refused.error, typed: body });
	if (made.data.decides) back(`/proposals/${made.data.proposals[0]}`, 'yours');
	back(`/${kind}/${id}`, 'proposed');
}

/** A proposal as who decides on it sees it: `type`, `into` as they may decide on it. */
export async function viewOf(kb: KbApi, id: string, type: string, into: string) {
	const answer = await attempt<Proposed>(
		kb.GET('/v1/proposals/{proposal_id}', {
			params: { path: { proposal_id: id }, query: { type, into } }
		}),
		{ everything: true }
	);
	return answer.ok ? { ok: true as const, view: await shownOf(kb, answer.data) } : answer;
}

export type View = Awaited<ReturnType<typeof shownOf>>;

async function shownOf(kb: KbApi, proposal: Proposed) {
	const { place, names } = await placeAndNames(kb, proposal.space);
	const fields = proposal.kind === 'entry' ? here(proposal.type.fields, place.kind) : [];
	return { proposal, place, names, fields };
}

/** A refusal of a decision (`_decided`): it was decided or withdrawn meanwhile (404), and no more
 * than that is said; anything else ends with an error page. */
export function decided(refused: Exclude<Attempt<unknown>, { ok: true }>): never {
	if (refused.status === 404) back('/review', 'decided');
	error(refused.status || 502, refused.refused.error);
}
