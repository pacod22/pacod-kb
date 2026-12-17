// The cases of tests/test_web_days.py, for the port of web/days.py.
import { describe, expect, it } from 'vitest';
import {
	bars,
	beside,
	civil,
	dayOf,
	fromIso,
	goingOn,
	grid,
	iso,
	keyOf,
	monthOf,
	said,
	weekday,
	weeks,
	type Dated
} from './days.ts';

const day = (text: string) => fromIso(text)!;
const TODAY = day('2026-05-20');

function dated(...spans: [string, string, string][]): Dated<{ title: string }>[] {
	return spans.map(([title, first, last]) => [{ title }, day(first), day(last)]);
}

describe('days', () => {
	it('count as Python’s dates do, from the year 1 to 9999', () => {
		// date(1970, 1, 1).toordinal() - date(1, 1, 1).toordinal()
		expect(dayOf(1, 1, 1)).toBe(-719162);
		expect(dayOf(1970, 1, 1)).toBe(0);
		expect(iso(dayOf(9999, 12, 31))).toBe('9999-12-31');
		for (const text of ['0001-01-01', '0099-03-01', '1900-02-28', '2000-02-29', '2026-12-31'])
			expect(iso(day(text))).toBe(text);
		expect(weekday(day('2026-05-18'))).toBe(0); // a Monday
		expect(weekday(day('0001-01-01'))).toBe(0); // as Python says
		expect(civil(day('2024-02-29'))).toEqual({ year: 2024, month: 2, date: 29 });
	});

	it('are read from what kb-api keeps, and nothing else', () => {
		for (const text of [
			'2026-02-29',
			'2026-13-01',
			'2026-00-10',
			'0000-01-01',
			'2026-1-01',
			'x',
			''
		])
			expect(fromIso(text)).toBeNull();
		expect(fromIso(20260101)).toBeNull();
	});
});

describe('a month', () => {
	it.each([
		['2026-03', '2026-03'],
		['0800-12', '0800-12'],
		['', '2026-05'],
		['2026', '2026-05'],
		['2026-13', '2026-05'],
		['2026-3', '2026-05'],
		['x', '2026-05'],
		['2026-03-04', '2026-05'],
		['9999-12', '2026-05'],
		['0001-01', '2026-05'],
		['-026-03', '2026-05']
	])('named %j is %s', (text, month) => {
		expect(keyOf(monthOf(text, TODAY))).toBe(month);
	});

	it('has whole weeks around it', () => {
		expect(grid(day('2026-05-01'))).toEqual([day('2026-04-27'), day('2026-05-31')]);
		// A month of exactly four weeks from Monday to Sunday has no other day.
		expect(grid(day('2027-02-01'))).toEqual([day('2027-02-01'), day('2027-02-28')]);
		for (const month of [monthOf('0002-01', TODAY), monthOf('9998-12', TODAY)]) {
			const [first, last] = grid(month);
			expect([weekday(first), weekday(last)]).toEqual([0, 6]);
			expect(first <= month && month <= last).toBe(true);
			for (const other of [beside(month, -1), beside(month, 1)])
				expect([30, 31]).toContain(Math.abs(other - month));
		}
	});

	it('has its days, with what is on them', () => {
		const made = weeks(
			day('2026-05-01'),
			dated(
				['over', '2026-04-20', '2026-05-01'],
				['Late', '2026-05-05', '2026-05-05'],
				['early', '2026-05-05', '2026-05-06'],
				['out', '2026-06-01', '2026-06-02'],
				// Two weeks and a day, and longer: not on every one of them.
				['two weeks', '2026-05-10', '2026-05-23'],
				['long', '2026-05-10', '2026-05-24'],
				['ages', '1990-01-01', '9999-12-31']
			),
			TODAY
		);
		expect(made.length).toBe(5);
		expect(made.every((week) => week.length === 7)).toBe(true);
		const byDay = new Map(made.flat().map((d) => [iso(d.day), d.entries.map((e) => e.title)]));
		expect(byDay.get('2026-04-27')).toEqual(['over']);
		expect(byDay.get('2026-05-01')).toEqual(['over']);
		expect(byDay.get('2026-05-05')).toEqual(['early', 'Late']);
		expect(byDay.get('2026-05-06')).toEqual(['early']);
		expect(byDay.get('2026-05-10')).toEqual(['long', 'two weeks']);
		expect(byDay.get('2026-05-24')).toEqual(['long']);
		expect(byDay.get('2026-05-11')).toEqual(['two weeks']);
		expect(byDay.get('2026-05-23')).toEqual(['two weeks']);
		expect(
			made
				.flat()
				.filter((d) => d.today)
				.map((d) => d.day)
		).toEqual([TODAY]);
		expect(made[0].filter((d) => !d.inside).map((d) => civil(d.day).date)).toEqual([
			27, 28, 29, 30
		]);
	});

	it('says what goes on for long in it', () => {
		const spans = dated(
			['ends on the 1st', '2026-01-01', '2026-05-01'],
			['ended', '2026-01-01', '2026-04-30'],
			['begins on the 31st', '2026-05-31', '2026-08-01'],
			['later', '2026-06-01', '2026-08-01'],
			['short', '2026-05-10', '2026-05-11']
		);
		expect(goingOn(day('2026-05-01'), spans).map((one) => one[0].title)).toEqual([
			'ends on the 1st',
			'begins on the 31st'
		]);
	});
});

describe('bars', () => {
	it('stand on one scale', () => {
		expect(bars([], TODAY)).toBeNull();
		const made = bars(
			dated(['b', '2026-04-16', '2026-04-30'], ['a', '2026-04-01', '2026-05-31']),
			TODAY
		)!;
		// 61 days from April to May; the last day of each counts as a whole one. (Python's
		// round(15 / 61 * 100, 3) and the others.)
		expect(made.rows.map((b) => [b.entry.title, b.left, b.width])).toEqual([
			['a', 0, 100],
			['b', 24.59, 24.59]
		]);
		expect(made.ticks).toEqual([
			['Apr 2026', 0],
			['May', 49.18]
		]);
		expect(made.today).toBe(80.328);
		const past = bars(dated(['a', '2020-01-31', '2020-01-31']), TODAY)!;
		expect(past.today).toBeNull();
		expect([past.rows[0].left, past.rows[0].width]).toEqual([96.774, 3.226]);
	});

	it.each([
		['2026-01-05', '2026-12-05', ['Jan 2026', 'Feb', 'Dec']],
		['2025-12-05', '2027-01-05', ['Jan 2026', 'Apr', 'Jan 2027']],
		['2021-02-01', '2026-01-01', ['Jan 2022', 'Jul', 'Jan 2026']],
		['2000-03-01', '2011-01-01', ['2001', '2011']],
		['1900-01-01', '1950-01-01', ['1900', '1905', '1950']],
		['1000-01-01', '2020-01-01', ['1000', '1100', '2000']]
	])('from %s to %s are labelled', (first, last, labels) => {
		const made = bars(dated(['x', first, last]), TODAY)!;
		const found = made.ticks.map(([label]) => label);
		for (const label of labels) expect(found).toContain(label);
		expect(found.length).toBeGreaterThanOrEqual(2);
		expect(found.length).toBeLessThanOrEqual(14);
		const lefts = made.ticks.map(([, left]) => left);
		expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
	});

	it('leave the end of days out of the picture', () => {
		// The end of 9999 says "until further notice": the others must stay to be seen.
		const made = bars(
			dated(['open', '2026-01-01', '9999-12-31'], ['year', '2026-01-01', '2026-12-31']),
			TODAY
		)!;
		const [open, year] = made.rows;
		expect([open.entry.title, open.left, open.width]).toEqual(['open', 0, 100]);
		expect(year.width).toBeGreaterThan(8);
		expect(iso(open.last)).toBe('9999-12-31'); // in words it is what it is
		expect(bars(dated(['never', '9999-01-01', '9999-12-31']), TODAY)).toBeNull();
		for (const first of ['9998-12-31', '0001-01-01'])
			expect(bars(dated(['edge', first, '9999-12-31']), TODAY)).not.toBeNull();
	});
});

it('says days in words', () => {
	const words = (first: string, last: string) => said(day(first), day(last));
	expect(words('2026-03-03', '2026-03-03')).toBe('3 Mar 2026');
	expect(words('2026-03-03', '2026-03-05')).toBe('3–5 Mar 2026');
	expect(words('2026-03-03', '2026-04-05')).toBe('3 Mar – 5 Apr 2026');
	expect(words('2026-12-30', '2027-01-02')).toBe('30 Dec 2026 – 2 Jan 2027');
});
