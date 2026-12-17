// Python 3.13's own answers (generated): int() and float() of what the pipeline may send.
import { describe, expect, it } from 'vitest';
import { float, int } from './python.ts';

// Every character int() reads as a digit: runs from a first, whose value is given.
const DIGITS: [number, number, number][] = [
	[48, 57, 0],
	[1632, 1641, 0],
	[1776, 1785, 0],
	[1984, 1993, 0],
	[2406, 2415, 0],
	[2534, 2543, 0],
	[2662, 2671, 0],
	[2790, 2799, 0],
	[2918, 2927, 0],
	[3046, 3055, 0],
	[3174, 3183, 0],
	[3302, 3311, 0],
	[3430, 3439, 0],
	[3558, 3567, 0],
	[3664, 3673, 0],
	[3792, 3801, 0],
	[3872, 3881, 0],
	[4160, 4169, 0],
	[4240, 4249, 0],
	[6112, 6121, 0],
	[6160, 6169, 0],
	[6470, 6479, 0],
	[6608, 6617, 0],
	[6784, 6793, 0],
	[6800, 6809, 0],
	[6992, 7001, 0],
	[7088, 7097, 0],
	[7232, 7241, 0],
	[7248, 7257, 0],
	[42528, 42537, 0],
	[43216, 43225, 0],
	[43264, 43273, 0],
	[43472, 43481, 0],
	[43504, 43513, 0],
	[43600, 43609, 0],
	[44016, 44025, 0],
	[65296, 65305, 0],
	[66720, 66729, 0],
	[68912, 68921, 0],
	[69734, 69743, 0],
	[69872, 69881, 0],
	[69942, 69951, 0],
	[70096, 70105, 0],
	[70384, 70393, 0],
	[70736, 70745, 0],
	[70864, 70873, 0],
	[71248, 71257, 0],
	[71360, 71369, 0],
	[71472, 71481, 0],
	[71904, 71913, 0],
	[72016, 72025, 0],
	[72784, 72793, 0],
	[73040, 73049, 0],
	[73120, 73129, 0],
	[73552, 73561, 0],
	[92768, 92777, 0],
	[92864, 92873, 0],
	[93008, 93017, 0],
	[120782, 120831, 0],
	[123200, 123209, 0],
	[123632, 123641, 0],
	[124144, 124153, 0],
	[125264, 125273, 0],
	[130032, 130041, 0]
];
// What int() allows around a number beyond its digits.
const SPACES: [number, number][] = [
	[9, 13],
	[32, 32],
	[133, 133],
	[160, 160],
	[5760, 5760],
	[8192, 8202],
	[8232, 8233],
	[8239, 8239],
	[8287, 8287],
	[12288, 12288]
];

describe('int(), as Python 3.13 has it', () => {
	it('reads a string as Python does', () => {
		expect(int('0')).toBe(0n);
		expect(int('7')).toBe(7n);
		expect(int('-3')).toBe(-3n);
		expect(int('+3')).toBe(3n);
		expect(int(' 3 ')).toBe(3n);
		expect(int('\t12\n')).toBe(12n);
		expect(int('\u20033\u3000')).toBe(3n);
		expect(int('\u001c4')).toBe(null);
		expect(int('4\u001c')).toBe(null);
		expect(int('\u00854\u00a0')).toBe(4n);
		expect(int('1_000')).toBe(1000n);
		expect(int('0_1')).toBe(1n);
		expect(int('1__0')).toBe(null);
		expect(int('_1')).toBe(null);
		expect(int('1_')).toBe(null);
		expect(int('+_1')).toBe(null);
		expect(int('- 1')).toBe(null);
		expect(int('3.0')).toBe(null);
		expect(int('3.7')).toBe(null);
		expect(int('1e3')).toBe(null);
		expect(int('')).toBe(null);
		expect(int(' ')).toBe(null);
		expect(int('\u0663')).toBe(3n);
		expect(int('\u0661\u0662\u0663')).toBe(123n);
		expect(int('1\u06623')).toBe(123n);
		expect(int('\ud835\udfd3')).toBe(5n);
		expect(int('\ud835\udfcf\ud835\udfd0')).toBe(12n);
		expect(int('-\u0663')).toBe(-3n);
		expect(int('x')).toBe(null);
		expect(int('0x10')).toBe(null);
		expect(int('00012')).toBe(12n);
		expect(int('99999999999999999999')).toBe(99999999999999999999n);
		expect(int('-0')).toBe(0n);
		expect(int('\u0663_\u0663')).toBe(33n);
		expect(int('\uff11\uff12')).toBe(12n);
		expect(int('\u0e50')).toBe(0n);
		expect(int('+')).toBe(null);
		expect(int('-')).toBe(null);
		expect(int('Infinity')).toBe(null);
		expect(int('nan')).toBe(null);
		expect(int('3\u200b')).toBe(null);
	});

	it('reads a JSON value as Python does, or not at all', () => {
		expect(int(true)).toBe(1n);
		expect(int(false)).toBe(0n);
		expect(int(0)).toBe(0n);
		expect(int(5)).toBe(5n);
		expect(int(-5)).toBe(-5n);
		expect(int(3.7)).toBe(3n);
		expect(int(-3.7)).toBe(-3n);
		expect(int(-0.5)).toBe(0n);
		expect(int(1e300)).toBe(
			1000000000000000052504760255204420248704468581108159154915854115511802457988908195786371375080447864043704443832883878176942523235360430575644792184786706982848387200926575803737830233794788090059368953234970799945081119038967640880074652742780142494579258788820056842838115669472196386865459400540160n
		);
		expect(int(NaN)).toBe(null);
		expect(int(Infinity)).toBe(null);
		expect(int(null)).toBe(null);
		expect(int([])).toBe(null);
		expect(int([1])).toBe(null);
		expect(int({})).toBe(null);
		expect(int({ a: 1 })).toBe(null);
		expect(int(undefined)).toBe(null);
	});

	it('reads every digit Python reads, and no other character, alone or after a digit', () => {
		const digits = new Map<number, bigint>();
		for (const [first, last, value] of DIGITS)
			for (let cp = first; cp <= last; cp++) digits.set(cp, BigInt((value + cp - first) % 10));
		const spaces = new Set<number>();
		for (const [first, last] of SPACES) for (let cp = first; cp <= last; cp++) spaces.add(cp);
		const wrong: number[] = [];
		for (let cp = 0; cp < 0x110000; cp++) {
			const c = String.fromCodePoint(cp);
			const alone = digits.get(cp) ?? null;
			const after = digits.has(cp) ? 10n + digits.get(cp)! : spaces.has(cp) ? 1n : null;
			if (int(c) !== alone || int(`1${c}`) !== after) wrong.push(cp);
		}
		expect(wrong).toEqual([]);
	});
});

describe('float(), as Python 3.13 has it', () => {
	it('reads a string as Python does', () => {
		expect(float('3.7')).toBe(3.7);
		expect(float(' -2.5 ')).toBe(-2.5);
		expect(float('.5')).toBe(0.5);
		expect(float('5.')).toBe(5.0);
		expect(float('.')).toBe(null);
		expect(float('1e3')).toBe(1000.0);
		expect(float('1E-2')).toBe(0.01);
		expect(float('1e')).toBe(null);
		expect(float('e3')).toBe(null);
		expect(float('inf')).toBe(Infinity);
		expect(float('-Infinity')).toBe(-Infinity);
		expect(float('iNf')).toBe(Infinity);
		expect(float('nan')).toBe(NaN);
		expect(float('-nan')).toBe(NaN);
		expect(float('1_0.5')).toBe(10.5);
		expect(float('1_0.0_5')).toBe(10.05);
		expect(float('1._5')).toBe(null);
		expect(float('1_.5')).toBe(null);
		expect(float('1e1_0')).toBe(10000000000.0);
		expect(float('1_e5')).toBe(null);
		expect(float('1e_5')).toBe(null);
		expect(float('1e400')).toBe(Infinity);
		expect(float('-1e400')).toBe(-Infinity);
		expect(float('\u0663.\u0665')).toBe(3.5);
		expect(float('\u0663\u066b\u0665')).toBe(null);
		expect(float('+.5e+1')).toBe(5.0);
		expect(float('0x1p3')).toBe(null);
		expect(float('')).toBe(null);
		expect(float(' ')).toBe(null);
		expect(float('1 2')).toBe(null);
		expect(float('1,5')).toBe(null);
		expect(float('\u20031.5\u3000')).toBe(1.5);
		expect(float('\u001c1.5')).toBe(null);
		expect(float('infinity_')).toBe(null);
		expect(float('in f')).toBe(null);
		expect(float('1e5.5')).toBe(null);
		expect(float('\ud835\udfd3.\ud835\udfd3')).toBe(5.5);
		expect(float('_1.5')).toBe(null);
		expect(float('1.5_')).toBe(null);
		expect(float('\u0661e\u0662')).toBe(100.0);
	});
});
