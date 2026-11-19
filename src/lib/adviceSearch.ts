import { banglish } from './banglish';
import { ADVICE_CATALOG, ALL_ADVICE, CONDITION_TOPICS, T } from './adviceCatalog';
import type { Condition } from '../types';

/**
 * Words (English, Banglish or Bangla) a doctor may type for a topic; the curated conditions' own names, Bangla aliases
 * and keywords are added on top (see buildAdviceSearch), so "dengue", "heartburn" or "গ্যাস্ট্রিক" all land on the right topic.
 */
const TOPIC_WORDS: Record<string, string[]> = {
  [T.dm]: ['diabetes', 'diabetic', 'dm', 'sugar', 'shugar', 'insulin', 'madhumeho', 'ডায়াবেটিস', 'সুগার', 'বহুমূত্র', 'ইনসুলিন'],
  [T.bp]: ['bp', 'htn', 'hypertension', 'pressure', 'presher', 'blood pressure', 'heart', 'hridrog', 'cardiac', 'ihd', 'angina', 'cholesterol', 'lipid', 'stroke', 'প্রেসার', 'রক্তচাপ', 'হার্ট', 'হৃদরোগ', 'কোলেস্টেরল'],
  [T.resp]: ['cough', 'kashi', 'cold', 'sardi', 'shordi', 'asthma', 'hapani', 'pneumonia', 'bronchitis', 'tonsil', 'throat', 'gola', 'sinus', 'flu', 'rhinitis', 'dust allergy', 'breath', 'shash', 'কাশি', 'সর্দি', 'হাঁপানি', 'গলা', 'শ্বাস', 'নিউমোনিয়া'],
  [T.fever]: ['fever', 'jor', 'jwor', 'jar', 'dengue', 'typhoid', 'viral', 'malaria', 'chikungunya', 'infection', 'জ্বর', 'ডেঙ্গু', 'টাইফয়েড', 'সংক্রমণ'],
  [T.gut]: ['gas', 'gastric', 'acidity', 'acid', 'ulcer', 'gerd', 'heartburn', 'diarrhoea', 'diarrhea', 'loose motion', 'dayria', 'vomiting', 'bomi', 'constipation', 'kosthokathinno', 'piles', 'haemorrhoids', 'ibs', 'worm', 'krimi', 'amoeba', 'stomach', 'pet', 'পেট', 'গ্যাস', 'গ্যাস্ট্রিক', 'পাইলস', 'ডায়রিয়া', 'কোষ্ঠকাঠিন্য', 'কৃমি', 'বমি'],
  [T.uti]: ['uti', 'urine', 'urinary', 'prosrab', 'burning urine', 'kidney', 'bladder', 'প্রস্রাব', 'মূত্র', 'কিডনি'],
  [T.head]: ['headache', 'matha', 'matha betha', 'migraine', 'vertigo', 'dizzy', 'dizziness', 'matha ghora', 'insomnia', 'ghum', 'sleep', 'anxiety', 'depression', 'tension', 'stress', 'neuropathy', 'nerve', 'mathabetha', 'মাথা', 'মাথাব্যথা', 'মাইগ্রেন', 'ঘুম', 'দুশ্চিন্তা', 'স্নায়ু'],
  [T.bone]: ['back pain', 'low back', 'komor', 'knee', 'hatu', 'arthritis', 'joint', 'oa', 'osteoarthritis', 'spondylosis', 'neck pain', 'pain', 'bethha', 'bone', 'hater', 'কোমর', 'হাঁটু', 'ব্যথা', 'জোড়া', 'হাড়'],
  [T.skin]: ['skin', 'tinea', 'dad', 'fungal', 'itching', 'itch', 'chulkani', 'urticaria', 'rash', 'eczema', 'allergy', 'eye', 'conjunctivitis', 'chokh', 'ত্বক', 'চুলকানি', 'দাদ', 'চোখ', 'এলার্জি'],
  [T.child]: ['child', 'children', 'baby', 'infant', 'kids', 'shishu', 'bachcha', 'paediatric', 'pediatric', 'শিশু', 'বাচ্চা'],
  'গর্ভাবস্থা ও নারী · Women': ['pregnancy', 'pregnant', 'garbho', 'garbhaboshtha', 'women', 'woman', 'periods', 'menstruation', 'masik', 'breastfeeding', 'delivery', 'গর্ভাবস্থা', 'গর্ভবতী', 'মাসিক', 'নারী'],
  'ওষুধ খাওয়ার নিয়ম · Using medicines': ['medicine', 'medicines', 'drug', 'antibiotic', 'ushudh', 'oushudh', 'tablet', 'injection', 'ওষুধ', 'এন্টিবায়োটিক'],
  'জরুরি সতর্কতা · Warning signs': ['emergency', 'warning', 'danger', 'jaruri', 'urgent', 'জরুরি', 'সতর্ক'],
  [T.diet]: ['diet', 'food', 'khabar', 'nutrition', 'weight', 'obesity', 'mota', 'salt', 'lobon', 'খাবার', 'ওজন', 'লবণ', 'মোটা'],
  'প্রতিরোধ ও জীবনযাপন · Prevention': ['prevention', 'vaccine', 'tika', 'lifestyle', 'exercise', 'smoking', 'টিকা', 'ব্যায়াম', 'ধূমপান'],
  'সাধারণ · General': ['general', 'common', 'routine', 'সাধারণ'],
};

const norm = (s: string) => s.toLowerCase().trim();

/**
 * Builds the advice search. A query matches (1) advice lines that contain it, as typed or as Bangla typed with English
 * keys ("pani" → পানি), and (2) every line of a topic one of whose words starts with a word of the query. Lines
 * containing the query come first, then the topic's lines in catalogue order. Pass the doctor's own lines to match on text too.
 */
export function buildAdviceSearch(conditions: Condition[] = []) {
  const words = new Map<string, string[]>(Object.entries(TOPIC_WORDS).map(([t, w]) => [t, w.map(norm)]));
  for (const c of conditions) {
    for (const topic of CONDITION_TOPICS[c.id] ?? []) {
      words.get(topic)?.push(...[c.name, ...c.bangla_aliases, ...c.keywords].map(norm));
    }
  }

  return function search(query: string, own: string[] = []): string[] {
    const q = norm(query);
    if (!q) return [];
    const qWords = q.split(/\s+/).filter(Boolean);
    const bn = /[a-z]/i.test(q) ? banglish(query.trim()) : '';
    const pool = [...new Set([...own, ...ALL_ADVICE])];
    const direct = pool.filter((l) => {
      const low = l.toLowerCase();
      return low.includes(q) || (bn.length >= 2 && l.includes(bn)) || qWords.every((w) => w.length >= 2 && low.includes(w));
    });
    const hitTopics = [...words].filter(([, kws]) =>
      kws.some((kw) => kw.includes(q) || qWords.some((w) => w.length >= 2 && kw.split(/\s+/).some((k) => k.startsWith(w))))).map(([t]) => t);
    const viaTopic = hitTopics.flatMap((t) => ADVICE_CATALOG[t] ?? []);
    return [...new Set([...direct, ...viaTopic])];
  };
}
