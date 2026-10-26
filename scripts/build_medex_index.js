#!/usr/bin/env node
/**
 * Builds the drug reverse index the app searches: indication → generics (ranked, tiered) → top brands (by company).
 *
 *   node scripts/build_medex_index.js --csv data/mendeley/bd_medicinal_products.csv
 *   node scripts/build_medex_index.js --medex-dir data/medex --importer seeds/imported_medicines.json
 *
 * Inputs (any combination)
 *   --csv <file>          Brand list in one CSV (generic, brand, dosage form, strength, manufacturer), e.g. the
 *                         CC BY 4.0 "Medicinal Products in Bangladesh" dataset (Mendeley Data, doi:10.17632/zhtvkny53n.1).
 *   --medex-dir <dir>     Medex-format export: medicine.csv (brands) and optionally generic.csv (drug class +
 *                         indications). Headers are matched loosely (brand name / brandName, dosage form / dosageType, …).
 *   --importer <json>     Output of scripts/medex_importer.js (brand records with an `indications` text field).
 *   --dgda <json>         DGDA registry snapshot from scripts/fetch_dgda_registry.js. Products already on a market list
 *                         are de-duplicated (their generic spellings are learned as aliases); the rest are added as
 *                         registry-only brands, ranked after marketed ones. Veterinary products are skipped.
 *
 * Indications come from (strongest evidence wins)
 *   - seeds/generic_knowledge.json: curated generic → indication tiers (3 first-line, 2 alternative, 1 adjunct) and
 *     class; combination products not listed inherit from their components
 *   - route rules: an antibacterial sold as eye drops also treats conjunctivitis, a steroid nasal spray rhinitis, …
 *   - free-text indications from generic.csv / importer output, matched against seeds/indication_lexicon.json
 *
 * Options
 *   --out <path>          default public/medex-index.json (served to the app and precached for offline use)
 *   --lexicon <path>      default seeds/indication_lexicon.json
 *   --knowledge <path>    default seeds/generic_knowledge.json ("none" to disable)
 *   --top-generics <n>    generics kept per indication (default: all — the lists are small)
 *   --top-brands <n>      brands kept per generic per dosage-form group (default 4)
 *   --companies <list>    comma-separated company preference, overrides the built-in ranking
 *   --include-herbal      keep herbal / unani / ayurvedic / homeopathic products (excluded by default)
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPANY_RANK, baseGenericKey, brandKey, formGroup, genericMatchKey, genericTokens, normaliseForm, readTable, sameGenericLoose, shortCompany, slug } from './lib/medex_shared.js';
import { classify } from './lib/classify.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const o = {
    csv: [], medexDir: [], importer: [], dgda: [], out: path.join(ROOT, 'public/medex-index.json'),
    lexicon: path.join(ROOT, 'seeds/indication_lexicon.json'), knowledge: path.join(ROOT, 'seeds/generic_knowledge.json'),
    topGenerics: Infinity, topBrands: 4, companies: COMPANY_RANK, herbal: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => argv[++i];
    if (a === '--csv') o.csv.push(path.resolve(next()));
    else if (a === '--medex-dir') o.medexDir.push(path.resolve(next()));
    else if (a === '--importer') o.importer.push(path.resolve(next()));
    else if (a === '--dgda') o.dgda.push(path.resolve(next()));
    else if (a === '--out') o.out = path.resolve(next());
    else if (a === '--lexicon') o.lexicon = path.resolve(next());
    else if (a === '--knowledge') { const k = next(); o.knowledge = k === 'none' ? null : path.resolve(k); }
    else if (a === '--top-generics') o.topGenerics = +next();
    else if (a === '--top-brands') o.topBrands = +next();
    else if (a === '--companies') o.companies = next().split(',').map((s) => s.trim());
    else if (a === '--include-herbal') o.herbal = true;
    else if (a === '--help' || a === '-h') o.help = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return o;
}

// ---------- 1. Load sources into a common shape ----------
// generics: base generic key → { names: Map(raw name → count), drugClass, indicationNames[], indicationText }
// brands:   [{ srcId, name, key, strength, form, company }]

const BRAND_COLS = {
  id: /^(brand id|id)$/, name: /^(brand name|brandname|brand|name)$/, type: /^type$/, form: /^(dosage form|dosagetype|dosage type|form)$/,
  generic: /^(generic|generic name|genericname)$/, strength: /^strength$/, company: /^(manufacturer|manufacturer name|company)$/,
};
const GENERIC_COLS = {
  name: /^(generic name|genericname|generic|name)$/, drugClass: /^(drug class|drug class name)$/,
  indication: /^(indication|indications|indication name)$/, indicationText: /^(indication description|indications? (text|description))$/,
};
const HERBAL = /herbal|unani|ayurved|homeo/i;
const ROUTE_QUALIFIER = /\s*\((ophthalmic|topical|inhaler|inhalation|nasal|otic|ear|eye|oral gel|oral|vaginal|rectal|dental|injection|systemic|parenteral|cream|ointment)[^)]*\)/gi;

/** Base key for a generic name; spelling variants fold into the first spelling seen (market lists load first). */
function keyFor(generics, name, { fuzzy = false } = {}) {
  generics.canon ??= new Map();
  const base = baseGenericKey(name);
  const match = genericMatchKey(name);
  if (generics.canon.has(match)) return generics.canon.get(match);
  const near = fuzzy ? nearestKnown(generics.canon, base) : null;
  if (near) (generics.typos ??= new Map()).set(base, near);
  generics.canon.set(match, near ?? base);
  return near ?? base;
}

/**
 * Registry typos ("Cynocobalamine", "Enoxaprin", "Tanoxicam"): a known generic that differs in exactly ONE word, by one
 * edit, where that word has 5+ letters and no digits. So "Hepatitis B/A vaccine", "Dextran 40/70", "Insulin"/"Insulin N"
 * and two-edit pairs of different drugs (amlodipine ↔ felodipine) never fold.
 */
const wordForm = (w) => w.replace(/sulph/g, 'sulf').replace(/oe|ae/g, 'e').replace(/e$/, '');
function nearestKnown(canon, base) {
  const words = (k) => k.split(' + ').map((c) => c.split(/\s+/).map(wordForm));
  const mine = words(base);
  const hits = new Set();
  for (const known of new Set(canon.values())) {
    const theirs = words(known);
    if (theirs.length !== mine.length) continue;
    let diffs = 0, ok = true;
    for (let i = 0; i < mine.length && ok; i++) {
      if (theirs[i].length !== mine[i].length) { ok = false; break; }
      for (let j = 0; j < mine[i].length; j++) {
        const [a, b] = [mine[i][j], theirs[i][j]];
        if (a === b) continue;
        if (++diffs > 1 || a.length < 5 || b.length < 5 || /\d/.test(a + b) || !withinOneEdit(a, b)) { ok = false; break; }
      }
    }
    if (ok && diffs === 1) hits.add(known);
  }
  return hits.size === 1 ? [...hits][0] : null;
}

function withinOneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return a === b;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function upsertGeneric(generics, name, opts = {}) {
  const key = keyFor(generics, name, opts);
  if (!generics.has(key)) generics.set(key, { names: new Map(), drugClass: '', indicationNames: [], indicationText: '' });
  const g = generics.get(key);
  g.names.set(name.trim(), (g.names.get(name.trim()) ?? 0) + 1);
  return g;
}

function loadBrandTable(file, generics, brands, opts, report) {
  const med = readTable(readFileSync(file, 'utf8'), BRAND_COLS);
  for (const k of ['name', 'generic']) if (med.missing.includes(k)) throw new Error(`${file}: no "${k}" column`);
  let skipped = 0;
  for (const r of med.rows) {
    if (!r.name || !r.generic) continue;
    if (!opts.herbal && HERBAL.test(r.type)) { skipped++; continue; }
    upsertGeneric(generics, r.generic);
    brands.push({ srcId: r.id, name: r.name, key: keyFor(generics, r.generic), genericName: r.generic, strength: r.strength, form: r.form, company: shortCompany(r.company) });
  }
  report.push(`${path.relative(ROOT, file)}: ${med.rows.length} brand rows${skipped ? ` (${skipped} herbal skipped)` : ''}`);
}

function loadMedexDir(dir, generics, brands, opts, report) {
  const medFile = ['medicine.csv', 'medicines.csv', 'brands.csv'].map((f) => path.join(dir, f)).find(existsSync);
  if (!medFile) throw new Error(`No medicine.csv in ${dir}`);
  loadBrandTable(medFile, generics, brands, opts, report);

  const genFile = path.join(dir, 'generic.csv');
  if (!existsSync(genFile)) return report.push(`  (no generic.csv — indications only from other sources)`);
  const gen = readTable(readFileSync(genFile, 'utf8'), GENERIC_COLS);
  for (const r of gen.rows) {
    if (!r.name) continue;
    const g = upsertGeneric(generics, r.name);
    g.drugClass ||= r.drugClass;
    if (r.indication) g.indicationNames.push(...r.indication.split(/[;,|]/).map((s) => s.trim()).filter(Boolean));
    if (r.indicationText) g.indicationText += ` ${r.indicationText}`;
  }
  report.push(`${path.relative(ROOT, genFile)}: ${gen.rows.length} generics${gen.missing.length ? ` (missing columns: ${gen.missing.join(', ')})` : ''}`);
}

function loadImporter(file, generics, brands, report) {
  const records = JSON.parse(readFileSync(file, 'utf8'));
  for (const r of records) {
    if (!r.brand_name || !r.generic_name) continue;
    const g = upsertGeneric(generics, r.generic_name);
    brands.push({ srcId: r.id, name: r.brand_name, key: keyFor(generics, r.generic_name), genericName: r.generic_name, strength: r.strength, form: r.dosage_form, company: shortCompany(r.company) });
    if (r.indications) g.indicationText += ` ${r.indications}`;
  }
  report.push(`${path.relative(ROOT, file)}: ${records.length} importer records`);
}

// Veterinary products share the DGDA registry with human medicines
const VET_FORM = /bolus|premix|water soluble|intramammary|pour[- ]?on|feed|lick|drench|in-?feed|wsp\b/i;
// "Vet" as a name prefix/suffix (Vetomycin, Loxyvet, Cipro-A Vet) — on the market list only "Bantovet" (human) matches,
// and this rule is applied to registry rows only, where Bantovet is a duplicate of the market product anyway
const VET_NAME = /\bvet|vet\b|animal|poultry|livestock/i;
const VET_DAR = /-077$/; // DGDA category 077 = veterinary (461 of the registry's 467 bolus / water-soluble-powder products)
const VET_COMPANY = /animal health|vet(?:erinary)?\b|agro|poultry|fisheries|livestock/i;

function loadDgda(file, generics, brands, opts, report) {
  const snap = JSON.parse(readFileSync(file, 'utf8'));
  let vet = 0, unparsable = 0;
  for (const [dar, trade, company, form, raw] of snap.products) {
    const [genericPart, strengthPart = ''] = raw.trim().split(/\s{2,}/);
    if (!trade || !genericPart) { unparsable++; continue; }
    if (VET_DAR.test(dar) || VET_FORM.test(form) || VET_NAME.test(trade) || VET_COMPANY.test(company)) { vet++; continue; }
    upsertGeneric(generics, genericPart, { fuzzy: true });
    brands.push({
      srcId: '', name: trade.trim(), key: keyFor(generics, genericPart, { fuzzy: true }), genericName: genericPart, registryOnly: true,
      strength: strengthPart.replace(/\s*\+\s*/g, '+').trim(), form: normaliseForm(form), company: shortCompany(company),
    });
  }
  report.push(`${path.relative(ROOT, file)}: ${snap.products.length} registered products (fetched ${snap.meta.fetched.slice(0, 10)}; ${vet} veterinary and ${unparsable} unparsable skipped)`);
}

// ---------- 2. Indication evidence ----------
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const altFor = (s) => (s.endsWith('*') ? `${esc(s.slice(0, -1))}\\w*` : `${esc(s)}(?:e?s)?`);
const phraseRe = (syns) => new RegExp(`(?<![\\w-])(?:${syns.map(altFor).join('|')})(?![\\w-])`, 'gi');

/**
 * Each term gets a match regex plus a mask of *longer* phrases owned by other terms that contain one of its
 * synonyms, so "pain" does not fire on "neuropathic pain" and "bronchitis" not on "chronic bronchitis".
 */
function compileLexicon(lexicon) {
  const all = lexicon.terms.flatMap((t) => t.synonyms.map((s) => ({ owner: t.id, s: s.replace(/\*$/, '').toLowerCase() })));
  return lexicon.terms.map((t) => {
    const mine = t.synonyms.map((s) => ({ m: s.replace(/\*$/, '').toLowerCase(), stem: s.endsWith('*') }));
    // a stem ("thrombo*") is masked by other terms' words that merely start with it ("thrombocytopenia")
    const contains = (s, { m, stem }) => s !== m && new RegExp(`(^|\\W)${esc(m)}${stem ? '' : '(\\W|$)'}`).test(s);
    const longer = all.filter(({ owner, s }) => owner !== t.id && mine.some((x) => contains(s, x)));
    return { ...t, re: phraseRe(t.synonyms), mask: longer.length ? phraseRe(longer.map((x) => x.s)) : null };
  });
}

const hit = (t, text) => {
  t.re.lastIndex = 0;
  const masked = t.mask ? text.replace(t.mask, ' ') : text;
  return t.re.test(masked);
};

/** Free-text evidence: Map(termId → weight) for one generic. */
function extractIndications(g, terms) {
  const found = new Map();
  const bump = (id, w) => found.set(id, Math.max(found.get(id) ?? 0, w));
  const structured = g.indicationNames.join(' | ');
  const text = g.indicationText.replace(/\s+/g, ' ').trim();
  const firstSentence = text.split(/(?<=[a-z)]{3})\.\s/)[0] ?? '';
  for (const t of terms) {
    if (structured && hit(t, structured)) bump(t.id, 3);
    if (firstSentence && hit(t, firstSentence)) bump(t.id, 2);
    else if (text && hit(t, text)) bump(t.id, 1);
  }
  return found;
}

const SYSTEMIC_ROUTES = new Set(['oral', 'liquid', 'inj', 'inhal']);
const SYSTEMIC_ONLY_TERMS = new Set([
  'septicaemia', 'meningitis', 'pneumonia', 'rti', 'uti', 'typhoid', 'bone-joint-infection', 'gonorrhoea', 'amoebiasis', 'dysentery',
  'diarrhoea', 'cholera', 'h-pylori', 'bronchitis', 'sinusitis', 'pharyngitis', 'malaria', 'tuberculosis', 'arrhythmia', 'hypertension',
  'diabetes', 'dvt', 'thrombosis', 'mi', 'angina', 'asthma', 'copd', 'psychosis', 'epilepsy', 'fever', 'pain',
]);

/** Curated knowledge for a base generic key (spelling-insensitive); combinations fall back to their known components. */
function knowledgeFor(key, K) {
  K.byMatch ??= new Map(Object.entries(K).filter(([k]) => k !== 'byMatch').map(([k, v]) => [genericMatchKey(k), v]));
  const find = (k) => K[k] ?? K.byMatch.get(genericMatchKey(k));
  const own = find(key);
  if (own) return { cls: own.cls, flags: own.flags, ind: Object.entries(own.ind), inherited: false };
  if (!key.includes(' + ')) return null;
  const parts = key.split(' + ').map(find).filter(Boolean);
  if (!parts.length) return null;
  // Vitamin / mineral cocktails are supplements as a whole — a 17-ingredient multivitamin does not treat neuropathy
  // just because it contains B1, B6 and B12; pure B-vitamin combinations keep the B-complex mapping
  const n = key.split(' + ').length;
  if (n >= 4 && parts.filter((p) => p.flags.includes('supplement')).length >= parts.length / 2) {
    const template = parts.every((p) => /vitamin b/i.test(p.cls)) ? find('vitamin b complex') : find('multivitamin multimineral');
    if (template) return { cls: template.cls, flags: template.flags, ind: Object.entries(template.ind), inherited: true };
  }
  const ind = new Map();
  for (const p of parts) for (const [t, tier] of Object.entries(p.ind)) ind.set(t, Math.max(ind.get(t) ?? 0, tier));
  const classes = [...new Set(parts.map((p) => p.cls))];
  return { cls: classes.length === 1 ? classes[0] : `Combination (${classes.join(' + ')})`, flags: [...new Set(parts.flatMap((p) => p.flags))], ind: [...ind], inherited: true };
}

/** Indications implied by the routes a generic is marketed in (an antibacterial eye drop treats conjunctivitis, …). */
function routeEvidence(cls, flags, key, groups, bump) {
  const antibacterial = flags.includes('antibiotic') || /antibacterial|quinolone|cephalosporin|penicillin|macrolide|aminoglycoside|tetracycline|chloramphenicol/i.test(cls);
  if (groups.has('eye')) {
    if (antibacterial) bump('conjunctivitis', 3);
    if (/corticosteroid|nsaid/i.test(cls)) bump('eye-inflammation', 3);
    if (/antihistamine|mast cell/i.test(cls)) bump('allergic-conjunctivitis', 3);
    if (/antiviral/i.test(cls)) bump('herpes', 2);
  }
  if (groups.has('ear') && antibacterial) bump('otitis', 3);
  if (groups.has('nasal')) {
    if (/corticosteroid/i.test(cls)) bump('allergic-rhinitis', 3);
    if (/antihistamine/i.test(cls)) bump('allergic-rhinitis', 2);
    if (/sodium chloride/.test(key)) bump('common-cold', 2);
  }
  if (groups.has('topical')) {
    if (antibacterial) bump('skin-infection', 2);
    if (/antifungal/i.test(cls)) bump('tinea', 2);
    if (/corticosteroid/i.test(cls)) bump('dermatitis', 2);
  }
  if (groups.has('pv-pr') && /antifungal|azole/i.test(cls)) bump('candidiasis', 2);
}

// ---------- 3. Build ----------
function build(opts) {
  const report = [];
  const generics = new Map();
  const rawBrands = [];
  for (const f of opts.csv) loadBrandTable(f, generics, rawBrands, opts, report);
  for (const d of opts.medexDir) loadMedexDir(d, generics, rawBrands, opts, report);
  for (const f of opts.importer) loadImporter(f, generics, rawBrands, report);
  const K = opts.knowledge && existsSync(opts.knowledge) ? JSON.parse(readFileSync(opts.knowledge, 'utf8')).generics : {};
  generics.canon ??= new Map();
  for (const k of Object.keys(K)) if (!generics.canon.has(genericMatchKey(k))) generics.canon.set(genericMatchKey(k), k);
  for (const f of opts.dgda) loadDgda(f, generics, rawBrands, opts, report);
  if (!rawBrands.length) throw new Error('No brand data loaded — pass --csv, --medex-dir, --importer and/or --dgda');
  if (generics.typos?.size) report.push(`  registry spelling corrections: ${generics.typos.size} (e.g. ${[...generics.typos].slice(0, 4).map(([a, b]) => `${a} → ${b}`).join(', ')})`);
  if (process.env.DEBUG_MERGES) console.error(`typos:\n${[...(generics.typos ?? [])].map(([a, b]) => `  ${a} → ${b}`).join('\n')}`);

  // Registry products that are already on a market list are the same product under another generic spelling:
  // learn "registry spelling → market spelling" aliases from them so registry-only products join the same generic row
  const marketByBrand = new Map();
  for (const b of rawBrands) if (!b.registryOnly) {
    const k = brandKey(b.name, b.strength, b.form);
    if (!marketByBrand.has(k)) marketByBrand.set(k, []);
    marketByBrand.get(k).push(b);
  }
  const votes = new Map(); // registry key → Map(market key → count)
  for (const b of rawBrands) if (b.registryOnly) {
    const twin = marketByBrand.get(brandKey(b.name, b.strength, b.form))?.find((m) => m.key === b.key || sameGenericLoose(m.genericName, b.genericName));
    if (!twin) continue;
    b.duplicate = true;
    if (twin.key !== b.key) {
      if (!votes.has(b.key)) votes.set(b.key, new Map());
      votes.get(b.key).set(twin.key, (votes.get(b.key).get(twin.key) ?? 0) + 1);
    }
  }
  // An alias is applied only when it cannot misfile: the registry name is not itself a market generic, is not more
  // specific than the target (Methyl Ergometrine ↛ Ergometrine), matches no other single market generic ("Lamivudine" fits
  // both "…for hepatitis B" and "…for HIV"), and enough of its products matched to make the mapping representative.
  const marketKeys = new Set(rawBrands.filter((b) => !b.registryOnly).map((b) => b.key));
  const regCount = new Map();
  for (const b of rawBrands) if (b.registryOnly) regCount.set(b.key, (regCount.get(b.key) ?? 0) + 1);
  const tokens = (k) => genericTokens(k);
  const parts = (k) => k.split(' + ').length;
  const alias = new Map();
  for (const [k, v] of votes) {
    const [target, n] = [...v].sort((a, b) => b[1] - a[1])[0];
    if (marketKeys.has(k)) continue;
    const kt = tokens(k);
    if (![...kt].every((t) => tokens(target).has(t))) continue;
    const rivals = [...marketKeys].filter((m) => m !== target && parts(m) === parts(k) && [...kt].every((t) => tokens(m).has(t)));
    if (rivals.length) continue;
    if (n < 0.3 * (regCount.get(k) ?? 1)) continue;
    alias.set(k, target);
  }
  if (process.env.DEBUG_MERGES) console.error(`aliases:\n${[...alias].map(([a, b]) => `  ${a} → ${b}`).join('\n')}`);
  let joined = 0;
  for (const b of rawBrands) if (b.registryOnly && !b.duplicate && alias.has(b.key)) { b.key = alias.get(b.key); joined++; }
  if (opts.dgda.length) {
    const dupes = rawBrands.filter((b) => b.duplicate).length;
    report.push(`  registry: ${dupes} already on the market list, ${alias.size} generic spellings aliased (${joined} products re-filed), ${rawBrands.filter((b) => b.registryOnly && !b.duplicate).length} registry-only`);
  }

  const lexicon = JSON.parse(readFileSync(opts.lexicon, 'utf8'));
  const terms = compileLexicon(lexicon);
  const termIds = new Set(terms.map((t) => t.id));
  if (opts.knowledge && existsSync(opts.knowledge)) report.push(`${path.relative(ROOT, opts.knowledge)}: ${Object.keys(K).length} generics`);
  const seed = JSON.parse(readFileSync(path.join(ROOT, 'seeds/bd_medicines.json'), 'utf8'));

  // Curated knowledge: which generics the seed already uses for each condition (ranking boost)
  const seedGenericById = new Map(seed.medicines.map((m) => [m.id, baseGenericKey(m.generic_name)]));
  const curated = new Map(); // conditionId → Set(base generic key)
  for (const r of seed.condition_medicine_map) {
    if (!curated.has(r.disease_id)) curated.set(r.disease_id, new Set());
    curated.get(r.disease_id).add(seedGenericById.get(r.medicine_id));
  }

  // Display name (most common raw spelling, then shortest) and a unique id per generic
  const gidByKey = new Map();
  const usedGid = new Set();
  for (const [key, g] of generics) {
    // Route qualifiers ("(Ophthalmic)", "(Topical)", …) are dropped: one generic row covers every route it is sold in
    const spellings = new Map();
    for (const [raw, n] of g.names) {
      const clean = raw.replace(ROUTE_QUALIFIER, '').replace(/\s+/g, ' ').trim() || raw;
      spellings.set(clean, (spellings.get(clean) ?? 0) + n);
    }
    g.name = [...spellings.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0];
    let gid = slug(g.name) || slug(key);
    for (let n = 2; usedGid.has(gid); n++) gid = `${slug(g.name)}-${n}`;
    usedGid.add(gid);
    gidByKey.set(key, gid);
  }

  // Brands: dedupe across sources, assign unique ids, group under generics
  const companyScore = (c) => {
    const i = opts.companies.findIndex((x) => x.toLowerCase() === c.toLowerCase() || c.toLowerCase().startsWith(x.toLowerCase()));
    return i < 0 ? 0 : 100 - i * 3;
  };
  const brands = [];
  const seenBrand = new Set();
  const usedId = new Set();
  const brandsByGeneric = new Map();
  for (const b of rawBrands) {
    if (b.duplicate) continue;
    const dedupe = `${brandKey(b.name, b.strength, b.form)}|${b.key}`;
    if (seenBrand.has(dedupe)) continue;
    seenBrand.add(dedupe);
    let id = `mx-${b.srcId && /^\d+$/.test(b.srcId) ? b.srcId : slug(`${b.name}-${b.strength}-${b.form}`)}`;
    if (usedId.has(id)) id = `${id}-${slug(b.company) || 'x'}`;
    for (let n = 2; usedId.has(id); n++) id = `${id}-${n}`;
    usedId.add(id);
    const rec = { id, name: b.name, gid: gidByKey.get(b.key), strength: b.strength, form: b.form, company: b.company, registryOnly: !!b.registryOnly };
    brands.push(rec);
    if (!brandsByGeneric.has(b.key)) brandsByGeneric.set(b.key, []);
    brandsByGeneric.get(b.key).push(rec);
  }

  // Generics: class + flags + regimen, top brands per dosage-form group, indication evidence
  const genericOut = [];
  const evidence = new Map(); // key → Map(termId → weight 1..3)
  const adHoc = new Map(); // unmapped structured indication names → Set(key)
  let fromKnowledge = 0;
  for (const [key, g] of generics) {
    const list = brandsByGeneric.get(key) ?? [];
    if (!list.length) continue;
    const kn = knowledgeFor(key, K);
    if (kn) fromKnowledge++;
    const auto = classify(kn?.cls || g.drugClass, g.name);
    const cls = kn?.cls || auto.cls;
    const flags = [...new Set([...auto.flags, ...(kn?.flags ?? [])])];

    const top = {};
    const namesInGroup = {};
    // within a brand, offer the strength most commonly marketed for this generic + route (Moxaclav 500+125, not 250+125)
    const strengthFreq = new Map();
    for (const b of list) { const k = `${formGroup(b.form)}|${b.strength}`; strengthFreq.set(k, (strengthFreq.get(k) ?? 0) + 1); }
    const freq = (b) => strengthFreq.get(`${formGroup(b.form)}|${b.strength}`) ?? 0;
    const ranked = [...list].sort((a, b) => a.registryOnly - b.registryOnly || companyScore(b.company) - companyScore(a.company) || a.name.localeCompare(b.name) || freq(b) - freq(a));
    // one entry per brand name per group (keep the top-ranked strength), capped at N; the first pass allows one brand
    // per company so a single manufacturer's line extensions (Ace, Ace Power, Ace XR) don't crowd out the others
    const companiesInGroup = {};
    for (const pass of [1, 2]) {
      for (const b of ranked) {
        const grp = formGroup(b.form);
        top[grp] ??= [];
        namesInGroup[grp] ??= new Set();
        companiesInGroup[grp] ??= new Set();
        if (top[grp].length >= opts.topBrands || namesInGroup[grp].has(b.name.toLowerCase())) continue;
        if (pass === 1 && companiesInGroup[grp].has(b.company)) continue;
        top[grp].push(b.id);
        namesInGroup[grp].add(b.name.toLowerCase());
        companiesInGroup[grp].add(b.company);
      }
    }
    const gid = gidByKey.get(key);
    genericOut.push({ id: gid, name: g.name, cls, flags, dose: auto.dose, brandCount: list.length, top });

    const found = extractIndications(g, terms);
    const bump = (id, w) => termIds.has(id) && found.set(id, Math.max(found.get(id) ?? 0, w));
    const groups = new Set(Object.keys(top));
    const localOnly = ![...groups].some((g) => SYSTEMIC_ROUTES.has(g));
    for (const [t, tier] of kn?.ind ?? []) if (!(kn.inherited && localOnly && SYSTEMIC_ONLY_TERMS.has(t))) bump(t, tier);
    routeEvidence(cls, flags, key, groups, bump);
    evidence.set(key, found);
    for (const n of g.indicationNames) {
      if (!terms.some((t) => hit(t, n))) {
        const k = n.toLowerCase();
        if (!adHoc.has(k)) adHoc.set(k, { name: n, keys: new Set() });
        adHoc.get(k).keys.add(key);
      }
    }
  }
  report.push(`  ${fromKnowledge} generics classified from the knowledge map`);

  // Reverse index: term → ranked generics as [generic id, score, tier]
  const popularity = (key) => Math.min(6, Math.log2(1 + (brandsByGeneric.get(key)?.length ?? 0)) * 1.5);
  const indications = [];
  for (const t of terms) {
    const scored = [];
    for (const [key, found] of evidence) {
      const w = found.get(t.id);
      if (!w) continue;
      const isCurated = t.condition_id && curated.get(t.condition_id)?.has(key);
      scored.push([gidByKey.get(key), +(w * 10 + popularity(key) + (isCurated ? 8 : 0)).toFixed(1), w]);
    }
    if (!scored.length) continue;
    scored.sort((a, b) => b[1] - a[1]);
    const { re: _re, mask: _mask, ...rest } = t;
    indications.push({ ...rest, generics: scored.slice(0, opts.topGenerics) });
  }
  // Structured indication names the lexicon doesn't know yet — kept searchable when shared by ≥2 generics
  for (const { name, keys } of adHoc.values()) {
    if (keys.size < 2) continue;
    const scored = [...keys].map((k) => [gidByKey.get(k), +(30 + popularity(k)).toFixed(1), 3]);
    indications.push({ id: `mx-${slug(name)}`, term: name, synonyms: [name.toLowerCase()], bangla: [], generics: scored.sort((a, b) => b[1] - a[1]).slice(0, opts.topGenerics) });
  }

  const content = {
    generics: genericOut.sort((a, b) => a.name.localeCompare(b.name)),
    // compact tuples: [id, brand name, generic id, strength, dosage form, company, registry-only (1) — omitted when 0]
    brands: brands.map((b) => (b.registryOnly ? [b.id, b.name, b.gid, b.strength, b.form, b.company, 1] : [b.id, b.name, b.gid, b.strength, b.form, b.company])),
    indications,
  };
  const version = createHash('sha1').update(JSON.stringify(content)).digest('hex').slice(0, 12);
  const withIndication = new Set(indications.flatMap((i) => i.generics.map(([g]) => g)));
  const index = {
    meta: {
      version, built: new Date().toISOString(), sources: report,
      counts: { brands: brands.length, registryOnly: brands.filter((b) => b.registryOnly).length, generics: genericOut.length, indications: indications.length, genericsWithIndication: withIndication.size },
      companyRank: opts.companies,
    },
    ...content,
  };
  return { index, report };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.csv.length && !opts.medexDir.length && !opts.importer.length && !opts.dgda.length)) {
    console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*([\s\S]*?)\*\//)[1].replace(/^ \* ?/gm, ''));
    return;
  }
  const { index, report } = build(opts);
  writeFileSync(opts.out, JSON.stringify(index));
  const kb = (JSON.stringify(index).length / 1024).toFixed(0);
  console.log(report.join('\n'));
  const c = index.meta.counts;
  console.log(`\n✓ ${path.relative(process.cwd(), opts.out)} (${kb} KB, version ${index.meta.version})`);
  console.log(`  ${c.brands} brands (${c.registryOnly} registry-only) · ${c.generics} generics · ${c.indications} indications · ${c.genericsWithIndication} generics reachable from an indication`);
  const linked = index.indications.filter((i) => i.condition_id).length;
  console.log(`  ${linked} indications linked to curated condition cards`);
  const reachable = new Set(index.indications.flatMap((i) => i.generics.map(([id]) => id)));
  const orphans = index.generics.filter((g) => !reachable.has(g.id)).sort((a, b) => b.brandCount - a.brandCount);
  if (orphans.length) console.log(`  ${orphans.length} generics not reachable from any indication (extend seeds/generic_knowledge.json): ${orphans.slice(0, 8).map((g) => g.name).join(', ')}${orphans.length > 8 ? ', …' : ''}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error(`✗ ${e.message}`); process.exit(1); }
}

export { build, compileLexicon, hit };
