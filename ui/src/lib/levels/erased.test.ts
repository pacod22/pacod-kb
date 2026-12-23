import { describe, expect, it } from 'vitest';
import { erasedSaid } from './erased.ts';

describe('what erasing several came to', () => {
	it('names one, two or three', () => {
		expect(erasedSaid(['a.md'])).toBe('“a.md” is being erased.');
		expect(erasedSaid(['a.md', 'b.md'])).toBe('“a.md” and “b.md” are being erased.');
		expect(erasedSaid(['a.md', 'b.md', 'c.md'])).toBe(
			'“a.md”, “b.md” and “c.md” are being erased.'
		);
	});

	it('counts those after the third', () => {
		expect(erasedSaid(['a.md', 'b.md', 'c.md', 'd.md'])).toBe(
			'“a.md”, “b.md”, “c.md” and 1 more are being erased.'
		);
		const many = Array.from({ length: 260 }, (_, i) => `${i}.md`);
		expect(erasedSaid(many)).toBe('“0.md”, “1.md”, “2.md” and 257 more are being erased.');
	});

	it('none: nothing to say', () => {
		expect(erasedSaid([])).toBe('');
	});
});
