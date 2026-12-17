import { describe, expect, it } from 'vitest';
import { problemCode, problemFields, problemText } from './problem.ts';

describe('the problem an answer carries', () => {
	it('is kb-api’s message', () => {
		const body = { error: { code: 'bad_role', message: 'That role is not one of kb’s.' } };
		expect(problemText(body, 422, 'kb-api')).toBe('That role is not one of kb’s.');
		expect(problemCode(body)).toBe('bad_role');
	});

	it('is FastAPI’s detail, a sentence or the fields that are wrong', () => {
		expect(problemText({ detail: 'Collection not found' }, 404, 'The pipeline')).toBe(
			'Collection not found'
		);
		const invalid = {
			detail: [
				{ loc: ['body', 'name'], msg: 'Field required' },
				{ loc: ['query', 'limit'], msg: 'Input should be a valid integer' }
			]
		};
		expect(problemText(invalid, 422, 'The pipeline')).toBe(
			'name: Field required; limit: Input should be a valid integer'
		);
		expect(problemText({ detail: { message: 'Busy' } }, 409, 'The pipeline')).toBe('Busy');
	});

	it('names the service and the status when the answer says nothing', () => {
		expect(problemText(undefined, 500, 'kb-api')).toBe('kb-api answered 500');
		expect(problemText('<html>', 502, 'The pipeline')).toBe('The pipeline answered 502');
		expect(problemCode({ detail: 'x' })).toBeNull();
	});

	it('is the page’s own sentence when the answer says nothing and the page has one', () => {
		const fallback = 'failed to restart job 0123abcd';
		expect(problemText({}, 500, 'The pipeline', fallback)).toBe(fallback);
		expect(problemText({ detail: '' }, 409, 'The pipeline', fallback)).toBe(fallback);
		expect(problemText({ detail: 'busy' }, 409, 'The pipeline', fallback)).toBe('busy');
	});
});

describe('problemFields', () => {
	it('is kb-api’s fields, each with what is wrong with it', () => {
		const error = { error: { code: 'bad', message: 'No.', fields: { name: 'Too long.', n: 3 } } };
		expect(problemFields(error)).toEqual({ name: 'Too long.' });
		expect(problemFields({ error: { message: 'No.' } })).toEqual({});
		expect(problemFields({ detail: 'x' })).toEqual({});
		expect(problemFields(undefined)).toEqual({});
	});
});
