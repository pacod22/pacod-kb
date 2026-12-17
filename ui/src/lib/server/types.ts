/**
 * The types of entries of a space, and the installation's (web/routers/entry_types.py): which
 * there are, one to change, and what the form's buttons do. Where a function takes a place, null
 * is the installation: its types are there in every space, and pacod-id's administrators keep
 * them (kb-api refuses everyone else, so asking for them is the check).
 */
import { error, fail } from '@sveltejs/kit';
import type { EntryType, TypeFileTold, TypeList } from '#lib/api/levels.ts';
import { apply, kept, opened, problems, read, type Folds, type Shown } from '#lib/entries/types.ts';
import { isId } from '#lib/levels/ids.ts';
import type { Place } from '#lib/levels/places.ts';
import type { KbApi } from './api.ts';
import {
	NOT_ALLOWED,
	NOT_FOUND,
	attempt,
	back,
	findPlace,
	got,
	mustRead,
	textOf
} from './levels.ts';

/** A space, or null for the installation. */
export type Where = Place | null;

/** Where its types are, below /kb/spaces. */
export function below(where: Where): string {
	return where === null ? '/types' : `/${where.id}/types`;
}

/** A space whose types the person may make and change. */
export function definable(place: Place): Place {
	if (!mustRead(place).space.may.define) error(403, NOT_ALLOWED);
	return place;
}

/** The same, for a form action (which has no layout's place). */
export async function definableAt(kb: KbApi, spaceId: string): Promise<Place> {
	return definable(await findPlace(kb, spaceId));
}

/** The types entries of a space have or can have; the installation's, for pacod-id's
 * administrators alone (with whether kb-api writes their files). */
export async function typesOf(kb: KbApi, where: Where): Promise<TypeList> {
	return where === null
		? got<TypeList>(kb.GET('/v1/types'))
		: got<TypeList>(
				kb.GET('/v1/spaces/{space_id}/types', { params: { path: { space_id: where.id } } })
			);
}

/** A type made in this very space and still offered, or one of the installation's. */
export function ownOf(list: TypeList, where: Where, typeId: string): EntryType {
	if (!isId(typeId)) error(404, NOT_FOUND);
	const found = list.types.find((t) => t.id === typeId);
	if (!found || (where !== null && (found.space !== where.id || found.retired)))
		error(404, NOT_FOUND);
	return found;
}

/** What the form leads to and says, whatever is in it. */
export function around(list: TypeList, where: Where) {
	return {
		writesFiles: where === null && Boolean(list.writes_files),
		// The installation's lead to the installation's alone: those are in every space.
		targets: list.types.filter((t) => !t.retired).map((t) => ({ key: t.key, plural: t.plural }))
	};
}

/**
 * Every button of the form; `do` says which: `save`, or one that changes the form (which a
 * browser does by itself; without one, the form comes back changed). A refused save keeps the
 * form as it was sent, with the version it was made from: saving it again is refused again until
 * the person has seen what changed.
 */
export async function saveType(kb: KbApi, where: Where, request: Request) {
	// For the installation, asking is the check: anyone else is refused before anything else.
	const list = await typesOf(kb, where);
	const form = await request.formData();
	const of = read(form);
	const what = textOf(form, 'do');
	const typeId = textOf(form, 'type_id');
	let followsFile = false;
	if (typeId) {
		// Only one made in this very space, or one of the installation's.
		const own = ownOf(list, where, typeId);
		followsFile = where === null && !own.on_screen;
	}
	const given = textOf(form, 'version');
	const version = /^[0-9]{1,9}$/.test(given) ? Number(given) : 0;
	const folds: Folds = { icons: form.has('fold.icons'), more: form.has('fold.more') };
	const again = (): Shown => ({ of: opened(of), typeId, version, followsFile, folds });

	if (what !== 'save') {
		apply(of, what);
		return { shown: again() };
	}
	const told = problems(of);
	if (told.length) return fail(422, { shown: again(), error: told.join('\n'), fields: {} });
	const answer = await attempt<TypeFileTold>(
		typeId
			? kb.PUT('/v1/types/{type_id}', {
					params: { path: { type_id: typeId } },
					body: { version, definition: kept(of) }
				})
			: where === null
				? kb.POST('/v1/types', { body: kept(of) })
				: kb.POST('/v1/spaces/{space_id}/types', {
						params: { path: { space_id: where.id } },
						body: kept(of)
					})
	);
	if (!answer.ok)
		return fail(answer.status, {
			shown: again(),
			error: answer.refused.error,
			fields: answer.refused.fields
		});
	back(below(where), answer.data.file_problem ? 'saved-no-file' : 'saved');
}

/** A type offered no more: its entries stay, but nobody can add one. */
export async function removeType(kb: KbApi, where: Where, typeId: string): Promise<never> {
	const of = ownOf(await typesOf(kb, where), where, typeId);
	const answer = await attempt<TypeFileTold>(
		kb.DELETE('/v1/types/{type_id}', { params: { path: { type_id: of.id } } }),
		{ everything: true }
	);
	if (!answer.ok) error(answer.status, answer.refused.error);
	back(below(where), answer.data.file_problem ? 'removed-no-file' : 'type-removed');
}
