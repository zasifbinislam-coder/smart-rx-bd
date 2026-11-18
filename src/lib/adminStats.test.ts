import { describe, expect, it } from 'vitest';
import { adminStats } from './adminStats';
import type { AdminDoctor } from './admin';

const NOW = Date.UTC(2026, 10, 19);
const day = 864e5;
const doc = (paidUntil: number): AdminDoctor => ({ userId: String(Math.random()), email: '', name: '', bmdc: '', phone: '', joined: NOW, paidUntil });

describe('adminStats', () => {
  it('splits doctors into active, expired and never paid', () => {
    const s = adminStats([doc(NOW + 20 * day), doc(NOW + 3 * day), doc(NOW - day), doc(0), doc(0)], NOW);
    expect(s).toEqual({ total: 5, active: 2, expired: 1, neverPaid: 2, expiringSoon: 1, monthlyBdt: 4000 });
  });
  it('a subscription ending exactly now is expired', () => {
    expect(adminStats([doc(NOW)], NOW).expired).toBe(1);
  });
  it('handles no doctors', () => {
    expect(adminStats([], NOW).total).toBe(0);
  });
});
