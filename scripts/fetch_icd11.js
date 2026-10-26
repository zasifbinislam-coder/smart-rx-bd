#!/usr/bin/env node
/**
 * Downloads the WHO ICD-11 MMS classification from Bangladesh's national terminology server (DGHS OCL) into a local snapshot.
 *
 *   node scripts/fetch_icd11.js                      # → data/icd11/icd11_mms.json
 *   node scripts/fetch_icd11.js --max-pages 2        # quick test
 *
 * Source: "ICD-11 Mortality and Morbidity Statistics" (MoHFW/ICD-11-MMS, release 2025-01, public read access) on
 * https://tr.ocl.dghs.gov.bd. ICD-11 © World Health Organization, licensed CC BY-ND 3.0 IGO: commercial use is allowed
 * when codes and titles are used unmodified and WHO is cited (https://icd.who.int/en/docs/ICD11-license.pdf).
 *
 * Requests are sequential with a pause between pages (the server is slow — please keep it that way).
 * Options: --out <path>  --page-size <n> (default 500)  --delay <ms> (default 2000)  --max-pages <n>
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.tr.ocl.dghs.gov.bd/orgs/MoHFW/sources/ICD-11-MMS/concepts/';
const UA = 'SmartRxBD-terminology-sync/1.0 (offline prescription tool; sequential, rate-limited)';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
if (args.includes('--help') || args.includes('-h')) {
  console.log(readme());
  process.exit(0);
}
const out = path.resolve(opt('--out', path.join(ROOT, 'data/icd11/icd11_mms.json')));
const pageSize = +opt('--page-size', 500);
const delay = +opt('--delay', 2000);
const maxPages = +opt('--max-pages', Infinity);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getPage(page) {
  const url = `${API}?limit=${pageSize}&verbose=true&page=${page}`;
  for (let attempt = 1; ; attempt++) {
    try {
      // a stalled connection counts as a failed attempt instead of hanging the sync forever
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(120_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { items: await res.json(), total: +res.headers.get('num_found'), pages: +res.headers.get('pages') };
    } catch (e) {
      if (attempt >= 4) throw new Error(`page ${page}: ${e.message}`);
      const wait = delay * 2 ** attempt;
      console.warn(`  page ${page} failed (${e.message}) — retrying in ${wait / 1000}s`);
      await sleep(wait);
    }
  }
}

async function main() {
  const products = [];
  let pages = 1;
  let total = 0;
  const started = Date.now();
  for (let page = 1; page <= Math.min(pages, maxPages); page++) {
    const r = await getPage(page);
    pages = r.pages || pages;
    total = r.total || total;
    for (const c of r.items) {
      if (c.retired) continue;
      const e = c.extras ?? {};
      // compact row: [code, title, concept class, leaf (1/0), residual "other/unspecified" (1/0)]
      products.push([c.id, c.display_name ?? '', c.concept_class ?? '', e.is_leaf ? 1 : 0, e.is_residual ? 1 : 0]);
    }
    const secs = ((Date.now() - started) / 1000).toFixed(0);
    process.stdout.write(`\r  page ${page}/${Math.min(pages, maxPages)} · ${products.length}/${total} concepts · ${secs}s`);
    if (page < Math.min(pages, maxPages)) await sleep(delay);
  }
  process.stdout.write('\n');
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({
    meta: {
      source: 'WHO ICD-11 MMS release 2025-01 (MoHFW/ICD-11-MMS on the DGHS national terminology server)',
      license: 'ICD-11 © World Health Organization, CC BY-ND 3.0 IGO — use unmodified, cite WHO',
      url: 'https://tr.ocl.dghs.gov.bd/', fetched: new Date().toISOString(), total, columns: ['code', 'title', 'class', 'is_leaf', 'is_residual'],
    },
    concepts: products,
  }));
  console.log(`✓ ${path.relative(process.cwd(), out)}: ${products.length} concepts`);
}

function readme() {
  return readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*([\s\S]*?)\*\//)[1].replace(/^ \* ?/gm, '');
}

main().catch((e) => { console.error(`\n✗ ${e.message}`); process.exit(1); });
