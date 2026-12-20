/**
 * The levels' pages on the server: kb-api's answers as their types (#lib/api/levels.ts), a change
 * kb-api may refuse for the form to say, the space a page is about, and the way back after a
 * change (`?done=`), as web/routers/spaces.py and web/kb_api.py did them.
 */
import { error, redirect } from '@sveltejs/kit';
import type { SpaceTree } from '#lib/api/levels.ts';
import { withDone } from '#lib/levels/done.ts';
import { isId } from '#lib/levels/ids.ts';
import { placesOf, sharedPlacesOf, type Place } from '#lib/levels/places.ts';
import { at } from '#lib/paths.ts';
import { problemCode, problemFields, problemText } from '#lib/problem.ts';
import type { KbApi } from './api.ts';

export const NOT_FOUND = 'There is no such page, or it is not yours to see.';
export const NOT_ALLOWED = 'You may not do this.';

type Answer = { data?: unknown; error?: unknown; response: Response };

/** kb-api's answer as `T`; a refusal ends the load or action with kb-api's own sentence. */
export async function got<T>(call: Promise<Answer>): Promise<T> {
	const { data, error: e, response } = await call;
	if (!response.ok || data === undefined)
		error(response.status || 502, problemText(e, response.status, 'kb-api'));
	return data as T;
}

/** What a form says when kb-api refused the change: why, and what is wrong with which field. */
export interface Refused {
	error: string;
	fields: Record<string, string>;
	/** kb-api's code for it (`changed`, ...), when it gave one. */
	code?: string | null;
}

export type Attempt<T> = { ok: true; data: T } | { ok: false; status: number; refused: Refused };

/**
 * A change kb-api may refuse for the form to say: a conflict or a wrong value (409, 422), or with
 * `everything`, any refusal. Anything else ends the action with an error page.
 */
export async function attempt<T>(
	call: Promise<Answer>,
	{ everything = false }: { everything?: boolean } = {}
): Promise<Attempt<T>> {
	const { data, error: e, response } = await call;
	if (response.ok) return { ok: true, data: data as T };
	const text = problemText(e, response.status, 'kb-api');
	if (everything || response.status === 409 || response.status === 422)
		return {
			ok: false,
			status: response.status,
			refused: { error: text, fields: problemFields(e), code: problemCode(e) }
		};
	error(response.status || 502, text);
}

/** Back to a levels' page after a change: `path` under /kb/spaces, with what was done. */
export function back(path: string, done: string): never {
	redirect(303, withDone(at(`/spaces${path}`), done));
}

/** One of kb-api's ids from a form; anything else is no such thing. */
export function idOf(form: FormData, name: string): string {
	const value = String(form.get(name) ?? '');
	if (!isId(value)) error(404, NOT_FOUND);
	return value;
}

/** What a form sent under `name` as Starlette read it for the Python UI: the last one sent. */
export function lastOf(form: FormData, name: string): FormDataEntryValue | null {
	return form.getAll(name).at(-1) ?? null;
}

export function textOf(form: FormData, name: string): string {
	const value = form.get(name);
	return typeof value === 'string' ? value : '';
}

/** Every space the person sees. */
export async function treeOf(kb: KbApi): Promise<SpaceTree> {
	return got<SpaceTree>(kb.GET('/v1/spaces'));
}

/** The space `spaceId`, as the person sees it: one of the levels', or a shared one. */
export async function findPlace(kb: KbApi, spaceId: string): Promise<Place> {
	const tree = await treeOf(kb);
	const place = [...placesOf(tree), ...sharedPlacesOf(tree)].find((p) => p.id === spaceId);
	if (!place) error(404, NOT_FOUND);
	return place;
}

/** A space whose contents the person may see. */
export function mustRead(place: Place): Place {
	if (!place.readable) error(404, NOT_FOUND);
	return place;
}
