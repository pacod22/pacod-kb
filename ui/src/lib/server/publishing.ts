/**
 * What AI agents may read of a space, on the server (web/routers/publishing.py): which spaces
 * have such pages for the person, the types a publication can take, what a rule would hold, and
 * the publication form's save, shared by the new one's page and a publication's.
 */
import { error, fail } from '@sveltejs/kit';
import type { Contents, EntryType, Publication, Rule, TypeList } from '#lib/api/levels.ts';
import type { Place } from '#lib/levels/places.ts';
import { lastText, ruleOf, versionOf, worded, type Shown } from '#lib/levels/publishing.ts';
import type { KbApi } from './api.ts';
import { NOT_ALLOWED, NOT_FOUND, attempt, back, got, mustRead } from './levels.ts';

/** A space whose publications the person sees: one they read, not a private one; `change`:
 * one they look after (`_place`). */
export function publishing(place: Place, { change = false } = {}): Place {
	mustRead(place);
	if (place.kind === 'private') error(404, NOT_FOUND);
	if (change && !place.space.may.curate) error(403, NOT_ALLOWED);
	return place;
}

/** One's own private space, whose AI agents page it is (`_own`). */
export function ownSpace(place: Place): Place {
	mustRead(place);
	if (place.kind !== 'private') error(404, NOT_FOUND);
	return place;
}

/** The types with entries in the space, or that can have some (`_types`). */
export async function typesOf(kb: KbApi, place: Place): Promise<EntryType[]> {
	const { types } = await got<TypeList>(
		kb.GET('/v1/spaces/{space_id}/types', { params: { path: { space_id: place.id } } })
	);
	return types.filter((t) => t.entries || !t.retired);
}

/** Their plurals by id, for the words of a rule. */
export function namesOf(types: EntryType[]): Record<string, string> {
	return Object.fromEntries(types.map((t) => [t.id, t.plural]));
}

export function publicationOf(kb: KbApi, id: string): Promise<Publication> {
	return got<Publication>(
		kb.GET('/v1/publications/{publication_id}', { params: { path: { publication_id: id } } })
	);
}

/** What a publication with `rule` would hold; null when kb-api says it is no choice that can be
 * published (422). Nothing is published. */
export async function previewOf(kb: KbApi, place: Place, rule: Rule): Promise<Contents | null> {
	const answer = await attempt<Contents>(
		kb.POST('/v1/spaces/{space_id}/publications/preview', {
			params: { path: { space_id: place.id } },
			body: { rule }
		})
	);
	if (answer.ok) return answer.data;
	if (answer.status !== 422) error(answer.status, answer.refused.error);
	return null;
}

/** The form's page: the publication, the types to choose from, and what agents would get. */
export async function formOf(kb: KbApi, place: Place, publication: Shown) {
	const [types, seen] = await Promise.all([
		typesOf(kb, place),
		previewOf(kb, place, publication.rule)
	]);
	return { place, publication, types, seen };
}

/**
 * Publishes what the form asks for in `place`, or changes publication `id` to it, and goes to
 * the publication. Refused as kb-api refuses a form (409, 422): the form again as it was sent,
 * with what is wrong in which field, and what it would hold.
 */
export async function save(kb: KbApi, place: Place, form: FormData, id: string) {
	const body = {
		title: lastText(form, 'title'),
		summary: lastText(form, 'summary'),
		rule: ruleOf(form),
		version: versionOf(lastText(form, 'version'))
	};
	const answer = await attempt<{ id: string }>(
		id
			? kb.PUT('/v1/publications/{publication_id}', {
					params: { path: { publication_id: id } },
					body
				})
			: kb.POST('/v1/spaces/{space_id}/publications', {
					params: { path: { space_id: place.id } },
					body
				})
	);
	if (!answer.ok) {
		const named = id ? (await publicationOf(kb, id)).named : [];
		const again: Shown = { ...body, id, named };
		const seen = await previewOf(kb, place, body.rule);
		return fail(answer.status, { error: worded(answer.refused), again, seen });
	}
	back(`/publications/${answer.data.id}`, id ? 'saved' : 'published');
}
