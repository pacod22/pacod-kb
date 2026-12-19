// The request limits against what the image gives the server: adapter-node's BODY_SIZE_LIMIT (one
// for the whole app) and Node's requestTimeout (set by the image's entry, serve.js).
import http from 'node:http';
import { describe, expect, it } from 'vitest';
import dockerfile from '../../Dockerfile?raw';
import serve from '../../serve.js?raw';
import { ARRIVAL_MS as GIVEN, withRequestTimeout } from '../../request-timeout.js';
import { ARRIVAL_MS, FORM_ROOM, RESTORE_MOST, UPLOAD_MOST } from './limits.ts';

/** adapter-node's reading of BODY_SIZE_LIMIT (`parse_as_bytes`). */
function asBytes(value: string): number {
	const unit = { K: 1024, M: 1024 ** 2, G: 1024 ** 3 }[value.at(-1)?.toUpperCase() ?? ''] ?? 1;
	return Number(unit !== 1 ? value.slice(0, -1) : value) * unit;
}

describe('the request limits', () => {
	it('let a restore through adapter-node, and hold everything else to the pipeline’s own', () => {
		const set = dockerfile.match(/^\s*BODY_SIZE_LIMIT=(\S+?)\s*\\?$/m)?.[1];
		expect(set).toBeDefined();
		expect(asBytes(set!)).toBe(RESTORE_MOST);
		expect(UPLOAD_MOST).toBe(200 * 1024 * 1024);
		expect(FORM_ROOM).toBeLessThan(RESTORE_MOST - UPLOAD_MOST);
	});

	it('give a restore’s body an hour to arrive, through the image’s entry', () => {
		expect(GIVEN).toBe(ARRIVAL_MS);
		// 2 GiB at 5 Mbit/s reaches Node's server; the answer's wait begins once it has all come
		// (qdrant-actions.test.ts, a restore).
		expect((RESTORE_MOST * 8) / 5e6).toBeLessThan(ARRIVAL_MS / 1000);
		expect(dockerfile).toMatch(/^CMD \["node", "serve\.js"\]$/m);
		expect(dockerfile).toMatch(/^COPY [^\n]*\bserve\.js request-timeout\.js \.\/$/m);
		expect(serve).toContain('withRequestTimeout(http, ARRIVAL_MS);');
		expect(serve.indexOf('withRequestTimeout(http')).toBeLessThan(serve.indexOf("import('./build"));
	});

	it('make every server with that requestTimeout unless it is given its own', () => {
		const made: http.Server[] = [];
		const fake = { createServer: http.createServer };
		withRequestTimeout(fake, 1234);
		const listener = () => {};
		made.push(fake.createServer());
		made.push(fake.createServer(listener));
		made.push(fake.createServer({ keepAliveTimeout: 7 }, listener));
		made.push(fake.createServer({ requestTimeout: 99 }));
		expect(made.map((s) => s.requestTimeout)).toEqual([1234, 1234, 1234, 99]);
		expect(made[2].keepAliveTimeout).toBe(7);
		expect(made[1].listeners('request')).toEqual([listener]);
		expect(made[2].listeners('request')).toEqual([listener]);
		for (const s of made) s.close();
	});
});
