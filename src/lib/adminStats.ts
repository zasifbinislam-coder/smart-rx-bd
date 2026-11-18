import type { AdminDoctor } from './admin';

export interface AdminStats {
  total: number;
  active: number;
  /** paid before, now lapsed */
  expired: number;
  neverPaid: number;
  /** active, but running out within `soonDays` */
  expiringSoon: number;
  /** what the active doctors bring in per month */
  monthlyBdt: number;
}

export const PRICE_BDT = 2000;

export function adminStats(doctors: AdminDoctor[], now = Date.now(), soonDays = 7): AdminStats {
  const s: AdminStats = { total: doctors.length, active: 0, expired: 0, neverPaid: 0, expiringSoon: 0, monthlyBdt: 0 };
  for (const d of doctors) {
    if (d.paidUntil > now) {
      s.active++;
      if (d.paidUntil - now <= soonDays * 864e5) s.expiringSoon++;
    } else if (d.paidUntil) s.expired++;
    else s.neverPaid++;
  }
  s.monthlyBdt = s.active * PRICE_BDT;
  return s;
}
