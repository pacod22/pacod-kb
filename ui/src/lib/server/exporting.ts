/**
 * A file that a space was exported as, taken in (web/routers/exporting.py, kb_api/exporting.py):
 * what it would do in the space, or (with the button `import`) did. Like a table (importing.ts),
 * the form is sent whole whenever something in it changes.
 */
import { error } from '@sveltejs/kit';
import type { SpaceTaken } from '#lib/api/levels.ts';
import { isObject, readSpaceFile } from '#lib/levels/space-file.ts';
import { leftOut, type LeftOut } from '#lib/levels/taken.ts';
import { UPLOAD, type KbApi } from './api.ts';
import { existingOf, type Existing } from './importing.ts';
import { attempt, lastOf } from './levels.ts';

const TOLD = 50; // entries of which something is left out

/** What a file would do, or (`real`) did; nothing while no file is chosen. */
export interface SpaceLook {
	problem?: string;
	/** The space it was exported from ('' for a private one), and the day. */
	from?: { name: string; day: string };
	real?: boolean;
	existing?: Existing;
	counts?: SpaceTaken['counts'];
	types?: SpaceTaken['types'];
	/** The first entries of which something is left out, and how many more there are. */
	wrong?: LeftOut[];
	more?: number;
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');

export async function lookAtSpaceFile(
	kb: KbApi,
	spaceId: string,
	form: FormData
): Promise<SpaceLook> {
	const upload = lastOf(form, 'file');
	if (!(upload instanceof File) || !upload.name) return {};
	const file = readSpaceFile(new Uint8Array(await upload.arrayBuffer()));
	if (typeof file === 'string') return { problem: file };
	const existing = existingOf(form);
	const real = lastOf(form, 'do') === 'import';
	const answer = await attempt<SpaceTaken>(
		kb.POST('/v1/spaces/{space_id}/import/space', {
			...UPLOAD,
			params: { path: { space_id: spaceId } },
			body: { file, existing, dry: !real }
		})
	);
	if (!answer.ok) {
		if (answer.status !== 422) error(answer.status, answer.refused.error);
		return { problem: answer.refused.error };
	}
	// The file's types, by id: what its entries' fields were called there.
	const kinds = new Map<unknown, Record<string, unknown>>();
	for (const t of file.types)
		if (isObject(t)) kinds.set(t.id, isObject(t.definition) ? t.definition : {});
	const told = answer.data.entries.map((outcome, n) => {
		const one = file.entries[n];
		const of = (isObject(one) && kinds.get(one.type)) || {};
		const labels: Record<string, string> = {};
		for (const f of Array.isArray(of.fields) ? of.fields : [])
			if (isObject(f)) labels[text(f.key)] = text(f.label);
		Object.assign(labels, {
			title: typeof of.title_label === 'string' ? of.title_label : 'Title',
			type: 'Type',
			values: 'All'
		});
		return { outcome, name: text(of.name), labels };
	});
	const wrong = told.filter((x) => Object.keys(x.outcome.left_out).length);
	const space = isObject(file.space) ? file.space : {};
	return {
		from: { name: text(space.name), day: text(file.exported_at).slice(0, 10) },
		real,
		existing,
		counts: answer.data.counts,
		types: answer.data.types,
		wrong: wrong.slice(0, TOLD).map((x) => leftOut(x.outcome, x.labels, { type: x.name })),
		more: Math.max(0, wrong.length - TOLD)
	};
}
