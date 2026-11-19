import { describe, expect, it } from 'vitest';
import { daysIn, redFlagTests, wantedTests } from './autoTests';
import type { Patient } from '../types';

const patient = (p: Partial<Patient> = {}): Patient => ({
  pid: '', name: '', age: '30', ageUnit: 'Y', gender: 'Male', pregnant: false, date: '2026-01-01', phone: '', bp: '', pulse: '',
  weight: '', temp: '', spo2: '', allergies: '', complaints: '', history: '', examination: '', fee: '', visitType: 'new', ...p,
});
const tests = (id: string, p: Partial<Patient>, month = 0) => wantedTests([{ id, name: id }], patient(p), new Date(2026, month, 15)).map((w) => w.test);

describe('daysIn', () => {
  it('reads English and Bangla durations', () => {
    expect(daysIn('fever for 5 days')).toBe(5);
    expect(daysIn('কাশি ২ সপ্তাহ')).toBe(14);
    expect(daysIn('1 month')).toBe(30);
    expect(daysIn('no duration')).toBe(0);
  });
});

describe('wantedTests', () => {
  it('GERD: endoscopy only with an alarm feature', () => {
    expect(tests('gerd', { age: '30', complaints: 'burning after meals' })).toEqual([]);
    expect(tests('gerd', { age: '50' })).toEqual(['Endoscopy of upper GIT']);
    expect(tests('gerd', { complaints: 'weight loss, trouble swallowing' })).toEqual(['Endoscopy of upper GIT']);
  });
  it('viral fever: NS1 + CBC after 3 days, or a fever in season', () => {
    expect(tests('fever-viral', { temp: '102', complaints: 'fever 5 days' })).toEqual(['NS1 Ag', 'CBC']);
    expect(tests('fever-viral', { temp: '102', complaints: 'fever 1 day' }, 0)).toEqual([]);
    expect(tests('fever-viral', { temp: '102' }, 8)).toEqual(['NS1 Ag', 'CBC']);
    expect(tests('fever-viral', { temp: '98.6' }, 8)).toEqual([]);
    expect(tests('fever-viral', { temp: '39', complaints: 'জ্বর ৪ দিন' })).toEqual(['NS1 Ag', 'CBC']); // °C
  });
  it('cough: chest X-ray and AFB from 2 weeks', () => {
    expect(tests('bronchitis', { complaints: 'cough 1 week' })).toEqual([]);
    expect(tests('bronchitis', { complaints: 'cough 3 weeks' })).toEqual(['Chest X-ray P/A view', 'Sputum for AFB']);
  });
  it('constipation / IBS: colonoscopy after 50 or with bleeding', () => {
    expect(tests('ibs', { age: '35' })).toEqual([]);
    expect(tests('constipation', { age: '55' })).toEqual(['Colonoscopy']);
    expect(tests('ibs', { complaints: 'blood in stool' })).toEqual(['Colonoscopy']);
  });
  it('back pain: MRI only for cauda equina signs; dyslipidemia: CK only with muscle symptoms', () => {
    expect(tests('low-back-pain', { complaints: 'pain 2 weeks' })).toEqual([]);
    expect(tests('low-back-pain', { complaints: 'saddle numbness' })).toEqual(['MRI of L/S spine']);
    expect(tests('dyslipidemia', {})).toEqual([]);
    expect(tests('dyslipidemia', { complaints: 'muscle pain on statin' })).toEqual(['CK']);
  });
  it('ignores conditions without a rule', () => {
    expect(tests('htn', { age: '70' })).toEqual([]);
  });
});

describe('redFlagTests', () => {
  it('lists the tests of the chosen conditions even when the patient does not meet the red flag yet', () => {
    expect(redFlagTests([{ id: 'fever-viral', name: 'Fever' }])).toEqual(['NS1 Ag', 'CBC']);
    expect(redFlagTests([{ id: 'gerd', name: 'GERD' }, { id: 'ibs', name: 'IBS' }])).toEqual(['Endoscopy of upper GIT', 'Colonoscopy']);
  });
  it('is empty for free-text diagnoses and conditions without rules', () => {
    expect(redFlagTests([{ name: 'Something' }])).toEqual([]);
    expect(redFlagTests([])).toEqual([]);
  });
});
