import { describe, expect, it } from 'vitest';
import dockerfile from '../../../Dockerfile?raw';
import { EXPORT_MOST } from './qdrant.ts';

/**
 * The proxy in front of kb-ui: the stack's Caddy (2.11.6; pacod-stack's Caddyfile sets no
 * `max_header_size`) refuses a request whose line and headers pass 16 KiB, as Go counts them, plus
 * Go's 4 KiB of slack (measured: about 20,480 bytes); it adds its own forwarding headers.
 */
const PROXY = 16384;
const PROXY_LETS_BY = PROXY + 4096 + 512;

describe("an export's address", () => {
	it("fits the proxy's limit at the most points one export may name", () => {
		// Each point `point_ids=` + a UUID + `&`; the path with a long collection name; the Referer
		// at Chromium's 4 KiB; the session cookie (the admin's 1,709 bytes, and more room); the
		// browser's other headers (Chromium's about 690).
		const most = EXPORT_MOST * 47 + 800 + 4096 + 2560 + 768;
		expect(most).toBeLessThanOrEqual(PROXY);
	});

	it("passes Node whatever the proxy lets by (Node's limit as the image sets it)", () => {
		const runtime = dockerfile.slice(dockerfile.lastIndexOf('\nFROM '));
		const node = Number(/--max-http-header-size=(\d+)/.exec(runtime)?.[1] ?? 16384);
		expect(node).toBeGreaterThanOrEqual(PROXY_LETS_BY);
	});
});
