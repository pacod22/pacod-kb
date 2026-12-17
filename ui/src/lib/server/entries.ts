/**
 * The entries' pages on the server: a type as a space has it, one entry, the entries a link
 * leads to, and the spaces' names for the chips that name an entry elsewhere
 * (web/routers/entries.py's helpers).
 */
import { error } from '@sveltejs/kit';
import type { EntryBrief, EntryDetail, EntryField, EntryType } from '#lib/api/levels.ts';
import { isId } from '#lib/levels/ids.ts';
import { placeName, placesOf, type Place } from '#lib/levels/places.ts';
import type { KbApi } from './api.ts';
import { NOT_FOUND, got, treeOf } from './levels.ts';

/** The type `typeId`, as entries in the space can have it. */
export async function typeOf(
	kb: KbApi,
	spaceId: string,
	typeId: string | null
): Promise<EntryType> {
	if (!typeId || !isId(typeId)) error(404, NOT_FOUND);
	const { types } = await got<{ types: EntryType[] }>(
		kb.GET('/v1/spaces/{space_id}/types', { params: { path: { space_id: spaceId } } })
	);
	const found = types.find((t) => t.id === typeId);
	if (!found) error(404, NOT_FOUND);
	return found;
}

export function entryOf(kb: KbApi, id: string): Promise<EntryDetail> {
	return got<EntryDetail>(kb.GET('/v1/entries/{entry_id}', { params: { path: { entry_id: id } } }));
}

/** The entries with these ids, but for those that are gone (or are no ids). */
export async function named(kb: KbApi, ids: string[]): Promise<EntryDetail[]> {
	const found = await Promise.all(
		[...new Set(ids)].filter(isId).map(async (id) => {
			const call = kb.GET('/v1/entries/{entry_id}', { params: { path: { entry_id: id } } });
			return (await call).response.status === 404 ? null : got<EntryDetail>(call);
		})
	);
	return found.filter((e): e is EntryDetail => e !== null);
}

/** Every space's name, by its id: "Acme / Sales". */
export async function spaceNames(kb: KbApi): Promise<Record<string, string>> {
	return Object.fromEntries(placesOf(await treeOf(kb)).map((p) => [p.id, placeName(p)]));
}

/** The space `spaceId` as the person sees it, and every space's name, from one look at them. */
export async function placeAndNames(
	kb: KbApi,
	spaceId: string
): Promise<{ place: Place; names: Record<string, string> }> {
	const places = placesOf(await treeOf(kb));
	const place = places.find((p) => p.id === spaceId);
	if (!place) error(404, NOT_FOUND);
	return { place, names: Object.fromEntries(places.map((p) => [p.id, placeName(p)])) };
}

/** The fields a form has: those of the type here, but for files. */
export function formFields(fields: EntryField[]): EntryField[] {
	return fields.filter((f) => f.kind !== 'file');
}

/** The entries typed into a form's link fields, for the form to show them again. */
export async function linkedOf(
	kb: KbApi,
	fields: EntryField[],
	typed: Record<string, unknown>
): Promise<Record<string, EntryBrief[]>> {
	const out: Record<string, EntryBrief[]> = {};
	for (const f of fields) {
		const ids = typed[f.key];
		if (f.kind !== 'link' || !Array.isArray(ids)) continue;
		out[f.key] = (await named(kb, ids.map(String))).map(({ id, title, space, type }) => ({
			id,
			title,
			space,
			type: { id: type.id, key: type.key, name: type.name, icon: type.icon }
		}));
	}
	return out;
}
