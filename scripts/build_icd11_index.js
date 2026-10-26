#!/usr/bin/env node
/**
 * Builds public/icd11-index.json — every WHO ICD-11 MMS diagnosis, linked (where possible) to the app's medicine
 * knowledge: a curated condition card or one of the indication terms in seeds/indication_lexicon.json.
 *
 *   node scripts/build_icd11_index.js            # reads data/icd11/icd11_mms.json (npm run fetch:icd11)
 *
 * Linking matches the ICD title against curated-condition keywords and lexicon synonyms; the longest (most specific)
 * match wins, so "Typhoid fever" links to typhoid rather than to fever. Titles and codes are kept exactly as WHO
 * publishes them (ICD-11 licence: CC BY-ND 3.0 IGO — no modification, cite WHO).
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileLexicon } from './build_medex_index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const src = path.resolve(opt('--in', path.join(ROOT, 'data/icd11/icd11_mms.json')));
const out = path.resolve(opt('--out', path.join(ROOT, 'public/icd11-index.json')));

const snap = JSON.parse(readFileSync(src, 'utf8'));
const lexicon = JSON.parse(readFileSync(path.join(ROOT, 'seeds/indication_lexicon.json'), 'utf8'));
const seed = JSON.parse(readFileSync(path.join(ROOT, 'seeds/bd_medicines.json'), 'utf8'));
const terms = compileLexicon(lexicon);

// curated conditions match on their English name parts and keywords (word-bounded)
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const conditionMatchers = seed.conditions.map((c) => {
  // the name without its bracketed qualifier ("Osteoarthritis (Knee)" → "osteoarthritis", not "knee"), split on "/"
  const nameParts = c.name.replace(/\(.*?\)/g, '').split('/');
  const words = [...nameParts, ...c.keywords].map((w) => w.trim().toLowerCase()).filter((w) => w.length >= 4);
  return { id: c.id, phrases: [...new Set(words)].map((w) => ({ w, re: new RegExp(`(?<![\\w-])${esc(w)}(?:e?s)?(?![\\w-])`, 'i') })) };
});

// Links that would be clinically wrong even though the words match (title → true blocks the link)
const BENIGN = /\bbenign\b|uncertain behaviour|in situ/i; // benign tumours are not treated with chemotherapy
const NO_LINK = {
  cancer: (t) => BENIGN.test(t), 'breast-cancer': (t) => BENIGN.test(t), 'lung-cancer': (t) => BENIGN.test(t),
  'colorectal-cancer': (t) => BENIGN.test(t), 'prostate-cancer': (t) => BENIGN.test(t),
  // "abscess" means skin only when the site is skin / soft tissue (a brain abscess is not a skin infection)
  'skin-infection': (t) => /abscess/i.test(t) && !/skin|cutaneous|soft tissue|breast|axill|buttock|perianal|limb|trunk|face|neck/i.test(t),
  // pregnancy codes are about the pregnancy's problems, not supplements — link only routine antenatal care
  'pregnancy-support': (t) => !/supervision of (normal )?pregnancy|antenatal|lactation/i.test(t),
};
// Single generic words link only when they are the subject (short title or first word): "Typhus fever" is not viral fever
const WEAK_WORDS = new Set(['fever', 'pain', 'rash', 'arthritis', 'abscess', 'bleeding', 'cough', 'allergy', 'infection', 'oedema', 'edema', 'headache', 'wound', 'wounds', 'burns']);
const weakInContext = (phrase, title) => {
  const p = phrase.toLowerCase().replace(/e?s$/, '');
  if (!WEAK_WORDS.has(p) && !WEAK_WORDS.has(phrase.toLowerCase())) return false;
  const words = title.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  return words.length > 2 && !words[0].startsWith(p);
};

/** Best link for a title: [kind, id] where kind is 'c' (curated condition) or 't' (indication term), or null */
function link(title) {
  let best = null;
  const consider = (kind, id, len) => {
    if (!best || len > best.len || (len === best.len && kind === 'c' && best.kind === 't')) best = { kind, id, len };
  };
  for (const c of conditionMatchers) for (const { w, re } of c.phrases) if (re.test(title) && !weakInContext(w, title)) consider('c', c.id, w.length);
  for (const t of terms) {
    const masked = t.mask ? title.replace(t.mask, ' ') : title;
    t.re.lastIndex = 0;
    const m = masked.match(t.re);
    if (m) {
      // a term linked to a curated condition opens that condition's card
      if (NO_LINK[t.id]?.(title) || weakInContext(m[0], title)) continue;
      if (t.condition_id) consider('c', t.condition_id, m[0].length);
      else consider('t', t.id, m[0].length);
    }
  }
  return best ? [best.kind, best.id] : null;
}

const DIAGNOSTIC = (cls) => !/substance|extension|medicament|chapter|block/i.test(cls);
// Chapter 26 traditional-medicine patterns ("… (TM1)") are not used in allopathic prescribing — left out of the list
const TRADITIONAL = /\((TM1|TM2)\)/;
// Chapter 19 perinatal / neonatal conditions (codes K…) stay searchable but get no link: adult drug lists don't apply
const NEONATAL = (code) => /^K[A-D]/.test(code);
// Chapter 23 external causes ("Intentional self-harm by … opioids") describe how harm happened, not what to prescribe
const EXTERNAL_CAUSE = (code) => /^P[A-L]/.test(code);
// Chapter 20 developmental anomalies (codes L…) get no adult drug links either
const CONGENITAL = (code) => /^L[A-D]/.test(code);
// Chapter 24 "factors influencing health" (codes Q…: history of, screening, need for…) link only to vaccines / contraception
const FACTORS = (code) => /^Q[A-F]/.test(code);
const entries = [];
const classes = new Map();
for (const [code, title, cls, leaf, residual] of snap.concepts) {
  classes.set(cls, (classes.get(cls) ?? 0) + 1);
  if (!DIAGNOSTIC(cls) || !title || TRADITIONAL.test(title)) continue;
  let l = NEONATAL(code) || EXTERNAL_CAUSE(code) || CONGENITAL(code) ? null : link(title);
  if (l && FACTORS(code) && !['vaccine', 'contraception', 'pregnancy-support'].includes(l[1])) l = null;
  // compact row: [code, title, link kind ('c' | 't' | ''), link id, residual (1 = "other / unspecified")]
  entries.push([code, title, l?.[0] ?? '', l?.[1] ?? '', residual]);
}
entries.sort((a, b) => a[0].localeCompare(b[0]));
const content = { entries };
const index = {
  meta: {
    version: createHash('sha1').update(JSON.stringify(content)).digest('hex').slice(0, 12),
    source: snap.meta.source, license: snap.meta.license, fetched: snap.meta.fetched,
    counts: { diagnoses: entries.length, linked: entries.filter((e) => e[2]).length },
  },
  ...content,
};
writeFileSync(out, JSON.stringify(index));
console.log(`classes in snapshot: ${[...classes].map(([c, n]) => `${c} ${n}`).join(', ')}`);
console.log(`✓ ${path.relative(process.cwd(), out)}: ${entries.length} diagnoses, ${index.meta.counts.linked} linked to medicine knowledge (${(JSON.stringify(index).length / 1024).toFixed(0)} KB)`);
