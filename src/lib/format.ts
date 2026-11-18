import type { Patient, RxItem, VisitType } from '../types';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
export const toBnDigits = (s: string) => s.replace(/[0-9]/g, (d) => BN_DIGITS[+d]);

export const UNIT_LABEL: Record<string, { bn: string; en: string }> = {
  tsf: { bn: 'চামচ', en: 'tsf' },
  puff: { bn: 'চাপ', en: 'puff' },
  drop: { bn: 'ফোঁটা', en: 'drop' },
  sachet: { bn: 'প্যাকেট', en: 'sachet' },
  application: { bn: 'বার', en: 'application' },
  ml: { bn: 'মি.লি.', en: 'ml' },
};

/** Age in years from the age field and its unit; NaN when no age was entered */
export const ageInYears = (p: Pick<Patient, 'age' | 'ageUnit'>) => {
  const n = parseFloat(p.age);
  return p.ageUnit === 'M' ? n / 12 : p.ageUnit === 'D' ? n / 365 : n;
};

export const AGE_UNIT_LABEL: Record<Patient['ageUnit'], { bn: string; en: string }> = {
  Y: { bn: 'বছর', en: 'Y' }, M: { bn: 'মাস', en: 'M' }, D: { bn: 'দিন', en: 'D' },
};

// Market dosage forms are verbose ("Capsule (Delayed Release)", "IM/IV Injection"); the pad uses the usual short forms.
// First match wins, so route-specific patterns come before generic ones.
const FORM_ABBR: [RegExp, string][] = [
  [/(eye|ophthalmic).*(ointment|gel)/i, 'Eye Oint.'], [/eye|ophthalmic/i, 'Eye Drop'], [/\bear\b|otic/i, 'Ear Drop'],
  [/nasal spray/i, 'Nasal Spray'], [/nasal/i, 'Nasal Drop'], [/inhalation capsule|rotacap/i, 'Inh. Cap.'],
  [/nebuli[sz]er|respirator/i, 'Neb.'], [/inhal/i, 'Inh.'], [/inject|infusion|\b(iv|im|sc)\b/i, 'Inj.'],
  [/suppositor/i, 'Supp.'], [/vaginal/i, 'Vag.'], [/capsule/i, 'Cap.'], [/tablet/i, 'Tab.'], [/syrup/i, 'Syr.'],
  [/suspension/i, 'Susp.'], [/drops/i, 'Drop'], [/solution/i, 'Sol.'], [/sachet|powder|granule/i, 'Sachet'],
  [/ointment/i, 'Oint.'], [/cream/i, 'Cream'], [/gel/i, 'Gel'], [/lotion/i, 'Lotion'],
];

export const formAbbr = (form: string) => FORM_ABBR.find(([re]) => re.test(form))?.[1] ?? form;

/** "7 days" → "৭ দিন", "Continue" → "চলবে" etc. Unknown text passes through with Bangla digits. */
export function durationBn(d: string) {
  const s = d.trim();
  const lower = s.toLowerCase();
  const fixed: Record<string, string> = {
    continue: 'চলবে', 'as needed': 'প্রয়োজন হলে', 'single dose': 'একবার', sos: 'প্রয়োজন হলে',
  };
  if (fixed[lower]) return fixed[lower];
  const m = lower.match(/^(\d+(?:\.\d+)?)\s*(day|days|week|weeks|month|months|year|years)$/);
  if (m) {
    const unit = m[2].startsWith('day') ? 'দিন' : m[2].startsWith('week') ? 'সপ্তাহ' : m[2].startsWith('month') ? 'মাস' : 'বছর';
    return `${toBnDigits(m[1])} ${unit}`;
  }
  return toBnDigits(s);
}

function frequencyBn(f: string) {
  return toBnDigits(
    f.replace(/\(weekly\)/i, '(সপ্তাহে)').replace(/\bSOS\b/i, 'প্রয়োজনে').replace(/puffs?/i, 'চাপ')
      .replace(/after each loose stool/i, 'প্রতিবার পাতলা পায়খানার পর'),
  );
}

const SLOTS = {
  bn: { 3: ['সকাল', 'দুপুর', 'রাত'], 4: ['সকাল', 'দুপুর', 'বিকাল', 'রাত'] },
  en: { 3: ['Morning', 'Noon', 'Night'], 4: ['Morning', 'Noon', 'Evening', 'Night'] },
} as const;

/** "1+0+1" → "সকাল-রাতে ১টি করে" / "Morning, Night — 1 each"; null when it is not a plain 3- or 4-slot pattern */
export function doseWords(freq: string, unit: string | undefined, lang: 'bn' | 'en'): string | null {
  if (!/^[\d½¼.]+(\+[\d½¼.]+){2,3}$/.test(freq.trim())) return null;
  const qty = freq.trim().split('+');
  const names: readonly string[] = SLOTS[lang][qty.length as 3 | 4];
  const taken = qty.map((q, i) => ({ q, name: names[i] })).filter(({ q }) => parseFloat(q) > 0 || q === '½' || q === '¼');
  if (!taken.length) return null;
  const bn = lang === 'bn';
  const u = unit ?? (bn ? 'টি' : '');
  const amount = (q: string) => (bn ? `${toBnDigits(q)}${u.startsWith('টি') ? u : ` ${u}`}` : `${q}${u ? ` ${u}` : ''}`);
  const same = taken.every((t) => t.q === taken[0].q);
  if (same) {
    const when = bn ? `${taken.map((t) => t.name).join('-')}ে` : taken.map((t) => t.name).join(', ');
    return bn ? `${when} ${amount(taken[0].q)} করে` : `${when} — ${amount(taken[0].q)} each`;
  }
  return taken.map((t) => (bn ? `${t.name}ে ${amount(t.q)}` : `${t.name} ${amount(t.q)}`)).join(', ');
}

const INSTRUCTION_EN: Record<string, string> = {
  'খাবারের পর': 'After meals', 'রাতে ঘুমানোর আগে': 'At bedtime', 'খাবারের ৩০ মিনিট আগে': '30 min before meals',
  'খাবারের ১ ঘণ্টা আগে বা ২ ঘণ্টা পরে': '1 h before or 2 h after meals', 'খাবারের ১ ঘণ্টা পর': '1 h after meals',
  'সকালে খাবারের পর': 'After breakfast', 'দুপুরে খাবারের পর': 'After lunch', 'রাতে খাবারের পর': 'After dinner',
  'শ্বাসকষ্ট হলে': 'If breathless', 'ব্যথা হলে, খাবারের পর': 'If pain, after meals', 'সকালের নাস্তার আগে': 'Before breakfast',
  'খাবারের সাথে/পরপরই': 'With or just after meals', 'আক্রান্ত স্থানে পাতলা করে লাগাবেন': 'Apply a thin layer to the affected area',
  'চুলকানির স্থানে লাগাবেন': 'Apply to the itchy area', 'ব্যবহারের পর কুলি করবেন': 'Rinse mouth after use',
  'প্রতি চোখে ১ ফোঁটা করে': '1 drop in each eye', 'রাতে খাবারের পর চিবিয়ে': 'Chew after dinner',
  'সকালে খালি পেটে, নাস্তার ৩০ মিনিট আগে': 'Empty stomach in the morning, 30 min before breakfast',
};
/** The stock instruction in English; anything the doctor typed themselves is left as written */
const instructionFor = (s: string, lang: 'bn' | 'en') => (lang === 'en' ? INSTRUCTION_EN[s.trim()] ?? s : s);

/** Dose line as printed under each Rx item. `style` words spells the pattern out ("সকাল-রাতে ১টি করে"). */
export function doseLine(item: RxItem, lang: 'bn' | 'en', style: 'pattern' | 'words' = 'pattern') {
  const unit = item.unit && UNIT_LABEL[item.unit];
  const isPattern = /^[\d½¼.]+(\+[\d½¼.]+)+$/.test(item.frequency.trim());
  const freq = lang === 'bn' ? frequencyBn(item.frequency) : item.frequency;
  const unitTxt = unit && isPattern ? ` ${lang === 'bn' ? unit.bn : unit.en}` : '';
  const dur = item.duration ? (lang === 'bn' ? durationBn(item.duration) : item.duration) : '';
  const spelled = style === 'words' ? doseWords(item.frequency, unit ? unit[lang] : undefined, lang) : null;
  return [spelled ?? freq + unitTxt, instructionFor(item.instruction, lang), dur].filter(Boolean).join('  —  ');
}

/** Long multi-ingredient strengths / generics (registry multivitamins list every component) shortened for display */
export const shortStrength = (s: string, max = 3) => {
  const parts = s.split('+');
  return parts.length > max ? `${parts.slice(0, 2).join('+')}+…` : s;
};
export const shortGeneric = (g: string, max = 3) => {
  const parts = g.split(' + ');
  return parts.length > max ? `${parts.slice(0, 2).join(' + ')} + … (${parts.length} ingredients)` : g;
};

export const VISIT_TYPES: { id: VisitType; en: string; bn: string }[] = [
  { id: 'new', en: 'New patient', bn: 'নতুন রোগী' },
  { id: 'followup', en: 'Follow-up', bn: 'ফলো-আপ' },
  { id: 'report', en: 'Report', bn: 'রিপোর্ট দেখানো' },
];
export const visitLabel = (t: VisitType | undefined) => VISIT_TYPES.find((v) => v.id === t)?.en ?? 'New patient';

/** The doctor's fee for a visit type, as the patient field holds it ('' when none is set) */
export const feeFor = (fees: Partial<Record<VisitType, number>> | undefined, t: VisitType) => (fees?.[t] ? String(fees[t]) : '');

export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const fmtDate = (iso: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const FREQUENCY_PRESETS = ['1+0+1', '1+1+1', '1+0+0', '0+0+1', '0+1+0', '1+1+1+1', '2+0+2', '½+0+½', '2+2+2', 'SOS'];
export const DURATION_PRESETS = ['3 days', '5 days', '7 days', '10 days', '14 days', '1 month', '3 months', 'Continue', 'As needed'];
export const INSTRUCTION_PRESETS = [
  'খাবারের পর', 'খাবারের ৩০ মিনিট আগে', 'খাবারের আগে', 'খাবারের সাথে', 'সকালে খালি পেটে',
  'রাতে ঘুমানোর আগে', 'খাবারের ১ ঘণ্টা আগে বা ২ ঘণ্টা পরে', 'জ্বর/ব্যথা থাকলে', 'প্রয়োজন হলে',
];
export const BEFORE_MEAL = 'খাবারের ৩০ মিনিট আগে';
export const AFTER_MEAL = 'খাবারের পর';

/** "Seclo 20" + "20 mg" → "Seclo 20 mg"; "Napa Extend" + "665 mg" → "Napa Extend 665 mg" */
export function brandWithStrength({ brand, strength: s }: RxItem) {
  if (!s || s === 'Herbal' || brand.includes(s)) return brand;
  // Combination / per-volume strengths: only spell them out when the brand name carries no number of its own, and
  // never for 4+ ingredient products (multivitamins) where nobody writes the strength on a prescription
  if (s.split('+').length > 3) return brand;
  if (/[+/]/.test(s)) return /\d/.test(brand) ? brand : `${brand} ${s}`;
  const num = s.match(/^[\d.]+/)?.[0];
  const re = num && new RegExp(`\\b${num.replace('.', '\\.')}\\b`);
  return re && re.test(brand) ? brand.replace(re, s) : `${brand} ${s}`;
}

