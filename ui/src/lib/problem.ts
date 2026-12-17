/**
 * The problem an answer of kb-api or the pipeline carries, as one sentence for a page. Pure, so
 * that it is tested without a server.
 *
 * - kb-api refuses with `{"error": {"code", "message"}}` (kb_api/errors.py), and the UI's own
 *   "did not answer" (server/api.ts) has the same shape.
 * - The pipeline, and FastAPI's own errors, answer `{"detail": ...}`: a sentence, or on 422 a
 *   list of `{loc, msg}` (which field, what is wrong with it).
 */

interface FieldError {
	loc?: unknown[];
	msg?: string;
}

function fieldText(item: FieldError): string | null {
	if (typeof item?.msg !== 'string') return null;
	// ["body", "name"] says the field is name; the first part only says where it was sent.
	const where = (item.loc ?? []).slice(1).map(String).join('.');
	return where ? `${where}: ${item.msg}` : item.msg;
}

/** `otherwise`: what to say when the answer gives no reason, in place of "<service> answered N". */
export function problemText(
	error: unknown,
	status: number,
	service: string,
	otherwise?: string
): string {
	const body = (error ?? {}) as { error?: { message?: unknown }; detail?: unknown };
	if (typeof body.error?.message === 'string' && body.error.message) return body.error.message;
	const detail = body.detail;
	if (typeof detail === 'string' && detail) return detail;
	if (Array.isArray(detail)) {
		const parts = detail.map((d) => fieldText(d as FieldError)).filter((d) => d !== null);
		if (parts.length > 0) return parts.join('; ');
	}
	if (detail && typeof detail === 'object') {
		const message = (detail as { message?: unknown }).message;
		if (typeof message === 'string' && message) return message;
	}
	return otherwise ?? `${service} answered ${status}`;
}

/** kb-api's refusal code (`signed_out`, `bad_role`, ...), when it gave one. */
export function problemCode(error: unknown): string | null {
	const code = (error as { error?: { code?: unknown } } | undefined)?.error?.code;
	return typeof code === 'string' ? code : null;
}

/** What kb-api says is wrong with single fields of a form (`error.fields`), by field. */
export function problemFields(error: unknown): Record<string, string> {
	const fields = (error as { error?: { fields?: unknown } } | undefined)?.error?.fields;
	if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return {};
	return Object.fromEntries(
		Object.entries(fields).filter((pair): pair is [string, string] => typeof pair[1] === 'string')
	);
}
