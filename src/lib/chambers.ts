import type { Chamber, DoctorProfile } from '../types';

export type ChamberInfo = Pick<Chamber, 'name' | 'address' | 'phone' | 'visitingHours'>;

/** '' is the main chamber (the pad's own fields); other ids point into extraChambers, and a deleted one falls back to the main chamber */
export function chamberOf(d: Pick<DoctorProfile, 'chamber' | 'address' | 'phone' | 'visitingHours'> & { extraChambers?: Chamber[] }, id: string | undefined): ChamberInfo {
  const extra = id ? (d.extraChambers ?? []).find((c) => c.id === id) : undefined;
  return extra ?? { name: d.chamber, address: d.address, phone: d.phone, visitingHours: d.visitingHours };
}

export const newChamber = (id: string): Chamber => ({ id, name: '', address: '', phone: '', visitingHours: '' });
