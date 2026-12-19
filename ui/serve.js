// The image's entry: adapter-node's server (build/index.js) as it is, its servers made with a
// longer requestTimeout (request-timeout.js) for a snapshot's restore, and giving a request that
// comes with no proxy before it its own scheme (own-scheme.js).
import http from 'node:http';
import { withOwnScheme } from './own-scheme.js';
import { ARRIVAL_MS, withRequestTimeout } from './request-timeout.js';

withRequestTimeout(http, ARRIVAL_MS);
withOwnScheme(http, process.env.PROTOCOL_HEADER);
await import('./build/index.js');
