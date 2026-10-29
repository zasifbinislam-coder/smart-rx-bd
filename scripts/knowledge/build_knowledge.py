#!/usr/bin/env python3
"""
Generates seeds/generic_knowledge.json: salt-insensitive generic key -> {cls, flags, ind: {indication term: tier}}.
Tier 3 = first-line, 2 = alternative / common use, 1 = adjunct / occasional use.

Edit a class template in C to change every generic of that class; assign() / X() map generic keys (as produced by
baseGenericKey() in scripts/lib/medex_shared.js) to a template plus per-generic extras (tier 0 removes a term).
Long-tail generics live in knowledge_tail.py. Indication term ids must exist in seeds/indication_lexicon.json.

    python3 scripts/knowledge/build_knowledge.py seeds/generic_knowledge.json seeds/indication_lexicon.json
"""
import json, os, sys
out, lexicon_path = sys.argv[1], sys.argv[2]
terms = {t['id'] for t in json.load(open(lexicon_path))['terms']}

def T(cls, spec, flags=()):
    ind = {}
    for part in spec.split():
        k, v = part.split(':'); ind[k] = int(v)
    return (cls, list(flags), ind)

C = {
 # ---- GI
 'ppi': T('Proton Pump Inhibitor', 'gerd:3 dyspepsia:3 peptic-ulcer:3 h-pylori:2 nsaid-ulcer:2 zollinger:2'),
 'h2': T('H2 receptor antagonist', 'peptic-ulcer:2 gerd:2 dyspepsia:2'),
 'h2_old': T('H2 receptor antagonist', 'peptic-ulcer:1 gerd:1 dyspepsia:1'),
 'antacid': T('Antacid', 'dyspepsia:3 gerd:2 flatulence:2'),
 'alginate': T('Antacid (alginate raft)', 'gerd:3 dyspepsia:2'),
 'antiflat': T('Antiflatulent', 'flatulence:3 dyspepsia:1'),
 'prokinetic': T('Prokinetic / Antiemetic', 'nausea:3 dyspepsia:2 flatulence:2 gerd:1'),
 'setron': T('Antiemetic (5-HT3 antagonist)', 'chemo-nausea:3 nausea:2'),
 'nk1': T('Antiemetic (NK1 antagonist)', 'chemo-nausea:3'),
 'antispas': T('Antispasmodic', 'spasm:3 ibs:3 renal-colic:2 dysmenorrhoea:2'),
 'lax_osm': T('Osmotic laxative', 'constipation:3 hepatic-encephalopathy:2 haemorrhoids:1'),
 'lax_bulk': T('Bulk-forming laxative', 'constipation:3 haemorrhoids:2 ibs:2'),
 'lax_stim': T('Stimulant / secretagogue laxative', 'constipation:3'),
 'ors': T('Oral rehydration salt', 'dehydration:3 diarrhoea:3 cholera:3'),
 'zinc': T('Zinc supplement', 'zinc-def:3 diarrhoea:2'),
 'antidiarr': T('Antidiarrhoeal', 'diarrhoea:3'),
 'bismuth': T('Antidiarrhoeal (bismuth)', 'diarrhoea:2 dyspepsia:2 h-pylori:2'),
 'udca': T('Bile acid', 'gallstone:3 fatty-liver:2'),
 'fxr': T('Bile acid analogue', 'gallstone:3'),
 'rifaximin': T('Antibacterial (gut-selective)', 'hepatic-encephalopathy:3 ibs:2 diarrhoea:2', ['antibiotic']),
 'lola': T('Hepatoprotective', 'hepatic-encephalopathy:3 fatty-liver:2'),
 'pancreatin': T('Digestive enzyme', 'pancreatic-insufficiency:3 dyspepsia:1'),
 'asa5': T('Aminosalicylate', 'ibd:3'),
 'sucralfate': T('Mucosal protectant', 'peptic-ulcer:2 gerd:1'),
 'venotonic': T('Venotonic', 'haemorrhoids:3 peripheral-vascular:3'),
 # ---- pain / musculoskeletal
 'paracetamol': T('Analgesic / Antipyretic', 'fever:3 pain:3 headache:3 toothache:2 dysmenorrhoea:2 musculoskeletal:2 osteoarthritis:2'),
 'nsaid': T('NSAID', 'pain:3 musculoskeletal:3 osteoarthritis:3 rheumatoid:3 back-pain:3 dysmenorrhoea:2 toothache:2 gout:2 ankylosing:2 postop-pain:2 cervical-spondylosis:2', ['nsaid', 'pregnancy_avoid']),
 'coxib': T('NSAID (COX-2 selective)', 'osteoarthritis:3 rheumatoid:3 ankylosing:3 back-pain:2 gout:2 musculoskeletal:2 dysmenorrhoea:2 postop-pain:2 toothache:2 cervical-spondylosis:2', ['nsaid', 'pregnancy_avoid']),
 'ketorolac': T('NSAID', 'postop-pain:3 pain:3 renal-colic:2 toothache:2 musculoskeletal:2', ['nsaid', 'pregnancy_avoid']),
 'nsaid_ppi': T('NSAID + PPI', 'osteoarthritis:3 rheumatoid:3 ankylosing:2 back-pain:2 nsaid-ulcer:2', ['nsaid', 'pregnancy_avoid']),
 'nsaid_top': T('NSAID (topical)', 'musculoskeletal:3 back-pain:2 osteoarthritis:2 cervical-spondylosis:2'),
 'rubefacient': T('Topical analgesic (counter-irritant)', 'musculoskeletal:3 back-pain:2 cervical-spondylosis:2'),
 'opioid': T('Opioid analgesic', 'postop-pain:3 pain:2 back-pain:1', ['sedative', 'controlled']),
 'opioid_inj': T('Opioid analgesic (injectable)', 'postop-pain:3 anaesthesia:2', ['sedative', 'controlled']),
 'relaxant': T('Skeletal muscle relaxant', 'spasticity:3 back-pain:2 cervical-spondylosis:2 musculoskeletal:2'),
 'xo': T('Xanthine oxidase inhibitor', 'gout:3'),
 'colchicine': T('Anti-gout', 'gout:3'),
 'chondro': T('Chondroprotective', 'osteoarthritis:3'),
 'diacerein': T('Chondroprotective (IL-1 inhibitor)', 'osteoarthritis:3'),
 'dmard': T('DMARD / Immunomodulator', 'rheumatoid:3 autoimmune:2', ['pregnancy_avoid']),
 'bisphos': T('Bisphosphonate', 'osteoporosis:3'),
 'cal_d': T('Calcium + Vitamin D', 'calcium-vitd:3 osteoporosis:2 pregnancy-support:2'),
 'calcium': T('Calcium supplement', 'calcium-vitd:3 osteoporosis:2 pregnancy-support:1'),
 'vitd': T('Vitamin D', 'calcium-vitd:3 osteoporosis:2'),
 'calcitriol': T('Vitamin D (active)', 'calcium-vitd:3 ckd:2 osteoporosis:2'),
 # ---- vitamins / nutrition
 'vitb': T('Vitamin B complex', 'vit-b:3 neuropathy:2 malnutrition:2', ['supplement']),
 'b12': T('Vitamin B12', 'vit-b:3 neuropathy:3 anaemia:1', ['supplement']),
 'thiamine': T('Vitamin B1', 'vit-b:3 neuropathy:2', ['supplement']),
 'riboflavin': T('Vitamin B2', 'vit-b:3 mouth-ulcer:1', ['supplement']),
 'iron': T('Iron preparation', 'anaemia:3 pregnancy-support:3', ['supplement']),
 'iron_iv': T('Iron (intravenous)', 'anaemia:3 ckd:2'),
 'folic': T('Folic acid', 'anaemia:2 pregnancy-support:3', ['supplement']),
 'multivit': T('Multivitamin & mineral', 'malnutrition:3 pregnancy-support:1', ['supplement']),
 'prenatal': T('Multivitamin (prenatal / lactation)', 'pregnancy-support:3 malnutrition:1', ['supplement']),
 'vitc': T('Vitamin C', 'vit-c:3 malnutrition:1', ['supplement']),
 'antiox': T('Antioxidant vitamins', 'vit-c:2 malnutrition:2 eye-health:2', ['supplement']),
 'eyevit': T('Ocular vitamins', 'eye-health:3', ['supplement']),
 'omega3': T('Omega-3 fatty acid', 'dyslipidaemia:2 malnutrition:1', ['supplement']),
 'vita': T('Vitamin A', 'malnutrition:2 eye-health:2', ['supplement']),
 'carnitine': T('Nutritional supplement', 'malnutrition:2 ckd:1', ['supplement']),
 'codliver': T('Cod liver oil', 'malnutrition:2 calcium-vitd:1', ['supplement']),
 # ---- antibacterials
 'ceph3': T('Cephalosporin (3rd gen, oral)', 'uti:3 typhoid:3 pharyngitis:2 bronchitis:2 rti:2 otitis:2 gonorrhoea:2 pneumonia:1 sinusitis:1', ['antibiotic']),
 'ceph2': T('Cephalosporin (2nd gen)', 'rti:3 pharyngitis:2 sinusitis:2 otitis:2 bronchitis:2 pneumonia:2 skin-infection:2 uti:2 gonorrhoea:1', ['antibiotic']),
 'ceph1': T('Cephalosporin (1st gen)', 'skin-infection:3 uti:2 pharyngitis:2 rti:2 otitis:1 bone-joint-infection:1', ['antibiotic']),
 'ceph_inj': T('Cephalosporin (injectable)', 'septicaemia:3 meningitis:3 pneumonia:3 typhoid:2 uti:2 bone-joint-infection:2 gonorrhoea:2 skin-infection:1', ['antibiotic']),
 'pen': T('Penicillin', 'rti:3 pharyngitis:3 otitis:3 sinusitis:2 bronchitis:2 pneumonia:2 uti:2 h-pylori:2 skin-infection:1', ['antibiotic']),
 'penv': T('Penicillin', 'pharyngitis:3 skin-infection:2 rti:1', ['antibiotic']),
 'coamox': T('Penicillin + beta-lactamase inhibitor', 'sinusitis:3 otitis:3 pneumonia:3 skin-infection:3 uti:2 bronchitis:2 pharyngitis:2 bone-joint-infection:2 rti:2', ['antibiotic']),
 'staphpen': T('Penicillin (anti-staphylococcal)', 'skin-infection:3 bone-joint-infection:3 pneumonia:1 septicaemia:1', ['antibiotic']),
 'benzpen': T('Penicillin (long-acting)', 'pharyngitis:2 gonorrhoea:1', ['antibiotic']),
 'azithro': T('Macrolide', 'rti:3 pharyngitis:3 pneumonia:3 bronchitis:3 sinusitis:2 otitis:2 skin-infection:2 typhoid:2 cholera:2 gonorrhoea:1', ['antibiotic']),
 'clari': T('Macrolide', 'rti:3 pneumonia:3 h-pylori:3 pharyngitis:2 sinusitis:2 skin-infection:2', ['antibiotic']),
 'ery': T('Macrolide', 'pharyngitis:2 rti:2 skin-infection:2 acne:2 pneumonia:2', ['antibiotic']),
 'fq': T('Fluoroquinolone', 'uti:3 typhoid:2 diarrhoea:2 dysentery:2 gonorrhoea:2 rti:2 pneumonia:2 bone-joint-infection:1 skin-infection:1', ['antibiotic', 'fluoroquinolone', 'pregnancy_avoid']),
 'fq_resp': T('Fluoroquinolone (respiratory)', 'pneumonia:2 sinusitis:2 copd:2 rti:2 uti:2 skin-infection:2 typhoid:1', ['antibiotic', 'fluoroquinolone', 'pregnancy_avoid']),
 'tetra': T('Tetracycline', 'acne:3 rti:2 cholera:2 skin-infection:1 malaria:1', ['antibiotic', 'pregnancy_avoid']),
 'cotrim': T('Antibacterial (sulfonamide + trimethoprim)', 'uti:3 rti:2 diarrhoea:1', ['antibiotic']),
 'nitrofur': T('Urinary antiseptic', 'uti:3', ['antibiotic']),
 'nalidixic': T('Quinolone (urinary / gut)', 'uti:2 dysentery:2', ['antibiotic']),
 'imidazole': T('Nitroimidazole', 'amoebiasis:3 leucorrhoea:3 h-pylori:2 diarrhoea:1', ['antibiotic', 'no_alcohol']),
 'nitazox': T('Antiprotozoal', 'diarrhoea:3 amoebiasis:3'),
 'diloxanide': T('Luminal amoebicide', 'amoebiasis:3'),
 'clinda': T('Lincosamide', 'skin-infection:3 bone-joint-infection:3 acne:2 leucorrhoea:2', ['antibiotic']),
 'gram_pos_iv': T('Antibacterial (MRSA-active)', 'skin-infection:3 pneumonia:2 septicaemia:2', ['antibiotic']),
 'broad_iv': T('Antibacterial (broad-spectrum, injectable)', 'septicaemia:3 pneumonia:2 uti:2 meningitis:2 skin-infection:2', ['antibiotic']),
 'chloramph': T('Antibacterial (chloramphenicol)', 'conjunctivitis:3 otitis:1', ['antibiotic']),
 'eye_ab': T('Ophthalmic antibacterial', 'conjunctivitis:3', ['antibiotic']),
 'eye_ab_ster': T('Ophthalmic antibacterial + steroid', 'eye-inflammation:3 conjunctivitis:2', ['antibiotic']),
 'ear_ab_ster': T('Antibacterial + steroid (ear/eye drops)', 'otitis:3', ['antibiotic']),
 'top_ab': T('Topical antibacterial', 'skin-infection:3 burns-wounds:3'),
 'ssd': T('Topical antibacterial (silver)', 'burns-wounds:3'),
 'antiseptic': T('Antiseptic', 'burns-wounds:3 mouth-ulcer:1'),
 'tb': T('Antitubercular', 'tuberculosis:3'),
 'dapsone': T('Antileprotic', 'leprosy:3 dermatitis:1'),
 # ---- antifungal / antiparasitic / antiviral
 'flucon': T('Azole antifungal', 'candidiasis:3 tinea:3'),
 'azole_sys': T('Azole antifungal', 'candidiasis:3 tinea:2'),
 'terbinafine': T('Antifungal (allylamine)', 'tinea:3'),
 'griseo': T('Antifungal', 'tinea:3'),
 'azole_top': T('Topical antifungal', 'tinea:3 candidiasis:2'),
 'keto_top': T('Antifungal (ketoconazole)', 'dandruff:3 tinea:2 candidiasis:2'),
 'nystatin': T('Antifungal (polyene)', 'candidiasis:3'),
 'natamycin': T('Ophthalmic antifungal', 'conjunctivitis:2'),
 'antifung_ster': T('Topical antifungal + steroid', 'tinea:2 dermatitis:2 candidiasis:1'),
 'whitfield': T('Topical antifungal (keratolytic)', 'tinea:3 dry-skin:1'),
 'anthelm': T('Anthelmintic', 'worms:3', ['pregnancy_avoid']),
 'ivermectin': T('Anthelmintic / Scabicide', 'scabies:3 worms:2'),
 'scabicide': T('Scabicide', 'scabies:3'),
 'herpes': T('Antiviral', 'herpes:3'),
 'hbv': T('Antiviral (hepatitis B)', 'hepatitis-b:3'),
 'hcv': T('Antiviral (hepatitis C)', 'hepatitis-c:3'),
 'hiv': T('Antiretroviral', 'hiv:3'),
 'covid': T('Antiviral (COVID-19)', 'covid:3'),
 'flu': T('Antiviral (influenza)', 'influenza:3'),
 'flu_vax': T('Vaccine', 'influenza:3'),
 'antimal': T('Antimalarial', 'malaria:3'),
 'hcq': T('Antimalarial / DMARD', 'rheumatoid:3 autoimmune:3 malaria:1'),
 # ---- respiratory / allergy
 'saba': T('Bronchodilator (beta2 agonist)', 'asthma:3 copd:2'),
 'xanthine': T('Bronchodilator (methylxanthine)', 'copd:3 asthma:2'),
 'ics_laba': T('Inhaled corticosteroid + LABA', 'asthma:3 copd:2'),
 'ics': T('Inhaled corticosteroid', 'asthma:3 allergic-rhinitis:2'),
 'lama': T('Bronchodilator (anticholinergic / LABA)', 'copd:3 asthma:1'),
 'pde4': T('PDE4 inhibitor', 'copd:3'),
 'ltra': T('Leukotriene receptor antagonist', 'asthma:3 allergic-rhinitis:3'),
 'ketotifen': T('Mast cell stabiliser', 'asthma:2 allergic-rhinitis:2 allergic-conjunctivitis:2 urticaria:1', ['sedative']),
 'ah2': T('Antihistamine (non-sedating)', 'allergic-rhinitis:3 urticaria:3 allergy:2 allergic-conjunctivitis:1'),
 'ah_cet': T('Antihistamine (mildly sedating)', 'allergic-rhinitis:3 urticaria:3 allergy:2 allergic-conjunctivitis:1', ['sedative']),
 'ah1': T('Antihistamine (sedating)', 'allergy:3 urticaria:2 allergic-rhinitis:2 common-cold:1', ['sedative']),
 'promethazine': T('Antihistamine (phenothiazine)', 'allergy:3 nausea:2 motion-sickness:2 insomnia:1', ['sedative']),
 'hydroxyzine': T('Antihistamine (sedating)', 'urticaria:3 anxiety:2 allergy:2', ['sedative']),
 'mucolytic': T('Mucolytic / Expectorant', 'cough:3 bronchitis:2 copd:1'),
 'antitussive': T('Antitussive', 'cough:3'),
 'coughcombo': T('Cough & cold combination', 'cough:3 common-cold:2', ['sedative']),
 'decong_sys': T('Antihistamine + decongestant', 'common-cold:3 allergic-rhinitis:2 sinusitis:1'),
 'decong_nasal': T('Nasal decongestant', 'common-cold:3 sinusitis:2 allergic-rhinitis:1'),
 'nasal_ster': T('Intranasal corticosteroid', 'allergic-rhinitis:3 sinusitis:1'),
 'antifib': T('Antifibrotic', 'ild:3'),
 # ---- cardiovascular
 'ccb': T('Calcium channel blocker', 'hypertension:3 angina:2'),
 'ccb_rate': T('Calcium channel blocker (rate-limiting)', 'angina:2 hypertension:2 arrhythmia:2'),
 'arb': T('Angiotensin II receptor blocker (ARB)', 'hypertension:3 heart-failure:1 ckd:1', ['pregnancy_avoid']),
 'arb_hf': T('Angiotensin II receptor blocker (ARB)', 'hypertension:3 heart-failure:2 ckd:1', ['pregnancy_avoid']),
 'acei': T('ACE inhibitor', 'hypertension:3 heart-failure:2 mi:2 ckd:1', ['pregnancy_avoid']),
 'bb': T('Beta blocker', 'hypertension:2 angina:3 heart-failure:3 arrhythmia:2', ['beta_blocker']),
 'bb_simple': T('Beta blocker', 'hypertension:2 angina:2 arrhythmia:2', ['beta_blocker']),
 'propranolol': T('Beta blocker (non-selective)', 'migraine:2 anxiety:2 hypertension:2 arrhythmia:1', ['beta_blocker']),
 'labetalol': T('Alpha + beta blocker', 'hypertension:3', ['beta_blocker']),
 'alpha': T('Alpha blocker', 'hypertension:2 bph:2'),
 'loop': T('Diuretic (loop)', 'oedema:3 heart-failure:3 hypertension:1'),
 'thiazide': T('Diuretic (thiazide)', 'hypertension:3 oedema:2'),
 'mra': T('Diuretic (aldosterone antagonist)', 'heart-failure:3 oedema:2 hypertension:1'),
 'htn_combo': T('Antihypertensive combination', 'hypertension:3'),
 'statin': T('Statin', 'dyslipidaemia:3 mi:2 thrombosis:1', ['pregnancy_avoid']),
 'fibrate': T('Fibrate', 'dyslipidaemia:3'),
 'lipid_other': T('Lipid-lowering agent', 'dyslipidaemia:3'),
 'antiplatelet': T('Antiplatelet', 'mi:3 thrombosis:3 angina:2', ['antiplatelet']),
 'cilostazol': T('Antiplatelet / vasodilator', 'peripheral-vascular:3 thrombosis:1', ['antiplatelet']),
 'anticoag': T('Anticoagulant', 'dvt:3 thrombosis:3 arrhythmia:1', ['anticoagulant']),
 'nitrate': T('Nitrate (anti-anginal)', 'angina:3 heart-failure:1'),
 'antianginal': T('Anti-anginal', 'angina:3'),
 'ivabradine': T('Anti-anginal (If inhibitor)', 'angina:2 heart-failure:2'),
 'arni': T('ARNI', 'heart-failure:3', ['pregnancy_avoid']),
 'sgc': T('sGC stimulator', 'heart-failure:3'),
 'digoxin': T('Cardiac glycoside', 'heart-failure:2 arrhythmia:3'),
 'antiarr': T('Antiarrhythmic', 'arrhythmia:3'),
 'antifibrin': T('Antifibrinolytic', 'bleeding:3 menstrual-disorders:3'),
 'vitk': T('Vitamin K', 'bleeding:3'),
 # ---- endocrine
 'metformin': T('Biguanide', 'diabetes:3 pcos:2'),
 'su': T('Sulfonylurea', 'diabetes:3', ['hypoglycemia']),
 'dpp4': T('DPP-4 inhibitor', 'diabetes:3'),
 'pcab': T('Potassium-competitive acid blocker', 'gerd:3 dyspepsia:2 peptic-ulcer:2 h-pylori:1'),
 'pcsk9': T('PCSK9 inhibitor', 'dyslipidaemia:3'),
 'cgrp': T('Migraine (CGRP antagonist)', 'migraine:3'),
 'il4': T('Biologic (IL-4 / IL-13 inhibitor)', 'dermatitis:3 asthma:2'),
 'sclerostin': T('Osteoporosis (sclerostin inhibitor)', 'osteoporosis:3'),
 'sglt2': T('SGLT2 inhibitor', 'diabetes:3 heart-failure:2 ckd:2'),
 'dm_combo': T('Oral antidiabetic combination', 'diabetes:3'),
 'dm_other': T('Oral antidiabetic', 'diabetes:2'),
 'insulin': T('Insulin', 'type1-diabetes:3 diabetes:2', ['hypoglycemia']),
 'glp1': T('GLP-1 receptor agonist', 'diabetes:3 obesity:2'),
 'thyroxine': T('Thyroid hormone', 'hypothyroidism:3'),
 'antithyroid': T('Antithyroid', 'hyperthyroidism:3', ['pregnancy_avoid']),
 'steroid': T('Corticosteroid (systemic)', 'asthma:2 allergy:2 rheumatoid:2 autoimmune:2 copd:1 dermatitis:1', ['steroid']),
 'orlistat': T('Anti-obesity (lipase inhibitor)', 'obesity:3'),
 'dopamine_ag': T('Dopamine agonist', 'hyperprolactinaemia:3'),
 # ---- women's / urology
 'progestin': T('Progestogen', 'menstrual-disorders:3 endometriosis:2'),
 'progestin_preg': T('Progestogen (pregnancy support)', 'threatened-abortion:3 menstrual-disorders:2'),
 'coc': T('Combined oral contraceptive', 'contraception:3 pcos:2 menstrual-disorders:1'),
 'ec': T('Progestogen-only contraceptive', 'contraception:3'),
 'ovul': T('Ovulation inducer', 'infertility:3 pcos:2'),
 'hcg': T('Gonadotrophin', 'infertility:3'),
 'hrt': T('Hormone replacement', 'menopause:3'),
 'endo': T('Endometriosis / fibroid therapy', 'endometriosis:3'),
 'abortifacient': T('Prostaglandin / antiprogestogen', 'abortion:3'),
 'misoprostol': T('Prostaglandin analogue', 'labour:2 abortion:2 nsaid-ulcer:1'),
 'oxytocic': T('Oxytocic', 'labour:3'),
 'nvp': T('Antiemetic (pregnancy)', 'morning-sickness:3 motion-sickness:2'),
 'bph': T('Alpha blocker / 5-ARI', 'bph:3 renal-colic:1'),
 'five_ari': T('5-alpha reductase inhibitor', 'bph:3 alopecia:1'),
 'oab': T('Antimuscarinic / beta3 agonist (bladder)', 'overactive-bladder:3'),
 'pde5': T('PDE5 inhibitor', 'erectile:3'),
 'tadalafil': T('PDE5 inhibitor', 'erectile:3 bph:2'),
 'dapoxetine': T('SSRI (short-acting)', 'premature-ejaculation:3'),
 'urinary_alk': T('Urinary alkaliniser', 'renal-colic:3 gout:1'),
 # ---- neuro / psych
 'gabapentinoid': T('Gabapentinoid', 'neuropathy:3 epilepsy:1 anxiety:1', ['sedative']),
 'benzo': T('Benzodiazepine', 'anxiety:3 insomnia:2 epilepsy:2', ['sedative', 'controlled']),
 'benzo_inj': T('Benzodiazepine', 'anaesthesia:3 epilepsy:2 anxiety:1', ['sedative', 'controlled']),
 'clobazam': T('Benzodiazepine', 'epilepsy:3 anxiety:2', ['sedative', 'controlled']),
 'z_drug': T('Hypnotic', 'insomnia:3', ['sedative']),
 'flupmel': T('Antipsychotic + TCA', 'depression:3 anxiety:3'),
 'ssri': T('Antidepressant (SSRI/SNRI)', 'depression:3 anxiety:2'),
 'duloxetine': T('Antidepressant (SNRI)', 'depression:3 neuropathy:2 anxiety:2'),
 'mirtazapine': T('Antidepressant (NaSSA)', 'depression:3 insomnia:1', ['sedative']),
 'tca': T('Tricyclic antidepressant', 'depression:2 neuropathy:2 migraine:1 insomnia:1', ['sedative']),
 'antipsych': T('Antipsychotic', 'psychosis:3', ['sedative']),
 'quetiapine': T('Antipsychotic', 'psychosis:3 depression:1 insomnia:1', ['sedative']),
 'lithium': T('Mood stabiliser', 'psychosis:3'),
 'aed': T('Antiepileptic', 'epilepsy:3', ['sedative']),
 'carbamazepine': T('Antiepileptic', 'epilepsy:3 neuropathy:2', ['sedative']),
 'topiramate': T('Antiepileptic', 'epilepsy:3 migraine:2'),
 'valproate': T('Antiepileptic', 'epilepsy:3 psychosis:2 migraine:1', ['pregnancy_avoid']),
 'parkinson': T('Antiparkinson', 'parkinson:3'),
 'anticholinergic_park': T('Antiparkinson (anticholinergic)', 'parkinson:3'),
 'dementia': T('Anti-dementia', 'dementia:3'),
 'nootropic': T('Nootropic / cerebral vasodilator', 'dementia:2 thrombosis:1'),
 'migraine_proph': T('Migraine prophylaxis', 'migraine:3 vertigo:2'),
 'triptan': T('Antimigraine (acute)', 'migraine:3'),
 'vertigo': T('Antivertigo', 'vertigo:3 motion-sickness:2 nausea:1'),
 'phenothiazine_ae': T('Antiemetic / Antivertigo', 'vertigo:3 nausea:3', ['sedative']),
 'tetrabenazine': T('VMAT2 inhibitor', 'parkinson:1'),
 # ---- eye
 'eye_allergy': T('Ophthalmic antiallergic', 'allergic-conjunctivitis:3'),
 'glaucoma': T('Antiglaucoma', 'glaucoma:3'),
 'tear': T('Ocular lubricant', 'dry-eye:3'),
 'eye_ster': T('Ophthalmic corticosteroid / NSAID', 'eye-inflammation:3 allergic-conjunctivitis:1'),
 'mydriatic': T('Mydriatic', 'mydriasis:3'),
 'eye_decong': T('Ophthalmic decongestant + steroid', 'allergic-conjunctivitis:2 eye-inflammation:1'),
 # ---- skin
 'top_ster': T('Topical corticosteroid', 'dermatitis:3 psoriasis:3 allergy:1'),
 'top_ster_ab': T('Topical corticosteroid + antibacterial', 'dermatitis:3 skin-infection:2'),
 'acne': T('Antiacne (topical)', 'acne:3'),
 'isotretinoin': T('Retinoid (oral)', 'acne:3', ['pregnancy_avoid']),
 'melasma': T('Depigmenting agent', 'melasma:3'),
 'minoxidil': T('Hair growth stimulant', 'alopecia:3'),
 'psoriasis': T('Antipsoriatic', 'psoriasis:3'),
 'retinoid_sys': T('Retinoid (oral)', 'psoriasis:3', ['pregnancy_avoid']),
 'keratolytic': T('Keratolytic / Emollient', 'dry-skin:3 psoriasis:1 dandruff:1'),
 'calamine': T('Topical antipruritic', 'urticaria:2 dermatitis:1'),
 # ---- haematology / oncology / immunology
 'epo': T('Erythropoiesis stimulant', 'ckd:3 anaemia:2'),
 'gcsf': T('Colony-stimulating factor', 'neutropenia:3'),
 'tpo': T('Thrombopoietin receptor agonist', 'thrombocytopenia:3'),
 'chelator': T('Iron chelator', 'thalassaemia:3'),
 'onc': T('Antineoplastic', 'cancer:3', ['pregnancy_avoid']),
 'immuno': T('Immunosuppressant', 'transplant:3 autoimmune:2'),
 'ivig': T('Immunoglobulin', 'autoimmune:2 thrombocytopenia:2'),
 'sevelamer': T('Phosphate binder', 'ckd:3'),
 # ---- hospital / anaesthesia / fluids
 'anaesthetic': T('Anaesthetic', 'anaesthesia:3'),
 'local_anaes': T('Local anaesthetic', 'anaesthesia:3'),
 'reversal': T('Anticholinesterase / anticholinergic (anaesthesia)', 'anaesthesia:3'),
 'pressor': T('Vasopressor', 'anaesthesia:2 electrolyte:1'),
 'iv_fluid': T('IV fluid / electrolyte', 'electrolyte:3 dehydration:2'),
 'cholera_saline': T('IV fluid (cholera saline)', 'cholera:3 dehydration:3 electrolyte:2'),
 'tpn': T('Parenteral nutrition', 'electrolyte:3 malnutrition:2'),
 'osmotic_iv': T('Osmotic diuretic', 'electrolyte:2'),
 'potassium': T('Potassium supplement', 'electrolyte:3'),
}

A = {}
def assign(cls, *generics, extra=None):
    for g in generics:
        A[g] = (cls, extra or {})

assign('ppi', 'esomeprazole', 'omeprazole', 'pantoprazole', 'rabeprazole', 'dexlansoprazole', 'lansoprazole')
assign('h2', 'famotidine'); assign('h2_old', 'ranitidine')
assign('antacid', 'aluminium hydroxide + magnesium hydroxide', 'aluminium hydroxide + magnesium hydroxide + simethicone', 'magaldrate + simethicone', 'magaldrate', 'magnesium hydroxide')
assign('alginate', 'potassium bicarbonate + sodium alginate', 'calcium carbonate + sodium alginate + sodium bicarbonate')
assign('antiflat', 'simethicone')
assign('prokinetic', 'domperidone', 'metoclopramide')
assign('setron', 'ondansetron', 'palonosetron'); assign('nk1', 'aprepitant')
assign('antispas', 'tiemonium methylsulphate', 'hyoscine butylbromide', 'dicycloverine', 'mebeverine', 'alverine', 'drotaverine')
assign('lax_osm', 'lactulose', 'lactitol', 'electrolytes + macrogol polypropylene glycol', 'liquid paraffin + magnesium hydroxide')
assign('lax_bulk', 'ispaghula psyllium husk')
assign('lax_stim', 'sodium picosulfate', 'prucalopride', 'lubiprostone')
assign('ors', 'oral rehydration salt powder', 'oral rehydration salt flavored', 'oral rehydration salt rice based')
assign('zinc', 'zinc')
assign('antidiarr', 'racecadotril', 'loperamide'); assign('bismuth', 'bismuth subsalicylate')
assign('udca', 'ursodeoxycholic acid'); assign('fxr', 'obeticholic acid')
assign('rifaximin', 'rifaximin'); assign('lola', 'l-ornithine l-aspartate'); assign('pancreatin', 'pancreatin')
assign('asa5', 'mesalazine 5-aminosalicylic acid'); assign('sucralfate', 'sucralfate')
assign('venotonic', 'hesperidin + micronised diosmin', 'calcium dobesilate')

assign('paracetamol', 'paracetamol', 'caffeine + paracetamol')
assign('nsaid', 'diclofenac', 'naproxen', 'aceclofenac', 'ibuprofen', 'dexibuprofen', 'ketoprofen', 'indomethacin', 'mefenamic acid', 'tolfenamic acid', 'nabumetone', 'tenoxicam', 'sulindac', 'etodolac', 'dexketoprofen', 'diclofenac + misoprostol')
assign('coxib', 'etoricoxib', 'celecoxib')
assign('ketorolac', 'ketorolac')
assign('nsaid_ppi', 'esomeprazole + naproxen')
assign('nsaid_top', 'diclofenac + lidocaine')
assign('rubefacient', 'menthol + methyl salicylate', 'camphor + menthol + methyl salicylate', 'eucalyptol + menthol + methyl salicylate + thymol')
assign('opioid', 'tramadol', 'paracetamol + tramadolhydrochloride', 'tapentadol')
assign('opioid_inj', 'nalbuphine', 'fentanyl')
assign('relaxant', 'baclofen', 'tolperisone', 'dantrolene')
assign('xo', 'febuxostat', 'allopurinol'); assign('colchicine', 'colchicine')
assign('chondro', 'chondroitin + glucosamine', 'glucosamine'); assign('diacerein', 'diacerein + glucosamine')
assign('dmard', 'methotrexate', 'tofacitinib', 'baricitinib', 'sulfasalazine', 'apremilast', extra={})
A['methotrexate'] = ('dmard', {'psoriasis': 3, 'cancer': 2}); A['apremilast'] = ('psoriasis', {'rheumatoid': 2}); A['sulfasalazine'] = ('dmard', {'ibd': 3})
assign('bisphos', 'ibandronic acid', 'ibandronic acid orotate', 'risedronate', 'alendronic acid', 'zoledronic acid for osteoporosis', 'calcium carbonate + ibandronic acid + vitamin d3')
assign('cal_d', 'calcium carbonate elemental source + vitamin d3', 'calcium carbonate coral source + vitamin d3', 'calcium carbonate algae source + vitamin d3', 'calcium carbonate + multimineral + vitamin d3', 'calcium carbonate + calcium lactate gluconate + vitamin c + vitamin d3', 'calcium carbonate + calcium lactate gluconate + vitamin d3')
assign('calcium', 'calcium carbonate', 'calcium orotate', 'calcium lactate', 'calcium carbonate + calcium lactate gluconate + vitamin c', 'calcium', 'calcium gluconate')
assign('vitd', 'colecalciferol vitamin d3'); assign('calcitriol', 'calcitriol')

assign('vitb', 'vitamin b complex', 'vitamin b1 b6 b12', 'vitamin b complex + zinc', 'vitamin b6 b9 b12')
assign('b12', 'mecobalamin', 'cyanocobalamin'); assign('thiamine', 'thiamine'); assign('riboflavin', 'riboflavin')
assign('iron', 'ferrous + folic acid + zinc', 'ferrous + folic acid', 'carbonyl iron + folic acid + zinc', 'iron polymaltose complex + vitamin b complex + zinc', 'folic acid + iron + vitamin b complex + vitamin c', 'carbonyl iron + folic acid + vitamin b complex + vitamin c + zinc', 'ferrous', 'folic acid + iron + vitamin b complex + vitamine c + zinc', 'folic acid + iron polymaltose complex + vitamin b-complex + zinc', 'folic acid + iron polymaltose complex + zinc', 'ferrous ascorbate + folic acid + zinc', 'iron polymaltose complex')
assign('iron_iv', 'ferric carboxymaltose', 'iron sucrose injection elemental iron')
assign('folic', 'folic acid', 'folic acid + zinc')
assign('multivit', 'multivitamin multimineral a-z gold preparation', 'multivitamin multimineral', 'multivitamin multimineral a-z silver preparation', 'multivitamin pediatric preparation', 'super antioxidant vitamins minerals', 'multivitamin multimineral a-z syrup preparation', 'multivitamin adult preparation', 'multivitamin multimineral a-z juniors syrup preparation', 'multivitamin multimineral a-z teen boys preparation', 'multivitamin multimineral a-z teen girls preparation', 'multivitamin with l-lysine', 'protein fat carbohydrate vitamin mineral', 'multivitamin cod liver oil')
assign('prenatal', 'multivitamin multimineral for nursing mother', 'multivitamins multiminerals a-z prenatal preparation')
assign('vitc', 'vitamin c ascorbic acid'); assign('antiox', 'betacarotene + vitamin c + vitamin e', 'vitamin c + vitamin e', 'astaxanthin')
assign('eyevit', 'vitamin c vitamin e lutein copper zinc'); assign('omega3', 'omega-3 acid ethyl esters salmon fish oil')
assign('vita', 'vitamin a'); assign('carnitine', 'levocarnitine'); assign('codliver', 'cod liver oil')

assign('ceph3', 'cefixime', 'cefpodoxime proxetil', 'ceftibuten', 'cefdinir', 'cefditoren', 'cefpodoxime proxetil + clavulanic acid')
assign('ceph2', 'cefuroxime', 'cefuroxime + clavulanic acid', 'cefaclor', 'cefprozil')
assign('ceph1', 'cephradine', 'cephalexin', 'cefadroxil')
assign('ceph_inj', 'ceftriaxone', 'cefotaxime', 'ceftazidime pentahydrate', 'cefepime', 'cefoperazone', 'cefazolin')
assign('pen', 'amoxicillin', 'ampicillin', 'pivmecillinam'); A['pivmecillinam'] = ('pen', {'uti': 3, 'rti': 0, 'pharyngitis': 0, 'otitis': 0})
assign('penv', 'phenoxymethyl penicillin penicillin v'); assign('benzpen', 'benzathine penicillin')
assign('coamox', 'amoxicillin + clavulanic acid', 'piperacillin + tazobactam'); A['piperacillin + tazobactam'] = ('broad_iv', {})
assign('staphpen', 'flucloxacillin', 'cloxacillin')
assign('azithro', 'azithromycin'); assign('clari', 'clarithromycin'); assign('ery', 'erythromycin', 'roxithromycin')
assign('fq', 'ciprofloxacin', 'ofloxacin', 'lomefloxacin', 'pefloxacin', 'sparfloxacin')
assign('fq_resp', 'levofloxacin', 'moxifloxacin', 'gatifloxacin', 'gemifloxacin')
assign('tetra', 'doxycycline', 'tetracycline', 'oxytetracycline')
assign('cotrim', 'sulphamethoxazole + trimethoprim'); assign('nitrofur', 'nitrofurantoin', 'fosfomycin trometamol'); assign('nalidixic', 'nalidixic acid')
assign('imidazole', 'metronidazole', 'ornidazole', 'secnidazole'); assign('nitazox', 'nitazoxanide'); assign('diloxanide', 'diloxanide')
assign('clinda', 'clindamycin'); assign('gram_pos_iv', 'linezolid', 'tedizolid', 'vancomycin', 'teicoplanin')
assign('broad_iv', 'meropenem', 'cilastatin + imipenem', 'doripenem', 'amikacin', 'gentamicin', 'colistimethate')
assign('chloramph', 'chloramphenicol')
assign('eye_ab', 'tobramycin', 'moxifloxacin + xanthan gum', 'besifloxacin')
assign('eye_ab_ster', 'dexamethasone + tobramycin', 'chloramphenicol + dexamethasone', 'dexamethasone + moxifloxacin', 'loteprednol etabonate + tobramycin', 'dexamethasone + gatifloxacin', 'gatifloxacin + loteprednol etabonate', 'fluorometholone + gentamicin')
assign('ear_ab_ster', 'ciprofloxacin + dexamethasone', 'gentamicin + hydrocortisone', 'hydrocortisone + neomycin + polymixin b')
assign('top_ab', 'mupirocin', 'bacitracin zinc + neomycin', 'sodium fusidate', 'bacitracin zinc + neomycin + polymyxin b')
assign('ssd', 'silver sulfadiazine')
assign('antiseptic', 'povidone iodine', 'chlorhexidine gluconate + isopropyl alcohol', 'cetrimide + chlorhexidine gluconate', 'ethanol + isopropyl alcohol', 'cetrimide + chlorhexidine', 'chlorhexidine gluconate 02')
assign('tb', 'isoniazid + rifampicin'); assign('dapsone', 'dapsone')

assign('flucon', 'fluconazole'); assign('azole_sys', 'itraconazole', 'voriconazole'); assign('terbinafine', 'terbinafine'); assign('griseo', 'griseofulvin microsize')
assign('azole_top', 'clotrimazole', 'miconazole nitrate', 'econazole nitrate', 'luliconazole', 'tioconazole', 'ciclopirox olamine')
assign('keto_top', 'ketoconazole'); assign('nystatin', 'nystatin'); assign('natamycin', 'natamycin')
assign('antifung_ster', 'econazole nitrate + triamcinolone acetonide', 'betamethasone + clotrimazole', 'hydrocortisone + miconazole nitrate', 'clotrimazole + hydrocortisone', 'clobetasol + neomycin + nystatin', 'gramicidin + neomycin + nystatin + triamcinolone', 'clobetasol + ofloxacin + ornidazole + terbinafine')
assign('whitfield', 'benzoic acid + salicylic acid')
assign('anthelm', 'albendazole', 'mebendazole', 'levamisole', 'pyrantel pamoate'); assign('ivermectin', 'ivermectin')
assign('scabicide', 'permethrin', 'benzyl benzoate', 'crotamiton + permethrin')
assign('herpes', 'acyclovir', 'valacyclovir', 'ganciclovir')
assign('hbv', 'entecavir', 'tenofovir disoproxil', 'tenofovir alafenamide', 'adefovir dipivoxil', 'lamivudine for chronic hepatitis b')
assign('hcv', 'sofosbuvir', 'sofosbuvir + velpatasvir', 'ledipasvir + sofosbuvir', 'daclatasvir', 'ribavirin', 'peginterferon alfa-2a pegylated interferon alfa-2a')
A['ribavirin'] = ('hcv', {}); A['peginterferon alfa-2a pegylated interferon alfa-2a'] = ('hcv', {'hepatitis-b': 2})
assign('covid', 'favipiravir', 'molnupiravir', 'remdesivir', 'nirmatrelvir + ritonavir')
assign('flu', 'baloxavir marboxil'); assign('flu_vax', 'inactivated influenza vaccine')
assign('antimal', 'chloroquine', 'artemether + lumefantrine', 'quinine'); assign('hcq', 'hydroxychloroquine')

assign('saba', 'salbutamol', 'levosalbutamol', 'bambuterol', 'ipratropium + salbutamol')
assign('xanthine', 'doxophylline', 'theophylline', 'aminophylline')
assign('ics_laba', 'fluticasone + salmeterol', 'budesonide + formoterol', 'fluticasone + formoterol', 'beclometasone + formoterol')
assign('ics', 'beclomethasone', 'ciclesonide', 'budesonide'); A['budesonide'] = ('ics', {'ibd': 2})
assign('lama', 'tiotropium', 'glycopyrronium', 'indacaterol', 'glycopyrronium + indacaterol', 'ipratropium')
assign('pde4', 'roflumilast'); assign('ltra', 'montelukast'); assign('ketotifen', 'ketotifen')
assign('ah2', 'fexofenadine', 'desloratadine', 'rupatadine', 'loratadine', 'bilastine', 'ebastine')
assign('ah_cet', 'cetirizine', 'levocetirizine')
assign('ah1', 'chlorpheniramine', 'diphenhydramine', 'pheniramine', 'mebhydrolin napadisylate')
assign('promethazine', 'promethazine'); assign('hydroxyzine', 'hydroxyzine')
assign('mucolytic', 'ambroxol', 'bromhexine', 'carbocisteine', 'erdosteine', 'acetylcysteine')
assign('antitussive', 'butamirate', 'dextromethorphan')
assign('coughcombo', 'diphenhydramine + guaifenesin + levomenthol', 'dextromethorphan + phenylephrine + triprolidine', 'dextromethorphan + pseudoephedrine + triprolidine', 'dextromethorphan + guaifenesin + menthol', 'dextromethorphan + diphenhydramine + levomenthol', 'guaiphenasine + pseudoephedrine + triprolidine')
assign('decong_sys', 'loratadine + pseudoephedrine')
assign('decong_nasal', 'oxymetazoline', 'xylometazoline')
assign('nasal_ster', 'fluticasone', 'mometasone', 'azelastine + fluticasone', 'azelastine')
A['fluticasone'] = ('nasal_ster', {'asthma': 2}); A['mometasone'] = ('nasal_ster', {'dermatitis': 2, 'psoriasis': 2})
A['azelastine'] = ('ah2', {'allergic-conjunctivitis': 2})
assign('antifib', 'pirfenidone', 'nintedanib')

assign('ccb', 'amlodipine', 's-amlodipine', 'cilnidipine', 'lacidipine'); assign('ccb_rate', 'diltiazem', 'verapamil')
assign('arb', 'losartan', 'olmesartan medoxomil', 'telmisartan', 'irbesartan', 'candesartan cilexetil', 'azilsartan medoxomil'); assign('arb_hf', 'valsartan')
assign('acei', 'ramipril', 'lisinopril', 'captopril', 'perindopril arginine')
assign('bb', 'bisoprolol hemifumarate', 'carvedilol', 'metoprolol', 'nebivolol'); assign('bb_simple', 'atenolol')
assign('propranolol', 'propranolol'); assign('labetalol', 'labetalol'); assign('alpha', 'prazosin')
assign('loop', 'furosemide', 'torasemide', 'bumetanide'); assign('thiazide', 'hydrochlorothiazide', 'indapamide', 'chlorthalidone')
assign('mra', 'spironolactone', 'eplerenone', 'furosemide + spironolactone')
assign('statin', 'atorvastatin', 'rosuvastatin', 'pitavastatin', 'amlodipine + atorvastatin', 'atorvastatin + ezetimibe')
A['amlodipine + atorvastatin'] = ('statin', {'hypertension': 3, 'angina': 2})
assign('fibrate', 'fenofibrate'); assign('lipid_other', 'bempedoic acid')
assign('antiplatelet', 'aspirin', 'clopidogrel', 'aspirin + clopidogrel', 'ticagrelor', 'prasugrel'); assign('cilostazol', 'cilostazol')
assign('anticoag', 'enoxaparin', 'rivaroxaban', 'apixaban', 'dabigatran etexilate', 'warfarin', 'heparin')
assign('nitrate', 'nitroglycerin', 'isosorbide mononitrate'); assign('antianginal', 'trimetazidine', 'ranolazine'); assign('ivabradine', 'ivabradine')
assign('arni', 'sacubitril + valsartan'); assign('sgc', 'vericiguat'); assign('digoxin', 'digoxin'); assign('antiarr', 'amiodarone')
assign('antifibrin', 'tranexamic acid', 'aminocaproic acid'); assign('vitk', 'phytomenadione')

assign('metformin', 'metformin'); assign('su', 'gliclazide', 'glimepiride', 'glipizide', 'glibenclamide')
assign('dpp4', 'linagliptin', 'sitagliptin', 'vildagliptin', 'alogliptin benzoate')
assign('sglt2', 'empagliflozin', 'dapagliflozin propanediol', 'canagliflozin')
assign('dm_other', 'pioglitazone', 'repaglinide', 'acarbose', 'voglibose')
assign('insulin', 'insulin human rdna + isophane insulin human', 'insulin human long-acting', 'insulin human fast-acting', 'insulin glargine rdna', 'protamine crystallised insulin aspart', 'insulin lispro + insulin lispro protamine', 'biphasic insulin aspart rdna')
assign('glp1', 'semaglutide', 'tirzepatide')
# newer / less common drugs: listed so the doctor can prescribe them by generic name (see data/supplement)
assign('anticoag', 'edoxaban'); assign('dpp4', 'teneligliptin'); assign('prokinetic', 'levosulpiride', 'mosapride')
assign('pcab', 'fexuprazan', 'tegoprazan'); assign('pcsk9', 'inclisiran', 'evolocumab'); assign('cgrp', 'rimegepant')
assign('il4', 'dupilumab'); assign('sclerostin', 'romosozumab'); assign('antimal', 'tafenoquine')
assign('thyroxine', 'levothyroxine'); assign('antithyroid', 'carbimazole')
assign('steroid', 'prednisolone', 'dexamethasone', 'methylprednisolone', 'deflazacort', 'hydrocortisone', 'methylprednisolone succcinate', 'betamethasone')
A['dexamethasone'] = ('steroid', {'chemo-nausea': 1, 'eye-inflammation': 2, 'covid': 1})
A['hydrocortisone'] = ('steroid', {'dermatitis': 2})
assign('orlistat', 'orlistat'); assign('dopamine_ag', 'cabergoline', 'bromocriptine')

assign('progestin', 'norethisterone', 'medroxyprogesterone', 'megestrol')
A['medroxyprogesterone'] = ('progestin', {'contraception': 3}); A['megestrol'] = ('onc', {'breast-cancer': 2, 'malnutrition': 2})
assign('progestin_preg', 'dydrogesterone', 'allylestrenol', 'progesterone', 'hydroxyprogesterone caproate')
assign('coc', 'drospirenone + ethinyl estradiol', 'desogestrel + ethinyl estradiol', 'ethinyl estradiol + ferrous + levonorgestrel', 'ethinyl estradiol + lynestrenol')
assign('ec', 'levonorgestrel'); assign('ovul', 'clomiphene'); assign('hcg', 'human chorionic gonadotrophin')
assign('hrt', 'tibolone', 'estriol'); assign('endo', 'dienogest', 'elagolix', 'ulipristal for uterine fibroids', 'danazol')
assign('abortifacient', 'mifepristone + misoprostol'); assign('misoprostol', 'misoprostol'); assign('oxytocic', 'oxytocin', 'carbetocin')
assign('nvp', 'doxylamine + pyridoxine', 'meclizine + pyridoxine')
assign('bph', 'tamsulosin', 'silodosin', 'alfuzosin', 'dutasteride + tamsulosin'); assign('five_ari', 'finasteride', 'dutasteride')
assign('oab', 'mirabegron', 'solifenacin', 'tolterodine', 'flavoxate')
assign('pde5', 'sildenafil', 'vardenafil'); assign('tadalafil', 'tadalafil'); assign('dapoxetine', 'dapoxetine')
assign('urinary_alk', 'citric acid + potassium', 'citric acid')

assign('gabapentinoid', 'pregabalin', 'gabapentin')
assign('benzo', 'clonazepam', 'bromazepam', 'alprazolam', 'diazepam'); assign('benzo_inj', 'midazolam'); assign('clobazam', 'clobazam')
assign('z_drug', 'eszopiclone'); assign('flupmel', 'flupentixol + melitracen')
assign('ssri', 'escitalopram oxalate', 'sertraline', 'fluoxetine', 'paroxetine'); assign('duloxetine', 'duloxetine'); assign('mirtazapine', 'mirtazapine')
assign('tca', 'amitriptyline', 'imipramine', 'doxepin', 'fluphenazine + nortriptyline', 'amitriptyline + chlordiazepoxide')
assign('antipsych', 'olanzapine', 'risperidone', 'aripiprazole', 'haloperidol', 'clozapine', 'paliperidone', 'lurasidone', 'amisulpride', 'chlorpromazine', 'trifluoperazine', 'fluphenazine', 'flupentixol')
assign('quetiapine', 'quetiapine'); assign('lithium', 'lithium carbonate')
assign('aed', 'levetiracetam', 'lamotrigine', 'oxcarbazepine', 'phenytoin', 'phenobarbital', 'brivaracetam')
assign('carbamazepine', 'carbamazepine'); assign('topiramate', 'topiramate'); assign('valproate', 'sodium valproate')
assign('parkinson', 'carbidopa + levodopa', 'carbidopa + entacapone + levodopa', 'benserazide + levodopa', 'rasagiline', 'ropinirole', 'amantadine')
assign('anticholinergic_park', 'trihexyphenidyl', 'procyclidine')
assign('dementia', 'rivastigmine', 'memantine'); assign('nootropic', 'piracetam', 'citicoline', 'vinpocetine')
assign('migraine_proph', 'flunarizine', 'pizotifen'); assign('triptan', 'zolmitriptan', 'lasmiditan hemisuccinate')
assign('vertigo', 'betahistine', 'cinnarizine', 'cinnarizine + dimenhydrinate', 'meclizine'); assign('phenothiazine_ae', 'prochlorperazine')
assign('tetrabenazine', 'tetrabenazine')

assign('eye_allergy', 'olopatadine', 'alcaftadine', 'bepotastine', 'sodium cromoglicate 2')
assign('glaucoma', 'brimonidine + timolol', 'brinzolamide', 'timolol', 'brimonidine + brinzolamide', 'travoprost', 'brimonidine', 'brinzolamide + timolol', 'pilocarpine', 'betaxolol')
assign('tear', 'carboxymethylcellulose', 'polyethylene glycol + propylene glycol', 'hypromellose', 'sodium hyaluronate', 'carboxymethylcellulose + hypromellose', 'glycerol + hypromellose + polyethylene glycol 400', 'carboxymethylcellulose + glycerin', 'dextran + hypromellose', 'hydroxypropyl methylcellulose', 'glycerin + hydroxyethyl cellulose')
assign('eye_ster', 'bromfenac', 'fluorometholone', 'loteprednol etabonate', 'nepafenac', 'difluprednate')
assign('mydriatic', 'tropicamide', 'phenylephrine + tropicamide', 'atropine')
A['atropine'] = ('mydriatic', {'anaesthesia': 2})
assign('eye_decong', 'fluorometholone + tetrahydrozoline')

assign('top_ster', 'clobetasol', 'betamethasone valerate', 'triamcinolone acetonide', 'halobetasol', 'clobetasone butyrate', 'fluocinolone acetonide', 'halcinonide', 'clobetasol + salicylic acid', 'betamethasone + salicylic acid')
assign('top_ster_ab', 'betamethasone + neomycin', 'fusidic acid + hydrocortisone', 'betamethasone + fucidic acid', 'cinchocaine + esculin + hydrocortisone + neomycin')
A['cinchocaine + esculin + hydrocortisone + neomycin'] = ('top_ster_ab', {'haemorrhoids': 3, 'dermatitis': 0, 'skin-infection': 0})
assign('acne', 'adapalene', 'adapalene + benzoyl peroxide', 'clindamycin + tretinoin', 'tretinoin', 'benzoyl peroxide')
assign('isotretinoin', 'isotretinoin'); assign('melasma', 'fluocinolone acetonide + hydroquinone + tretinoin', 'hydroquinone')
assign('minoxidil', 'minoxidil'); assign('psoriasis', 'calcipotriol', 'betamethasone + calcipotriol'); assign('retinoid_sys', 'acitretin')
assign('keratolytic', 'salicylic acid', 'urea', 'lactic acid + salicylic acid')

assign('epo', 'erythropoietin', 'erythropoietin alfa', 'darbepoetin alfa'); assign('gcsf', 'filgrastim'); assign('tpo', 'eltrombopag olamine'); assign('chelator', 'deferasirox')
ONC = {
 'imatinib': 'leukaemia:3', 'dasatinib': 'leukaemia:3', 'gemcitabine': 'lung-cancer:2 breast-cancer:2 colorectal-cancer:2', 'docetaxel': 'breast-cancer:3 lung-cancer:3 prostate-cancer:2',
 'paclitaxel': 'breast-cancer:3 lung-cancer:2', 'capecitabine': 'colorectal-cancer:3 breast-cancer:2', 'oxaliplatin': 'colorectal-cancer:3', 'irinotecan': 'colorectal-cancer:3',
 'cisplatin': 'lung-cancer:3', 'carboplatin': 'lung-cancer:3', 'cyclophosphamide': 'breast-cancer:2 lymphoma:2 autoimmune:2', 'erlotinib': 'lung-cancer:3', 'gefitinib': 'lung-cancer:3',
 'osimertinib': 'lung-cancer:3', 'crizotinib': 'lung-cancer:3', 'brigatinib': 'lung-cancer:3', 'lenvatinib': '', 'letrozole': 'breast-cancer:3 infertility:2', 'anastrozole': 'breast-cancer:3',
 'tamoxifen': 'breast-cancer:3', 'olaparib': 'breast-cancer:2', 'palbociclib': 'breast-cancer:3', 'lapatinib': 'breast-cancer:3', 'trastuzumab': 'breast-cancer:3',
 'bevacizumab': 'colorectal-cancer:3', 'rituximab': 'lymphoma:3 rheumatoid:2', 'ibrutinib': 'leukaemia:3 lymphoma:2', 'venetoclax': 'leukaemia:3', 'lenalidomide': 'lymphoma:3',
 'temozolomide': '', 'sorafenib tosylate': '', 'pazopanib': '', 'cabozantinib': '', 'etoposide': 'lung-cancer:2', 'doxorubicin': 'breast-cancer:3 lymphoma:2', 'epirubicin': 'breast-cancer:3',
 'cytarabine': 'leukaemia:3', 'vincristine': 'leukaemia:2 lymphoma:2', 'fluorouracil': 'colorectal-cancer:3', 'pemetrexed': 'lung-cancer:3', 'ifosfamide': '', 'everolimus': 'transplant:2',
 'ruxolitinib': '', 'calcium folinate folinic acid': 'colorectal-cancer:1', 'abiraterone': 'prostate-cancer:3', 'abemaciclib': 'breast-cancer:3',
}
for g, spec in ONC.items():
    A[g] = ('onc', {k: int(v) for k, v in (p.split(':') for p in spec.split())})
assign('immuno', 'tacrolimus', 'cyclosporine', 'mycophenolate mofetil', 'mycophenolic acid'); A['tacrolimus'] = ('immuno', {'dermatitis': 2})
assign('ivig', 'human immunoglobulin-g igg'); assign('sevelamer', 'sevelamer carbonate')
assign('anaesthetic', 'propofol', 'ketamine', 'thiopental'); assign('local_anaes', 'lidocaine', 'bupivacaine', 'bupivacaine + dextrose', 'epinephrine + lidocaine')
assign('reversal', 'neostigmine methyl'); assign('pressor', 'ephedrine', 'dopamine')
assign('iv_fluid', 'dextrose + sodium chloride', 'sodium chloride', 'dextrose', 'hartmanns solution', 'hydroxyethyl starch + sodium chloride', 'albumin', 'glycine')
assign('cholera_saline', 'cholera saline'); assign('tpn', 'amino acid + d-sorbitol + electrolytes', 'amino acid + electrolytes + glucose', 'intravenous fat emulsion')
assign('osmotic_iv', 'mannitol'); assign('potassium', 'potassium chloride')
A['magnesium oxide'] = ('calcium', {'calcium-vitd': 0, 'osteoporosis': 0, 'electrolyte': 2, 'dyspepsia': 1})

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'knowledge_tail.py')).read())

# ---- materialise
knowledge, unknown_terms = {}, set()
for g, val in A.items():
    if val is None: continue
    cls_key, extra = val
    cls, flags, ind = C[cls_key]
    ind = dict(ind)
    for k, v in extra.items():
        if v == 0: ind.pop(k, None)
        else: ind[k] = v
    for k in ind:
        if k not in terms: unknown_terms.add(k)
    knowledge[g] = {'cls': cls, 'flags': flags, 'ind': ind}
if unknown_terms: raise SystemExit(f'unknown lexicon terms: {sorted(unknown_terms)}')
json.dump({'version': 1, 'note': 'Generic-level indications (tier 3 first-line, 2 alternative, 1 adjunct) and therapeutic class, keyed by salt-insensitive generic name. Combination products not listed inherit from their components.', 'generics': dict(sorted(knowledge.items()))}, open(out, 'w'), ensure_ascii=False, indent=1)
print(f'{len(knowledge)} generics, {len(C)} class templates')
