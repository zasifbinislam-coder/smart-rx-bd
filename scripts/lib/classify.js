// Maps Medex drug-class text / generic names to the app's short class, CDS flags and a class-aware default regimen.
const BM = 'খাবারের ৩০ মিনিট আগে', AM = 'খাবারের পর', BED = 'রাতে ঘুমানোর আগে', E1 = 'খাবারের ১ ঘণ্টা আগে বা ২ ঘণ্টা পরে';

// [match against "<drug class> | <generic>", short class, flags, [frequency, duration, instruction]]
// First match wins, so specific rules come before broad ones.
const RULES = [
  // newer drugs whose schedule varies (once weekly / monthly / single dose / as needed): no default pattern, the doctor sets it
  [/edoxaban|tafenoquine|inclisiran|evolocumab|dupilumab|romosozumab|rimegepant/i, '', [], ['As directed', 'Continue', 'ডাক্তারের নির্দেশমতো']],
  [/fexuprazan|tegoprazan|potassium-competitive/i, 'Potassium-competitive acid blocker', [], ['1+0+0', '14 days', '']],
  [/proton pump|\b(omep|esomep|pantop|rabep|lansop|dexlansop)razole/i, 'PPI', [], ['1+0+1', '14 days', BM]],
  [/h2 receptor|histamine-2|famotidine|nizatidine/i, 'H2 blocker', [], ['1+0+1', '14 days', BM]],
  [/antacid|alginate/i, 'Antacid', [], ['2+2+2', '7 days', 'খাবারের ১ ঘণ্টা পর']],
  [/domperidone|metoclopramide|itopride|mosapride|prokinetic/i, 'Prokinetic / Antiemetic', [], ['1+1+1', '7 days', BM]],
  [/ondansetron|antiemetic/i, 'Antiemetic', [], ['1+0+1', '3 days', BM]],
  [/clopidogrel|ticagrelor|prasugrel|antiplatelet|aspirin \(low|^.*\|\s*aspirin$/i, 'Antiplatelet', ['antiplatelet'], ['0+1+0', 'Continue', AM]],
  // Steroid eye drops share the curated class "Ophthalmic corticosteroid / NSAID" — keep them out of the NSAID rule
  [/\|\s*(fluorometholone|loteprednol|difluprednate|rimexolone)/i, 'Corticosteroid', ['steroid'], ['1+0+1', '7 days', AM]],
  // "non-steroidal anti-inflammatory", not any "(non-steroidal)" drug such as finerenone
  [/non-?steroidal anti|nsaid|cox-2|diclofenac|aceclofenac|naproxen|ibuprofen|ketorolac|etoricoxib|celecoxib|indomethacin|mefenamic|piroxicam|meloxicam|tenoxicam|ketoprofen|flurbiprofen/i, 'NSAID', ['nsaid', 'pregnancy_avoid'], ['1+0+1', '5 days', AM]],
  [/paracetamol|acetaminophen/i, 'Analgesic / Antipyretic', ['paracetamol'], ['1+1+1', '3 days', AM]],
  [/opioid|tramadol|tapentadol|morphine|pethidine|codeine/i, 'Opioid analgesic', ['sedative', 'controlled'], ['1+0+1', '3 days', AM]],
  [/quinolone|floxacin/i, 'Fluoroquinolone', ['antibiotic', 'fluoroquinolone', 'pregnancy_avoid'], ['1+0+1', '5 days', AM]],
  [/clavul/i, 'Penicillin', ['antibiotic'], ['1+0+1', '7 days', AM]],
  [/penicillin|amoxicillin|ampicillin|cloxacillin|flucloxacillin/i, 'Penicillin', ['antibiotic'], ['1+1+1', '7 days', AM]],
  [/cephalosporin|\bcef|cephalexin|cephradine/i, 'Cephalosporin', ['antibiotic'], ['1+0+1', '7 days', AM]],
  [/azithromycin/i, 'Macrolide', ['antibiotic'], ['1+0+0', '3 days', E1]],
  [/macrolide|clarithromycin|erythromycin/i, 'Macrolide', ['antibiotic'], ['1+0+1', '7 days', AM]],
  [/tetracycline|doxycycline/i, 'Tetracycline', ['antibiotic', 'pregnancy_avoid'], ['1+0+1', '7 days', AM]],
  [/nitroimidazole|metronidazole|tinidazole|ornidazole|secnidazole/i, 'Nitroimidazole', ['antibiotic', 'no_alcohol'], ['1+1+1', '7 days', AM]],
  [/nitrofurantoin|cotrimoxazole|sulfamethoxazole|antibacterial|antibiotic|aminoglycoside|carbapenem/i, 'Antibacterial', ['antibiotic'], ['1+0+1', '7 days', AM]],
  [/azole antifungal|fluconazole|itraconazole|voriconazole|ketoconazole/i, 'Azole antifungal', ['pregnancy_avoid'], ['1+0+0', '7 days', AM]],
  [/antifungal|terbinafine|clotrimazole|miconazole|griseofulvin|nystatin/i, 'Antifungal', [], ['1+0+1', '14 days', AM]],
  [/anthelmintic|albendazole|mebendazole|ivermectin|pyrantel|levamisole/i, 'Anthelmintic', ['pregnancy_avoid'], ['0+0+1', 'Single dose', 'রাতে খাবারের পর']],
  [/antiviral|acyclovir|valacyclovir|oseltamivir/i, 'Antiviral', [], ['1+1+1', '7 days', AM]],
  [/leukotriene|montelukast|zafirlukast/i, 'Leukotriene receptor antagonist', [], ['0+0+1', '1 month', BED]],
  [/cetirizine|chlorphen|promethazine|ketotifen|hydroxyzine|diphenhydramine|pheniramine|cyproheptadine|doxylamine/i, 'Antihistamine', ['sedative'], ['0+0+1', '7 days', BED]],
  [/antihistamine|h1|fexofenadine|loratadine|desloratadine|bilastine|rupatadine|levocetirizine/i, 'Antihistamine (non-sedating)', [], ['0+0+1', '7 days', AM]],
  [/beta.?2|bronchodilator|salbutamol|terbutaline|formoterol|salmeterol|theophylline|doxofylline|tiotropium|ipratropium/i, 'Bronchodilator', [], ['1+0+1', '1 month', AM]],
  [/corticosteroid|glucocorticoid|prednisolone|dexamethasone|hydrocortisone|methylprednisolone|deflazacort|betamethasone/i, 'Corticosteroid', ['steroid'], ['1+0+0', '5 days', 'সকালে খাবারের পর']],
  [/beta.?(blocker|adrenoceptor|adrenergic block)|olol\b|alol\b|carvedilol/i, 'Beta blocker', ['beta_blocker'], ['1+0+0', 'Continue', AM]],
  [/angiotensin ii|\barb\b|sartan/i, 'ARB', ['pregnancy_avoid'], ['1+0+0', 'Continue', AM]],
  [/ace inhibitor|angiotensin.converting|pril\b/i, 'ACE inhibitor', ['pregnancy_avoid'], ['1+0+0', 'Continue', AM]],
  [/calcium channel|dipine\b|diltiazem|verapamil/i, 'Calcium channel blocker', [], ['1+0+0', 'Continue', AM]],
  [/statin|hmg-coa/i, 'Statin', ['pregnancy_avoid'], ['0+0+1', 'Continue', AM]],
  [/diuretic|mineralocorticoid (receptor )?antagonist|eplerenone|finerenone|furosemide|frusemide|torsemide|spironolactone|hydrochlorothiazide|indapamide|chlorthalidone/i, 'Diuretic', [], ['1+0+0', 'Continue', 'সকালে খাবারের পর']],
  [/nitrate|nitroglycerin|glyceryl trinitrate|isosorbide|trimetazidine|ranolazine|nicorandil/i, 'Anti-anginal', [], ['1+0+1', 'Continue', AM]],
  [/sulfonylurea|sulphonylurea|gliclazide|glimepiride|glibenclamide|glipizide/i, 'Sulfonylurea', ['hypoglycemia'], ['1+0+0', 'Continue', 'সকালের নাস্তার আগে']],
  [/biguanide|metformin/i, 'Biguanide', [], ['1+0+1', 'Continue', 'খাবারের সাথে/পরপরই']],
  [/dpp-?4|gliptin|sglt2|gliflozin|thiazolidinedione|glitazone/i, 'Oral antidiabetic', [], ['1+0+0', 'Continue', AM]],
  // weekly / daily injections: no tablet-style pattern as a default — the doctor sets the dose
  [/glp-?1|tirzepatide|semaglutide|liraglutide|dulaglutide|exenatide/i, 'GLP-1 receptor agonist', [], ['As directed', 'Continue', 'ডাক্তারের নির্দেশমতো']],
  [/insulin/i, 'Insulin', ['hypoglycemia'], ['As directed', 'Continue', 'খাবারের ১৫-৩০ মিনিট আগে']],
  [/antithyroid|carbimazole|methimazole|propylthiouracil/i, 'Antithyroid', ['pregnancy_avoid'], ['1+0+1', 'Continue', AM]],
  [/thyroid|levothyroxine|thyroxine/i, 'Thyroid hormone', [], ['1+0+0', 'Continue', 'সকালে খালি পেটে, নাস্তার ৩০ মিনিট আগে']],
  [/benzodiazepine|clonazepam|diazepam|alprazolam|lorazepam|bromazepam|midazolam/i, 'Benzodiazepine', ['sedative', 'controlled'], ['0+0+1', '14 days', BED]],
  [/tricyclic|amitriptyline|nortriptyline|imipramine|doxepin/i, 'Tricyclic antidepressant', ['sedative'], ['0+0+1', '1 month', BED]],
  [/ssri|serotonin reuptake|antidepressant|sertraline|escitalopram|fluoxetine|paroxetine/i, 'Antidepressant', [], ['1+0+0', '1 month', AM]],
  [/antipsychotic|olanzapine|risperidone|quetiapine|haloperidol/i, 'Antipsychotic', ['sedative'], ['0+0+1', '1 month', BED]],
  [/pregabalin|gabapentin/i, 'Gabapentinoid', ['sedative'], ['0+0+1', '1 month', BED]],
  [/anticonvulsant|antiepileptic|valpro|levetiracetam|carbamazepine|phenytoin|lamotrigine/i, 'Antiepileptic', ['sedative'], ['1+0+1', 'Continue', AM]],
  [/antispasmodic|anticholinergic|tiemonium|hyoscine|drotaverine|mebeverine|dicyclomine|otilonium/i, 'Antispasmodic', [], ['1+1+1', '5 days', AM]],
  [/laxative|lactulose|ispaghula|psyllium|bisacodyl|polyethylene glycol|senna/i, 'Laxative', [], ['0+0+1', '14 days', BED]],
  [/oral rehydration|\bors\b/i, 'Oral rehydration salt', ['supplement'], ['After each loose stool', 'As needed', 'আধা লিটার বিশুদ্ধ পানিতে গুলিয়ে']],
  [/vitamin|mineral|calcium|\biron\b|ferrous|\bzinc\b|folic|multivitamin|cyanocobalamin|cholecalciferol/i, 'Vitamin / Mineral', ['supplement'], ['0+1+0', '1 month', AM]],
];

const DEFAULT = ['1+0+1', '7 days', AM];

export function classify(drugClass = '', generic = '') {
  const hay = `${drugClass} | ${generic}`;
  for (const [re, cls, flags, dose] of RULES) {
    if (re.test(hay)) return { cls, flags: [...flags], dose };
  }
  return { cls: drugClass.replace(/\s*\(.*?\)\s*/g, ' ').trim().slice(0, 40), flags: [], dose: DEFAULT };
}
