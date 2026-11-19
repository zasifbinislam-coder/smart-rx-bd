import type { Diagnosis, Patient } from '../types';

/**
 * Tests a condition's red flags call for — ticked only when this patient actually meets the red flag
 * (age, temperature, SpO₂, and what the doctor typed under complaints / history / examination).
 */
export interface Wanted { test: string; reason: string }

interface Ctx { ageY: number | null; tempF: number | null; spo2: number | null; pulse: number | null; text: string; days: number; month: number }

const BN = '০১২৩৪৫৬৭৮৯';
const toAscii = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN.indexOf(d)));

/** Longest duration written in the text, in days ("5 days", "২ সপ্তাহ", "1 month"); 0 when none */
export function daysIn(text: string): number {
  let max = 0;
  for (const m of toAscii(text).toLowerCase().matchAll(/(\d+(?:\.\d+)?)\s*(days?|d\b|din|দিন|weeks?|wks?|wk|সপ্তাহ|months?|মাস)/g)) {
    const n = parseFloat(m[1]);
    const u = m[2];
    max = Math.max(max, /^(day|d$|din|দিন)/.test(u) ? n : /^(w|সপ্তাহ)/.test(u) ? n * 7 : n * 30);
  }
  return max;
}

function context(p: Patient, now: Date): Ctx {
  const num = (s: string) => { const n = parseFloat(toAscii(s)); return Number.isFinite(n) ? n : null; };
  const age = num(p.age);
  const t = num(p.temp);
  const text = `${p.complaints} ${p.history} ${p.examination}`.toLowerCase();
  return {
    ageY: age === null ? null : p.ageUnit === 'M' ? age / 12 : p.ageUnit === 'D' ? age / 365 : age,
    tempF: t === null ? null : t < 50 ? t * 9 / 5 + 32 : t,
    spo2: num(p.spo2),
    pulse: num(p.pulse),
    text,
    days: daysIn(text),
    month: now.getMonth(),
  };
}

const has = (c: Ctx, re: RegExp) => re.test(c.text);
const FEVER_TEXT = /fever|জ্বর|জ্বরে/;
const fever = (c: Ctx) => (c.tempF !== null ? c.tempF >= 100.4 : has(c, FEVER_TEXT));
const WEIGHT_LOSS = /weight loss|lost weight|ওজন (কমে|কমছে|কমে যাচ্ছে)/;
const BLEEDING = /rectal bleeding|bleeding per rectum|blood in (the )?stool|melaena|melena|black stool|haematemesis|hematemesis|vomiting blood|রক্ত|কালো পায়খানা/;

type Rule = { condition: string; tests: string[]; when: (c: Ctx) => string | null };

const RULES: Rule[] = [
  { condition: 'gerd', tests: ['Endoscopy of upper GIT'], when: (c) =>
    (c.ageY !== null && c.ageY > 45 && 'age >45') ||
    (has(c, WEIGHT_LOSS) && 'weight loss') || (has(c, /dysphagia|difficulty swallowing|গিলতে/) && 'dysphagia') || (has(c, BLEEDING) && 'GI bleeding') || null },
  { condition: 'chest-pain-mskl', tests: ['ECG', 'Troponin I'], when: (c) =>
    (c.ageY !== null && c.ageY >= 40 && 'age ≥40') ||
    (has(c, /exertion|on walking|radiat|sweat|dyspn|breathless|ঘাম|শ্বাসকষ্ট|শ্বাস কষ্ট|বাম হাত|চোয়াল/) && 'exertional / radiating / sweating / breathless') ||
    (c.spo2 !== null && c.spo2 < 94 && 'SpO₂ <94%') || (c.pulse !== null && (c.pulse > 100 || c.pulse < 50) && 'abnormal pulse') || null },
  { condition: 'dyslipidemia', tests: ['CK'], when: (c) =>
    (has(c, /muscle pain|myalgia|muscle weakness|dark urine|মাংসপেশী|পেশীতে ব্যথা|গাঢ় প্রস্রাব/) && 'muscle pain / dark urine (statin myopathy)') || null },
  { condition: 'fever-viral', tests: ['NS1 Ag', 'CBC'], when: (c) =>
    (fever(c) && c.days > 3 && `fever >3 days`) ||
    (fever(c) && c.days === 0 && c.month >= 5 && c.month <= 10 && 'fever in dengue season') || null },
  { condition: 'bronchitis', tests: ['Chest X-ray P/A view', 'Sputum for AFB'], when: (c) =>
    (c.days >= 14 && 'cough ≥2 weeks') || (has(c, WEIGHT_LOSS) && 'weight loss') || (has(c, /haemoptysis|hemoptysis|blood.*(cough|sputum)|কাশিতে রক্ত|night sweat/) && 'haemoptysis / night sweats') || null },
  { condition: 'amoebiasis', tests: ['USG of whole abdomen'], when: (c) =>
    (fever(c) && has(c, /right upper|ruq|liver|hypochondri|লিভার|ডান পাশে/) && 'fever + right upper abdominal pain') || null },
  { condition: 'ibs', tests: ['Colonoscopy'], when: (c) =>
    (c.ageY !== null && c.ageY > 50 && 'age >50') || (has(c, WEIGHT_LOSS) && 'weight loss') || (has(c, BLEEDING) && 'rectal bleeding') || null },
  { condition: 'constipation', tests: ['Colonoscopy'], when: (c) =>
    (c.ageY !== null && c.ageY > 50 && 'age >50') || (has(c, WEIGHT_LOSS) && 'weight loss') || (has(c, BLEEDING) && 'rectal bleeding') ||
    (has(c, /anaemia|anemia|pallor|রক্তশূন্য/) && 'anaemia') || null },
  { condition: 'low-back-pain', tests: ['MRI of L/S spine'], when: (c) =>
    (has(c, /saddle|bladder|bowel|incontinence|urinary retention|পেশাব (আটকে|ধরে রাখতে)|পায়খানার বেগ/) && 'saddle numbness / bladder-bowel change') || null },
];

/** Tests wanted for these diagnoses and this patient, each with why */
export function wantedTests(diagnoses: Diagnosis[], patient: Patient, now = new Date()): Wanted[] {
  const c = context(patient, now);
  const out = new Map<string, string>();
  for (const d of diagnoses) {
    for (const r of RULES) {
      if (r.condition !== d.id) continue;
      const reason = r.when(c);
      if (reason) r.tests.forEach((t) => out.has(t) || out.set(t, reason));
    }
  }
  return [...out].map(([test, reason]) => ({ test, reason }));
}

/** Tests the red flags of these conditions call for, whether or not this patient meets them yet — shown at the top of the test list */
export function redFlagTests(diagnoses: Diagnosis[]): string[] {
  const ids = new Set(diagnoses.map((d) => d.id).filter(Boolean));
  return [...new Set(RULES.filter((r) => ids.has(r.condition)).flatMap((r) => r.tests))];
}
