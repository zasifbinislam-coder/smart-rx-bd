/** Type Bangla with an English keyboard (Avro-style): "harun" → "হারুন". */

type Kind = 'c' | 'v' | 's';
const T: Record<string, [Kind, string, string?]> = {
  // consonants
  k: ['c', 'ক'], kh: ['c', 'খ'], g: ['c', 'গ'], gh: ['c', 'ঘ'], Ng: ['c', 'ঙ'],
  c: ['c', 'চ'], ch: ['c', 'চ'], chh: ['c', 'ছ'], j: ['c', 'জ'], jh: ['c', 'ঝ'],
  T: ['c', 'ট'], Th: ['c', 'ঠ'], D: ['c', 'ড'], Dh: ['c', 'ঢ'], N: ['c', 'ণ'],
  t: ['c', 'ত'], th: ['c', 'থ'], d: ['c', 'দ'], dh: ['c', 'ধ'], n: ['c', 'ন'],
  p: ['c', 'প'], ph: ['c', 'ফ'], f: ['c', 'ফ'], b: ['c', 'ব'], bh: ['c', 'ভ'], v: ['c', 'ভ'], m: ['c', 'ম'],
  z: ['c', 'য'], Z: ['c', 'য'], r: ['c', 'র'], l: ['c', 'ল'], sh: ['c', 'শ'], S: ['c', 'শ'], Sh: ['c', 'ষ'], s: ['c', 'স'],
  h: ['c', 'হ'], R: ['c', 'ড়'], Rh: ['c', 'ঢ়'], y: ['c', 'য়'], q: ['c', 'ক'], x: ['c', 'ক্স'],
  // vowels: independent form, then the sign that follows a consonant
  o: ['v', 'অ', ''], a: ['v', 'আ', 'া'], i: ['v', 'ই', 'ি'], ii: ['v', 'ঈ', 'ী'], I: ['v', 'ঈ', 'ী'],
  u: ['v', 'উ', 'ু'], uu: ['v', 'ঊ', 'ূ'], U: ['v', 'ঊ', 'ূ'], e: ['v', 'এ', 'ে'], oi: ['v', 'ঐ', 'ৈ'],
  O: ['v', 'ও', 'ো'], ou: ['v', 'ঔ', 'ৌ'], rri: ['v', 'ঋ', 'ৃ'],
  // signs
  ng: ['s', 'ং'], ':': ['s', 'ঃ'], '^': ['s', 'ঁ'], '.': ['s', '।'],
};
const HASANTA = '্';

function match(src: string, i: number): [string, [Kind, string, string?]] | null {
  for (const lower of [false, true]) {
    for (let len = 3; len >= 1; len--) {
      let s = src.slice(i, i + len);
      if (s.length < len) continue;
      if (lower) s = s.toLowerCase();
      if (T[s]) return [s, T[s]];
    }
  }
  return null;
}

export function banglish(src: string): string {
  // "Dr." is the title, not দ্র
  src = src.replace(/(^|\s)[Dd]r\.(?=\s|$)/g, '$1ডাঃ');
  let out = '';
  let afterConsonant = false;
  let i = 0;
  while (i < src.length) {
    // the first capital of a word is just a capital ("Harun"), not a special letter
    const atWordStart = i === 0 || /\s/.test(src[i - 1]);
    if (atWordStart && /[A-Z]/.test(src[i])) src = src.slice(0, i) + src[i].toLowerCase() + src.slice(i + 1);
    const m = match(src, i);
    if (!m) { out += src[i]; afterConsonant = false; i++; continue; }
    const [tok, [kind, a, b]] = m;
    if (tok === '.' && !/\s|$/.test(src[i + 1] ?? ' ')) { out += '.'; afterConsonant = false; i++; continue; }
    if (kind === 'c') {
      if (afterConsonant) out += HASANTA;
      out += tok === 'y' && afterConsonant ? 'য' : a;
      afterConsonant = true;
    } else if (kind === 'v') {
      out += afterConsonant ? b : a;
      afterConsonant = false;
    } else {
      out += a;
      afterConsonant = false;
    }
    i += tok.length;
  }
  return out;
}
