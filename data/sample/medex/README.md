Illustrative sample in the Medex export layout (`medicine.csv` + `generic.csv`), used to test the free-text
indication path of the index builder. Rows are hand-written and **not verified**; "Example Pharma" rows are fictitious.

`npm run build:index:sample` writes `data/sample/medex-index.sample.json` (git-ignored) — the shipped index in
`public/` is built from the market list in `data/mendeley/` by `npm run build:index`.
