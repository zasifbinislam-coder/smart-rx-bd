# Supplementary brands

`brands.csv` — drugs to offer in addition to the 2024 market list and the DGDA snapshot. Same columns as the market
list. Rebuilt into the index by `npm run build:index`.

## Brands on sale in Bangladesh (not in either source yet)

| Brand | Source |
|---|---|
| Tirzep 2.5 / 7.5 / 12.5 (tirzepatide, ACI Limited) | ePharma listing, checked 2026-10-28 |
| Tizma (tirzepatide, Globe Biotech) | launch report, 2026-10-01 — strength not confirmed, left blank |
| Duotir (tirzepatide, Opsonin) | trade listing only — strength not confirmed, left blank |

## Generic-name entries (no Bangladeshi brand found)

edoxaban, teneligliptin, inclisiran, evolocumab, rimegepant, dupilumab, fexuprazan, tegoprazan, romosozumab,
tafenoquine, levosulpiride, mosapride. Listed under the company "No BD brand listed (generic name)" so a doctor can
prescribe them by generic name if wanted. Strengths are the usual international labelling, **not** checked against a
Bangladesh product; they may not be sold here. Default doses are "As directed" for the injectables, edoxaban,
tafenoquine and rimegepant — the doctor writes the dose.

Add a row only after checking the brand, strength and company against a source; note the source here.
