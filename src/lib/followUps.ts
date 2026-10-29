import type { SavedPrescription } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

export function addDays(isoDate: string, n: number) {
  const d = parse(isoDate);
  d.setDate(d.getDate() + n);
  return iso(d);
}

export function addMonths(isoDate: string, n: number) {
  const d = parse(isoDate);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
}

/** The date a follow-up chip such as "৭ দিন পর" or "1 month" points to, counted from the visit date; null for text without a duration */
export function followUpDate(text: string, from: string): string | null {
  const n = Number(text.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c))).match(/\d+/)?.[0]);
  if (!n || !from) return null;
  if (/মাস|month/i.test(text)) return addMonths(from, n);
  if (/সপ্তাহ|week/i.test(text)) return addDays(from, n * 7);
  if (/দিন|day/i.test(text)) return addDays(from, n);
  return null;
}

export type FollowUpRow = { rx: SavedPrescription; on: string; bucket: 'overdue' | 'today' | 'tomorrow' | 'week' };

const personKey = (r: SavedPrescription) => r.patient?.pid || `${r.patientName.trim().toLowerCase()}|${(r.patient?.phone ?? '').replace(/\D/g, '')}`;

/**
 * Patients whose latest prescription asks them back within the next `days` days or earlier. A patient who has a newer
 * prescription than the one that set the follow-up has already come back and is not listed.
 */
export function dueFollowUps(all: SavedPrescription[], today: string, days = 7): FollowUpRow[] {
  const latest = new Map<string, SavedPrescription>();
  for (const r of all) {
    const k = personKey(r);
    const cur = latest.get(k);
    if (!cur || r.createdAt > cur.createdAt) latest.set(k, r);
  }
  const tomorrow = addDays(today, 1);
  const limit = addDays(today, days);
  const rows: FollowUpRow[] = [];
  for (const rx of latest.values()) {
    const on = rx.followUpOn;
    if (!on || on > limit) continue;
    rows.push({ rx, on, bucket: on < today ? 'overdue' : on === today ? 'today' : on === tomorrow ? 'tomorrow' : 'week' });
  }
  return rows.sort((a, b) => a.on.localeCompare(b.on) || a.rx.patientName.localeCompare(b.rx.patientName));
}

/** wa.me number for a Bangladeshi mobile (01XXXXXXXXX, 8801…, +8801…); null when it is not one */
export function whatsappNumber(phone: string | undefined): string | null {
  const d = (phone ?? '').replace(/\D/g, '');
  if (/^01[3-9]\d{8}$/.test(d)) return `88${d}`;
  if (/^8801[3-9]\d{8}$/.test(d)) return d;
  return null;
}
