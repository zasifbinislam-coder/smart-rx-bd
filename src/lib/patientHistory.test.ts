import { describe, expect, it } from 'vitest';
import { allergiesOf, mergeAllergies, parseBp, trendOf, visitsOf } from './patientHistory';
import type { SavedPrescription } from '../types';

const rx = (at: number, p: Partial<SavedPrescription['patient']>, brands: string[] = []): SavedPrescription => ({
  id: at, createdAt: at, patientName: 'A',
  patient: { pid: '1', name: 'A', date: new Date(at).toISOString().slice(0, 10), bp: '', pulse: '', weight: '', temp: '', spo2: '', allergies: '', ...p } as SavedPrescription['patient'],
  diagnoses: [{ name: 'Fever' }], items: brands.map((b) => ({ brand: b }) as never), investigations: [], advice: [], followUp: '',
});
const rows = [rx(3000, { bp: '130/85', weight: '72 kg', allergies: 'Penicillin' }, ['Napa']), rx(1000, { bp: '120/80', weight: '70', allergies: 'penicillin, Sulfa' }), rx(2000, { bp: '', weight: 'n/a' })];

describe('patient history', () => {
  it('lists visits newest first with their medicines', () => {
    const v = visitsOf(rows);
    expect(v.map((x) => x.at)).toEqual([3000, 2000, 1000]);
    expect(v[0].medicines).toEqual(['Napa']);
  });
  it('builds oldest-first trends and skips visits without a reading', () => {
    const v = visitsOf(rows);
    expect(trendOf(v, 'sys').map((p) => p.value)).toEqual([120, 130]);
    expect(trendOf(v, 'dia').map((p) => p.value)).toEqual([80, 85]);
    expect(trendOf(v, 'weight').map((p) => p.value)).toEqual([70, 72]);
  });
  it('parses blood pressure written in several ways', () => {
    expect(parseBp('120/80')).toEqual([120, 80]);
    expect(parseBp('BP 140 / 90 mmHg')).toEqual([140, 90]);
    expect(parseBp('high')).toBeNull();
  });
  it('collects each allergy once, ignoring case', () => {
    expect(allergiesOf(rows)).toEqual(['Penicillin', 'Sulfa']);
  });
  it('merges allergies on file without repeating what is already typed', () => {
    expect(mergeAllergies('sulfa', ['Penicillin', 'Sulfa'])).toBe('sulfa, Penicillin');
    expect(mergeAllergies('', ['Penicillin'])).toBe('Penicillin');
  });
});
