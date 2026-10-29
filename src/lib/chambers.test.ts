import { describe, expect, it } from 'vitest';
import { chamberOf } from './chambers';

const doc = {
  chamber: 'Main', address: 'A1', phone: '01711111111', visitingHours: 'সকাল',
  extraChambers: [{ id: 'c2', name: 'Second', address: 'A2', phone: '01722222222', visitingHours: 'বিকাল' }],
};

describe('chamberOf', () => {
  it('uses the pad fields for the main chamber', () => {
    expect(chamberOf(doc, '')).toEqual({ name: 'Main', address: 'A1', phone: '01711111111', visitingHours: 'সকাল' });
    expect(chamberOf(doc, undefined).name).toBe('Main');
  });
  it('uses the chosen extra chamber', () => {
    expect(chamberOf(doc, 'c2').name).toBe('Second');
  });
  it('falls back to the main chamber when the chosen one was deleted, and when there are none', () => {
    expect(chamberOf(doc, 'gone').name).toBe('Main');
    expect(chamberOf({ ...doc, extraChambers: undefined }, 'c2').name).toBe('Main');
  });
});
