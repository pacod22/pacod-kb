/**
 * How long a request's body may take to arrive at the UI's server: Node answers 408 to one still
 * arriving after `requestTimeout` (300 s by default), so a snapshot's restore of 2 GiB would need
 * 57 Mbit/s. Node reads the value when the server starts listening, which adapter-node's
 * `build/index.js` does as it is imported: it cannot be set on its exported server afterwards, so
 * it is given to `http.createServer` itself. Kept in step with `src/lib/limits.ts` `ARRIVAL_MS`
 * by `limits.test.ts`.
 */

/** 60 minutes, in milliseconds. */
export const ARRIVAL_MS = 3_600_000;

/**
 * Make `http.createServer` give its servers `requestTimeout: ms` unless they are given one.
 * @param {{ createServer: (...args: any[]) => import('node:http').Server }} http
 * @param {number} ms
 */
export function withRequestTimeout(http, ms) {
	const create = http.createServer;
	http.createServer = (options, listener) =>
		typeof options === 'function' || options === undefined
			? create.call(http, { requestTimeout: ms }, options)
			: create.call(http, { requestTimeout: ms, ...options }, listener);
}
