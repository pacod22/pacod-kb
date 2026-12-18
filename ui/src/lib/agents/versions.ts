// The Agent editor's Versions tab (agents/_versions.html): every version, newest first, with what
// can be done with it, and the deployment log; and what publishing, deploying, rolling back and
// loading a version say when done (web/routers/agents.py). A version is never changed once made.
import * as jinja from '#lib/jinja.ts';
import * as py from '#lib/python.ts';

/** How the log names what was done (`_ACTIONS`). */
export const ACTIONS: Record<string, string> = {
	adopt: 'Adopted',
	publish: 'Published',
	deploy_dev: 'Deployed to dev',
	rollback: 'Rolled back'
};

const isDict = (x: unknown): x is Record<string, unknown> =>
	x !== null && typeof x === 'object' && !Array.isArray(x);

/** Jinja's `x.key` on a JSON value: a dict's item, else undefined (drawn as nothing). The keys
 * read here are none of `Object.prototype`'s. */
const attr = (x: unknown, key: string): unknown => (isDict(x) ? x[key] : undefined);

/** `(x or "")[:16].replace("T", " ")`: a time to the minute. */
const minute = (x: unknown): string =>
	jinja.truthy(x) ? py.head(py.str(x), 16).replaceAll('T', ' ') : '';

/** The header's versions (_editor.html): whether one is published, and the published and the dev
 * one as `("v" ~ x.number) if x else "—"`. */
export function headerOf(published: unknown, dev: unknown) {
	const named = (v: unknown) => (jinja.truthy(v) ? `v${jinja.shown(attr(v, 'number'))}` : '—');
	return { published: jinja.truthy(published), prod: named(published), dev: named(dev) };
}

/** A version as the tab shows it. */
export interface VersionRow {
	/** Its id as the forms send it. */
	id: string;
	number: string;
	kind: 'release' | 'dev snapshot';
	prod: boolean;
	dev: boolean;
	when: string;
	by: string | null;
	note: string | null;
	/** A release not published now may be published again (Roll back). */
	mayRollBack: boolean;
}

/** A line of the deployment log. */
export interface LogLine {
	action: string;
	number: string | null;
	when: string;
	by: string | null;
	note: string | null;
}

export interface Versions {
	versions: VersionRow[];
	log: LogLine[];
}

/** The tab (`_versions.html` over `_versions`): `published` and `dev` the reader's. */
export function versionsOf(
	published: unknown,
	dev: unknown,
	versions: unknown,
	deployments: unknown
): Versions {
	const list = (x: unknown) => (Array.isArray(x) ? x : []);
	return {
		versions: list(versions).map((v) => {
			const prod = jinja.truthy(published) && jinja.equal(attr(v, 'id'), attr(published, 'id'));
			const release = attr(v, 'kind') === 'release';
			return {
				id: jinja.shown(attr(v, 'id')),
				number: jinja.shown(attr(v, 'number')),
				kind: release ? 'release' : 'dev snapshot',
				prod,
				dev: jinja.truthy(dev) && jinja.equal(attr(v, 'id'), attr(dev, 'id')),
				when: minute(attr(v, 'created_at')),
				by: jinja.truthy(attr(v, 'created_by')) ? jinja.shown(attr(v, 'created_by')) : null,
				note: jinja.truthy(attr(v, 'note')) ? jinja.shown(attr(v, 'note')) : null,
				mayRollBack: release && !prod
			};
		}),
		log: list(deployments).map((d) => {
			const action = attr(d, 'action');
			return {
				action:
					typeof action === 'string' && Object.hasOwn(ACTIONS, action)
						? ACTIONS[action]
						: jinja.shown(action),
				number: jinja.truthy(attr(d, 'number')) ? jinja.shown(attr(d, 'number')) : null,
				when: minute(attr(d, 'at')),
				by: jinja.truthy(attr(d, 'by')) ? jinja.shown(attr(d, 'by')) : null,
				note: jinja.truthy(attr(d, 'note')) ? jinja.shown(attr(d, 'note')) : null
			};
		})
	};
}

/** `x.get(key, {}).get("number")` of a change's answer: the version it names, as Python wrote it
 * (`None` when it names none). */
export function numberOf(answer: unknown, key: 'published' | 'dev'): string {
	const named = isDict(answer) ? answer[key] : undefined;
	return py.str(isDict(named) ? named.number : null);
}

/** What publishing said done (`publish`). */
export const publishedSaid = (saved: boolean, number: string) =>
	`${saved ? 'Saved and published' : 'Published'} as v${number}: readings from now on run it.`;

/** What deploying to dev said done (`deploy_dev`). */
export const deployedSaid = (saved: boolean, number: string) =>
	`${saved ? 'Saved and deployed' : 'Deployed'} to dev as v${number}.`;

export const ROLLED_BACK = (number: string) => `Rolled back: readings from now on run v${number}.`;
export const LOADED = 'The draft is now a copy of that version.';

/** The longest release note sent, in code points (`[:500]`). */
export const NOTE_LONGEST = 500;
