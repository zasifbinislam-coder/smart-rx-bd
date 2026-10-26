#!/usr/bin/env node
// Integrity checks for seeds/bd_medicines.json — run before shipping a seed change.
import { readFileSync } from 'node:fs';

const seed = JSON.parse(readFileSync(new URL('../seeds/bd_medicines.json', import.meta.url), 'utf8'));
const errors = [];
const need = (obj, keys, where) => keys.forEach((k) => (obj[k] === undefined || obj[k] === '') && errors.push(`${where}: missing "${k}"`));
const dupes = (arr, where) => arr.filter((x, i) => arr.indexOf(x) !== i).forEach((x) => errors.push(`${where}: duplicate id "${x}"`));

dupes(seed.conditions.map((c) => c.id), 'conditions');
dupes(seed.medicines.map((m) => m.id), 'medicines');
seed.conditions.forEach((c) => need(c, ['id', 'name', 'category', 'bangla_aliases'], `condition ${c.id}`));
seed.medicines.forEach((m) => need(m, ['id', 'brand_name', 'generic_name', 'dosage_form', 'default_frequency', 'default_duration', 'instruction'], `medicine ${m.id}`));

const cond = new Set(seed.conditions.map((c) => c.id));
const med = new Set(seed.medicines.map((m) => m.id));
for (const r of seed.condition_medicine_map) {
  if (!cond.has(r.disease_id)) errors.push(`map: unknown condition ${r.disease_id}`);
  if (!med.has(r.medicine_id)) errors.push(`map: unknown medicine ${r.medicine_id}`);
  if (!['primary', 'secondary', 'supportive'].includes(r.priority)) errors.push(`map: bad priority ${r.priority}`);
}
for (const c of seed.conditions) {
  if (!seed.condition_medicine_map.some((r) => r.disease_id === c.id && r.priority === 'primary')) errors.push(`condition ${c.id}: no primary medicine`);
}

// Indication lexicon used by scripts/build_medex_index.js
const lexicon = JSON.parse(readFileSync(new URL('../seeds/indication_lexicon.json', import.meta.url), 'utf8'));
dupes(lexicon.terms.map((t) => t.id), 'lexicon');
for (const t of lexicon.terms) {
  need(t, ['id', 'term'], `lexicon ${t.id}`);
  if (!t.synonyms?.length) errors.push(`lexicon ${t.id}: no synonyms`);
  if (t.condition_id && !cond.has(t.condition_id)) errors.push(`lexicon ${t.id}: unknown condition ${t.condition_id}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`✓ seed v${seed.meta.version}: ${seed.conditions.length} conditions, ${seed.medicines.length} medicines, ${seed.condition_medicine_map.length} mappings; lexicon: ${lexicon.terms.length} terms`);
