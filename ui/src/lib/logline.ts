/**
 * kb's log lines, after the pacod logging convention (pacod-stack/docs/LOGGING.md) as kblog
 * writes them for the Python services: one JSON object per line (or one text line), starting
 * with timestamp, level, service, logger and message, then the event's own fields, flat.
 * Pure, so that it is tested without a server; `server/log.ts` writes the lines.
 */

export type Level = 'debug' | 'info' | 'warn' | 'error';
export type Fields = Record<string, string | number | boolean | null | undefined>;

const RANK: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

/** The five keys every event starts with; a field of the same name gets a trailing underscore. */
const RESERVED = new Set(['timestamp', 'level', 'service', 'logger', 'message']);

/** Health probes (Docker, pacod-caddy) run every few seconds: logged at debug. */
export const HEALTH_PATHS = new Set(['/health', '/healthz', '/kb/healthz']);

/** LOG_LEVEL's value: debug, info, warn (or warning), error, any case; anything else is info. */
export function parseLevel(value: string | undefined): Level {
	const v = (value ?? '').trim().toLowerCase();
	if (v === 'warning') return 'warn';
	return v === 'debug' || v === 'info' || v === 'warn' || v === 'error' ? v : 'info';
}

/** LOG_FORMAT's value: json or text; anything else is json. */
export function parseFormat(value: string | undefined): 'json' | 'text' {
	return (value ?? '').trim().toLowerCase() === 'text' ? 'text' : 'json';
}

/** Whether an event of `level` is written when the threshold is `threshold`. */
export function enabled(level: Level, threshold: Level): boolean {
	return RANK[level] >= RANK[threshold];
}

export interface Event {
	level: Level;
	logger: string;
	message: string;
	fields?: Fields;
}

function textValue(value: unknown): string {
	const text = String(value);
	return /[\s"=]/.test(text) || text === '' ? JSON.stringify(text) : text;
}

/** One line, without the newline. */
export function format(
	event: Event,
	service: string,
	style: 'json' | 'text',
	now: Date = new Date()
): string {
	const data: Record<string, unknown> = {
		timestamp: now.toISOString(),
		level: event.level,
		service,
		logger: event.logger,
		message: event.message
	};
	for (const [key, value] of Object.entries(event.fields ?? {})) {
		if (value === undefined) continue;
		data[RESERVED.has(key) ? `${key}_` : key] = value;
	}
	if (style === 'json') return JSON.stringify(data);
	const { timestamp, level, logger, message, ...rest } = data;
	let line = `${timestamp} ${String(level).toUpperCase().padEnd(5)} ${service} ${logger}: ${message}`;
	delete rest.service;
	for (const [key, value] of Object.entries(rest)) line += ` ${key}=${textValue(value)}`;
	return line;
}

/**
 * The convention's request line: `<METHOD> <path> <status>`, the path without its query string
 * (it can carry codes and tokens), health probes at debug.
 */
export function requestEvent(
	method: string,
	path: string,
	status: number,
	durationMs: number,
	clientIp: string | undefined
): Event {
	const bare = path.split('?', 1)[0];
	return {
		level: HEALTH_PATHS.has(bare) ? 'debug' : 'info',
		logger: 'kb_ui.access',
		message: `${method} ${bare} ${status}`,
		fields: {
			method,
			path: bare,
			status,
			duration_ms: Math.round(durationMs),
			client_ip: clientIp
		}
	};
}
