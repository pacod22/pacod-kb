// One document of a space: what it is, its state, what reading it for entries found and left to
// a person, and its text (web/routers/spaces.py document, decide, extract, erase). While it is
// being read for entries the page asks for it again (`kb:document`).
import { error, fail, redirect } from '@sveltejs/kit';
import type { DocumentDetail, EntryRow, Suggestion } from '#lib/api/levels.ts';
import type { KbApi } from '#lib/server/api.ts';
import { kbOf } from '#lib/server/clients.ts';
import { at } from '#lib/paths.ts';
import { NOT_FOUND, attempt, back, findPlace, got, idOf, textOf } from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

function documentOf(kb: KbApi, id: string): Promise<DocumentDetail> {
	return got<DocumentDetail>(
		kb.GET('/v1/documents/{document_id}', { params: { path: { document_id: id } } })
	);
}

export const load: PageServerLoad = async ({ locals, params, parent, depends }) => {
	depends('kb:document');
	const kb = kbOf(locals);
	const doc = await documentOf(kb, params.document_id);
	const [place, entry, waiting] = await Promise.all([
		findPlace(kb, doc.space),
		doc.entry
			? got<EntryRow>(
					kb.GET('/v1/entries/{entry_id}', { params: { path: { entry_id: doc.entry } } })
				)
			: null,
		// What its reading left to a person.
		doc.extraction
			? got<{ suggestions: Suggestion[] }>(
					kb.GET('/v1/documents/{document_id}/suggestions', {
						params: { path: { document_id: doc.id } }
					})
				).then((answer) => answer.suggestions)
			: []
	]);
	const { person } = await parent();
	return {
		doc,
		place,
		entry: entry && { id: entry.id, title: entry.title },
		waiting,
		admin: person.role === 'admin'
	};
};

export const actions: Actions = {
	/** Accept or decline what a reading left to a person. */
	decide: async ({ locals, params, request }) => {
		const form = await request.formData();
		const decision = textOf(form, 'decision');
		if (decision !== 'accept' && decision !== 'decline') error(404, NOT_FOUND);
		const answer = await attempt(
			kbOf(locals).POST('/v1/suggestions/{suggestion_id}/{decision}', {
				params: { path: { suggestion_id: idOf(form, 'suggestion'), decision } }
			})
		);
		if (!answer.ok) return fail(answer.status, answer.refused);
		const done = decision === 'accept' ? 'suggestion-accepted' : 'suggestion-declined';
		back(`/documents/${params.document_id}`, done);
	},

	/** Read it for entries (again). */
	extract: async ({ locals, params }) => {
		const answer = await attempt(
			kbOf(locals).POST('/v1/documents/{document_id}/extract', {
				params: { path: { document_id: params.document_id } }
			})
		);
		if (!answer.ok) return fail(answer.status, answer.refused);
		back(`/documents/${params.document_id}`, 'extracting');
	},

	/** Read it again from the copy of its file the pipeline kept: it failed, cut short. */
	again: async ({ locals, params }) => {
		const answer = await attempt(
			kbOf(locals).POST('/v1/documents/{document_id}/again', {
				params: { path: { document_id: params.document_id } }
			}),
			{ everything: true }
		);
		if (answer.ok) back(`/documents/${params.document_id}`, 'reading-again');
		if ([401, 403].includes(answer.status)) error(answer.status, answer.refused.error);
		// Its file is no longer kept: the page, drawn again, says to add it again.
		if (answer.refused.code === 'not_kept')
			redirect(303, at(`/spaces/documents/${params.document_id}`));
		return fail(answer.status, answer.refused);
	},

	erase: async ({ locals, params }) => {
		const kb = kbOf(locals);
		const doc = await documentOf(kb, params.document_id);
		await got(
			kb.DELETE('/v1/documents/{document_id}', { params: { path: { document_id: doc.id } } })
		);
		back(doc.entry ? `/entries/${doc.entry}` : `/${doc.space}/documents`, 'erased');
	}
};
