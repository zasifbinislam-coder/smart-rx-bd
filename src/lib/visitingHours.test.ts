import { describe, expect, it } from 'vitest';
import { formatHours, parseHours } from './visitingHours';

describe('visiting hours', () => {
  it('writes the days the doctor sits', () => {
    expect(formatHours(1080, 1260, [0, 1, 2, 3, 4, 5])).toBe('সন্ধ্যা ৬টা – রাত ৯টা (শুক্রবার বন্ধ)');
    expect(formatHours(1080, 1260, [0, 1, 2, 3, 4, 5, 6])).toBe('সন্ধ্যা ৬টা – রাত ৯টা (প্রতিদিন)');
    expect(formatHours(1080, 1260, [0, 1, 2, 3])).toBe('সন্ধ্যা ৬টা – রাত ৯টা (শনিবার – মঙ্গলবার)');
    expect(formatHours(1080, 1260, [0, 2, 4])).toBe('সন্ধ্যা ৬টা – রাত ৯টা (শনি, সোম, বুধ)');
  });
  it('reads every form back, including the old one', () => {
    for (const open of [[0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6], [1, 2, 3], [0, 2, 4], [5]]) {
      expect(parseHours(formatHours(570, 780, open))).toEqual({ from: 570, to: 780, open });
    }
    expect(parseHours('সন্ধ্যা ৬টা – রাত ৯টা (শুক্রবার বন্ধ)')?.open).toEqual([0, 1, 2, 3, 4, 5]);
    expect(parseHours('hand typed')).toBeNull();
  });
});
