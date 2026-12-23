/**
 * What reading a space's failed documents again came to (kb-api's
 * `POST /v1/spaces/{space_id}/documents/again`), and what is asked first.
 */
import type { DocumentRow } from '#lib/api/levels.ts';

export interface ReadAgain {
	read_again: number;
	/** Their file no longer kept: each now says to add it again. */
	not_kept: number;
	/** Not tried: the pipeline was busy, or there were more than one go takes. */
	left: number;
}

function many(n: number, one: string, more: string): string {
	return n === 1 ? one : `${n} ${more}`;
}

/** The question before they are read again: Advanced ones are then read by AI, paid for. */
export function againAsked(docs: DocumentRow[]): string {
	const failed = docs.filter((d) => d.may_read_again);
	const advanced = failed.filter((d) => d.mode === 'advanced').length;
	const asked =
		failed.length === 1
			? 'Read the one that failed again, from the copy of its file the knowledge base kept?'
			: `Read the ${failed.length} that failed again, from the copies of their files the knowledge base kept?`;
	if (!advanced) return asked;
	const which =
		advanced === failed.length
			? failed.length === 1
				? 'It is'
				: 'They are'
			: advanced === 1
				? 'One of them is'
				: `${advanced} of them are`;
	return `${asked} ${which} in Advanced mode: once read, an AI model reads ${advanced === 1 ? 'it' : 'them'} for entries.`;
}

export function againSaid(told: ReadAgain): string {
	const said: string[] = [];
	if (told.read_again) said.push(`${many(told.read_again, 'One is', 'are')} being read again.`);
	if (told.not_kept)
		said.push(
			`${many(told.not_kept, 'One had its file', 'had their files')} no longer kept: add ${told.not_kept === 1 ? 'it' : 'them'} again on Ingest.`
		);
	if (told.left)
		said.push(
			`${many(told.left, 'One was', 'were')} left for now: read the failed ones again in a moment.`
		);
	return said.join(' ') || 'None was left to read again.';
}
