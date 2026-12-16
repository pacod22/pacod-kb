import { describe, expect, it } from 'vitest';
import { enabled, format, parseFormat, parseLevel, requestEvent } from './logline.ts';

const NOW = new Date('2026-12-17T08:00:00.000Z');

describe('kb’s log lines', () => {
	it('start with the five keys, then the event’s fields', () => {
		const line = format(
			{
				level: 'warn',
				logger: 'kb_ui.identity',
				message: 'Sign-in is not set up',
				fields: { blank: 'X' }
			},
			'kb-ui',
			'json',
			NOW
		);
		expect(Object.keys(JSON.parse(line))).toEqual([
			'timestamp',
			'level',
			'service',
			'logger',
			'message',
			'blank'
		]);
		expect(JSON.parse(line)).toMatchObject({
			timestamp: '2026-12-17T08:00:00.000Z',
			level: 'warn'
		});
	});

	it('rename a field that would hide one of the five', () => {
		const line = format(
			{ level: 'info', logger: 'x', message: 'm', fields: { message: 'other', gone: undefined } },
			'kb-ui',
			'json',
			NOW
		);
		expect(JSON.parse(line)).toEqual({
			timestamp: '2026-12-17T08:00:00.000Z',
			level: 'info',
			service: 'kb-ui',
			logger: 'x',
			message: 'm',
			message_: 'other'
		});
	});

	it('are one text line in the text format', () => {
		const event = {
			level: 'info' as const,
			logger: 'kb_ui.access',
			message: 'GET /kb 200',
			fields: { status: 200, note: 'two words' }
		};
		expect(format(event, 'kb-ui', 'text', NOW)).toBe(
			'2026-12-17T08:00:00.000Z INFO  kb-ui kb_ui.access: GET /kb 200 status=200 note="two words"'
		);
	});

	it('take the convention’s settings', () => {
		expect(parseLevel('WARNING')).toBe('warn');
		expect(parseLevel('trace')).toBe('info');
		expect(parseFormat('TEXT')).toBe('text');
		expect(parseFormat('yaml')).toBe('json');
		expect(enabled('debug', 'info')).toBe(false);
		expect(enabled('error', 'warn')).toBe(true);
	});

	it('log requests without their query, health probes at debug', () => {
		expect(requestEvent('GET', '/kb/auth/callback?code=secret', 303, 12.4, '10.0.0.1')).toEqual({
			level: 'info',
			logger: 'kb_ui.access',
			message: 'GET /kb/auth/callback 303',
			fields: {
				method: 'GET',
				path: '/kb/auth/callback',
				status: 303,
				duration_ms: 12,
				client_ip: '10.0.0.1'
			}
		});
		expect(requestEvent('GET', '/kb/healthz', 200, 1, undefined).level).toBe('debug');
	});
});
