# Smart Rx BD — Prescription Maker & Clinical Decision Support

Offline-first prescription pad for doctors in Bangladesh. Type a diagnosis or symptom (English or বাংলা), tick
medicines from a tiered checklist of local brands, adjust doses inline, and print a standard A4 prescription.

**Coverage:** 42,076 brands — 20,739 on the Bangladesh market list (Sep 2024) plus 21,337 more registered with DGDA
(registry updated Oct 2026; veterinary products excluded) · 1,804 generics · 35 curated condition cards + 166 searchable
diseases/indications with Bangla names · all 17,388 WHO ICD-11 diagnoses (searchable by title or code, code printed on
the pad; 3,807 open a medicine list) · 98.8% of brands linked to at least one indication.

> **Clinical data notice.** Brand records come from a published market list; the generic → indication tiers
> (`seeds/generic_knowledge.json`) were curated from standard references and reviewed by a clinician (Oct 2026).
> Default doses are typical adult regimens that the prescriber must individualise. The CDS alerts are an aid, not a
> substitute for clinical judgement.

## Quick start

Requires Node.js 18+ (20 or 24 LTS recommended — install from https://nodejs.org).

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production build + service worker in dist/
npm test             # CDS rule unit tests (vitest)
npm run preview      # serve dist/ (test offline mode here: DevTools → Network → Offline)
```

After the first load the app is fully offline: the service worker precaches the app, fonts (Inter + Hind Siliguri)
and the medicine database; all data lives in the browser's IndexedDB. It can be installed as a desktop app from
Chrome/Edge ("Install Smart Rx").

## Workflow

1. **Patient** — name, age, sex, date, vitals, drug allergies, complaints, examination.
2. **Diagnosis search** (`Ctrl K` or `/`) — fuzzy match on condition name, Bangla aliases (গ্যাস্ট্রিক, জ্বর, প্রেসার…),
   symptoms and keywords. Brand names work too (`maxpro` → adds directly to Rx). Unknown text becomes a free-text diagnosis.
3. **Checklist** — each condition shows *Primary*, *Secondary / Alternative* and *Supportive* medicines with
   condition-specific default regimens (e.g. H. pylori triple therapy). Tick to add; dose, duration and instruction
   are editable inline, with one-click আগে / পরে (before / after meal).
4. **CDS alerts** update live: duplicate generic or shared ingredient (Napa + Napa Extra), duplicate therapy (dual
   NSAID, two PPIs / statins / ARBs…), NSAID or blood thinner in dengue, NSAID with GERD/PUD or without PPI cover,
   bleeding risk (NSAID / antiplatelet / anticoagulant), ACE inhibitor + ARB, RAAS blocker + potassium-sparing drug,
   "triple whammy", QT prolongation (fluoroquinolone / macrolide / domperidone…), warfarin, clopidogrel + omeprazole,
   statin + CYP3A4 inhibitor, benzodiazepine + opioid, PDE-5 + nitrate, methotrexate + trimethoprim, beta-blocker in
   asthma, allergy matching (incl. penicillin → cephalosporin), pregnancy (teratogens named) and teratogens in women of
   childbearing age, age limits (fluoroquinolone < 18, aspirin < 16, codeine/tramadol < 12, promethazine < 2,
   tetracycline < 8), digoxin / lithium / methotrexate / sulfonylurea / SSRI / theophylline interactions, quinolone or
   tetracycline with antacids and minerals, missing weight under 12, paracetamol mg/kg/day and 4 g/day ceiling, sedatives in the elderly.
   Rules match generic names as well as flags, so custom medicines are checked too; eye / ear / nasal / skin
   preparations are left out of the systemic rules. Each condition card shows its warning signs.
5. **Investigations, advice, follow-up** — suggested per condition; custom entries with Enter.
6. **Print / PDF** (`Ctrl P`) — A4 print CSS; choose "Save as PDF" in the print dialog (the file name is pre-filled
   with the patient name and date). Pad settings support **pre-printed pads** (hides header/footer and leaves a
   configurable top margin), Bangla/English dose language, and generic names on/off.
7. **Save** (`Ctrl S`) to local history; reopen from **History** (`Alt H`) to edit or reprint, or **New visit** to
   copy it into a follow-up prescription dated today (the original stays in history). The in-progress prescription
   also survives a page reload. Without browser storage (private window, blocked, disk full) the app still opens
   from the bundled seed and prints, with a banner saying nothing will be saved.

### Records, backup and sharing

- **Backup / restore** (History window): one JSON file with prescriptions, templates, custom medicines and the pad
  settings. An optional password locks it (AES-256-GCM, key from PBKDF2) — a forgotten password cannot be recovered.
  Restoring merges: prescriptions already present are skipped. A reminder dot appears after 7 days without a backup.
- **Patient history**: a returning patient (by ID) shows "N earlier visits · trends" — every visit, and charts of BP,
  weight, pulse, temperature and SpO₂ — plus a one-click button to bring their recorded drug allergies back.
- **Send** (PDF / WhatsApp): the pad as a PDF, or a **patient sheet** in simple Bangla (morning / noon / night grid
  with duration and advice).
- **Verification QR**: the pad prints a QR to `/?verify=<BMDC>&id=<patient ID>&d=<date>`, a public page that confirms
  the doctor is registered (migration `0004_verify.sql`) and flags a prescription dated before the doctor joined. It
  carries no patient name or medicine; switch it off in Pad settings.
- **Admin** (`/?admin`, owner only): doctors, subscription status, summary counts and monthly income, and
  "+30 days" activation after a manual bKash QR payment.

### Keyboard shortcuts

| Keys | Action |
|---|---|
| `Ctrl/⌘ K`, `/` | Focus diagnosis search |
| `↑ ↓` `Enter` | Pick from search results |
| `Backspace` (empty search) | Remove last diagnosis |
| `Tab` / `Space` / `Enter` | Move through checklist, tick a medicine |
| `Alt M` | Add medicine (search all / custom) — `Shift+Enter` adds and keeps the dialog open |
| `Alt P` / `Alt I` / `Alt A` / `Alt F` | Jump to patient / investigations / advice / follow-up |
| `Ctrl/⌘ S` | Save to history |
| `Ctrl/⌘ P`, `Ctrl/⌘ Enter` | Print / Save PDF |
| `Alt N` | New patient |
| `Esc` | Close dialog |

## Project layout

```
seeds/bd_medicines.json        conditions, medicines, condition→medicine map, common tests & advice
scripts/build_medex_index.js   market CSV / Medex export → reverse index (public/medex-index.json)
scripts/knowledge/             class-template source of seeds/generic_knowledge.json
scripts/audit_seed.js          checks curated brands against the market list
scripts/lib/                   shared parsing/normalisation (also imported by the app) + drug-class classifier
scripts/medex_importer.js      Medex / Arogga page importer (zero dependencies)
seeds/indication_lexicon.json  indication vocabulary (EN synonyms, বাংলা aliases, condition links)
seeds/generic_knowledge.json   generic → class, safety flags, tiered indications
data/mendeley/                 Bangladesh market brand list (CC BY 4.0) — the shipped index is built from it
data/sample/medex/             small Medex-format sample for testing the free-text indication path
scripts/validate_seed.js       referential-integrity checks for the seed
scripts/fixtures/              sample pages for offline importer tests
src/db/index.ts                Dexie (IndexedDB) schema + versioned seeding
src/store/useRx.ts             Zustand store: knowledge base, current prescription, actions
src/lib/cds.ts                 clinical decision support rules
src/lib/search.ts              condition/indication fuzzy search + fast full-catalogue brand search
src/lib/medex.ts               client-side Medex catalogue (brand → Medicine, seed dedupe, ranking helpers)
src/lib/format.ts              Bangla numerals/durations, dose-line formatting, presets
src/components/                UI (PatientPanel, DiagnosisSearch, MedicineChecklist, RxList, PrescriptionPad, …)
```

### Seed format

```jsonc
{
  "conditions": [{ "id": "gerd", "name": "GERD / Gastritis / Dyspepsia", "category": "Gastroenterology",
                   "bangla_aliases": ["গ্যাস্ট্রিক", "গ্যাস", …], "keywords": ["heartburn", …],
                   "investigations": […], "advice": […], "red_flags": […] }],
  "medicines": [{ "id": "seclo-20", "brand_name": "Seclo 20", "generic_name": "Omeprazole", "strength": "20 mg",
                  "dosage_form": "Capsule", "company": "Square", "drug_class": "PPI",
                  "default_frequency": "1+0+1", "default_duration": "14 days",
                  "instruction": "খাবারের ৩০ মিনিট আগে", "unit": "tsf|puff|drop|…", "flags": ["nsaid", …] }],
  "condition_medicine_map": [{ "disease_id": "pud", "medicine_id": "moxacil-500", "priority": "primary",
                               "rank": 1, "frequency": "2+0+2", "duration": "14 days", "note": "…" }]
}
```

`flags` drive the CDS rules: `nsaid`, `antiplatelet`, `sedative`, `beta_blocker`, `fluoroquinolone`,
`pregnancy_avoid`, `no_alcohol`, `controlled`, `steroid`, `supplement`, `hypoglycemia`.

When you edit the seed, bump `meta.version`; the app re-seeds IndexedDB on next load (custom medicines the doctor
added are kept). Run `npm run validate:seed` before shipping.

## Deploy (GitHub + Vercel)

The app is a static site — patient data never leaves the doctor's browser (IndexedDB), so hosting serves files only.

1. Push this repository to GitHub (keep it **private**: it contains the raw data snapshots and your business code).
2. On vercel.com: **Add New → Project → Import** the repository. `vercel.json` sets everything (Vite, `npm ci`,
   `npm run build`, output `dist`, Node 24, caching and security headers) — no settings to change.
3. Every `git push` to `main` redeploys. Data refreshes (`npm run fetch:dgda`, `build:index`, …) are run locally and
   committed; Vercel only builds the app.

The deployed site is public: anyone with the link can use it. Add sign-in / licensing before selling access.

## Medicine data pipeline

```
data/mendeley/*.csv (market list) ─┐
data/dgda/dgda_registry.json ──────┤
seeds/generic_knowledge.json ──────┼─► scripts/build_medex_index.js ─► public/medex-index.json ─► IndexedDB ─► search + checklist
seeds/indication_lexicon.json ─────┤      (npm run build:index)         (version-hashed, precached
importer / Medex exports (opt.) ───┘                                     for offline use)
```

| File | What it is |
|---|---|
| `data/mendeley/bd_medicinal_products.csv` | The brand list: Md Mahmudur Rahman & Md M Khan, *Medicinal Products in Bangladesh*, Mendeley Data V1 (2024), [doi:10.17632/zhtvkny53n.1](https://doi.org/10.17632/zhtvkny53n.1), **CC BY 4.0** — credited in the app footer and `data/mendeley/README.md` |
| `data/dgda/dgda_registry.json` | **DGDA Registered Drug Products** (39,110 products, registry updated 14 Oct 2026) from the DGHS national terminology server — DAR number, trade name, company, form, generic + strength. Government data published for interoperability, no explicit licence: credit DGDA / DGHS (done in the footer) and confirm terms before commercial distribution. Refresh with `npm run fetch:dgda` (~9 min, sequential) |
| `data/icd11/icd11_mms.json` → `public/icd11-index.json` | WHO **ICD-11 MMS** (release 2025-01) from the same national server — 17,388 diagnoses and findings after dropping substance codes and traditional-medicine (TM1/TM2) patterns. © WHO, **CC BY-ND 3.0 IGO**: commercial use allowed with codes and titles unmodified and WHO cited (done). Titles are WHO's formal names — the server carries no synonyms, so e.g. Kawasaki disease is "Mucocutaneous lymph node syndrome". Links to medicine lists are made by `scripts/build_icd11_index.js`, with clinical exclusions (benign neoplasms, neonatal / congenital / external-cause codes, "history of…" codes) |
| `seeds/indication_lexicon.json` | 166 diseases / indications: English synonyms, বাংলা aliases, optional link to a curated condition card, preferred dosage forms |
| `seeds/generic_knowledge.json` | 1,280 generics → therapeutic class, safety flags (`nsaid`, `anticoagulant`, `pregnancy_avoid`, …) and indication tiers (3 first-line · 2 alternative · 1 adjunct). Generated by `npm run build:knowledge` from class templates in `scripts/knowledge/` (Python 3, stdlib only) — edit a template once to change every generic in that class |
| `seeds/bd_medicines.json` | The 35 hand-built condition cards and their 62 brands, audited against the market list |

### Commands

```bash
npm run fetch:dgda         # re-download the DGDA registry snapshot (≈9 min, rate-limited)
npm run fetch:icd11        # re-download ICD-11 from the national server (≈5 min) …
npm run build:icd11        # … and rebuild public/icd11-index.json
npm run notices            # regenerate public/THIRD_PARTY_NOTICES.txt after dependency changes
python3 scripts/make_review_sheet.py . "docs/ডাক্তারের-রিভিউ-শিট.xlsx"   # doctor review workbook (needs openpyxl)
npm run build:index        # rebuild public/medex-index.json from the market list + registry (≈1.5 s)
npm run build:knowledge    # regenerate seeds/generic_knowledge.json after editing scripts/knowledge/*
npm run audit:seed         # check curated brands against the market list (--fix applies safe corrections)
npm run validate:seed      # referential checks for the seed and the lexicon
```

### How indications are assigned

1. **Knowledge map** — each generic's class template gives tiered indications. Combination products that are not
   listed inherit from their components ("Amlodipine + Telmisartan" → hypertension). Inherited indications that need
   systemic treatment are dropped for products sold only as creams / drops / pessaries (a gentamicin-containing cream
   does not treat septicaemia). Kits and other combos where inheritance would mislead are mapped explicitly.
2. **Route rules** — an antibacterial sold as eye drops also treats conjunctivitis, ear drops otitis, a steroid nasal
   spray allergic rhinitis, and so on.
3. **Free text** — indications in Medex-style `generic.csv` or importer output are matched against the lexicon
   (longer phrases owned by other terms are masked, so "pain" does not fire on "neuropathic pain").

**Market list + registry.** The market list loads first. A registry product with the same brand, normalised strength
("5 mg/5 ml" ≡ "100 mg/100 ml", "0.15%" ≡ "150 mg/100 g") and route is a duplicate; overlapping products teach
registry → market generic spellings, applied only when unambiguous (never "Lamivudine" → "…for hepatitis B"). Registry
typos fold only when exactly one 5+ letter word differs by one letter (so Hepatitis A/B vaccines and Dextran 40/70 stay
apart). Veterinary products are skipped (DGDA category 077 plus "-vet" brand names). Registry-only brands are shown
with a **registered** tag and ranked after marketed brands — registered does not mean currently sold.

Generics are merged across salts and route qualifiers ("Esomeprazole" ≡ "Esomeprazole Magnesium Trihydrate";
"Ciprofloxacin (Ophthalmic)" is the same row, with its eye drops in their own tab). For each generic and route, four
brands are offered — one per manufacturer first (Square, Beximco, Incepta, Renata, … order set by `--companies`) —
each at its most commonly marketed strength.

### In the app

- **Search** ranks curated conditions and indications together; an indication linked to a curated condition opens that
  card (`heartburn` → GERD), others open an indication card (`sinusitis`, `কালাজ্বর`, `DVT`). Typing a brand
  (`remac`, `napa`) puts brands first. Brand search covers all 20k brands (prefix match ≈1 ms, fuzzy only as fallback).
- **Indication cards** group generics into First-line / Alternative / Adjunct. Tick to prescribe; switch route
  (Tab/Cap · Syrup · Inhaler · Eye · …) and brand with chips; swapping a brand keeps your dose edits.
- **Curated cards** get a collapsible *More from drug database* list of generics the curated list doesn't cover.
- A database brand that matches a curated record resolves to the curated one (its hand-set dosing wins).
- CDS rules use the knowledge-map flags plus generic-name patterns in `src/lib/cds.ts`, so they cover every brand
  (e.g. any anticoagulant in dengue is flagged) and teratogens the flag map misses (warfarin, valproic acid, misoprostol…).
- Paediatric / oral drops get an **ml** dose unit, never teaspoons (80 mg/ml drops ≠ 120 mg/5 ml syrup).

Measured with the full dataset: UI interactive in ~180 ms; first load ~1.5–3 s while 20k brands are written to
IndexedDB, then ~220 ms on later loads (also offline); ~16 ms per keystroke; 2.6 MB index (precached).

### Known gaps

- Market availability is known only for the September 2024 list; newer products come from the DGDA registry and are
  tagged "registered" (registered ≠ currently sold). Prices and herbal/unani products are not covered (Adovas, a
  herbal syrup in the curated seed, is kept but cannot be verified).
- ~175 generics (1.2% of brands: water for injection, sanitisers, contrast media, sweeteners, some rare drugs) have no indication.
- Tiers are curated from standard references and Bangladeshi practice and have had a clinician review; re-review after
  editing `scripts/knowledge/build_knowledge.py`.

### Fetching individual pages

`scripts/medex_importer.js` fetches brand pages one at a time, for spot-updates rather than bulk download:

```bash
# Offline parser test against bundled fixtures
node scripts/medex_importer.js --file scripts/fixtures/medex_brand_sample.html --file scripts/fixtures/arogga_product_sample.html

# Search Medex and import the first 3 brand pages per term
node scripts/medex_importer.js --search "napa" --search "esomeprazole" --limit 3

# Import specific pages, merge into the curated seed, and attach them to a condition
node scripts/medex_importer.js --url https://medex.com.bd/brands/<id>/<slug> --merge --condition gerd --priority secondary
```

Output goes to `seeds/imported_medicines.json` (git-ignored) for review. Feed it to the index builder with
`--importer`, or use `--merge` to add records to the curated seed (deduplicated on brand + dosage form; the seed
version is bumped). Medex pages are parsed from their labelled fields (`title="Generic Name"`, `Strength`,
`Manufactured by`, `Dosage Form`, indications section). Other e-pharmacy pages such as Arogga are parsed from
schema.org `Product` JSON-LD. Keep request volume low (default 1.5 s delay), respect each site's terms and
robots.txt, and expect to update the selectors if the markup changes. The selectors haven't been tested against the
live sites.
