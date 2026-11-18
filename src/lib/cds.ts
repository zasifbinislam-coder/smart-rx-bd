import { baseGenericKey, formGroup } from '../../scripts/lib/medex_shared.js';
import type { Diagnosis, Patient, RxItem } from '../types';
import { ageInYears } from './format';

export type Severity = 'danger' | 'warning' | 'info';
export interface Alert {
  id: string;
  severity: Severity;
  message: string;
}

const has = (i: RxItem, flag: string) => i.flags.includes(flag);
const names = (items: RxItem[]) => items.map((i) => i.brand).join(' + ');

// Eye / ear / nose / skin preparations act locally and are left out of the systemic interaction rules.
const LOCAL_GROUPS = new Set(['eye', 'ear', 'nasal', 'topical']);
const isLocal = (i: RxItem) => LOCAL_GROUPS.has(formGroup(i.form));

/**
 * Drug groups recognised from the generic name and class as well as the index flags, so the checks also cover custom
 * medicines (saved without flags) and generics the flag map misses. Matched against "<generic> | <class>", lower-case.
 */
const GROUPS = {
  nsaid: { flag: 'nsaid', re: /aceclofenac|diclofenac|ibuprofen|naproxen|ketorolac|etoricoxib|celecoxib|indomethacin|mefenamic|piroxicam|meloxicam|tenoxicam|lornoxicam|ketoprofen|flurbiprofen|etodolac|nimesulide|nabumetone|\|\s*nsaid/ },
  antiplatelet: { flag: 'antiplatelet', re: /aspirin|clopidogrel|ticagrelor|prasugrel|cilostazol|dipyridamole|ticlopidine/ },
  anticoagulant: { flag: 'anticoagulant', re: /warfarin|apixaban|rivaroxaban|dabigatran|edoxaban|heparin|enoxaparin|dalteparin|fondaparinux/ },
  ppi: { re: /(omep|esomep|pantop|rabep|lansop)razole|proton pump|\bppi\b/ },
  acei: { re: /\b(capto|enala|lisino|rami|perindo|benaze|fosino|quina|imida|trandola|cilaza|zofeno)pril\b|ace inhibitor/ },
  arb: { re: /sartan\b|\barb\b/ },
  // potassium salts, but not ORS, IV fluids or multivitamins that merely contain some
  kRaising: { re: /spironolactone|eplerenone|finerenone|amiloride|triamterene|^(?![^|]*(sodium|glucose|dextrose|rice|vitamin|ascorbic))[^|]*potassium (chloride|citrate|bicarbonate|gluconate)/ },
  diuretic: { re: /furosemide|frusemide|torsemide|bumetanide|hydrochlorothiazide|chlorthalidone|indapamide|spironolactone|eplerenone|amiloride/ },
  fq: { flag: 'fluoroquinolone', re: /floxacin|nalidixic/ },
  macrolide: { re: /azithromycin|clarithromycin|erythromycin|roxithromycin/ },
  // CredibleMeds "known risk of torsades" drugs commonly prescribed in Bangladesh
  qt: { re: /azithromycin|clarithromycin|erythromycin|ciprofloxacin|levofloxacin|moxifloxacin|gatifloxacin|domperidone|ondansetron|haloperidol|chlorpromazine|amiodarone|sotalol|citalopram|hydroxychloroquine|chloroquine|methadone|fluconazole|ketoconazole|donepezil/ },
  strongCyp3a4: { re: /clarithromycin|erythromycin|itraconazole|ketoconazole|voriconazole|posaconazole|ritonavir/ },
  cyp3a4Statin: { re: /simvastatin|lovastatin|atorvastatin/ },
  statin: { re: /(atorva|rosuva|simva|prava|pitava|fluva|lova)statin/ },
  warfarin: { re: /warfarin|acenocoumarol/ },
  warfarinPotentiator: { re: /metronidazole|fluconazole|miconazole|clarithromycin|erythromycin|ciprofloxacin|levofloxacin|co-?trimoxazole|sulfamethoxazole|amiodarone/ },
  clopidogrel: { re: /clopidogrel/ },
  cyp2c19Ppi: { re: /\b(es)?omeprazole/ },
  serotonergic: { re: /sertraline|fluoxetine|paroxetine|citalopram|fluvoxamine|venlafaxine|duloxetine|clomipramine|imipramine/ },
  serotonergicOpioid: { re: /tramadol|tapentadol|pethidine|fentanyl|methadone/ },
  opioid: { re: /tramadol|tapentadol|morphine|pethidine|codeine|fentanyl|buprenorphine|methadone|oxycodone|pentazocine|nalbuphine/ },
  benzo: { re: /(clon|di|lor|brom|nitr|ox|tem|flur)azepam|(alpr|mid|tri)azolam|clobazam|chlordiazepoxide/ },
  pde5: { re: /sildenafil|tadalafil|vardenafil|avanafil/ },
  nitrate: { re: /nitroglycerin|glyceryl trinitrate|isosorbide|nicorandil/ },
  methotrexate: { re: /methotrexate/ },
  trimethoprim: { re: /trimethoprim|co-?trimoxazole/ },
  rateCcb: { re: /verapamil|diltiazem/ },
  betaBlocker: { flag: 'beta_blocker', re: /olol\b|alol\b|carvedilol/ },
  theophylline: { re: /theophylline|aminophylline|doxofylline/ },
  sulfonylurea: { re: /gliclazide|glimepiride|glibenclamide|glipizide/ },
  ssri: { re: /sertraline|fluoxetine|paroxetine|citalopram|fluvoxamine/ },
  aspirin: { re: /aspirin|acetylsalicylic/ },
  childOpioid: { re: /codeine|tramadol/ },
  promethazine: { re: /promethazine/ },
  tetracycline: { re: /tetracycline|doxycycline|minocycline|oxytetracycline/ },
  digoxin: { re: /digoxin/ },
  digoxinRaiser: { re: /amiodarone|verapamil|diltiazem|clarithromycin|erythromycin|quinidine|propafenone/ },
  lithium: { re: /lithium/ },
  thiazide: { re: /hydrochlorothiazide|chlorthalidone|indapamide/ },
  gemfibrozil: { re: /gemfibrozil/ },
  hypoglycemicBoost: { re: /fluconazole|miconazole|co-?trimoxazole|sulfamethoxazole/ },
  // oral antacids and mineral supplements that bind quinolones / tetracyclines in the gut
  cation: { re: /(aluminium|aluminum|magnesium) (hydroxide|oxide|trisilicate)|calcium (carbonate|citrate|lactate|gluconate)|ferrous|ferric|\biron\b|\bzinc\b|sucralfate/ },
  levothyroxine: { re: /levothyroxine|thyroxine/ },
  antibioMacrolideCyp: { re: /clarithromycin|erythromycin/ },
  // Contraindicated in pregnancy: teratogenic or fetotoxic (ACE inhibitors / ARBs in the 2nd–3rd trimester)
  teratogen: { re: /warfarin|valpro|isotretinoin|acitretin|methotrexate|misoprostol|mifepristone|thalidomide|lenalidomide|mycophenolate|leflunomide|ribavirin|finasteride|dutasteride|carbamazepine|phenytoin|topiramate|lithium|danazol|(atorva|rosuva|simva|prava|pitava|fluva|lova)statin|sartan\b|\b(capto|enala|lisino|rami|perindo|benaze|fosino|quina|imida|trandola|cilaza|zofeno)pril\b/ },
} satisfies Record<string, { flag?: string; re: RegExp }>;
type Group = keyof typeof GROUPS;

const hay = (i: RxItem) => `${i.generic} | ${i.drugClass}`.toLowerCase();
const is = (i: RxItem, g: Group) => {
  const { re, flag } = GROUPS[g] as { flag?: string; re: RegExp };
  return (!!flag && has(i, flag)) || re.test(hay(i));
};

// Same-class pairs worth flagging even when the generics differ
const DUP_GROUPS: [Group, string, Severity][] = [
  ['nsaid', 'Dual NSAID', 'danger'],
  ['ppi', 'Two PPIs', 'warning'],
  ['acei', 'Two ACE inhibitors', 'danger'],
  ['arb', 'Two ARBs', 'danger'],
  ['statin', 'Two statins', 'warning'],
  ['betaBlocker', 'Two beta blockers', 'warning'],
  ['benzo', 'Two benzodiazepines', 'warning'],
  ['sulfonylurea', 'Two sulfonylureas', 'danger'],
  ['fq', 'Two fluoroquinolones', 'warning'],
  ['macrolide', 'Two macrolides', 'warning'],
  ['ssri', 'Two SSRIs', 'warning'],
];

// Drug classes where two items together are usually intentional (combination therapy / supplements).
const DUP_CLASS_OK = new Set(['Vitamin B complex', 'Calcium + Vitamin D', 'Oral rehydration salt', 'Zinc supplement']);

// Allergy keyword → what it should match on a medicine (generic/class/flags, lower-case substrings).
const ALLERGY_GROUPS: Record<string, string[]> = {
  penicillin: ['penicillin', 'cillin'],
  sulfa: ['sulfa', 'sulpha', 'sulfamethoxazole', 'cotrimoxazole', 'co-trimoxazole'],
  nsaid: ['nsaid', 'aspirin', 'diclofenac', 'aceclofenac', 'naproxen', 'ibuprofen', 'ketorolac', 'etoricoxib', 'celecoxib'],
  aspirin: ['aspirin', 'nsaid'],
  quinolone: ['fluoroquinolone', 'floxacin'],
  macrolide: ['macrolide', 'azithromycin', 'clarithromycin', 'erythromycin'],
  cephalosporin: ['cephalosporin', 'cef', 'cephalexin', 'cephradine'],
  metronidazole: ['metronidazole', 'nitroimidazole'],
};

const MAX_PARACETAMOL_MG_DAY = 4000;
const MAX_PARACETAMOL_MG_KG_DAY = 60;

/** Doses per day from a pattern such as "1+0+1" or "½+½+½"; null for SOS / free text */
export function dosesPerDay(freq: string): number | null {
  const f = freq.trim();
  if (!/^[\d½¼.]+(\+[\d½¼.]+)+$/.test(f)) return null;
  return f.split('+').reduce((sum, x) => sum + parseFloat(x.replace('½', '.5').replace('¼', '.25').replace(/^\./, '0.')), 0);
}

/** mg of drug in one dose unit (a tablet, a 5 ml teaspoon, 1 ml); null when the strength or unit can't be read */
export function mgPerDoseUnit(i: Pick<RxItem, 'strength' | 'unit'>): number | null {
  const m = i.strength.toLowerCase().replace(/\s/g, '').match(/^([\d.]+)(mg|gm?|mcg)(?:\/([\d.]*)ml)?$/);
  if (!m) return null;
  const mg = +m[1] * (m[2] === 'mcg' ? 0.001 : m[2].startsWith('g') ? 1000 : 1);
  if (m[3] === undefined) return i.unit ? null : mg; // tablet / capsule / suppository: counted as units
  const perMl = mg / (m[3] ? +m[3] : 1);
  return i.unit === 'tsf' ? perMl * 5 : i.unit === 'ml' ? perMl : null;
}

export function runCds(items: RxItem[], diagnoses: Diagnosis[], patient: Patient): Alert[] {
  const alerts: Alert[] = [];
  const dx = new Set(diagnoses.map((d) => d.id).filter(Boolean) as string[]);
  const dxText = diagnoses.map((d) => d.name.toLowerCase()).join(' | ');
  const age = ageInYears(patient);
  const weight = parseFloat(patient.weight);
  const push = (id: string, severity: Severity, message: string) => alerts.push({ id, severity, message });
  const systemic = items.filter((i) => !isLocal(i));
  const sys = (g: Group) => systemic.filter((i) => is(i, g));
  const distinct = (list: RxItem[]) => new Set(list.map((i) => baseGenericKey(i.generic))).size;

  // Duplicate generic / shared ingredient (Napa + Napa Extra both contain paracetamol). Local and systemic forms of
  // one generic (ciprofloxacin tablet + eye drops) are separate routes, not duplicates.
  const route = (i: RxItem) => (isLocal(i) ? formGroup(i.form) : 'systemic');
  const ingredients = (i: RxItem) => baseGenericKey(i.generic).split(' + ').filter((x) => x.length > 2);
  const reported = new Set<string>();
  items.forEach((a, ai) => items.slice(ai + 1).forEach((b) => {
    if (route(a) !== route(b) || (has(a, 'supplement') && has(b, 'supplement'))) return;
    const shared = ingredients(a).filter((x) => ingredients(b).includes(x));
    if (!shared.length) return;
    const id = `dup-${shared.join('+')}-${route(a)}`;
    if (reported.has(id)) return;
    reported.add(id);
    const same = baseGenericKey(a.generic) === baseGenericKey(b.generic);
    push(id, 'danger', same ? `Duplicate generic (${a.generic}): ${a.brand} + ${b.brand}.` : `Same ingredient (${shared.join(', ')}) in ${a.brand} + ${b.brand} — risk of double dosing.`);
  }));

  // Duplicate therapy: same class, different generics
  const dupGroups = new Set<string>();
  for (const [g, label, sev] of DUP_GROUPS) {
    const list = sys(g);
    if (list.length < 2 || distinct(list) < 2) continue;
    dupGroups.add(g);
    push(`dup-class-${g}`, sev, `${label}: ${names(list)} — duplicate therapy.`);
  }
  const byClass = groupBy(systemic, (i) => i.drugClass);
  for (const [c, list] of byClass) {
    if (!c || list.length < 2 || DUP_CLASS_OK.has(c) || /^combination|\+/i.test(c) || distinct(list) < 2) continue;
    if (DUP_GROUPS.some(([g]) => dupGroups.has(g) && list.every((i) => is(i, g)))) continue; // already reported above
    push(`dup-class-${c}`, 'warning', `Two drugs from the same class (${c}): ${names(list)}.`);
  }

  const nsaids = sys('nsaid');
  // Antiplatelets and anticoagulants share the bleeding-risk rules
  const antithrombotics = systemic.filter((i) => is(i, 'antiplatelet') || is(i, 'anticoagulant'));
  const anticoagulants = sys('anticoagulant');
  const isDengue = dx.has('dengue') || /dengue|ডেঙ্গ/.test(dxText);
  const raas = [...sys('acei'), ...sys('arb')];

  if (isDengue && (nsaids.length || antithrombotics.length))
    push('dengue-nsaid', 'danger', `NSAID / blood thinner in dengue (bleeding risk): ${names([...new Set([...nsaids, ...antithrombotics])])}. Use paracetamol only.`);
  if (nsaids.length && (dx.has('gerd') || dx.has('pud') || /gerd|reflux|peptic|ulcer|gastritis/.test(dxText)))
    push('nsaid-gi', 'warning', `NSAID with GERD / peptic ulcer: ${names(nsaids)}. Prefer paracetamol or add PPI cover.`);
  if (nsaids.length && !systemic.some((i) => is(i, 'ppi')))
    push('nsaid-ppi', 'info', 'NSAID prescribed without gastroprotection — consider adding a PPI.');
  if (nsaids.length && antithrombotics.length)
    push('nsaid-antiplatelet', 'warning', `NSAID + antiplatelet/anticoagulant increases bleeding risk: ${names([...new Set([...nsaids, ...antithrombotics])])}.`);
  if (anticoagulants.length && systemic.some((i) => is(i, 'antiplatelet') && !anticoagulants.includes(i)))
    push('anticoag-antiplatelet', 'warning', `Anticoagulant + antiplatelet — high bleeding risk, confirm the indication: ${names(antithrombotics)}.`);
  if (nsaids.length && (dx.has('asthma') || /asthma|হাঁপানি/.test(dxText)))
    push('nsaid-asthma', 'warning', `NSAID in asthma — can trigger bronchospasm in NSAID-sensitive patients: ${names(nsaids)}.`);
  // Beta-blocker eye drops (timolol) are absorbed systemically, so local forms count here
  const betaBlockers = items.filter((i) => is(i, 'betaBlocker'));
  if (betaBlockers.length && (dx.has('asthma') || /asthma|copd|হাঁপানি/.test(dxText + patient.complaints.toLowerCase() + patient.history.toLowerCase())))
    push('bb-asthma', 'danger', `Beta blocker with asthma / COPD — bronchospasm risk: ${names(betaBlockers)}.`);

  // Drug–drug interactions
  // fires when two different items fall in the two groups
  const pair = (id: string, sev: Severity, a: Group | RxItem[], b: Group | RxItem[], msg: string) => {
    const x = typeof a === 'string' ? sys(a) : a, y = typeof b === 'string' ? sys(b) : b;
    if (x.some((i) => y.some((j) => j !== i))) push(id, sev, `${msg}: ${names([...new Set([...x, ...y])])}.`);
  };
  pair('acei-arb', 'danger', 'acei', 'arb', 'ACE inhibitor + ARB (dual RAAS blockade) — hyperkalaemia and renal failure, avoid');
  pair('raas-k', 'warning', raas, 'kRaising', 'ACE inhibitor / ARB + potassium-sparing diuretic or potassium — hyperkalaemia, check K⁺ and creatinine');
  if (nsaids.length && raas.length && sys('diuretic').length)
    push('triple-whammy', 'warning', `NSAID + ACE inhibitor/ARB + diuretic ("triple whammy") — acute kidney injury risk: ${names([...new Set([...nsaids, ...raas, ...sys('diuretic')])])}.`);
  const qt = sys('qt');
  if (distinct(qt) >= 2) {
    const fq = qt.filter((i) => is(i, 'fq'));
    push('qt', 'warning', `${fq.length ? 'Fluoroquinolone + another QT-prolonging drug' : 'Two QT-prolonging drugs'} — torsades risk, check ECG / electrolytes in cardiac patients: ${names(qt)}.`);
  }
  pair('warfarin-inr', 'warning', 'warfarin', 'warfarinPotentiator', 'Warfarin + interacting drug — INR rise / bleeding, monitor INR');
  pair('clopidogrel-ppi', 'warning', 'clopidogrel', 'cyp2c19Ppi', 'Clopidogrel + omeprazole/esomeprazole reduces the antiplatelet effect — prefer pantoprazole');
  pair('statin-cyp3a4', 'warning', 'cyp3a4Statin', 'strongCyp3a4', 'Statin + strong CYP3A4 inhibitor — myopathy / rhabdomyolysis risk, withhold the statin during the course');
  pair('serotonin', 'warning', 'serotonergic', 'serotonergicOpioid', 'Serotonergic antidepressant + tramadol-type opioid — serotonin syndrome and seizure risk');
  pair('benzo-opioid', 'danger', 'benzo', 'opioid', 'Benzodiazepine + opioid — respiratory depression, avoid or use lowest doses');
  pair('pde5-nitrate', 'danger', 'pde5', 'nitrate', 'PDE-5 inhibitor + nitrate — severe hypotension, contraindicated');
  pair('mtx-tmp', 'danger', 'methotrexate', 'trimethoprim', 'Methotrexate + trimethoprim / co-trimoxazole — marrow suppression, avoid');
  pair('bb-ccb', 'warning', 'betaBlocker', 'rateCcb', 'Beta blocker + verapamil/diltiazem — bradycardia and heart block');
  pair('digoxin-raiser', 'warning', 'digoxin', 'digoxinRaiser', 'Digoxin + amiodarone / verapamil / diltiazem / macrolide — digoxin level rises, toxicity risk, monitor levels');
  pair('lithium-nsaid', 'danger', 'lithium', 'nsaid', 'Lithium + NSAID — lithium toxicity');
  pair('lithium-raas', 'danger', 'lithium', raas, 'Lithium + ACE inhibitor / ARB — lithium toxicity');
  pair('lithium-thiazide', 'danger', 'lithium', 'thiazide', 'Lithium + thiazide diuretic — lithium toxicity');
  pair('mtx-nsaid', 'warning', 'methotrexate', 'nsaid', 'Methotrexate + NSAID — reduced methotrexate clearance, toxicity risk');
  pair('statin-gemfibrozil', 'warning', 'statin', 'gemfibrozil', 'Statin + gemfibrozil — myopathy / rhabdomyolysis risk (fenofibrate is safer)');
  pair('sulfonylurea-azole', 'warning', 'sulfonylurea', 'hypoglycemicBoost', 'Sulfonylurea + fluconazole / co-trimoxazole — severe hypoglycaemia, warn the patient and check sugar');
  pair('bb-sulfonylurea', 'info', 'betaBlocker', 'sulfonylurea', 'Beta blocker + sulfonylurea — hypoglycaemia symptoms (tremor, palpitation) may be masked');
  pair('ssri-bleed-nsaid', 'warning', 'ssri', 'nsaid', 'SSRI + NSAID — GI bleeding risk, consider PPI cover');
  pair('ssri-bleed-anticoag', 'warning', 'ssri', 'anticoagulant', 'SSRI + anticoagulant — bleeding risk');
  pair('ssri-bleed-antiplatelet', 'warning', 'ssri', 'antiplatelet', 'SSRI + antiplatelet — bleeding risk');
  pair('theo-macrolide', 'warning', 'theophylline', 'antibioMacrolideCyp', 'Theophylline + clarithromycin / erythromycin — theophylline toxicity');
  pair('chelation-fq', 'info', 'fq', 'cation', 'Quinolone + antacid / iron / calcium / zinc — the quinolone is not absorbed; give it 2 h before or 6 h after');
  pair('chelation-tetra', 'info', 'tetracycline', 'cation', 'Tetracycline + antacid / iron / calcium / zinc — poor absorption; separate by 2–3 h');
  pair('levothyroxine-cation', 'info', 'levothyroxine', 'cation', 'Levothyroxine + calcium / iron / antacid — reduced absorption; give levothyroxine alone, 4 h apart');
  pair('theo-cipro', 'warning', 'theophylline', sys('fq').filter((i) => /ciprofloxacin/.test(hay(i))), 'Theophylline + ciprofloxacin — theophylline toxicity');

  // Pregnancy and women of childbearing age
  const teratogens = systemic.filter((i) => is(i, 'teratogen'));
  if (patient.gender === 'Female' && patient.pregnant) {
    if (teratogens.length) push('preg-terato', 'danger', `Contraindicated in pregnancy (teratogenic / fetotoxic): ${names(teratogens)}.`);
    const avoid = items.filter((i) => has(i, 'pregnancy_avoid') && !teratogens.includes(i));
    if (avoid.length) push('preg', 'danger', `Avoid / use with caution in pregnancy: ${names(avoid)}.`);
  } else if (patient.gender === 'Female' && teratogens.length && (Number.isNaN(age) || (age >= 12 && age <= 50))) {
    push('childbearing', 'warning', `Teratogenic drug in a woman of childbearing age — rule out pregnancy and advise contraception: ${names(teratogens)}.`);
  }

  // Children and the elderly
  if (!Number.isNaN(age)) {
    const fq = sys('fq');
    if (fq.length && age < 18) push('fq-child', 'warning', `Fluoroquinolone in patient under 18: ${names(fq)}.`);
    if (age < 12 && systemic.length && !(weight > 0)) push('child-weight', 'warning', 'Child under 12 — enter the weight: paediatric doses are calculated per kg.');
    const aspirin = sys('aspirin');
    if (aspirin.length && age < 16) push('aspirin-child', 'warning', `Aspirin under 16 years — Reye's syndrome risk (specialist indications such as Kawasaki only): ${names(aspirin)}.`);
    const opioid = sys('childOpioid');
    if (opioid.length && age < 12) push('opioid-child', 'danger', `Codeine / tramadol is contraindicated under 12 years (respiratory depression): ${names(opioid)}.`);
    const prom = sys('promethazine');
    if (prom.length && age < 2) push('promethazine-child', 'danger', `Promethazine is contraindicated under 2 years (fatal respiratory depression): ${names(prom)}.`);
    const tet = sys('tetracycline');
    if (tet.length && age < 8) push('tetracycline-child', 'warning', `Tetracycline under 8 years — permanent tooth staining: ${names(tet)}.`);
  }

  // Paracetamol ceiling across all paracetamol items (Napa + Ace, tablets + syrup)
  const pcm = systemic.filter((i) => baseGenericKey(i.generic) === 'paracetamol');
  if (pcm.length) {
    let mgDay = 0;
    let complete = true;
    for (const i of pcm) {
      const n = dosesPerDay(i.frequency), mg = mgPerDoseUnit(i);
      if (n === null || mg === null) complete = false;
      else mgDay += n * mg;
    }
    const child = !Number.isNaN(age) && age < 12;
    const limit = weight > 0 ? Math.min(MAX_PARACETAMOL_MG_DAY, MAX_PARACETAMOL_MG_KG_DAY * weight) : child ? null : MAX_PARACETAMOL_MG_DAY;
    const perKg = weight > 0 ? ` (${Math.round(mgDay / weight)} mg/kg/day)` : '';
    if (limit !== null && mgDay > limit)
      push('pcm-max', 'danger', `Paracetamol ${complete ? '' : 'at least '}${Math.round(mgDay)} mg/day${perKg} exceeds the maximum of ${Math.round(limit)} mg/day${weight > 0 ? ` (${MAX_PARACETAMOL_MG_KG_DAY} mg/kg/day, max 4 g)` : ''}: ${names(pcm)}.`);
    else if (weight > 0 && mgDay > 0 && child)
      push('pcm-dose', 'info', `Paracetamol ${Math.round(mgDay)} mg/day${perKg}${complete ? '' : ' + SOS doses'} — maximum ${MAX_PARACETAMOL_MG_KG_DAY} mg/kg/day.`);
  }

  const sedatives = systemic.filter((i) => has(i, 'sedative') || is(i, 'benzo') || is(i, 'opioid'));
  if (sedatives.length >= 2) push('sed-multi', 'warning', `Multiple sedating drugs: ${names(sedatives)}. Warn about drowsiness.`);
  if (sedatives.length && !Number.isNaN(age) && age >= 65) push('sed-elderly', 'warning', `Sedating drug in elderly patient (fall risk): ${names(sedatives)}.`);

  if (items.some((i) => has(i, 'no_alcohol'))) push('alcohol', 'info', 'Metronidazole-type drug: advise no alcohol during and 48 h after the course.');
  if (items.some((i) => has(i, 'controlled'))) push('controlled', 'info', 'Controlled drug: keep the course short; record in the register.');

  // Allergies
  const allergyText = patient.allergies.toLowerCase();
  if (allergyText.trim()) {
    for (const item of items) {
      const text = `${item.generic} ${item.drugClass} ${item.brand} ${item.flags.join(' ')}`.toLowerCase();
      for (const [key, terms] of Object.entries(ALLERGY_GROUPS)) {
        const allergic = allergyText.includes(key) || terms.some((t) => t.length > 3 && allergyText.includes(t));
        if (allergic && terms.some((t) => text.includes(t))) {
          push(`allergy-${item.uid}`, 'danger', `Allergy alert: patient reports "${patient.allergies}" — ${item.brand} (${item.generic}).`);
          break;
        }
      }
      if (ingredients(item).some((g) => g.length > 3 && allergyText.includes(g)))
        if (!alerts.some((a) => a.id === `allergy-${item.uid}`))
          push(`allergy-${item.uid}`, 'danger', `Allergy alert: ${item.brand} contains ${item.generic}.`);
    }
    if (/penicillin|amoxicillin|cillin/.test(allergyText)) {
      const cephs = items.filter((i) => /cephalosporin|\bcef|cephalexin|cephradine/i.test(hay(i)));
      if (cephs.length) push('pen-ceph', 'warning', `Penicillin allergy: possible cross-reactivity with ${names(cephs)}.`);
    }
  }

  const order: Record<Severity, number> = { danger: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

function groupBy<T>(arr: T[], fn: (x: T) => string) {
  const m = new Map<string, T[]>();
  for (const x of arr) {
    const k = fn(x);
    m.set(k, [...(m.get(k) ?? []), x]);
  }
  return m;
}
