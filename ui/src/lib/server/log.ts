/** Writes kb's log lines (`#lib/logline.ts`) to stdout, as LOG_LEVEL, LOG_FORMAT and SERVICE_NAME say. */
import { LOG_FORMAT, LOG_LEVEL, SERVICE_NAME } from '$app/env/private';
import { enabled, format, parseFormat, parseLevel, type Fields, type Level } from '#lib/logline.ts';

const threshold = parseLevel(LOG_LEVEL);
const style = parseFormat(LOG_FORMAT);
const service = SERVICE_NAME || 'kb-ui';

export function log(level: Level, logger: string, message: string, fields?: Fields): void {
	if (!enabled(level, threshold)) return;
	process.stdout.write(format({ level, logger, message, fields }, service, style) + '\n');
}
