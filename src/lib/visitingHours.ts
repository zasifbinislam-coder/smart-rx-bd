const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const bn = (n: number) => String(n).replace(/\d/g, (d) => BN_DIGITS[+d]);

export const DAYS = ['শনিবার', 'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার'];

/** Minutes from midnight in half-hour steps */
export const SLOTS = Array.from({ length: 48 }, (_, i) => i * 30);

function period(h: number) {
  if (h >= 4 && h < 6) return 'ভোর';
  if (h >= 6 && h < 12) return 'সকাল';
  if (h >= 12 && h < 15) return 'দুপুর';
  if (h >= 15 && h < 18) return 'বিকাল';
  if (h === 18) return 'সন্ধ্যা';
  return 'রাত';
}

/** 1080 → "সন্ধ্যা ৬টা", 570 → "সকাল ৯:৩০টা" */
export function timeLabel(min: number) {
  const h = Math.floor(min / 60), m = min % 60;
  const h12 = h % 12 || 12;
  return `${period(h)} ${bn(h12)}${m ? `:${bn(m)}` : ''}টা`;
}

const SHORT = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র'];
/** Saturday … Friday, the order of a Bangladeshi week */
export const WEEK = DAYS.map((full, i) => ({ full, short: SHORT[i] }));

/** The days written after the time: "প্রতিদিন", "শুক্রবার বন্ধ", "শনিবার – বৃহস্পতিবার" or "শনি, সোম, বুধ" */
export function daysLabel(open: number[]): string {
  const d = [...new Set(open)].sort((a, b) => a - b);
  if (d.length === 7) return 'প্রতিদিন';
  if (d.length === 6) return `${DAYS[[0, 1, 2, 3, 4, 5, 6].find((i) => !d.includes(i))!]} বন্ধ`;
  if (d.length >= 3 && d[d.length - 1] - d[0] === d.length - 1) return `${DAYS[d[0]]} – ${DAYS[d[d.length - 1]]}`;
  return d.map((i) => SHORT[i]).join(', ');
}

export function parseDays(label: string): number[] | null {
  if (label === 'প্রতিদিন') return [0, 1, 2, 3, 4, 5, 6];
  const closed = /^(.+) বন্ধ$/.exec(label);
  if (closed) { const i = DAYS.indexOf(closed[1]); return i < 0 ? null : [0, 1, 2, 3, 4, 5, 6].filter((x) => x !== i); }
  const range = /^(.+) – (.+)$/.exec(label);
  if (range) {
    const a = DAYS.indexOf(range[1]), b = DAYS.indexOf(range[2]);
    return a < 0 || b < 0 || b < a ? null : Array.from({ length: b - a + 1 }, (_, k) => a + k);
  }
  const list = label.split(', ').map((x) => SHORT.indexOf(x));
  return list.length && list.every((i) => i >= 0) ? list : null;
}

export function formatHours(from: number, to: number, open: number[]) {
  return `${timeLabel(from)} – ${timeLabel(to)}${open.length ? ` (${daysLabel(open)})` : ''}`;
}

/** Reads back a string made by formatHours (or the older "… (শুক্রবার বন্ধ)"); null for hand-typed text */
export function parseHours(text: string): { from: number; to: number; open: number[] } | null {
  const m = /^(.+?) – (.+?)(?: \((.+)\))?$/.exec(text.trim());
  if (!m) return null;
  const from = SLOTS.find((s) => timeLabel(s) === m[1]);
  const to = SLOTS.find((s) => timeLabel(s) === m[2]);
  if (from === undefined || to === undefined) return null;
  const open = m[3] ? parseDays(m[3]) : [];
  return open ? { from, to, open } : null;
}
