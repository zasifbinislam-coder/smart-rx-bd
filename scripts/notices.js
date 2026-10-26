#!/usr/bin/env node
/**
 * Writes public/THIRD_PARTY_NOTICES.txt — licence notices for every library and font shipped in the app bundle, plus
 * the data sources' attribution terms. MIT / ISC / Apache-2.0 / OFL all require these notices to travel with the
 * software; the app footer links to the file. Re-run after adding or upgrading dependencies:  npm run notices
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

// Production dependencies and everything they pull in, plus the Workbox runtime that ends up in the service worker
const queue = [...Object.keys(pkg.dependencies), 'workbox-window', 'workbox-precaching', 'workbox-core', 'workbox-routing', 'workbox-strategies'];
const found = new Map();
while (queue.length) {
  const name = queue.shift();
  if (found.has(name)) continue;
  const dir = path.join(ROOT, 'node_modules', name);
  if (!existsSync(path.join(dir, 'package.json'))) continue;
  const meta = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const licenseFile = readdirSync(dir).find((f) => /^(licen[sc]e|copying)(\.(md|txt))?$/i.test(f));
  found.set(name, {
    version: meta.version,
    license: typeof meta.license === 'string' ? meta.license : meta.license?.type ?? 'see text',
    text: licenseFile ? readFileSync(path.join(dir, licenseFile), 'utf8').trim() : `(no licence file shipped; package declares ${meta.license})`,
  });
  queue.push(...Object.keys(meta.dependencies ?? {}));
}

const DATA = `DATA SOURCES
============

1. Brand list (market availability, Sep 2024)
   Md Mahmudur Rahman, Md M Khan (University of Dhaka). "Medicinal Products in Bangladesh - A Dataset of Generic and
   Brand Names, Dosage Strengths, and Manufacturers". Mendeley Data, V1, 2024. doi:10.17632/zhtvkny53n.1
   Licence: Creative Commons Attribution 4.0 International (CC BY 4.0) — https://creativecommons.org/licenses/by/4.0/

2. Registered drug products
   Directorate General of Drug Administration (DGDA), Government of Bangladesh; published by DGHS (MoHFW) on the national
   terminology server https://tr.ocl.dghs.gov.bd as "DGDA Registered Drug Products" (Bangladesh Core FHIR IG code system
   https://fhir.dghs.gov.bd/core/CodeSystem/dgda-drug-registry). No licence is stated by the publisher.

3. Diagnoses
   International Classification of Diseases, 11th Revision (ICD-11 MMS, release 2025-01). © World Health Organization.
   Licence: CC BY-ND 3.0 IGO — https://icd.who.int/en/docs/ICD11-license.pdf. Codes and titles are used unmodified.

4. Indication tiers, disease vocabulary (incl. Bangla terms), curated condition cards and dosing defaults
   Original work of this project (seeds/), not derived from the sources above.
`;

const libs = [...found.entries()].sort(([a], [b]) => a.localeCompare(b));
const body = libs
  .map(([name, { version, license, text }]) => `${'-'.repeat(78)}\n${name}@${version} — ${license}\n${'-'.repeat(78)}\n${text}\n`)
  .join('\n');
const out = path.join(ROOT, 'public/THIRD_PARTY_NOTICES.txt');
writeFileSync(out, `Smart Rx BD — third-party notices\nGenerated ${new Date().toISOString().slice(0, 10)}\n\n${DATA}\n\nSOFTWARE LIBRARIES AND FONTS (${libs.length})\n=================================\n\n${body}`);
const summary = {};
for (const [, { license }] of libs) summary[license] = (summary[license] ?? 0) + 1;
console.log(`✓ ${path.relative(process.cwd(), out)}: ${libs.length} packages — ${Object.entries(summary).map(([l, n]) => `${l} ×${n}`).join(', ')}`);
