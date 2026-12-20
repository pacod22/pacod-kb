// The UI's settings, after pacod-aggregator's console (ui/src/env.ts). The names are the Python
// UI's (docker-compose.yml, kb-ui), so that one service definition serves either.
import { defineEnvVars } from '@sveltejs/kit/env';

/** An optional http(s) URL setting, without a trailing slash. */
function optionalUrl(name: string, example: string) {
	return (value: string | undefined) => {
		const text = (value ?? '').trim();
		if (text === '') return undefined;
		let url: URL;
		try {
			url = new URL(text);
		} catch {
			throw new Error(`${name} must be a URL such as ${example}, got "${text}"`);
		}
		if (url.protocol !== 'http:' && url.protocol !== 'https:') {
			throw new Error(`${name} must start with http:// or https://`);
		}
		return text.replace(/\/+$/, '');
	};
}

/** A URL setting with a default, without a trailing slash. */
function urlOr(name: string, fallback: string) {
	const parse = optionalUrl(name, fallback);
	return (value: string | undefined) => parse(value) ?? fallback;
}

/** An optional secret: trimmed, undefined when unset. */
const secret = (value: string | undefined) => (value ?? '').trim() || undefined;

export const variables = defineEnvVars({
	KB_API_URL: {
		description:
			"kb-api (spaces, entries, members, the person's session), as the UI's server reaches it. Server-only: the browser never talks to it.",
		schema: urlOr('KB_API_URL', 'http://kb-api:8000')
	},
	PIPELINE_API_URL: {
		description:
			"kb-pipeline's API (shared projects, documents, jobs, settings, Qdrant), as the UI's server reaches it.",
		schema: urlOr('PIPELINE_API_URL', 'http://kb-pipeline:8000')
	},
	PIPELINE_API_SECRET: {
		description:
			'The key kb-ui sends the pipeline (its X-API-Key): PIPELINE_UI_SECRET, which adds and removes no document, where docker-compose.yml has one, else the ordinary key. Empty when the pipeline takes no key.',
		schema: secret
	},
	PACOD_ID_ISSUER: {
		description:
			"pacod-id's public issuer, such as https://id.example.com. Empty: sign-in is not set up and every page says so.",
		schema: optionalUrl('PACOD_ID_ISSUER', 'https://id.example.com')
	},
	PACOD_ID_INTERNAL_URL: {
		description:
			"pacod-id's internal listener as the UI's server reaches it. Default http://pacod-id-internal:8071.",
		schema: urlOr('PACOD_ID_INTERNAL_URL', 'http://pacod-id-internal:8071')
	},
	PACOD_ID_UI_CLIENT_ID: {
		description: "The UI's client at pacod-id. Default pacod-kb-ui.",
		schema: (value) => (value ?? '').trim() || 'pacod-kb-ui'
	},
	PACOD_ID_UI_SECRET: {
		description: "The UI's client secret at pacod-id.",
		schema: secret
	},
	UI_SESSION_SECRET: {
		description:
			"At least 32 characters: seals the session cookie that holds pacod-id's tokens. Changing it signs everyone out.",
		schema: secret
	},
	LOG_LEVEL: {
		description: 'debug, info, warn or error (any case); anything else is info.',
		schema: (value) => value
	},
	LOG_FORMAT: {
		description: 'json (one object per line, the default) or text.',
		schema: (value) => value
	},
	SERVICE_NAME: {
		description: 'The `service` of every log line. Default kb-ui.',
		schema: (value) => (value ?? '').trim() || undefined
	},
	KB_UI_ORIGIN: {
		description:
			"The UI's address as people reach it, such as https://kb.example.com (no /kb): where pacod-id sends them back. A request on another host is sent here first.",
		schema: optionalUrl('KB_UI_ORIGIN', 'https://kb.example.com')
	}
});
