import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ADVICE_CATALOG, ALL_ADVICE, topicAdviceFor } from './adviceCatalog';

const seed = JSON.parse(readFileSync('seeds/bd_medicines.json', 'utf8')) as { advice: string[]; conditions: { id: string }[] };

describe('advice catalog', () => {
  it('has a good number of lines and no blank ones', () => {
    expect(ALL_ADVICE.length).toBeGreaterThan(150);
    expect(ALL_ADVICE.every((a) => a.trim() === a && a.length > 5)).toBe(true);
  });
  it('contains every general advice line of the seed, spelled the same', () => {
    for (const a of seed.advice) expect(ALL_ADVICE).toContain(a);
  });
  it('every topic named for a condition exists, and conditions get advice', () => {
    expect(topicAdviceFor('dm2').length).toBeGreaterThan(5);
    expect(topicAdviceFor('dengue')).toContain('ডেঙ্গুতে প্রচুর পানি, ORS, ডাবের পানি ও ফলের রস খাবেন');
    expect(topicAdviceFor('not-a-condition')).toEqual([]);
    expect(Object.keys(ADVICE_CATALOG).length).toBeGreaterThan(10);
  });
  it('every curated condition id used here exists in the seed', () => {
    const ids = new Set(seed.conditions.map((c) => c.id));
    for (const id of ['dm2', 'htn', 'dengue', 'gerd', 'uti', 'migraine', 'oa-knee', 'tinea', 'fever-child']) expect(ids.has(id)).toBe(true);
  });
});
