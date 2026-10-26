#!/usr/bin/env node
/**
 * Downloads the DGDA registered-drug list from Bangladesh's national terminology server (DGHS OCL) into a local snapshot.
 *
 *   node scripts/fetch_dgda_registry.js                      # → data/dgda/dgda_registry.json
 *   node scripts/fetch_dgda_registry.js --max-pages 2        # quick test
 *
 * Source: "DGDA Registered Drug Products" (MoHFW/DGDA-Drugs, public read access) on https://tr.ocl.dghs.gov.bd,
 * referenced by the Bangladesh Core FHIR IG as https://fhir.dghs.gov.bd/core/CodeSystem/dgda-drug-registry.
 * Registration data: Directorate General of Drug Administration (DGDA), Government of Bangladesh; curated by DGHS.
 *
 * Requests are sequential with a pause between pages (the server is slow — please keep it that way).
 * Options: --out <path>  --page-size <n> (default 500)  --delay <ms> (default 2000)  --max-pages <n>
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.tr.ocl.dghs.gov.bd/orgs/MoHFW/sources/DGDA-Drugs/concepts/';
const UA = 'SmartRxBD-registry-sync/1.0 (offline prescription tool; sequential, rate-limited)';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
if (args.includes('--help') || args.includes('-h')) {
  console.log(readme());
  process.exit(0);
}
const out = path.resolve(opt('--out', path.join(ROOT, 'data/dgda/dgda_registry.json')));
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
      if (c.retired || c.concept_class !== 'Drug') continue;
      const e = c.extras ?? {};
      // compact row: [DAR number, trade name, company, dosage form, generic + strength text, quality flag]
      products.push([e.dar_number ?? '', e.trade_name ?? c.display_name ?? '', e.company ?? '', e.dosage_form ?? '', e.generic_content_raw ?? '', e.dar_quality_flag ?? '']);
    }
    const secs = ((Date.now() - started) / 1000).toFixed(0);
    process.stdout.write(`\r  page ${page}/${Math.min(pages, maxPages)} · ${products.length}/${total} products · ${secs}s`);
    if (page < Math.min(pages, maxPages)) await sleep(delay);
  }
  process.stdout.write('\n');
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({
    meta: {
      source: 'DGDA Registered Drug Products (MoHFW/DGDA-Drugs) — Directorate General of Drug Administration, Government of Bangladesh; curated by DGHS',
      url: 'https://tr.ocl.dghs.gov.bd/', canonical: 'https://fhir.dghs.gov.bd/core/CodeSystem/dgda-drug-registry',
      fetched: new Date().toISOString(), total, columns: ['dar_number', 'trade_name', 'company', 'dosage_form', 'generic_content_raw', 'dar_quality_flag'],
    },
    products,
  }));
  console.log(`✓ ${path.relative(process.cwd(), out)}: ${products.length} products`);
}

function readme() {
  return readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*([\s\S]*?)\*\//)[1].replace(/^ \* ?/gm, '');
}

main().catch((e) => { console.error(`\n✗ ${e.message}`); process.exit(1); });
