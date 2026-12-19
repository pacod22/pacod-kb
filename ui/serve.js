// The image's entry: adapter-node's server (build/index.js) as it is, its servers made with a
// longer requestTimeout (request-timeout.js) for a snapshot's restore.
import http from 'node:http';
import { ARRIVAL_MS, withRequestTimeout } from './request-timeout.js';

withRequestTimeout(http, ARRIVAL_MS);
await import('./build/index.js');
