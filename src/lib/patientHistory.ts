import type { SavedPrescription } from '../types';

export interface Visit {
  id?: number;
  at: number;
  date: string;
  diagnoses: string[];
  medicines: string[];
  followUp: string;
  vitals: { bp: string; pulse: string; temp: string; weight: string; spo2: string };
}

/** Every saved prescription of one patient, newest first */
export const visitsOf = (rows: SavedPrescription[]): Visit[] =>
  [...rows].sort((a, b) => b.createdAt - a.createdAt).map((r) => ({
    id: r.id,
    at: r.createdAt,
    date: r.patient?.date || new Date(r.createdAt).toISOString().slice(0, 10),
    diagnoses: (r.diagnoses ?? []).map((d) => d.name),
    medicines: (r.items ?? []).map((i) => i.brand),
    followUp: r.followUp ?? '',
    vitals: { bp: r.patient?.bp ?? '', pulse: r.patient?.pulse ?? '', temp: r.patient?.temp ?? '', weight: r.patient?.weight ?? '', spo2: r.patient?.spo2 ?? '' },
  }));

export type TrendKey = 'weight' | 'pulse' | 'temp' | 'spo2' | 'sys' | 'dia';

export const TRENDS: { key: TrendKey; label: string; unit: string }[] = [
  { key: 'sys', label: 'BP systolic', unit: 'mmHg' },
  { key: 'dia', label: 'BP diastolic', unit: 'mmHg' },
  { key: 'weight', label: 'Weight', unit: 'kg' },
  { key: 'pulse', label: 'Pulse', unit: '/min' },
  { key: 'temp', label: 'Temp', unit: '°F' },
  { key: 'spo2', label: 'SpO₂', unit: '%' },
];

const num = (s: string) => { const m = s.match(/\d+(?:\.\d+)?/); return m ? Number(m[0]) : NaN; };

/** "120/80" → [120, 80] */
export function parseBp(bp: string): [number, number] | null {
  const m = bp.match(/(\d{2,3})\s*[/\\]\s*(\d{2,3})/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/** Oldest-to-newest readings of one measurement, skipping visits where it was not recorded */
export function trendOf(visits: Visit[], key: TrendKey): { at: number; date: string; value: number }[] {
  const out: { at: number; date: string; value: number }[] = [];
  for (const v of [...visits].reverse()) {
    let value = NaN;
    if (key === 'sys' || key === 'dia') { const bp = parseBp(v.vitals.bp); if (bp) value = key === 'sys' ? bp[0] : bp[1]; }
    else value = num(v.vitals[key]);
    if (Number.isFinite(value)) out.push({ at: v.at, date: v.date, value });
  }
  return out;
}

/** Drug allergies written on any visit, each once (comma / newline separated, case-insensitive) */
export function allergiesOf(rows: SavedPrescription[]): string[] {
  const seen = new Map<string, string>();
  for (const r of rows) for (const a of (r.patient?.allergies ?? '').split(/[,;\n]+/)) {
    const t = a.trim();
    if (t && !seen.has(t.toLowerCase())) seen.set(t.toLowerCase(), t);
  }
  return [...seen.values()];
}

/** The part of `typed` that is not yet in `current` — what "use the allergies on file" should add */
export function mergeAllergies(current: string, onFile: string[]): string {
  const have = new Set(current.split(/[,;\n]+/).map((s) => s.trim().toLowerCase()).filter(Boolean));
  const add = onFile.filter((a) => !have.has(a.toLowerCase()));
  return [current.trim(), ...add].filter(Boolean).join(', ');
}
