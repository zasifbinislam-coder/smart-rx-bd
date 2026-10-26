# DGDA registered drug products

`dgda_registry.json` — snapshot of **DGDA Registered Drug Products** (source `MoHFW/DGDA-Drugs`) from Bangladesh's
national terminology server, https://tr.ocl.dghs.gov.bd (public read access). Each row: DAR (registration) number,
trade name, company, dosage form, generic + strength text, data-quality flag.

- **Registration data:** Directorate General of Drug Administration (DGDA), Government of Bangladesh; curated and
  published by DGHS (MoHFW) as the code system https://fhir.dghs.gov.bd/core/CodeSystem/dgda-drug-registry
  (Bangladesh Core FHIR IG).
- **Licence:** none stated on the source. It is published openly for health-information interoperability; credit
  DGDA / DGHS (the app does, in its footer) and confirm terms with DGHS before commercial distribution.
- **Refresh:** `npm run fetch:dgda` (sequential, rate-limited — the server is slow), then `npm run build:index`.

Registration ≠ availability: the index marks brands that are registered but not on the 2024 market list as
"registered", and ranks them after marketed brands. Veterinary products in the registry are skipped.
