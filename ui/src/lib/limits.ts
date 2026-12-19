/**
 * How large a request may be, and how long its body may take to arrive. adapter-node's
 * `BODY_SIZE_LIMIT` is one for the whole app: the image sets it to a snapshot's restore
 * (`RESTORE_MOST`), and the first hook (`#lib/server/handles.ts`) holds every other request to
 * `UPLOAD_MOST` before anything reads it. `limits.test.ts` ties them to the Dockerfile and to
 * `request-timeout.js`.
 */

/** Any request's body but a restore's: the pipeline's own `UPLOAD_MAX_BYTES` (200 MiB). */
export const UPLOAD_MOST = 200 * 1024 ** 2;

/** A snapshot's restore, the browser's form whole: the image's `BODY_SIZE_LIMIT=2G`, as
 * adapter-node reads it (binary). */
export const RESTORE_MOST = 2 * 1024 ** 3;

/** Room the browser's form takes around the file (its boundary and the part's headers): a file
 * this much under `RESTORE_MOST` fits. */
export const FORM_ROOM = 64 * 1024;

/** How long a request's body may take to arrive: Node's `requestTimeout` (300 s by default), set
 * by the image's entry (`request-timeout.js`). A restore's 2 GiB at 5 Mbit/s. */
export const ARRIVAL_MS = 60 * 60_000;
