import { describe, expect, it } from 'vitest';
import { buildAdviceSearch } from './adviceSearch';
import { ADVICE_CATALOG, T } from './adviceCatalog';
import type { Condition } from '../types';

const search = buildAdviceSearch([{ id: 'gerd', name: 'GERD / Gastritis / Dyspepsia', category: '', bangla_aliases: ['গ্যাস্ট্রিক'], keywords: ['heartburn'], investigations: [], advice: [], red_flags: [] } as Condition]);

describe('advice search', () => {
  it('a disease name in English brings that topic', () => {
    expect(search('diabetes')).toEqual(expect.arrayContaining(ADVICE_CATALOG[T.dm]));
    expect(search('dengue')).toContain('ডেঙ্গুতে প্রচুর পানি, ORS, ডাবের পানি ও ফলের রস খাবেন');
  });
  it('works with Banglish and Bangla spellings and common short forms', () => {
    expect(search('shugar')).toEqual(expect.arrayContaining(ADVICE_CATALOG[T.dm]));
    expect(search('bp')).toEqual(expect.arrayContaining(ADVICE_CATALOG[T.bp]));
    expect(search('গ্যাস')).toEqual(expect.arrayContaining(ADVICE_CATALOG[T.gut]));
    expect(search('kashi')).toEqual(expect.arrayContaining(ADVICE_CATALOG[T.resp]));
  });
  it('uses the condition cards own names, aliases and keywords', () => {
    expect(search('heartburn')).toEqual(expect.arrayContaining(ADVICE_CATALOG[T.gut]));
    expect(search('dyspepsia')).toEqual(expect.arrayContaining(ADVICE_CATALOG[T.gut]));
  });
  it('Bangla typed with English keys matches advice text', () => {
    expect(search('pani')).toContain('প্রচুর পানি পান করবেন');
  });
  it('lines containing the query come before the rest of the topic', () => {
    const r = search('ইনসুলিন');
    expect(r[0]).toMatch(/ইনসুলিন/);
  });
  it('nothing for an empty or unknown query', () => {
    expect(search('  ')).toEqual([]);
    expect(search('qzxqzx')).toEqual([]);
  });
  it("the doctor's own lines are searched by text", () => {
    expect(search('উপদেশ', ['আমার উপদেশ'])).toContain('আমার উপদেশ');
  });
});
