// The forms of types of entries, a space's and the installation's, against a stub kb-api
// (test_web_entries.py's tests of types): what their actions send, and what they make of its
// answers.
import { describe, expect, it } from 'vitest';
import type { EntryType } from '#lib/api/levels.ts';
import type { Shown } from '#lib/entries/types.ts';
import { actions as onSpaceTypes } from '../../routes/(app)/spaces/[space_id=id]/types/+page.server.ts';
import { actions as onSpaceType } from '../../routes/(app)/spaces/[space_id=id]/types/[type_id=id]/+page.server.ts';
import { actions as onInstallationTypes } from '../../routes/(app)/spaces/types/+page.server.ts';
import { actions as onInstallationNew } from '../../routes/(app)/spaces/types/new/+page.server.ts';
import { event, field, formOf, ok, refused, stubKbApi, treeOf } from './stub-kb-api.ts';

const stub = stubKbApi();

function type(id: string, space: string | null, more: Partial<EntryType> = {}): EntryType {
	return {
		id,
		key: id.slice(4),
		space,
		retired: false,
		version: 1,
		name: 'Deal',
		plural: 'Deals',
		about: '',
		icon: 'truck',
		people: false,
		title_label: 'Name',
		fields: [field('city', 'text')],
		views: ['table'],
		board_by: '',
		starts: '',
		ends: '',
		...more
	};
}

const OWN = type('typ_deal', 'spc_me');
const ORGANISATIONS = type('typ_supplier', 'spc_org');
const RETIRED = type('typ_gone', 'spc_me', { retired: true });
const INSTALLATIONS = type('std_people', null, { on_screen: false });

/** test_web_entries.py's _type(): a type with three fields, as its form sends it. */
const TYPE: [string, string][] = [
	['do', 'save'],
	['type_id', ''],
	['version', '0'],
	['name', 'Deal'],
	['plural', 'Deals'],
	['about', 'What we sell'],
	['icon', 'truck'],
	['title_label', 'Name'],
	['view', 'cards'],
	['views', 'table'],
	['views', 'cards'],
	['field.0.key', ''],
	['field.0.label', 'City'],
	['field.0.kind', 'text'],
	['field.0.shown_to', 'colleagues'],
	['field.0.hint', 'Where'],
	['field.0.required', '1'],
	['field.0.in_lists', '1'],
	['field.1.key', ''],
	['field.1.label', 'Terms'],
	['field.1.kind', 'choice'],
	['field.1.shown_to', 'agents'],
	['field.1.choices', '30 days\r\n\r\n 60 days '],
	['field.2.key', ''],
	['field.2.label', 'Contact'],
	['field.2.kind', 'link'],
	['field.2.shown_to', 'agents'],
	['field.2.to', 'suppliers']
];

/** The same, with what `more` names given other values (`views` added to), as _type(**more). */
function typed(more: [string, string][] = []): [string, string][] {
	const pairs: [string, string][] = [...TYPE];
	for (const [name, value] of more) {
		const i = name === 'views' ? -1 : pairs.findIndex(([n]) => n === name);
		if (i >= 0) pairs[i] = [name, value];
		else pairs.push([name, value]);
	}
	return pairs;
}

const DEFINITION = {
	name: 'Deal',
	plural: 'Deals',
	about: 'What we sell',
	icon: 'truck',
	title_label: 'Name',
	views: ['cards', 'table'],
	people: false,
	board_by: '',
	starts: '',
	ends: '',
	fields: [
		{
			key: '',
			label: 'City',
			kind: 'text',
			required: true,
			shown_to: 'colleagues',
			hidden: false,
			hint: 'Where',
			long: false,
			choices: [],
			to: [],
			in_lists: true,
			watched: false
		},
		{
			key: '',
			label: 'Terms',
			kind: 'choice',
			required: false,
			shown_to: 'agents',
			hidden: false,
			hint: '',
			long: false,
			choices: ['30 days', '60 days'],
			to: [],
			in_lists: false,
			watched: false
		},
		{
			key: '',
			label: 'Contact',
			kind: 'link',
			required: false,
			shown_to: 'agents',
			hidden: false,
			hint: '',
			long: false,
			choices: [],
			to: ['suppliers'],
			in_lists: false,
			watched: false
		}
	]
};

const inSpace = (pairs: [string, string][], typeId = 'typ_deal') =>
	event(formOf(pairs), { space_id: 'spc_me', type_id: typeId });
const writes = () => stub.sent.filter((s) => s.method !== 'GET');
/** The form an action gave back: as it was sent back changed, or with a refusal. */
function shownOf(result: unknown): Shown {
	const answer = result as { data?: { shown: Shown }; shown?: Shown };
	const shown = answer.data?.shown ?? answer.shown;
	if (!shown) throw new Error('no form given back');
	return shown;
}

describe("a space's types", () => {
	const spaceTypes = (...types: EntryType[]) => {
		stub.answers['GET /v1/spaces'] = ok(treeOf());
		stub.answers['GET /v1/spaces/spc_me/types'] = ok({ types });
	};

	it('are made with the form as it is, and the list shown', async () => {
		spaceTypes(OWN, ORGANISATIONS);
		stub.answers['POST /v1/spaces/spc_me/types'] = ok({ ...OWN, id: 'typ_new' }, 201);
		await expect(onSpaceType.default(inSpace(typed()))).rejects.toMatchObject({
			status: 303,
			location: '/kb/spaces/spc_me/types?done=saved'
		});
		expect(writes().map((s) => [s.method, s.path, s.json])).toEqual([
			['POST', '/v1/spaces/spc_me/types', DEFINITION]
		]);
	});

	it('are changed over the version the form was made from', async () => {
		spaceTypes(OWN);
		stub.answers['PUT /v1/types/typ_deal'] = ok({ ...OWN, version: 2 });
		const form = typed([
			['type_id', 'typ_deal'],
			['version', '1'],
			['field.0.key', 'city']
		]);
		await expect(onSpaceType.default(inSpace(form))).rejects.toMatchObject({ status: 303 });
		const [put] = writes();
		expect([put.method, put.path]).toEqual(['PUT', '/v1/types/typ_deal']);
		expect(put.json).toMatchObject({
			version: 1,
			definition: { name: 'Deal', fields: [{ key: 'city' }, { key: '' }, { key: '' }] }
		});
	});

	it('changed meanwhile keep the form, and the version it was made from', async () => {
		spaceTypes(OWN);
		stub.answers['PUT /v1/types/typ_deal'] = refused(
			409,
			'changed',
			'Someone changed this type meanwhile.'
		);
		const form = typed([
			['type_id', 'typ_deal'],
			['version', '1'],
			['field.3.key', ''],
			['field.3.label', 'New'],
			['field.3.kind', 'tags'],
			['fold.more', '1']
		]);
		const result = await onSpaceType.default(inSpace(form));
		expect(result).toMatchObject({
			status: 409,
			data: { error: 'Someone changed this type meanwhile.' }
		});
		const shown = shownOf(result);
		// Saving it again is refused again: the person sees what changed first.
		expect([shown.typeId, shown.version, shown.folds]).toEqual([
			'typ_deal',
			1,
			{ icons: false, more: true }
		]);
		expect(shown.of.fields.map((f) => f.label)).toEqual(['City', 'Terms', 'Contact', 'New']);
	});

	it('are not sent to kb-api while something is missing', async () => {
		spaceTypes(OWN);
		const form = typed([
			['name', ' '],
			['field.0.label', ''],
			['field.1.choices', '\r\n']
		]);
		const result = await onSpaceType.default(inSpace(form));
		expect(result).toMatchObject({
			status: 422,
			data: {
				error:
					'The type needs a name, for one and for many.\nEvery field needs a name.\n“Terms” needs something to choose from.'
			}
		});
		// What wants something is open.
		expect(shownOf(result).of.fields.map((f) => f.open)).toEqual([false, true, false]);
		expect(writes()).toEqual([]);
	});

	it('keep the form when kb-api says what is wrong', async () => {
		spaceTypes(OWN);
		stub.answers['POST /v1/spaces/spc_me/types'] = refused(
			422,
			'bad_definition',
			'“Terms”: two of its choices are the same.'
		);
		const result = await onSpaceType.default(inSpace(typed([['field.1.choices', 'a\r\nA']])));
		expect(result).toMatchObject({
			status: 422,
			data: { error: '“Terms”: two of its choices are the same.' }
		});
		expect(shownOf(result).of.fields[1]).toMatchObject({ choices: ['a', 'A'], open: true });
	});

	it('are built field by field without a browser, and nothing kept', async () => {
		spaceTypes(OWN);
		const result = await onSpaceType.default(
			inSpace(
				typed([
					['do', 'down-0'],
					['field.0.open', '1'],
					['fold.icons', '1']
				])
			)
		);
		const shown = shownOf(result);
		expect(shown.of.fields.map((f) => [f.label, f.open])).toEqual([
			['Terms', false],
			['City', true],
			['Contact', false]
		]);
		expect(shown.folds).toEqual({ icons: true, more: false });
		expect(writes()).toEqual([]);
	});

	it.each([
		['made elsewhere', 'typ_supplier'],
		['offered no more', 'typ_gone'],
		['of the installation', 'std_people'],
		['that is no id', '../x']
	])('change none %s', async (_, typeId) => {
		spaceTypes(OWN, ORGANISATIONS, RETIRED, INSTALLATIONS);
		await expect(onSpaceType.default(inSpace(typed([['type_id', typeId]])))).rejects.toMatchObject({
			status: 404
		});
		await expect(onSpaceTypes.remove(inSpace([['type', typeId]]))).rejects.toMatchObject({
			status: 404
		});
		expect(writes()).toEqual([]);
	});

	it('are made and removed by those who may define them alone', async () => {
		stub.answers['GET /v1/spaces'] = ok(treeOf({ define: false }));
		stub.answers['GET /v1/spaces/spc_me/types'] = ok({ types: [OWN] });
		await expect(onSpaceType.default(inSpace(typed([['do', 'add']])))).rejects.toMatchObject({
			status: 403
		});
		await expect(onSpaceTypes.remove(inSpace([['type', 'typ_deal']]))).rejects.toMatchObject({
			status: 403
		});
		expect(writes()).toEqual([]);
	});

	it('are offered no more when removed', async () => {
		spaceTypes(OWN);
		stub.answers['DELETE /v1/types/typ_deal'] = ok({ removed: 'typ_deal' });
		await expect(onSpaceTypes.remove(inSpace([['type', 'typ_deal']]))).rejects.toMatchObject({
			status: 303,
			location: '/kb/spaces/spc_me/types?done=type-removed'
		});
		expect(writes().map((s) => `${s.method} ${s.path}`)).toEqual(['DELETE /v1/types/typ_deal']);
	});
});

describe("the installation's types", () => {
	const ofInstallation = (pairs: [string, string][], params: Record<string, string> = {}) =>
		event(formOf(pairs), params);

	it('are refused to anyone but pacod-id’s administrators, whatever the button', async () => {
		stub.answers['GET /v1/types'] = refused(403, 'not_allowed', 'You may not do this.');
		for (const what of ['add', 'save'])
			await expect(
				onInstallationNew.default(ofInstallation(typed([['do', what]])))
			).rejects.toMatchObject({ status: 403 });
		await expect(
			onInstallationTypes.remove(ofInstallation([['type', 'std_people']]))
		).rejects.toMatchObject({ status: 403 });
		expect(stub.sent.map((s) => `${s.method} ${s.path}`)).toEqual([
			'GET /v1/types',
			'GET /v1/types',
			'GET /v1/types'
		]);
	});

	it('are made for every space, and said when their file could not be written', async () => {
		stub.answers['GET /v1/types'] = ok({ types: [INSTALLATIONS], writes_files: true });
		stub.answers['POST /v1/types'] = ok({ id: 'std_deals', file_problem: 'read-only' }, 201);
		await expect(onInstallationNew.default(ofInstallation(typed()))).rejects.toMatchObject({
			status: 303,
			location: '/kb/spaces/types?done=saved-no-file'
		});
		expect(writes().map((s) => [s.method, s.path, s.json])).toEqual([
			['POST', '/v1/types', DEFINITION]
		]);
	});

	it('that follow their file still do when a save is refused', async () => {
		stub.answers['GET /v1/types'] = ok({ types: [INSTALLATIONS] });
		stub.answers['PUT /v1/types/std_people'] = refused(
			409,
			'changed',
			'Someone changed this type meanwhile.'
		);
		const result = await onInstallationNew.default(
			ofInstallation(
				typed([
					['type_id', 'std_people'],
					['version', '1']
				])
			)
		);
		expect(result).toMatchObject({ status: 409 });
		expect(shownOf(result)).toMatchObject({ followsFile: true, version: 1 });
	});

	it('are removed, and said when their file could not be taken away', async () => {
		stub.answers['GET /v1/types'] = ok({ types: [INSTALLATIONS] });
		stub.answers['DELETE /v1/types/std_people'] = ok({
			removed: 'std_people',
			file_problem: 'read-only'
		});
		await expect(
			onInstallationTypes.remove(ofInstallation([['type', 'std_people']]))
		).rejects.toMatchObject({
			status: 303,
			location: '/kb/spaces/types?done=removed-no-file'
		});
	});
});
