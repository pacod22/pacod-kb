// Days on screen: the month of a calendar, and timelines (web/days.py).
//
// A day is a whole number: days since 1970-01-01 in the Gregorian calendar, as Python's `date`
// counts them, from the year 1 to 9999. (JavaScript's `Date` reads the years below 100 as the
// 1900s, and kb's "until further notice" is the end of 9999.)

export type Day = number;
/** Something with its first and its last day. */
export type Dated<T> = [T, Day, Day];

export const MONTHS = [
	'',
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
] as const;
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
/** So that a day, or a month, can still be added to what is shown. */
export const LAST_YEAR = 9999;
/** What goes on for longer would fill a calendar: there it is on its first and its last day alone. */
export const LONG = 14;
/** A bar that ends later than this many days after everything else runs out of the picture. */
export const OPEN = 10 * 365;
/** How many months apart the marks of a scale can be. */
export const STEPS = [1, 3, 6, 12, 24, 60, 120, 240, 600, 1200, 6000, 12000] as const;

export interface Civil {
	year: number;
	month: number;
	date: number;
}

/** The day of a date in the calendar (Howard Hinnant's days_from_civil). */
export function dayOf(year: number, month: number, date: number): Day {
	const y = month <= 2 ? year - 1 : year;
	const era = Math.floor(y / 400);
	const yoe = y - era * 400;
	const doy = Math.floor((153 * ((month + 9) % 12) + 2) / 5) + date - 1;
	const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
	return era * 146097 + doe - 719468;
}

/** The date of a day in the calendar (civil_from_days). */
export function civil(day: Day): Civil {
	const z = day + 719468;
	const era = Math.floor(z / 146097);
	const doe = z - era * 146097;
	const yoe = Math.floor(
		(doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365
	);
	const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
	const mp = Math.floor((5 * doy + 2) / 153);
	const month = mp < 10 ? mp + 3 : mp - 9;
	return {
		year: yoe + era * 400 + (month <= 2 ? 1 : 0),
		month,
		date: doy - Math.floor((153 * mp + 2) / 5) + 1
	};
}

export const LAST_DAY = dayOf(LAST_YEAR - 1, 12, 31);

const pad = (n: number, width: number) => String(n).padStart(width, '0');

/** A day written like 2026-03-31; null for anything else, a day the calendar does not have too. */
export function fromIso(text: unknown): Day | null {
	const found = typeof text === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(text) : null;
	if (!found) return null;
	const [year, month, date] = found.slice(1).map(Number);
	const day = dayOf(year, month, date);
	return year >= 1 && month >= 1 && month <= 12 && date >= 1 && civil(day).month === month
		? day
		: null;
}

export function iso(day: Day): string {
	const { year, month, date } = civil(day);
	return `${pad(year, 4)}-${pad(month, 2)}-${pad(date, 2)}`;
}

/** Monday 0 … Sunday 6 (1970-01-01 was a Thursday). */
export function weekday(day: Day): number {
	return (((day + 3) % 7) + 7) % 7;
}

function firstOf(day: Day): Day {
	const { year, month } = civil(day);
	return dayOf(year, month, 1);
}

/** The first day of the month that `text` names, like 2026-03; else of today's. */
export function monthOf(text: string, today: Day): Day {
	const found = /^(\d{4})-(\d{2})$/.exec(text);
	if (found) {
		const [year, month] = [Number(found[1]), Number(found[2])];
		if (1 < year && year < LAST_YEAR && month >= 1 && month <= 12) return dayOf(year, month, 1);
	}
	return firstOf(today);
}

export function nameOf(month: Day): string {
	const { year, month: number } = civil(month);
	return `${MONTHS[number]} ${year}`;
}

/** The first day of the month so many `months` on. */
export function beside(month: Day, months: number): Day {
	const { year, month: number } = civil(month);
	const counted = year * 12 + number - 1 + months;
	const to = Math.min(Math.max(Math.floor(counted / 12), 1), LAST_YEAR);
	return dayOf(to, (((counted % 12) + 12) % 12) + 1, 1);
}

export function keyOf(month: Day): string {
	const { year, month: number } = civil(month);
	return `${pad(year, 4)}-${pad(number, 2)}`;
}

// ---- a calendar's month ----------------------------------------------------------------------

export interface CalendarDay<T> {
	day: Day;
	/** Of the month itself, not of one beside it. */
	inside: boolean;
	today: boolean;
	entries: T[];
}

/** The first and the last day the calendar of a month shows: whole weeks. */
export function grid(month: Day): [Day, Day] {
	const last = beside(month, 1) - 1;
	return [month - weekday(month), last + 6 - weekday(last)];
}

/** The month by its weeks, each from Monday; every day with what is on it. What goes on for long
 * is on its first and its last day alone (see goingOn). */
export function weeks<T extends Titled>(
	month: Day,
	dated: Dated<T>[],
	today: Day
): CalendarDay<T>[][] {
	const [first, last] = grid(month);
	const count = last - first + 1;
	const number = civil(month).month;
	const days = Array.from({ length: count }, (_, n) => first + n);
	const shown = new Map<Day, CalendarDay<T>>(
		days.map((d) => [
			d,
			{ day: d, inside: civil(d).month === number, today: d === today, entries: [] }
		])
	);
	for (const [entry, begins, ends] of inOrder(dated)) {
		const on = isLong(begins, ends)
			? [begins, ends].filter((d) => shown.has(d))
			: days.filter((d) => begins <= d && d <= ends);
		for (const day of on) shown.get(day)!.entries.push(entry);
	}
	return Array.from({ length: count / 7 }, (_, n) =>
		days.slice(n * 7, n * 7 + 7).map((d) => shown.get(d)!)
	);
}

export function isLong(begins: Day, ends: Day): boolean {
	return ends - begins >= LONG;
}

/** What goes on for long and is under way in the month, at some time. */
export function goingOn<T extends Titled>(month: Day, dated: Dated<T>[]): Dated<T>[] {
	const after = beside(month, 1);
	return inOrder(dated).filter(([, b, e]) => isLong(b, e) && b < after && e >= month);
}

interface Titled {
	title: string;
}

/** By their first day, then by their title, whatever its case (as Python's casefold). */
function inOrder<T extends Titled>(dated: Dated<T>[]): Dated<T>[] {
	const fold = (one: Dated<T>) => String(one[0].title).toUpperCase().toLowerCase();
	return [...dated].sort(
		(a, b) => a[1] - b[1] || (fold(a) < fold(b) ? -1 : fold(a) > fold(b) ? 1 : 0)
	);
}

// ---- timelines -------------------------------------------------------------------------------

/** The entries month by month, the latest first. */
export function byMonth<T extends Titled>(dated: Dated<T>[]): [string, Dated<T>[]][] {
	const found = new Map<Day, Dated<T>[]>();
	for (const one of inOrder(dated)) {
		const month = firstOf(one[1]);
		found.set(month, [...(found.get(month) ?? []), one]);
	}
	return [...found.keys()].sort((a, b) => b - a).map((m) => [nameOf(m), found.get(m)!.reverse()]);
}

export interface Bar<T> {
	entry: T;
	first: Day;
	last: Day;
	/** Both in per cent of the whole width. */
	left: number;
	width: number;
}

export interface Bars<T> {
	ticks: [string, number][];
	rows: Bar<T>[];
	today: number | null;
}

/** As Python's round(x, 3). */
const round3 = (x: number) => Math.round(x * 1000) / 1000;

/** The entries as bars on one scale, the earliest first; null when there is none. */
export function bars<T extends Titled>(given: Dated<T>[], today: Day): Bars<T> | null {
	const dated = given.filter((d) => d[1] <= LAST_DAY);
	if (!dated.length) return null;
	const first = firstOf(Math.min(...dated.map((d) => d[1])));
	// "Until further notice" is often written as the end of the year 9999.
	const far = Math.min(Math.max(today, ...dated.map((d) => d[1])), LAST_DAY - OPEN) + OPEN;
	const last = beside(Math.min(far, Math.max(...dated.map((d) => d[2]))), 1); // the day after the last month
	const whole = last - first;
	const at = (days: number) => round3(Math.min(days / whole, 1) * 100);

	const rows = inOrder(dated).map(([entry, begins, ends]) => {
		const left = at(begins - first);
		return { entry, first: begins, last: ends, left, width: round3(at(ends - first + 1) - left) };
	});
	const ticks = ticksOf(first, last).map(([label, day]): [string, number] => [
		label,
		at(day - first)
	]);
	return { ticks, rows, today: first <= today && today < last ? at(today - first) : null };
}

/** Where a scale is labelled: months, quarters or years, at most a dozen or so. */
function ticksOf(first: Day, last: Day): [string, Day][] {
	const [from, to] = [civil(first), civil(last)];
	const months = (to.year - from.year) * 12 + to.month - from.month;
	const step = STEPS.find((n) => months <= 12 * n) ?? STEPS[STEPS.length - 1];
	const out: [string, Day][] = [];
	for (let day = first; day < last; day = beside(day, 1)) {
		const { year, month } = civil(day);
		if ((step >= 12 && month === 1) || (step < 12 && (month - 1) % step === 0)) {
			if (step < 12 || year % (step / 12) === 0) {
				const shownYear = month === 1 || day === first ? ` ${year}` : '';
				out.push([step < 12 ? `${MONTHS[month].slice(0, 3)}${shownYear}` : String(year), day]);
			}
		}
	}
	return out;
}

// ---- in words --------------------------------------------------------------------------------

/** A span of days, as short as it can be said: 3–5 Mar 2026. */
export function said(first: Day, last: Day): string {
	const [a, b] = [civil(first), civil(last)];
	if (first === last) return `${a.date} ${MONTHS[a.month].slice(0, 3)} ${a.year}`;
	let begins = `${a.date}`;
	if (a.year !== b.year || a.month !== b.month) begins += ` ${MONTHS[a.month].slice(0, 3)}`;
	if (a.year !== b.year) begins += ` ${a.year}`;
	const dash = /^\d+$/.test(begins) ? '–' : ' – ';
	return `${begins}${dash}${b.date} ${MONTHS[b.month].slice(0, 3)} ${b.year}`;
}
