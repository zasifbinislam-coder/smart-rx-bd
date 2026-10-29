import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { ConditionMedicine } from '../types';

/** How many saved prescriptions include each medicine id */
export function countUsage(prescriptions: { items: { medicineId?: string }[] }[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const p of prescriptions) {
    // a medicine counts once per prescription, however many times it was added
    for (const id of new Set(p.items.map((i) => i.medicineId).filter((x): x is string => !!x))) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

/**
 * The doctor's own habit orders the medicines inside one priority group: most used first, the book's rank breaking
 * ties. Groups themselves are never reordered, so a first-line drug cannot fall below an alternative.
 */
export function orderByUse(rows: ConditionMedicine[], usage: Map<string, number>): ConditionMedicine[] {
  return [...rows].sort((a, b) => (usage.get(b.medicine_id) ?? 0) - (usage.get(a.medicine_id) ?? 0) || a.rank - b.rank);
}

export function useMedicineUsage(): Map<string, number> {
  return useLiveQuery(() => db.prescriptions.toArray().then(countUsage).catch(() => new Map<string, number>()), []) ?? new Map();
}
