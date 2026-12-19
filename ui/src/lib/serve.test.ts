// The image's entry (serve.js): every module it imports is in the image, and a request that
// reaches the server with no proxy before it is given its own connection's scheme (own-scheme.js),
// so adapter-node does not take it for https.
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import dockerfile from '../../Dockerfile?raw';
import serve from '../../serve.js?raw';
import { withOwnScheme } from '../../own-scheme.js';
import { withRequestTimeout } from '../../request-timeout.js';

const running: http.Server[] = [];

afterEach(async () => {
	await Promise.all(running.splice(0).map((s) => new Promise((done) => s.close(done))));
});

/** A server made through `fake`, answering with the X-Forwarded-Proto its listener saw. */
async function started(fake: { createServer: typeof http.createServer }): Promise<number> {
	const server = fake.createServer();
	server.on('request', (request, response) =>
		response.end(JSON.stringify(request.headers['x-forwarded-proto'] ?? null))
	);
	running.push(server);
	await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
	return (server.address() as AddressInfo).port;
}

/** What the server saw, for a request sent with exactly `headers`. */
function ask(port: number, headers: http.OutgoingHttpHeaders = {}): Promise<unknown> {
	return new Promise((resolve, reject) => {
		const request = http.request({ host: '127.0.0.1', port, path: '/kb/healthz', headers }, (r) => {
			let body = '';
			r.setEncoding('utf8');
			r.on('data', (chunk) => (body += chunk));
			r.on('end', () => resolve(JSON.parse(body)));
		});
		request.on('error', reject);
		request.end();
	});
}

describe('the image’s entry', () => {
	it('copies every module of its own that serve.js imports', () => {
		const own = [...serve.matchAll(/from '\.\/([\w-]+\.js)'/g)].map((m) => m[1]);
		expect(own).toEqual(expect.arrayContaining(['request-timeout.js', 'own-scheme.js']));
		const copied = dockerfile.match(/^COPY --chown=node:node package\.json ([^\n]*) \.\/$/m)?.[1];
		expect(copied?.split(' ')).toEqual(expect.arrayContaining(['serve.js', ...own]));
	});

	it('gives a request without the proxy’s header its own scheme, before adapter-node starts', () => {
		expect(dockerfile).toMatch(/^\s*PROTOCOL_HEADER=x-forwarded-proto\s*\\?$/m);
		expect(serve).toContain('withOwnScheme(http, process.env.PROTOCOL_HEADER);');
		expect(serve.indexOf('withOwnScheme(http')).toBeLessThan(serve.indexOf("import('./build"));
	});
});

describe('withOwnScheme', () => {
	it('gives a request with no header, or an empty one, its connection’s scheme', async () => {
		const fake = { createServer: http.createServer };
		withOwnScheme(fake, 'X-Forwarded-Proto');
		const port = await started(fake);
		expect(await ask(port)).toBe('http');
		expect(await ask(port, { 'x-forwarded-proto': '' })).toBe('http');
		expect(await ask(port, { 'X-Forwarded-Proto': 'https' })).toBe('https');
		expect(await ask(port, { 'x-forwarded-proto': 'http' })).toBe('http');
	});

	it('says https on an encrypted connection', () => {
		const fake = { createServer: http.createServer };
		withOwnScheme(fake, 'x-forwarded-proto');
		const server = fake.createServer();
		const [ours] = server.listeners('request') as ((request: unknown) => void)[];
		const request = { headers: {} as Record<string, string>, socket: { encrypted: true } };
		ours(request);
		expect(request.headers['x-forwarded-proto']).toBe('https');
		server.close();
	});

	it('comes before every other listener, and keeps what the server is made with', () => {
		const fake = { createServer: http.createServer };
		withRequestTimeout(fake, 1234);
		withOwnScheme(fake, 'x-forwarded-proto');
		const listener = () => {};
		const server = fake.createServer({ keepAliveTimeout: 7 }, listener);
		const later = () => {};
		server.on('request', later);
		const listeners = server.listeners('request');
		expect(listeners).toHaveLength(3);
		expect(listeners.slice(1)).toEqual([listener, later]);
		expect([server.requestTimeout, server.keepAliveTimeout]).toEqual([1234, 7]);
		server.close();
	});

	it('changes nothing without a header name', () => {
		for (const header of [undefined, '', '  ']) {
			const fake = { createServer: http.createServer };
			withOwnScheme(fake, header);
			expect(fake.createServer).toBe(http.createServer);
		}
	});
});
