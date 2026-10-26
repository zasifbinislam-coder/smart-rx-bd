// Helpers shared by the Medex importer and the index builder. Zero dependencies.

/** "Square Pharmaceuticals PLC" → "Square", "The ACME Laboratories Ltd." → "ACME", "Novartis (Bangladesh) Ltd." → "Novartis" */
export const shortCompany = (c = '') =>
  c.replace(/\(.*?\)/g, ' ').split(',')[0].replace(/^the\s+/i, '') // "Square Pharmaceuticals PLC, Gazipur" → plant location dropped
    .replace(/\b(pharmaceuticals?|pharma|laboratories|limited|ltd\.?|plc\.?|bangladesh|industries|company|co\.|operations?)(?=\W|$)/gi, '')
    .replace(/[.,]/g, '').replace(/\s+/g, ' ').trim();

export const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Normalised generic key: case, spacing, salt-insensitive punctuation */
export const genericKey = (g = '') => g.toLowerCase().replace(/\s*\+\s*/g, ' + ').replace(/[^a-z0-9+ ()-]/g, '').replace(/\s+/g, ' ').trim();

/**
 * Coarse route/presentation group used to pick sensible brands for an indication
 * (eye drops for conjunctivitis, creams for tinea, tablets by default).
 */
export function formGroup(form = '') {
  const f = form.toLowerCase();
  if (/eye|ophthalm/.test(f)) return 'eye';
  if (/\bear\b|otic/.test(f)) return 'ear';
  if (/nasal/.test(f)) return 'nasal';
  if (/inhal|rotacap|nebuli|respirator|\bhfa\b|\bgas\b/.test(f)) return 'inhal';
  if (/inject|infusion|\biv\b|\bim\b|vial|ampoule/.test(f)) return 'inj';
  if (/suppos|vaginal|pessary|enema|rectal/.test(f)) return 'pv-pr';
  if (/cream|ointment|gel|lotion|topical|shampoo|dusting|mouthwash|spray|paint|scalp/.test(f)) return 'topical';
  if (/syrup|suspension|solution|elixir|oral drop|paediatric drop|pediatric drop|powder for/.test(f)) return 'liquid';
  return 'oral';
}

/** RFC-4180 CSV → array of row arrays (handles quotes, escaped quotes, CRLF and newlines inside quotes). */
export function parseCsv(src) {
  const rows = [];
  let row = [], field = '', q = false;
  const s = src.replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

/**
 * CSV → objects keyed by canonical names. `columns` maps canonical name → regex tested against
 * normalised headers, so exports with slightly different headings ("brand name", "Brand_Name") still load.
 */
export function readTable(src, columns) {
  const [header, ...rows] = parseCsv(src);
  const norm = header.map((h) => h.toLowerCase().replace(/[_\s]+/g, ' ').trim());
  const idx = Object.fromEntries(Object.entries(columns).map(([k, re]) => [k, norm.findIndex((h) => re.test(h))]));
  const missing = Object.entries(idx).filter(([, i]) => i < 0).map(([k]) => k);
  return {
    missing,
    rows: rows.map((r) => Object.fromEntries(Object.entries(idx).map(([k, i]) => [k, i < 0 ? '' : (r[i] ?? '').trim()]))),
  };
}

/** Default company preference for "top brands" (lower index = shown first). Override with --companies. */
export const COMPANY_RANK = [
  'Square', 'Beximco', 'Incepta', 'Renata', 'Eskayef', 'ACI', 'Healthcare', 'Opsonin', 'Aristopharma', 'ACME',
  'Drug International', 'Radiant', 'Popular', 'Sanofi', 'Novartis', 'GSK', 'Ibn Sina', 'Navana', 'Orion', 'Delta',
  'General', 'Unimed Unihealth', 'Beacon', 'Everest', 'Ziska', 'Novo Nordisk', 'SMC', 'Servier', 'Abbott',
];

const SALTS = new Set(['hydrochloride', 'hcl', 'sodium', 'potassium', 'calcium', 'magnesium', 'maleate', 'mesylate', 'besylate', 'besilate',
  'succinate', 'bisulphate', 'bisulfate', 'tartrate', 'fumarate', 'citrate', 'sulphate', 'sulfate', 'phosphate', 'acetate', 'bromide', 'dihydrate', 'monohydrate',
  'trihydrate', 'hemihydrate', 'sesquihydrate', 'capsule', 'tablet', 'hydrobromide', 'dihydrochloride', 'decanoate', 'tromethamine', 'hemifumarate', 'mesilate', 'hydrocloride', 'anhydrous', 'axetil', 'hyclate', 'propionate', 'dipropionate', 'furoate']);

/**
 * Salt-insensitive generic key for matching across sources: "Fexofenadine Hydrochloride" ≡ "Fexofenadine".
 * Only words after the first are treated as salts, so "Magnesium Hydroxide" and "Calcium Carbonate" survive.
 */
export const baseGenericKey = (g = '') =>
  genericKey(g).replace(/\(.*?\)/g, '').split('+')
    .map((p) => p.trim().split(/\s+/).filter((w, i) => w && (i === 0 || !SALTS.has(w))).join(' '))
    .filter(Boolean).sort().join(' + ');

/**
 * Identity of a product across sources: "Napa 500"/"500 mg"/Tablet ≡ "Napa"/"500 mg"/"Tablet (Film Coated)", and
 * "Moxaclav 625"/"500 mg+125 mg" ≡ "Moxaclav"/"500 mg+125 mg" (combination brands are often named by the total).
 */
export function brandKey(name = '', strength = '', form = '') {
  const nums = (strength.split('/')[0].match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  const first = nums[0] ?? '';
  const total = nums.reduce((a, b) => a + b, 0);
  // route / form words the registry appends to trade names ("Ceftron IM/IV", "Tarlica 5 FC Tablet", "Napa Syrup");
  // strength-bearing suffixes (DS, Forte, Plus, XR, SR, MR) are kept — they name different products
  const ROUTE_WORDS = /\s+(hfa|im\/iv|iv\/im|iv|im|sc|inj|injection|infusion|tabs?|tablets?|caps?|capsules?|fc|syrup|susp|suspension|inhaler|(eye|ear|nasal)\s+drops?|drops?|cream|ointment|gel|lotion|sachet)$/;
  let base = name.toLowerCase().trim();
  for (let prev = ''; prev !== base; ) { prev = base; base = base.replace(ROUTE_WORDS, ''); }
  const trailing = base.match(/\s+(\d+(?:\.\d+)?)(?:\/\d+(?:\.\d+)?)*(\s*(mg|mcg|gm?|ml|iu|%))?$/);
  if (trailing && (+trailing[1] === first || (nums.length > 1 && +trailing[1] === total))) base = base.slice(0, trailing.index);
  return `${base}|${strengthSig(strength)}|${formGroup(form)}`;
}

const MASS = { mcg: 0.001, 'µg': 0.001, ug: 0.001, mg: 1, g: 1000, gm: 1000, gram: 1000, kg: 1e6 };
const VOLUME = { ml: 1, l: 1000, litre: 1000, liter: 1000 };
const round = (x) => +x.toPrecision(4);

/**
 * Unit-independent strength signature, so "5 mg/5 ml" ≡ "100 mg/100 ml", "0.15%" ≡ "150 mg/100 gm",
 * "(125 mg+31.25 mg)/5 ml" ≡ "125 mg+31.25 mg/5 ml" and "3.35 gm/5 ml" ≡ "3.35 g/5 ml".
 * Amounts become mg (IU kept apart), concentrations mg per ml / per g; per-unit denominators (vial, puff) are dropped.
 */
export function strengthSig(strength = '') {
  const s = strength.toLowerCase().replace(/[()]/g, ' ').replace(/,/g, '').trim();
  if (!s) return '';
  const slash = s.lastIndexOf('/');
  const [num, den] = slash >= 0 && /[a-z]/.test(s.slice(slash + 1)) ? [s.slice(0, slash), s.slice(slash + 1).trim()] : [s, ''];
  let divisor = 1;
  const d = den.match(/^(\d+(?:\.\d+)?)?\s*([a-zµ]+)/);
  // per ml for volumes, per g for masses (so % w/v and % w/w both read as mg per ml / g)
  if (d && (VOLUME[d[2]] || MASS[d[2]])) divisor = (+(d[1] ?? 1)) * (VOLUME[d[2]] ?? MASS[d[2]] / 1000);
  const parts = [...num.matchAll(/(\d+(?:\.\d+)?)\s*(%|[a-zµ]+)?/g)].map(([, v, u = '']) => {
    if (u === '%') return `${round(+v * 10)}`; // % w/v or w/w → mg per ml / per g
    if (MASS[u]) return `${round((+v * MASS[u]) / divisor)}`;
    if (u === 'iu' || u === 'unit' || u === 'units') return `${round(+v / divisor)}iu`;
    return `${round(+v)}${u}`;
  });
  return parts.join('+');
}

/**
 * Spelling-insensitive key for matching generic names across sources ("Methyl Prednisolone" ≡ "Methylprednisolone",
 * "Spiramycine" ≡ "Spiramycin", "Sulphamethoxazole" ≡ "Sulfamethoxazole"). Matching only — never displayed.
 */
export const genericMatchKey = (g = '') =>
  baseGenericKey(g).split(' + ')
    .map((c) => c.replace(/[\s-]/g, '').replace(/sulph/g, 'sulf').replace(/oe|ae/g, 'e').replace(/e$/, ''))
    .flatMap((c) => (SYNONYMS[c] ?? c).split('+'))
    .sort().join('+');

// British / older names and registry spellings → the spelling used by the market list and knowledge map
// (keys and values are in matching form: lower-case, no spaces or hyphens, trailing "e" dropped)
const SYNONYMS = {
  frusemid: 'furosemid', phenobarbiton: 'phenobarbital', thiopenton: 'thiopental', thiopentonsodium: 'thiopental',
  glyceryltrinitrat: 'nitroglycerin', cholecalciferol: 'colecalciferolvitamind3', colecalciferol: 'colecalciferolvitamind3',
  cholecalciferolvitd3: 'colecalciferolvitamind3', hyoscinebutyl: 'hyoscinebutylbromid', levamlodipin: 'samlodipin',
  glycopyrrolat: 'glycopyrronium', racecadrotil: 'racecadotril', allystrenol: 'allylestrenol', insulinglargin: 'insulinglarginerdna',
  insulinr: 'insulinhumanfastacting', insulinhumanr: 'insulinhumanfastacting', insulin3070: 'insulinhumanrdna+isophaneinsulinhuman',
  insulinhuman3070: 'insulinhumanrdna+isophaneinsulinhuman', perindoprilerbumin: 'perindoprilarginin', ironhydroxidepolymaltos: 'ironpolymaltosecomplex',
  omega3acidethylesters: 'omega3acidethylesterssalmonfishoil', peginterferonalfa2a: 'peginterferonalfa2apegylatedinterferonalfa2a',
  ethanol96: 'ethanol', eucalypytol: 'eucalyptol', mitomycin: 'mitomycinc', insulinhumann: 'insulinn', aminoacids: 'aminoacid', aminoacidsessential: 'aminoacid', lignocain: 'lidocain', adrenalin: 'epinephrin', noradrenalin: 'norepinephrin',
  amoxycillin: 'amoxicillin', cefalexin: 'cephalexin', cefradin: 'cephradin', dothiepin: 'dosulepin', chlorphenamin: 'chlorpheniramin',
  benzhexol: 'trihexyphenidyl', thyroxin: 'levothyroxin', dexketoprofentrometamol: 'dexketoprofen', dexketoprofen: 'dexketoprofen',
  polyethyleneglycol3350: 'polyethyleneglycol', polyethyleneglycol400: 'polyethyleneglycol', methylergometrinmaleat: 'methylergonovin', methylergometrin: 'methylergonovin', insulinglargine: 'insulinglarginerdna', follicestimulatinghormoneurofollitrophin: 'folliclestimulatinghormoneurofollitropin',
  folliclestimulatinghormoneurofollitrophin: 'folliclestimulatinghormoneurofollitropin',
};

/** Registry dosage-form spellings → market-list style ("Sr Tablet" → "SR Tablet", "Sached Powder" → "Sachet Powder") */
export const normaliseForm = (form = '') =>
  form.trim().replace(/\b(sr|xr|cr|er|mr|dt|odt|ec|iv|im|sc)\b/gi, (m) => m.toUpperCase()).replace(/\bsached\b/i, 'Sachet');

/** Token-set comparison of generic names, ignoring salts and source descriptors ("[Coral source]", "Elemental") */
const GENERIC_NOISE = new Set(['and', 'with', 'source', 'elemental', 'coral', 'algae', 'eggshell', 'powder', 'micronised', 'micronized']);
export const genericTokens = (g = '') => new Set(baseGenericKey(g).replace(/\+/g, ' ').split(/\s+/).filter((t) => t && !GENERIC_NOISE.has(t)));
export function sameGenericLoose(a, b) {
  const [x, y] = [genericTokens(a), genericTokens(b)];
  const [small, big] = x.size <= y.size ? [x, y] : [y, x];
  return small.size > 0 && [...small].every((t) => big.has(t));
}
