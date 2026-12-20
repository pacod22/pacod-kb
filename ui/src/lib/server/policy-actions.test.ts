// A space's policy, as its settings page sends it to kb-api (pacod-main proposals/pacod-kb.md,
// phase 5): each switch as it is ticked, an unticked box being none in a form.
import { describe, expect, it } from 'vitest';
import { policyOf } from '#lib/api/levels.ts';
import { actions } from '../../routes/(app)/spaces/[space_id=id]/settings/+page.server.ts';
import { event, formOf, ok, refused, stubKbApi } from './stub-kb-api.ts';

const stub = stubKbApi();

const saving = async (pairs: [string, string][]) => {
	try {
		return await actions.policy(event(formOf(pairs), { space_id: 'spc_sales' }) as never);
	} catch (e) {
		return e;
	}
};

describe('a space’s policy', () => {
	it('is sent as ticked, each switch yes or no; done, the settings again', async () => {
		stub.answers['PATCH /v1/spaces/spc_sales/policy'] = ok({ id: 'spc_sales' });
		expect(
			await saving([
				['keep_history', 'true'],
				['reading_options', 'true']
			])
		).toMatchObject({ status: 303, location: '/kb/spaces/spc_sales/settings?done=policy' });
		expect(stub.sent.map((s) => [s.method, s.path, s.json])).toEqual([
			[
				'PATCH',
				'/v1/spaces/spc_sales/policy',
				{ keep_history: true, advanced: false, reading_options: true }
			]
		]);
	});

	it('says a refusal for the form, and ends with kb-api’s error page for anything else', async () => {
		stub.answers['PATCH /v1/spaces/spc_sales/policy'] = refused(422, 'bad', 'Not so.');
		expect(await saving([])).toMatchObject({ status: 422, data: { error: 'Not so.' } });
		stub.answers['PATCH /v1/spaces/spc_sales/policy'] = refused(403, 'not_allowed', 'No.');
		expect(await saving([])).toMatchObject({ status: 403, body: { message: 'No.' } });
	});

	it('is its kind’s, from a kb-api that does not say it', () => {
		expect(policyOf({ kind: 'shared' })).toEqual({
			keep_history: true,
			advanced: false,
			reading_options: true
		});
		expect(policyOf({ kind: 'workspace' })).toEqual({
			keep_history: false,
			advanced: true,
			reading_options: false
		});
		const own = { keep_history: true, advanced: true, reading_options: true };
		expect(policyOf({ kind: 'workspace', policy: own })).toBe(own);
	});
});
