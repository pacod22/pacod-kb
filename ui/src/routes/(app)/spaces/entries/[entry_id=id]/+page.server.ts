// One entry: its fields, its files, what was found about it, what leads to it, and how it changed
// (web/routers/entries.py entry, files, add_files, erase; publishing.py seen; sharing.py
// erase_everywhere). While one of its files is on its way the page asks for it again (`kb:entry`).
import { error, fail } from '@sveltejs/kit';
import { here } from '#lib/entries/fields.ts';
import { kbOf, UPLOAD } from '#lib/server/clients.ts';
import { entryOf, placeAndNames } from '#lib/server/entries.ts';
import { attempt, back, got, textOf } from '#lib/server/levels.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, depends }) => {
	depends('kb:entry');
	const kb = kbOf(locals);
	const entry = await entryOf(kb, params.entry_id);
	const { place, names } = await placeAndNames(kb, entry.space);
	return {
		entry,
		place,
		names,
		fields: here(entry.type.fields, place.kind),
		// Whether one of its files is on its way.
		busy: entry.files.some((f) => ['sending', 'reading', 'erasing'].includes(f.status))
	};
};

export const actions: Actions = {
	/** Files for one of its fields, each sent to kb-api by itself; those refused are said. */
	files: async ({ locals, params, request }) => {
		const form = await request.formData();
		const field = textOf(form, 'field');
		const replace = form.get('replace') === 'true';
		const files = form.getAll('files').filter((f): f is File => f instanceof File && f.name !== '');
		if (!files.length) return fail(422, { error: 'Choose the files to add.', fields: {} });
		const kb = kbOf(locals);
		const refused: { status: number; message: string }[] = [];
		for (const file of files) {
			const sent = new FormData();
			sent.append('file', file, file.name);
			sent.append('field', field);
			sent.append('replace', String(replace));
			const answer = await attempt(
				kb.POST('/v1/entries/{entry_id}/files', {
					...UPLOAD,
					params: { path: { entry_id: params.entry_id } },
					body: { file: '', field, replace },
					bodySerializer: () => sent
				}),
				{ everything: true }
			);
			if (answer.ok) continue;
			if (![409, 413, 422].includes(answer.status)) error(answer.status, answer.refused.error);
			refused.push({ status: answer.status, message: `${file.name}: ${answer.refused.error}` });
		}
		if (refused.length)
			return fail(refused[0].status, {
				error: refused.map((r) => r.message).join('\n'),
				fields: {}
			});
		back(`/entries/${params.entry_id}`, 'file');
	},

	erase: async ({ locals, params }) => {
		const kb = kbOf(locals);
		const shown = await entryOf(kb, params.entry_id);
		const answer = await attempt(
			kb.DELETE('/v1/entries/{entry_id}', { params: { path: { entry_id: shown.id } } }),
			{ everything: true }
		);
		if (!answer.ok) error(answer.status, answer.refused.error);
		back(`/${shown.space}/entries?type=${shown.type.id}`, 'erased');
	},

	/** It and every copy of it, in every space (`erase_everywhere`): for an organisation's
	 * curators, when a person asks that what is kept about them be erased. kb-api decides. */
	'erase-everywhere': async ({ locals, params }) => {
		const kb = kbOf(locals);
		const shown = await entryOf(kb, params.entry_id);
		await got(
			kb.POST('/v1/entries/{entry_id}/erase-everywhere', {
				params: { path: { entry_id: shown.id } }
			})
		);
		back(`/${shown.space}/entries?type=${shown.type.id}`, 'erased-everywhere');
	},

	/** The news on one of its web pages have been seen; there may be more by now. */
	seen: async ({ locals, params, request }) => {
		const form = await request.formData();
		const answer = await attempt(
			kbOf(locals).POST('/v1/entries/{entry_id}/seen', {
				params: { path: { entry_id: params.entry_id } },
				body: { field: textOf(form, 'field'), looked_at: textOf(form, 'looked_at') }
			}),
			{ everything: true }
		);
		if (!answer.ok && answer.status !== 409) error(answer.status, answer.refused.error);
		back(`/entries/${params.entry_id}`, answer.ok ? '' : 'more-news');
	}
};
