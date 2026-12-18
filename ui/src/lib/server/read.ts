/** Reads an answer of kb-api or the pipeline, or ends the load with its problem. */
import { error, fail } from '@sveltejs/kit';
import { problemText } from '#lib/problem.ts';

type Answer<T> = { data?: T; error?: unknown; response: Response };

/** The answer's data; anything else ends the load with the service's own sentence. */
export async function read<T>(call: Promise<Answer<T>>, service = 'kb-api'): Promise<T> {
	const { data, error: e, response } = await call;
	if (!response.ok || data === undefined)
		error(response.status || 502, problemText(e, response.status, service));
	return data;
}

/** Runs an action; a refusal becomes a form message rather than an error page. */
export async function act(
	call: Promise<{ error?: unknown; response: Response }>,
	done: string,
	service = 'kb-api'
) {
	const { error: e, response } = await call;
	if (!response.ok)
		return fail(response.status, { message: problemText(e, response.status, service) });
	return { done };
}

/** An answer read as the Python UI's `_get_json` read it: its JSON when it is a 200 with an
 * object, else what the page shows instead. A page never fails for one of them. */
export async function soft<T extends object>(
	call: Promise<{ data?: unknown; response: Response }>,
	instead: T
): Promise<T> {
	try {
		const { data, response } = await call;
		if (
			response.status === 200 &&
			data !== null &&
			typeof data === 'object' &&
			!Array.isArray(data)
		)
			return data as T;
	} catch {
		// Not JSON: as a refusal.
	}
	return instead;
}
