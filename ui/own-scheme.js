/**
 * adapter-node takes a request's scheme from the header PROTOCOL_HEADER names (the image sets
 * x-forwarded-proto), and with none from `https` (its `get_origin`). A request that comes straight
 * to the container, with no proxy before it (a standalone install browsed on
 * http://localhost:8080, Docker's healthcheck, pacod-stack's verify), would be taken for https,
 * and @pacod/id-sveltekit's canonical check would send it to KB_UI_ORIGIN again and again. Such a
 * request is given its own connection's scheme; a proxy's header is left as it is.
 */

/**
 * Make `http.createServer`'s servers give a request without `header` its connection's scheme.
 * Without a header name nothing changes.
 * @param {{ createServer: (...args: any[]) => import('node:http').Server }} http
 * @param {string | undefined} header
 */
export function withOwnScheme(http, header) {
	const name = (header ?? '').trim().toLowerCase();
	if (!name) return;
	const create = http.createServer;
	http.createServer = (...args) => {
		const server = create.apply(http, args);
		// Before adapter-node's own listener, which it adds once the server is made.
		server.prependListener('request', (request) => {
			if (!request.headers[name]) {
				const socket = /** @type {{ encrypted?: boolean }} */ (request.socket);
				request.headers[name] = socket.encrypted ? 'https' : 'http';
			}
		});
		return server;
	};
}
