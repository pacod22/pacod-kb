/**
 * kb-api's ids: spc_…, doc_…, ent_…, typ_… (made on screen, the installation's too), sug_…;
 * std_… for the folder's types, with their keys. A path segment that is none (`review`,
 * `explore`, `types`) is never sent to kb-api as one: src/params.ts matches routes with it.
 */
export const ID = /^[a-z]{3}_[a-z0-9_]{1,64}$/;

export function isId(value: string): boolean {
	return ID.test(value);
}

/** What a document can be downloaded as: as it was added, or as it was read. */
export const DOWNLOADS = ['original', 'markdown'] as const;
export type Download = (typeof DOWNLOADS)[number];
