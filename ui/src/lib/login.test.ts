import { describe, expect, it } from 'vitest';
import { loginMessage, loginReason } from './login.ts';

const reason = (query: string) => loginReason(new URLSearchParams(query));

describe('/kb/login', () => {
	it('is shown for a reason, or else starts signing in', () => {
		expect(reason('signed_out=1')).toBe('signed_out');
		expect(reason('ended=1&next=/kb/x')).toBe('ended');
		expect(reason('error=access_denied')).toBe('access_denied');
		expect(reason('next=/kb/x')).toBeNull();
		expect(reason('iss=http://id.test&login_hint=a@b.test')).toBeNull();
	});

	it('says what happened, naming a code it does not know', () => {
		expect(loginMessage('signed_out')).toBe('You are signed out.');
		expect(loginMessage('ended')).toBe('Your session ended. Sign in again.');
		expect(loginMessage('temporarily_unavailable')).toBe(
			'The sign-in failed (temporarily_unavailable).'
		);
		expect(loginMessage('<script>')).toBe('The sign-in failed (error).');
	});
});
