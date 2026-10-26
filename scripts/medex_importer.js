#!/usr/bin/env node
/**
 * Medex / Arogga importer — fetches brand pages and converts them into seed-format medicine records.
 *
 *   node scripts/medex_importer.js --search napa --search seclo --limit 3
 *   node scripts/medex_importer.js --url https://medex.com.bd/brands/7701/napa-500-mg
 *   node scripts/medex_importer.js --file scripts/fixtures/medex_brand_sample.html        # offline / test
 *   node scripts/medex_importer.js --url <arogga product url>                             # JSON-LD parser
 *
 * Options
 *   --out <path>          output file (default seeds/imported_medicines.json)
 *   --merge               also merge into seeds/bd_medicines.json (bumps meta.version so the app re-seeds)
 *   --condition <id>      when merging, attach every imported medicine to this condition …
 *   --priority <p>        … with this priority: primary | secondary | supportive (default secondary)
 *   --delay <ms>          politeness delay between requests (default 1500)
 *
 * Please respect the source sites' terms of use and robots.txt; keep request volume low and verify every
 * record before clinical use. HTML selectors reflect the Medex markup at time of writing and may need updating.
 * Requires Node 18+ (global fetch). No dependencies.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { shortCompany, slug } from './lib/medex_shared.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SEED = path.join(ROOT, 'seeds/bd_medicines.json');
const UA = 'SmartRxBD-Importer/1.0 (+offline prescription tool; low-volume)';

// ---------- CLI ----------
function parseArgs(argv) {
  const opts = { search: [], url: [], file: [], out: path.join(ROOT, 'seeds/imported_medicines.json'), merge: false, delay: 1500, limit: 3, priority: 'secondary' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--search') opts.search.push(next());
    else if (a === '--url') opts.url.push(next());
    else if (a === '--file') opts.file.push(next());
    else if (a === '--out') opts.out = path.resolve(next());
    else if (a === '--merge') opts.merge = true;
    else if (a === '--delay') opts.delay = +next();
    else if (a === '--limit') opts.limit = +next();
    else if (a === '--condition') opts.condition = next();
    else if (a === '--priority') opts.priority = next();
    else if (a === '--help' || a === '-h') opts.help = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return opts;
}

// ---------- HTML helpers (regex-based so the script has zero dependencies) ----------
const decode = (s) =>
  s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
const text = (html) => decode(html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();

/** Inner HTML of the first element carrying title="…" (Medex labels its brand fields this way). */
function byTitle(html, title) {
  const re = new RegExp(`<(\\w+)[^>]*\\btitle=["']${title}["'][^>]*>([\\s\\S]*?)</\\1>`, 'i');
  const m = html.match(re);
  return m ? text(m[2]) : '';
}

/** Body of an accordion section such as <div id="indications">…<div class="ac-body">…</div> */
function section(html, id) {
  const start = html.search(new RegExp(`id=["']${id}["']`, 'i'));
  if (start < 0) return '';
  const body = html.slice(start).match(/class=["'][^"']*ac-body[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
  return body ? text(body[1]) : '';
}

function jsonLd(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      out.push(...(Array.isArray(data) ? data : data['@graph'] ?? [data]));
    } catch { /* ignore malformed blocks */ }
  }
  return out;
}

// Sensible starting defaults by dosage form; the doctor adjusts them in the app.
function defaultsFor(form) {
  const f = form.toLowerCase();
  if (/syrup|suspension|solution/.test(f)) return { default_frequency: '1+1+1', default_duration: '5 days', instruction: 'খাবারের পর', unit: 'tsf' };
  if (/inhaler|rotacap/.test(f)) return { default_frequency: '2 puffs SOS', default_duration: 'As needed', instruction: 'শ্বাসকষ্ট হলে', unit: 'puff' };
  if (/drop/.test(f)) return { default_frequency: '1+1+1+1', default_duration: '7 days', instruction: 'প্রতিবার ১ ফোঁটা', unit: 'drop' };
  if (/cream|ointment|gel|lotion/.test(f)) return { default_frequency: '1+0+1', default_duration: '14 days', instruction: 'আক্রান্ত স্থানে লাগাবেন', unit: 'application' };
  if (/injection|infusion/.test(f)) return { default_frequency: 'Stat', default_duration: 'Single dose', instruction: 'ডাক্তারের নির্দেশমতো' };
  return { default_frequency: '1+0+1', default_duration: '7 days', instruction: 'খাবারের পর' };
}

// ---------- Parsers ----------
export function parseMedexBrand(html, sourceUrl = '') {
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '';
  const dosage_form = byTitle(html, 'Dosage Form') || text(h1.match(/<small[^>]*>([\s\S]*?)<\/small>/i)?.[1] ?? '');
  const brand = text(h1.replace(/<small[\s\S]*?<\/small>/i, ''));
  const generic_name = byTitle(html, 'Generic Name');
  const strength = byTitle(html, 'Strength');
  const company = byTitle(html, 'Manufactured by');
  if (!brand || !generic_name) return null;

  const num = strength.match(/^[\d.]+/)?.[0];
  const brand_name = num && !brand.includes(num) && /tablet|capsule/i.test(dosage_form) ? `${brand} ${num}` : brand;
  return {
    id: slug(`${brand_name}-${dosage_form}`),
    brand_name,
    generic_name,
    strength,
    dosage_form,
    company: shortCompany(company),
    drug_class: '',
    ...defaultsFor(dosage_form),
    flags: [],
    indications: section(html, 'indications').slice(0, 600),
    source_url: sourceUrl,
  };
}

/** Arogga (and most e-pharmacies) publish schema.org Product JSON-LD on product pages. */
export function parseJsonLdProduct(html, sourceUrl = '') {
  const p = jsonLd(html).find((x) => x['@type'] === 'Product' || x['@type'] === 'Drug');
  if (!p) return null;
  const name = String(p.name ?? '').trim();
  const strength = name.match(/\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|%|iu)(?:\/\d*\s*ml)?/i)?.[0] ?? '';
  const dosage_form = (name.match(/\b(tablet|capsule|syrup|suspension|injection|inhaler|cream|ointment|gel|drops?|sachet|suppository)\b/i)?.[1] ?? 'Tablet')
    .replace(/^\w/, (c) => c.toUpperCase());
  const brand_name = name
    .replace(/\b(tablet|capsule|syrup|suspension|injection|inhaler|cream|ointment|gel|drops?|sachet|suppository)\b.*$/i, '')
    .replace(/\s*(mg|mcg|g|ml|iu)\s*$/i, '')
    .trim();
  return {
    id: slug(`${brand_name}-${dosage_form}`),
    brand_name,
    generic_name: p.activeIngredient ?? p.nonProprietaryName ?? p.description?.match(/generic[:\s]+([^.,\n]+)/i)?.[1]?.trim() ?? '',
    strength,
    dosage_form,
    company: shortCompany(p.manufacturer?.name ?? p.brand?.name ?? ''),
    drug_class: '',
    ...defaultsFor(dosage_form),
    flags: [],
    indications: '',
    source_url: sourceUrl,
  };
}

export function parsePage(html, url = '') {
  return /medex\.com\.bd/.test(url) || /title=["']Generic Name["']/i.test(html) ? parseMedexBrand(html, url) : parseJsonLdProduct(html, url);
}

// ---------- Network ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html' } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${url}`);
  return res.text();
}

async function searchMedex(term, limit) {
  const html = await get(`https://medex.com.bd/search?search=${encodeURIComponent(term)}`);
  const links = [...new Set([...html.matchAll(/href=["'](https:\/\/medex\.com\.bd\/brands\/\d+\/[^"'#?]+)["']/g)].map((m) => m[1]))];
  return links.slice(0, limit);
}

// ---------- Main ----------
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.search.length && !opts.url.length && !opts.file.length)) {
    console.log((await readFile(fileURLToPath(import.meta.url), 'utf8')).match(/\/\*\*([\s\S]*?)\*\//)[1].replace(/^ \* ?/gm, ''));
    return;
  }

  const records = [];
  for (const f of opts.file) {
    const r = parsePage(await readFile(f, 'utf8'), `file://${path.resolve(f)}`);
    r ? records.push(r) : console.warn(`! could not parse ${f}`);
  }

  const urls = [...opts.url];
  for (const term of opts.search) {
    try {
      const found = await searchMedex(term, opts.limit);
      console.log(`search "${term}": ${found.length} brand page(s)`);
      urls.push(...found);
    } catch (e) {
      console.warn(`! search "${term}" failed: ${e.message}`);
    }
    await sleep(opts.delay);
  }
  for (const url of urls) {
    try {
      const r = parsePage(await get(url), url);
      r ? records.push(r) : console.warn(`! no medicine data found at ${url}`);
      if (r) console.log(`  ✓ ${r.brand_name} — ${r.generic_name} (${r.company})`);
    } catch (e) {
      console.warn(`! ${e.message}`);
    }
    await sleep(opts.delay);
  }

  const unique = [...new Map(records.map((r) => [r.id, r])).values()];
  await writeFile(opts.out, JSON.stringify(unique, null, 2) + '\n');
  console.log(`\nWrote ${unique.length} record(s) → ${path.relative(process.cwd(), opts.out)}`);

  if (opts.merge && unique.length) {
    const seed = JSON.parse(await readFile(SEED, 'utf8'));
    // Same brand + form already in the seed (possibly under a hand-written id) → reuse that record
    const key = (m) => `${m.brand_name}|${m.dosage_form}`.toLowerCase();
    const existing = new Map(seed.medicines.map((m) => [key(m), m.id]));
    let added = 0, mapped = 0;
    for (const { indications: _i, source_url: _s, ...rec } of unique) {
      const m = { ...rec, id: existing.get(key(rec)) ?? rec.id };
      if (!existing.has(key(m))) { seed.medicines.push(m); existing.set(key(m), m.id); added++; }
      if (opts.condition && !seed.condition_medicine_map.some((x) => x.disease_id === opts.condition && x.medicine_id === m.id)) {
        if (!seed.conditions.some((c) => c.id === opts.condition)) throw new Error(`Unknown condition id "${opts.condition}"`);
        const rank = Math.max(-1, ...seed.condition_medicine_map.filter((x) => x.disease_id === opts.condition).map((x) => x.rank)) + 1;
        seed.condition_medicine_map.push({ disease_id: opts.condition, medicine_id: m.id, priority: opts.priority, rank });
        mapped++;
      }
    }
    seed.meta.version += 1;
    await writeFile(SEED, JSON.stringify(seed, null, 2) + '\n');
    console.log(`Merged: ${added} new medicine(s), ${mapped} condition mapping(s); seed version → ${seed.meta.version}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
