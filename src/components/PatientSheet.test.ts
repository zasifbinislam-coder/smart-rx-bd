import { describe, expect, it } from 'vitest';
import { slotsOf } from './PatientSheet';

describe('slotsOf', () => {
  it('reads morning / noon / night counts', () => {
    expect(slotsOf('1+0+1')).toEqual(['1', '0', '1']);
    expect(slotsOf('½+0+½')).toEqual(['½', '0', '½']);
  });
  it('returns null for free text and two-part patterns', () => {
    expect(slotsOf('SOS')).toBeNull();
    expect(slotsOf('1+1')).toBeNull();
    expect(slotsOf('twice daily')).toBeNull();
  });
});
