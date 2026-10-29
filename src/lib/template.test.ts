import { describe, expect, it } from 'vitest';
import { applyTemplateTo, templateFromDraft } from './template';
import type { RxItem, RxTemplate } from '../types';

const item = (brand: string, medicineId?: string): RxItem => ({ uid: brand, brand, medicineId, generic: '', strength: '', form: 'Tablet', drugClass: '', flags: [], frequency: '1+0+1', duration: '5 days', instruction: '' });
const empty = { diagnoses: [], items: [], investigations: [], advice: [], followUp: '' };

describe('templates', () => {
  it('drops the uids when saving and makes new ones when applying', () => {
    const t = { ...templateFromDraft(' Fever ', { ...empty, items: [item('Napa', 'm1')] }), id: 1 } as RxTemplate;
    expect(t.name).toBe('Fever');
    expect('uid' in t.items[0]).toBe(false);
    let n = 0;
    const out = applyTemplateTo(empty, t, () => `u${++n}`);
    expect(out.items.map((i) => i.uid)).toEqual(['u1']);
  });
  it('does not repeat medicines, tests or advice already on the prescription', () => {
    const t = { ...templateFromDraft('x', { ...empty, items: [item('Napa', 'm1'), item('Seclo', 'm2')], investigations: ['CBC'], advice: ['Rest'], followUp: '7 days' }), id: 1 } as RxTemplate;
    const out = applyTemplateTo({ ...empty, items: [item('Napa', 'm1')], investigations: ['CBC'], advice: ['Fluids'], followUp: '3 days' }, t, () => 'n');
    expect(out.items.map((i) => i.brand)).toEqual(['Napa', 'Seclo']);
    expect(out.investigations).toEqual(['CBC']);
    expect(out.advice).toEqual(['Fluids', 'Rest']);
    expect(out.followUp).toBe('3 days');
  });
});
