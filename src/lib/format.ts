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

/** Dose line as printed under each Rx item. */
export function doseLine(item: RxItem, lang: 'bn' | 'en') {
  const unit = item.unit && UNIT_LABEL[item.unit];
  const isPattern = /^[\d½¼.]+(\+[\d½¼.]+)+$/.test(item.frequency.trim());
  const freq = lang === 'bn' ? frequencyBn(item.frequency) : item.frequency;
  const unitTxt = unit && isPattern ? ` ${lang === 'bn' ? unit.bn : unit.en}` : '';
  const dur = item.duration ? (lang === 'bn' ? durationBn(item.duration) : item.duration) : '';
  return [freq + unitTxt, item.instruction, dur].filter(Boolean).join('  —  ');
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
