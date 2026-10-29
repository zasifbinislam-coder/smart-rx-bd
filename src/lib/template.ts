import type { Diagnosis, RxItem, RxTemplate } from '../types';

type Draftish = { diagnoses: Diagnosis[]; items: RxItem[]; investigations: string[]; advice: string[]; followUp: string };

/** The part of the draft worth keeping as a template: no patient details, fresh uids are made when it is applied */
export function templateFromDraft(name: string, d: Draftish): Omit<RxTemplate, 'id'> {
  return {
    name: name.trim(),
    createdAt: Date.now(),
    diagnoses: d.diagnoses,
    items: d.items.map(({ uid: _uid, ...i }) => i),
    investigations: d.investigations,
    advice: d.advice,
    followUp: d.followUp,
  };
}

const sameMedicine = (a: Pick<RxItem, 'medicineId' | 'brand'>, b: Pick<RxItem, 'medicineId' | 'brand'>) =>
  a.medicineId ? a.medicineId === b.medicineId : a.brand.toLowerCase() === b.brand.toLowerCase();

const union = (a: string[], b: string[]) => [...a, ...b.filter((x) => !a.includes(x))];

/** Adds a template onto the current draft without duplicating what is already there or touching the patient */
export function applyTemplateTo(d: Draftish, t: RxTemplate, newUid: () => string): Draftish {
  return {
    diagnoses: [...d.diagnoses, ...t.diagnoses.filter((x) => !d.diagnoses.some((y) => y.name === x.name))],
    items: [...d.items, ...t.items.filter((i) => !d.items.some((y) => sameMedicine(y, i))).map((i) => ({ ...i, flags: i.flags ?? [], uid: newUid() }))],
    investigations: union(d.investigations, t.investigations),
    advice: union(d.advice, t.advice),
    followUp: d.followUp || t.followUp,
  };
}
