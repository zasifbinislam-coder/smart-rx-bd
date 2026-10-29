import { describe, expect, it } from 'vitest';
import { addDays, addMonths, dueFollowUps, followUpDate } from './followUps';
import type { SavedPrescription } from '../types';

const rx = (name: string, createdAt: number, followUpOn?: string, pid = name): SavedPrescription =>
  ({ createdAt, patientName: name, patient: { pid, phone: '' }, diagnoses: [], items: [], investigations: [], advice: [], followUp: '', followUpOn }) as unknown as SavedPrescription;

describe('dates', () => {
  it('adds days and months, clamping the month end', () => {
    expect(addDays('2026-01-30', 3)).toBe('2026-02-02');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15');
  });
  it('reads Bangla and English follow-up chips', () => {
    expect(followUpDate('৭ দিন পর', '2026-03-01')).toBe('2026-03-08');
    expect(followUpDate('১ মাস পর', '2026-03-01')).toBe('2026-04-01');
    expect(followUpDate('2 weeks', '2026-03-01')).toBe('2026-03-15');
    expect(followUpDate('রিপোর্টসহ দেখা করবেন', '2026-03-01')).toBeNull();
  });
});

describe('dueFollowUps', () => {
  const today = '2026-03-10';
  it('buckets overdue, today, tomorrow and the coming week, and drops later ones', () => {
    const rows = dueFollowUps([rx('A', 1, '2026-03-08'), rx('B', 2, '2026-03-10'), rx('C', 3, '2026-03-11'), rx('D', 4, '2026-03-15'), rx('E', 5, '2026-03-30')], today);
    expect(rows.map((r) => [r.rx.patientName, r.bucket])).toEqual([['A', 'overdue'], ['B', 'today'], ['C', 'tomorrow'], ['D', 'week']]);
  });
  it('does not list a patient who already came back with a newer prescription', () => {
    const rows = dueFollowUps([rx('A', 1, '2026-03-08', '1001'), rx('A', 2, undefined, '1001')], today);
    expect(rows).toEqual([]);
  });
});

import { whatsappNumber } from './followUps';
describe('whatsappNumber', () => {
  it('accepts the usual Bangladeshi formats', () => {
    expect(whatsappNumber('01712-345678')).toBe('8801712345678');
    expect(whatsappNumber('+8801712345678')).toBe('8801712345678');
    expect(whatsappNumber('0221234567')).toBeNull();
    expect(whatsappNumber(undefined)).toBeNull();
  });
});
