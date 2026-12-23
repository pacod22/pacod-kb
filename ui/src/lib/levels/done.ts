/**
 * What a page says after a change: the change redirects with `?done=<key>` (as the Python UI's
 * web/routers/spaces.py did), and the page shows the sentence.
 */
const DONE: Record<string, string> = {
	added: 'Added. It can be found as soon as it has been read.',
	'added-advanced':
		'Added. Once it has been read, an AI model reads it for entries; what it found is shown with each file.',
	'added-again':
		'Added. Those that had failed here before are read again in their place. They can be found as soon as they have been read.',
	'added-advanced-again':
		'Added. Those that had failed here before are read again in their place. Once read, an AI model reads them for entries; what it found is shown with each file.',
	extracting: 'It is being read for entries. What was found is shown here once that is done.',
	'reading-again': 'It is being read again. It can be found as soon as it has been read.',
	'suggestion-accepted': 'Accepted: it is saved.',
	'suggestion-declined': 'Declined.',
	erased: 'It is being erased.',
	'erased-many': 'They are being erased.',
	workspace: 'The workspace is there. Give it members next.',
	organisation: 'The organisation is in the knowledge base. Name its first curator next.',
	renamed: 'Renamed.',
	policy: 'Its policy is saved.',
	removed: 'It is being removed, with everything in it.',
	saved: 'Saved.',
	file: 'Added. It can be read here as soon as it has been processed.',
	'type-removed': 'The type is no longer offered. Entries of it stay as they are.',
	'saved-no-file':
		'Saved. Its file could not be written, so kb-api keeps the type as it is here: its log says why.',
	'removed-no-file':
		'The type is no longer offered, and entries of it stay as they are. Its file could not be taken away, so kb-api leaves it aside: its log says why.',
	proposed: 'Proposed. Those who decide on it find it under Review.',
	yours: 'This is yours to decide: look it over and approve it.',
	withdrawn: 'Withdrawn.',
	approved: 'Approved. It is there now.',
	declined: 'Declined. Whoever proposed it is told.',
	decided: 'That is no longer waiting: it was decided or withdrawn meanwhile.',
	'erased-everywhere': 'It is being erased, with every copy there may be.',
	recovered: 'Copied.',
	published: 'Published. Agents can read it from now on.',
	unpublished: 'Unpublished. Agents cannot read it any more.',
	in: 'Published.',
	out: 'Held back. Agents do not get it there any more.',
	last: 'It holds nothing else. To hold this back, unpublish it.',
	'agents-on': 'Switched on. Agents that work for you can read this space from now on.',
	'agents-off': 'Switched off. Agents cannot read this space any more.',
	'more-news': 'There is more news on the page by now.',
	// A space's members (web/routers/space_members.py).
	invited: 'Invited. pacod-id mailed the invitation.',
	changed: 'The role is changed.',
	gone: 'Removed.',
	curator: 'You are a curator here now.',
	revoked: 'The invitation is revoked.',
	resent: 'The invitation was sent again.'
};

/** The sentence for `?done=` in `url`, or null. */
export function doneText(url: {
	searchParams: { get(name: string): string | null };
}): string | null {
	const key = url.searchParams.get('done');
	return (key !== null && Object.hasOwn(DONE, key) && DONE[key]) || null;
}

/** `path` with `?done=key` (or `&done=key`) after it. */
export function withDone(path: string, done: string): string {
	if (!done) return path;
	return `${path}${path.includes('?') ? '&' : '?'}done=${encodeURIComponent(done)}`;
}
