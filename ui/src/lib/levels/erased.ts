/**
 * What erasing chosen documents came to, said where they were chosen (a space's Documents tab, and
 * Delete on Documents): those now being erased, the first few by name, then how many more.
 */

/** How many are named; the rest are counted. */
const NAMED = 3;

export function erasedSaid(names: string[]): string {
	if (!names.length) return '';
	const named = names.slice(0, NAMED).map((name) => `“${name}”`);
	const more = names.length - named.length;
	const list = more
		? `${named.join(', ')} and ${more} more`
		: named.length === 1
			? named[0]
			: `${named.slice(0, -1).join(', ')} and ${named.at(-1)}`;
	return `${list} ${names.length === 1 ? 'is' : 'are'} being erased.`;
}
