#!/usr/bin/env node
/**
 * Audits the curated seed (seeds/bd_medicines.json) against a market brand list and optionally fixes it.
 *
 *   node scripts/audit_seed.js --csv data/mendeley/bd_medicinal_products.csv          # report only
 *   node scripts/audit_seed.js --csv data/mendeley/bd_medicinal_products.csv --fix    # apply safe corrections
 *
 * For every seed medicine it looks for the same brand with the same generic. --fix corrects the manufacturer, and the
 * dosage form / strength when a product with the same route and strength exists, then bumps meta.version so the app
 * re-seeds. Brands that are not on the market list are only reported — replace them by hand.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { baseGenericKey, brandKey, formGroup, readTable, shortCompany } from './lib/medex_shared.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SEED = path.join(ROOT, 'seeds/bd_medicines.json');
const args = process.argv.slice(2);
const csvFiles = args.flatMap((a, i) => (a === '--csv' ? [path.resolve(args[i + 1])] : []));
const fix = args.includes('--fix');
if (!csvFiles.length) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*([\s\S]*?)\*\//)[1].replace(/^ \* ?/gm, ''));
  process.exit(0);
}

const COLS = { name: /^(brand name|brandname|brand|name)$/, generic: /^(generic|generic name|genericname)$/, form: /^(dosage form|dosagetype|dosage type|form)$/, strength: /^strength$/, company: /^(manufacturer|manufacturer name|company)$/ };
const base = (name, strength, form) => brandKey(name, strength, form).split('|')[0];
const firstNum = (s) => Number(s.match(/\d+(?:\.\d+)?/)?.[0] ?? NaN);
// Tolerant generic comparison: "Vitamin B1 + B6 + B12" ≈ "Vitamin B1, B6 & B12", "Calcium Carbonate + Vitamin D3" ≈
// "Calcium Carbonate [Elemental source] + Vitamin D3" — one token set contained in the other
const NOISE = new Set(['and', 'with', 'source', 'elemental', 'powder', 'micronised', 'micronized', 'low', 'osmolar', 'er', 'mr', 'sr', 'xr']);
const tokens = (g) => new Set(baseGenericKey(g).replace(/\+/g, ' ').split(/\s+/).filter((t) => t && !NOISE.has(t)));
const sameGenericLoose = (a, b) => {
  const [x, y] = [tokens(a), tokens(b)];
  const [small, big] = x.size <= y.size ? [x, y] : [y, x];
  return small.size > 0 && [...small].every((t) => big.has(t));
};

const byBase = new Map();
for (const f of csvFiles) {
  for (const r of readTable(readFileSync(f, 'utf8'), COLS).rows) {
    const k = base(r.name, r.strength, r.form);
    if (!byBase.has(k)) byBase.set(k, []);
    byBase.get(k).push({ ...r, company: shortCompany(r.company), gkey: baseGenericKey(r.generic), group: formGroup(r.form) });
  }
}

const seed = JSON.parse(readFileSync(SEED, 'utf8'));
const rows = { ok: [], fixed: [], strength: [], otherGeneric: [], missing: [] };
for (const m of seed.medicines) {
  const all = byBase.get(base(m.brand_name, m.strength, m.dosage_form)) ?? [];
  const sameGeneric = all.filter((r) => r.gkey === baseGenericKey(m.generic_name) || sameGenericLoose(r.generic, m.generic_name));
  if (!all.length) { rows.missing.push(m); continue; }
  if (!sameGeneric.length) { rows.otherGeneric.push([m, all[0]]); continue; }
  const group = formGroup(m.dosage_form);
  const sameRoute = sameGeneric.filter((r) => r.group === group);
  const sameStrength = sameRoute.filter((r) => firstNum(r.strength) === firstNum(m.strength));
  // prefer the product whose dosage form starts like ours ("Capsule" → "Capsule (Delayed Release)", not "Oral Powder")
  const formWord = m.dosage_form.toLowerCase().split(/\W/)[0];
  const exact = sameStrength.find((r) => r.form.toLowerCase().startsWith(formWord)) ?? sameStrength[0];
  const ref = exact ?? sameRoute[0] ?? sameGeneric[0];
  const changes = [];
  // adopt the market spelling of the generic so curated and database records are recognised as the same product
  if (ref.generic !== m.generic_name && baseGenericKey(ref.generic) !== baseGenericKey(m.generic_name)) changes.push(['generic_name', m.generic_name, ref.generic]);
  if (ref.company && ref.company !== m.company) changes.push(['company', m.company, ref.company]);
  if (exact && exact.form !== m.dosage_form) changes.push(['dosage_form', m.dosage_form, exact.form]);
  if (exact && exact.strength && exact.strength !== m.strength) changes.push(['strength', m.strength, exact.strength]);
  if (!exact) rows.strength.push([m, [...new Set(sameRoute.map((r) => `${r.strength} ${r.form}`))]]);
  if (changes.length) {
    rows.fixed.push([m, changes]);
    if (fix) for (const [field, , to] of changes) m[field] = to;
  } else if (exact) rows.ok.push(m);
}

const label = (m) => `${m.id.padEnd(20)} ${m.brand_name} (${m.generic_name})`;
console.log(`Audited ${seed.medicines.length} seed medicines against ${byBase.size} market brand names\n`);
console.log(`✓ ${rows.ok.length} match the market list exactly`);
if (rows.fixed.length) {
  console.log(`\n${fix ? '✎ Corrected' : '! Differs from market list'} (${rows.fixed.length}):`);
  for (const [m, ch] of rows.fixed) console.log(`  ${label(m)}: ${ch.map(([f, a, b]) => `${f} "${a}" → "${b}"`).join('; ')}`);
}
if (rows.strength.length) {
  console.log(`\n? Strength / route not marketed under this brand (${rows.strength.length}):`);
  for (const [m, avail] of rows.strength) console.log(`  ${label(m)} ${m.strength} ${m.dosage_form} — available: ${avail.slice(0, 6).join(', ') || 'other routes only'}`);
}
if (rows.otherGeneric.length) {
  console.log(`\n✗ Brand name exists but for a different generic (${rows.otherGeneric.length}):`);
  for (const [m, r] of rows.otherGeneric) console.log(`  ${label(m)} — market: ${r.name} = ${r.generic} (${r.company})`);
}
if (rows.missing.length) {
  console.log(`\n✗ Not on the market list — replace by hand (${rows.missing.length}):`);
  for (const m of rows.missing) console.log(`  ${label(m)} ${m.strength} ${m.dosage_form}, ${m.company}`);
}
if (fix && rows.fixed.length) {
  seed.meta.version += 1;
  writeFileSync(SEED, JSON.stringify(seed, null, 2) + '\n');
  console.log(`\nWrote ${path.relative(process.cwd(), SEED)} (seed version → ${seed.meta.version})`);
}
