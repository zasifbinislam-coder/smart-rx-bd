import { describe, expect, it } from 'vitest';
import { countUsage, orderByUse } from './usage';
import type { ConditionMedicine } from '../types';

const row = (medicine_id: string, rank: number): ConditionMedicine => ({ disease_id: 'gerd', medicine_id, priority: 'primary', rank });
const rx = (...ids: (string | undefined)[]) => ({ items: ids.map((medicineId) => ({ medicineId })) });

describe('countUsage', () => {
  it('counts a medicine once per prescription and ignores free-text items', () => {
    const c = countUsage([rx('a', 'a', 'b'), rx('a', undefined), rx('b')]);
    expect(c.get('a')).toBe(2);
    expect(c.get('b')).toBe(2);
    expect(c.size).toBe(2);
  });
});

describe('orderByUse', () => {
  const rows = [row('seclo', 0), row('maxpro', 1), row('pantonix', 2)];
  it('puts the doctor\'s most used medicine first', () => {
    expect(orderByUse(rows, new Map([['pantonix', 9], ['maxpro', 3]])).map((r) => r.medicine_id)).toEqual(['pantonix', 'maxpro', 'seclo']);
  });
  it('keeps the book order for medicines never used or equally used', () => {
    expect(orderByUse(rows, new Map()).map((r) => r.medicine_id)).toEqual(['seclo', 'maxpro', 'pantonix']);
    expect(orderByUse(rows, new Map([['maxpro', 2], ['pantonix', 2]])).map((r) => r.medicine_id)).toEqual(['maxpro', 'pantonix', 'seclo']);
  });
  it('does not change the input order', () => {
    orderByUse(rows, new Map([['pantonix', 9]]));
    expect(rows.map((r) => r.medicine_id)).toEqual(['seclo', 'maxpro', 'pantonix']);
  });
});
