# Long-tail generics (≤19 brands each). Exec'd inside build_knowledge.py's namespace (uses C, T, A, X).
C.update({
 'htn_central': T('Centrally acting antihypertensive', 'hypertension:3'),
 'mouthwash': T('Oral antiseptic / anti-inflammatory', 'mouth-ulcer:3 pharyngitis:1 toothache:1'),
 'dental': T('Dental analgesic / antiseptic', 'toothache:3 mouth-ulcer:1'),
 'motion': T('Anti-motion sickness', 'motion-sickness:3 nausea:2 morning-sickness:1', ['sedative']),
 'vag_antifungal': T('Vaginal antifungal', 'candidiasis:3 leucorrhoea:2'),
 'vag_antiseptic': T('Vaginal antiseptic', 'leucorrhoea:3 candidiasis:1'),
 'finerenone': T('Mineralocorticoid antagonist (non-steroidal)', 'ckd:3 diabetes:1'),
 'thrombolytic': T('Thrombolytic', 'mi:3 thrombosis:3 dvt:2', ['anticoagulant']),
 'pah': T('Pulmonary vasodilator', 'pah:3'),
 'adhd': T('CNS stimulant / ADHD therapy', 'adhd:3', ['controlled']),
 'androgen': T('Androgen', 'hypogonadism:3'),
 'anabolic': T('Anabolic steroid', 'anaemia:1 osteoporosis:1 ckd:1'),
 'antidote': T('Antidote', 'poisoning:3'),
 'charcoal': T('Adsorbent', 'poisoning:3 flatulence:1'),
 'ampho': T('Antifungal (polyene, systemic)', 'candidiasis:3 kala-azar:3'),
 'antileish': T('Antileishmanial', 'kala-azar:3'),
 'antifilarial': T('Antifilarial', 'filariasis:3'),
 'vaccine': T('Vaccine', 'vaccine:3'),
 'antiserum': T('Antiserum / Immunoglobulin', 'animal-bite:3'),
 'sunscreen': T('Sunscreen', 'sun-protection:3'),
 'probiotic': T('Probiotic', 'diarrhoea:2 ibs:1'),
 'tocolytic': T('Tocolytic', 'threatened-abortion:3'),
 'laba': T('Bronchodilator (long-acting beta2 agonist)', 'asthma:2 copd:2'),
 'kbinder': T('Potassium binder', 'electrolyte:3 ckd:2'),
 'top_immuno': T('Topical immunomodulator', 'dermatitis:3'),
 'inositol': T('Insulin sensitiser (inositol)', 'pcos:3 infertility:1'),
 'emollient': T('Emollient / Skin repair', 'dry-skin:3 burns-wounds:2'),
 'warts': T('Topical immune response modifier', 'dry-skin:3'),
 'psoralen': T('Psoralen (PUVA)', 'psoriasis:2'),
 'factor': T('Coagulation factor', 'bleeding:3'),
 'keto': T('Keto-analogue (renal diet)', 'ckd:3'),
 'antivegf': T('Anti-VEGF (intravitreal)', 'eye-health:3'),
 'ala': T('Neuropathy therapy', 'neuropathy:3'),
 'proteolytic': T('Proteolytic enzyme', 'oedema:1 musculoskeletal:1'),
 'haemostatic': T('Haemostatic', 'bleeding:3'),
 'tar': T('Coal tar', 'psoriasis:3 dandruff:2'),
 'five_ari_hair': T('5-alpha reductase inhibitor', 'alopecia:3', ['pregnancy_avoid']),
 'mgso4': T('Magnesium (parenteral)', 'eclampsia:3 electrolyte:2'),
 'bupropion': T('Antidepressant (NDRI)', 'depression:3 smoking-alcohol:2'),
 'varenicline': T('Smoking cessation', 'smoking-alcohol:3'),
 'antid': T('Immunoglobulin (anti-D)', 'pregnancy-support:2'),
 'pen_inj': T('Penicillin (injectable)', 'pneumonia:2 meningitis:2 septicaemia:2 skin-infection:2 pharyngitis:1', ['antibiotic']),
 'analgesic_other': T('Analgesic (non-opioid, centrally acting)', 'pain:2 postop-pain:2'),
 'biologic_allergy': T('Anti-IgE biologic', 'asthma:2 urticaria:2'),
 'vitk2': T('Vitamin K2', 'osteoporosis:2 calcium-vitd:1', ['supplement']),
 'anticholinesterase': T('Anticholinesterase', 'autoimmune:3'),
 'pvd': T('Peripheral vasodilator', 'peripheral-vascular:3 dementia:1'),
 'nimodipine': T('Calcium channel blocker (cerebral)', 'thrombosis:2'),
 'spectinomycin': T('Aminocyclitol antibiotic', 'gonorrhoea:3', ['antibiotic']),
 'antimuscarinic_gi': T('Antispasmodic (antimuscarinic)', 'spasm:3 ibs:2 peptic-ulcer:1'),
 'hair_top': T('Hair care (topical)', 'alopecia:2'),
 'lactase': T('Digestive enzyme (lactase)', 'flatulence:2 diarrhoea:1'),
 'vasopressin': T('Vasopressin analogue', 'bleeding:3'),
 'desmopressin': T('Vasopressin analogue', 'overactive-bladder:2 bleeding:1'),
 'hyponat': T('Vasopressin antagonist', 'electrolyte:3'),
 'botox': T('Neurotoxin', 'spasticity:2 migraine:1'),
})
def X(cls, *gs, **extra):
    for g in gs: A[g] = (cls, {k.replace('_', '-'): v for k, v in extra.items()})

X('onc', 'zoledronic acid for hypercalcemia', 'mesna', 'sunitinib', 'axitinib', 'bleomycin', 'dacarbazine', 'larotrectinib', 'niraparib', 'nivolumab', 'pembrolizumab', 'thiotepa', 'topotecan', 'mitomycin c', 'ramucirumab', 'busulfan')
X('onc', 'regorafenib', 'cetuximab', colorectal_cancer=3)
X('onc', 'afatinib dimaleate', 'ceritinib', 'alectinib', 'atezolizumab', 'dacomitinib', 'lorlatinib', lung_cancer=3)
X('onc', 'vinorelbine', lung_cancer=3, breast_cancer=2)
X('onc', 'bicalutamide', 'flutamide', 'degarelix', 'cabazitaxel', prostate_cancer=3)
X('onc', 'leuprorelin', prostate_cancer=3, endometriosis=2, breast_cancer=1)
X('onc', 'bortezomib', 'bendamustine', 'vinblastine', lymphoma=3)
X('onc', 'thalidomide', lymphoma=3, leprosy=2)
X('onc', 'daunorubicin', 'fludarabine', 'mercaptopurine', 'nilotinib', 'ponatinib', 'acalabrutinib', 'chlorambucil', 'obinutuzumab', leukaemia=3)
X('onc', 'hydroxyurea', leukaemia=2, thalassaemia=1)
X('onc', 'neratinib', 'pertuzumab', 'trastuzumab emtansine', 'eribulin', 'nab-paclitaxel nanoparticle albumin-bound paclitaxel', breast_cancer=3)
X('dmard', 'tocilizumab', covid=2); X('dmard', 'leflunomide', 'etanercept', 'golimumab', 'upadacitinib')
X('dmard', 'adalimumab', psoriasis=2, ibd=2, ankylosing=2); X('dmard', 'infliximab', ibd=3, ankylosing=2)
X('dmard', 'secukinumab', psoriasis=3, ankylosing=3)
X('mouthwash', 'amlexanox', 'eucalyptol + menthol + methyl salicylate + sodium fluoride + thymol', 'benzydamine', 'cetalkonium chloride + choline salicylate', 'eucalyptol + menthol + thymol')
X('dental', 'clove oil', 'sodium fluoride', 'benzocaine')
X('htn_central', 'methyldopa', 'clonidine'); X('antianginal', 'nicorandil')
X('pressor', 'norepinephrine', 'dobutamine'); X('pressor', 'adrenaline', allergy=3)
X('haemostatic', 'octreotide', 'monosemicarbazone adrenochrome'); X('vasopressin', 'terlipressin', 'somatostatin'); X('desmopressin', 'desmopressin')
X('azole_top', 'oxiconazole nitrate', 'butenafine', 'naftifine', 'sertaconazole nitrate', 'amorolfine', 'sulconazole nitrate', 'tolnaftate')
X('antispas', 'oxyphenonium', 'propantheline', 'trimebutine'); X('antimuscarinic_gi', 'hyoscine')
X('gcsf', 'pegfilgrastim pegylated filgrastim', 'lenograstim'); X('vitb', 'pyridoxine', 'vitamin b1 b2 b6', 'calcium pantothenate')
X('vaccine', 'diphtheria + pertussis + tetanus dpt', 'haemophilus influenzae type b vaccine conjugated', 'hepatitis a vaccine', 'human papillomavirus bivalent', 'inactivated hepatitis a vaccine', 'measles and rubella', 'diphtheria tetanus pertussis hepatitis b poliomyelitis influenzae vaccine', 'diphtheria tetanus pertussis poliomyelitis vaccine', 'encephalitis vaccine', 'human papillomavirus quadrivalent', 'meningococcal conjugate vaccine', 'meningococcal polysaccharide vaccine', 'oral polio vaccine', 'polysaccharide diphtheria toxoid conjugate vaccine', 'yellow fever vaccine')
X('vaccine', 'rabies vaccine', animal_bite=3); X('vaccine', 'adsorbed tetanus vaccine', animal_bite=2, burns_wounds=1)
X('vaccine', 'hepatitis b vaccine rdna', hepatitis_b=2); X('vaccine', 'polysaccharide pneumococcal vaccine', pneumonia=1)
X('vaccine', 'typhoid polysaccharide vaccine', typhoid=1); X('vaccine', 'oral cholera vaccine', cholera=2)
X('vaccine', 'rotavirus vaccine', diarrhoea=1); X('vaccine', 'varicella virus vaccine', herpes=1); X('vaccine', 'covid vaccine', covid=2)
X('antiserum', 'rabies immunoglobulin', 'snake venom antiserum', 'human tetanus immunoglobulin', 'tetanus antitoxin equine')
X('ivig', 'hepatitis b immune globulin', hepatitis_b=2, autoimmune=0, thrombocytopenia=0)
X('top_ab', 'retapamulin', 'nitrofurazone', 'ozenoxacin', 'neomycin + polymyxin b + pramoxine')
X('tb', 'rifampicin', 'ethambutol', 'isoniazid + pyrazinamide + rifampicin', 'ethambutol + isoniazid + pyrazinamide + rifampicin')
X('dpp4', 'saxagliptin', 'trelagliptin'); X('statin', 'simvastatin', 'fluvastatin')
X('iv_fluid', 'sodium bicarbonate', 'dextrose hartmanns solution', 'fructose', 'ringers lactate solution', 'electrolytes + polygeline')
X('eye_allergy', 'sodium cromoglicate 4', 'antazoline + tetryzoline', 'epinastine', 'pemirolast')
X('antidote', 'sodium thiosulfate', 'pralidoxime chloride', 'deferoxamine'); X('charcoal', 'activated charcoal')
X('eye_ab', 'sulfacetamide', 'bacitracin zinc + polymyxin b', 'fusidic acid', 'kanamycin', 'gramacidin + neomycin + polymixin b')
X('eye_ab_ster', 'fluormetholone + neomycin'); X('herpes', 'idoxuridine', 'trifluridine', 'famciclovir', 'valganciclovir')
X('antimal', 'pyrimethamine + sulphadoxine', 'artesunate', 'primaquine', 'mefloquine')
X('z_drug', 'suvorexant', 'zaleplon', 'melatonin', 'ramelteon', 'zolpidem', 'zopiclone')
X('bph', 'terazosin'); X('five_ari', 'finasteride for bph'); X('five_ari_hair', 'finasteride for androgenic alopecia')
X('relaxant', 'tizanidine', 'cyclobenzaprine', 'eperisone', 'carisoprodol')
X('ec', 'ulipristal for emergency contraception', 'desogestrel', 'drospirenone', 'norgestrel')
X('chondro', 'undenatured type ii collagen', 'hyaluronic acid', 'hylan g-f 20')
X('anaesthetic', 'vecuronium', 'atracurium', 'isoflurane', 'rocuronium', 'sevoflurane', 'suxamethonium chloride', 'dexmedetomidine', 'halothane', 'pancuronium', 'pipecuronium')
X('local_anaes', 'oxybuprocaine', 'proparacaine', 'articaine + epinephrine', 'benzocaine + butamben + tetracaine')
X('tear', 'liquid paraffin + white soft paraffin', 'lifitegrast', 'carmellose', 'liquid paraffin + white soft paraffin + wool alcohol')
X('zinc', 'zinc orotate'); X('calamine', 'zinc oxide', 'calamine + glycerine + zinc oxide', 'calamine + pramoxine', 'mepyramine', 'virgin castor oil + zinc oxide')
X('nootropic', 'almitrine bismesylate + raubasine'); X('glaucoma', 'bimatoprost', 'latanoprost', 'levobunolol', 'latanoprost + netarsudil', 'netarsudil dimesylate', 'tafluprost')
X('glaucoma', 'acetazolamide')
X('ssri', 'citalopram', 'desvenlafaxine', 'agomelatine', 'fluvoxamine', 'levomilnacipran', 'venlafaxine', 'vilazodone')
X('duloxetine', 'milnacipran'); X('tca', 'clomipramine', 'nortriptyline', 'maprotiline')
X('hrt', 'conjugated estrogen', 'bazedoxifene + conjugated estrogen', 'estradiol', 'estradiol valerate', 'red clover trifolium pratense', 'ospemifene')
X('scabicide', 'crotamiton', 'monosulfiram'); X('lax_stim', 'docusate', ear_wax=2)
X('lax_stim', 'glycerin', 'bisacodyl', 'sennosides', 'diabasic + monobasic', 'dibasic + monobasic', 'disodium hydrogen + sodium dihydrogen')
X('lax_stim', 'tegaserod', ibs=2); X('lax_osm', 'electrolytes + polyethylene glycol 3350', 'polyethylene glycol')
X('lax_bulk', 'ispaghula husk + ispaghula seed + tinnevelly senna pods')
X('acei', 'enalapril'); X('ccb', 'lercanidipine', 'isradipine'); X('ccb', 'nifedipine', threatened_abortion=1)
X('epo', 'epoetin beta', 'methoxy polyethylene glycol-epoetin beta', 'pegylated erythropoietin'); X('oxytocic', 'ergometrine', 'methylergonovine', 'carboprost')
X('broad_iv', 'ertapenem', 'tigecycline', 'avibactam + ceftazidime', 'aztreonam', 'polymyxin b')
X('vag_antifungal', 'fenticonazole nitrate vaginal cream', 'fenticonazole nitrate vaginal tablet'); X('vag_antiseptic', 'dequalinium chloride')
X('iron_iv', 'ferric derisomaltose', 'ferric pyrophosphate'); X('iron', 'ferric', 'ferrous ascorbate', 'ferrous gluconate')
X('finerenone', 'finerenone'); X('benzo', 'flurazepam', 'lorazepam', 'nitrazepam', 'oxazepam', 'temazepam')
X('hcg', 'follicle stimulating hormone urofollitropin', 'follitropin alfa', 'follitropin beta', 'human menopausal gonadotrophin', 'choriogonadotropin alpha', 'follitropin alfa + lutropin alfa', 'recombinant follicle stimulating hormone', 'cetrorelix')
X('antiseptic', 'gentian violet', 'chlorhexidine gluconate 1', 'chlorhexidine gluconate 71', 'chlorhexidine gluconate 4', 'chloroxylenol', 'hydrogen peroxide', 'sodium hypochlorite', 'chloroxylenol + triclosan')
X('motion', 'cyclizine', 'promethazine theoclate'); X('lactase', 'lactase')
X('pvd', 'inositol nicotinate', 'pentoxifylline', 'naftidrofuryl oxalate'); X('nimodipine', 'nimodipine')
X('mgso4', 'magnesium', 'magnesium heptahydrate'); X('dm_other', 'miglitol', 'nateglinide')
X('opioid', 'morphine', 'oxymorphone'); X('opioid_inj', 'pentazocine', 'pethidine'); X('analgesic_other', 'nefopam')
X('multivit', 'multivitamin injection', 'multivitamin multimineral a-z for infanrs childrens', 'multivitamin 5 dextrose', 'multivitamin multimineral a-z junior infusion preparation', 'multivitamin normal saline', 'vitamin a vitamin b complex vitamin c vitamin d and vitamin e')
X('prenatal', 'multivitamin multimineral essentials for nursing mother')
X('antiox', 'antioxidants and micronutrients', 'vitamins c e b9 and b12 and minerals selenium copper and zinc')
X('anabolic', 'nandrolone', 'nandrolone phenylpropionate'); X('androgen', 'testosterone', 'testosterone undecanoate')
X('lipid_other', 'nicotinic acid niacin', 'ezetimibe'); X('fibrate', 'ciprofibrate', 'gemfibrozil')
X('antipsych', 'paliperidone palmitate', 'zuclopenthixol', 'brexpiprazole', 'iloperidone', 'pimavanserin', 'ziprasidone')
X('calcitriol', 'paricalcitol', 'alfacalcidol'); X('thrombolytic', 'streptokinase', 'tenecteplase', 'alteplase', 'urokinase')
X('saba', 'terbutaline', 'tulobuterol', 'racepinephrine'); X('ltra', 'zafirlukast')

X('imidazole', 'tinidazole'); X('pah', 'ambrisentan', 'bosentan', 'macitentan', 'selexipag')
X('antacid', 'aluminium oxide + magnesium trisilicate'); X('pde5', 'avanafil'); X('tocolytic', 'atosiban', 'ritodrine')
X('pen_inj', 'benzyl penicillin', 'benzyl penicillin + procaine penicillin'); X('anticoag', 'betrixaban', 'dalteparin', 'bivalirudin', 'fondaparinux')
X('bupropion', 'bupropion'); X('varenicline', 'varenicline'); X('rubefacient', 'camphor + menthol + oil clove + oil eucalyptus + oil turpentine')
X('rubefacient', 'capsaicin', neuropathy=2); X('emollient', 'capric triglyceride + caprylic', 'dexpanthenol', 'allantoin + emollient cepalin', 'glycerine + light liquid paraffin + white soft paraffin', 'beeswax + cactus extract + sesame oil')
X('keratolytic', 'lactic acid + sodium pca'); X('covid', 'casirivimab + imdevimab'); X('bb_simple', 'celiprolol')
X('ear_ab_ster', 'clioquinol + flumetasone pivalate'); X('top_immuno', 'crisaborole', 'pimecrolimus')
X('coc', 'cyproterone + ethinyl estradiol', acne=2, pcos=3); X('coc', 'drospirenone + ethinyl estradiol + levomefolate', 'ethinyl estradiol + gestodene')
X('inositol', 'd-chiro-inositol'); X('chelator', 'deferiprone'); X('bisphos', 'denosumab', 'salmon calcitonin', 'teriparatide')
X('antifilarial', 'diethylcarbamazine'); X('top_ster', 'diflorasone diacetate', 'desonide', 'desoximetasone', 'hydrocortisone butyrate')
X('hiv', 'efavirenz', 'lamivudine + zidovudine', 'lamivudine for hiv infection', 'lamivudine + nevirapine + zidovudine', 'abacavir + lamivudine + zidovudine', 'lopinavir + ritonavir', 'nelfinavir')
X('antidiarr', 'eluxadoline', ibs=3); X('antiplatelet', 'eptifibatide', 'dipyridamole', 'ticlopidine')
X('setron', 'granisetron'); X('antid', 'human anti-d immunoglobulins'); X('warts', 'imiquimod')
X('insulin', 'insulin aspart', 'insulin aspart premixed + insulin degludec', 'insulin glulisine', 'insulin lispro', 'insulin aspart + insulin aspart protamine', 'insulin degludec', 'insulin detemir')
X('herpes', 'l-lysine'); X('progestin', 'lynestrenol'); X('nitrofur', 'methenamine hippurate')
X('antithyroid', 'methimazole', 'propylthiouracil'); X('psoralen', 'methoxsalen'); X('abortifacient', 'mifepristone')
X('aed', 'perampanel', 'zonisamide', 'eslicarbazepine', 'ethosuximide'); X('azole_sys', 'posaconazole', 'anidulafungin')
X('potassium', 'potassium'); X('parkinson', 'pramipexole'); X('dementia', 'donepezil')
X('probiotic', 'probiotic combination 20 billion', 'probiotic combination 10 billion', 'probiotic combination 14 strains', 'probiotic combination 9 billion', 'lactobacillus rhamnosus gg', 'bacillus clausii spores')
X('anticholinesterase', 'pyridostigmine'); X('endo', 'relugolix', prostate_cancer=2); X('triptan', 'rizatriptan benzoate', 'almotriptan', 'sumatriptan', 'caffeine + ergotamine')
X('laba', 'salmeterol xinafoate'); X('lama', 'aclidinium + formoterol', 'arformoterol')
X('kbinder', 'sodium polystyrene sulfonate', 'calcium polystyrene sulfonate'); X('acne', 'tazarotene', psoriasis=2)
X('acne', 'azelaic acid', melasma=2); X('acne', 'trifarotene', 'clascoterone')
X('oab', 'darifenacin', 'trospium chloride'); X('oab', 'pentosan polysulfate')
X('sunscreen', 'zinc oxide microfine', 'avobenzone + oxybenzone + padimate o + titanium dioxide', 'butyl methoxydibenzoyl methane + oxybenzone + padimate + titanium dioxide', '4-methylbenzylidene camphor + butyl methoxydibenzoylmethane + ethylhexyl methoxycinnamate + zinc oxide', 'zinc oxide octinoxate enzacamene and avobenzone')
X('ampho', 'amphotericin b'); X('antileish', 'miltefosine'); X('factor', 'alphanate', 'antihemophilic factor factor viii', 'coagulation factor viia eptacog alfa')
X('keto', 'amino acid keto analogues'); X('tpn', 'amino acid', 'glucose 11 + intralipid 20 + vamin 18 novum', 'glucose 19 + intralipid 20 + vamin 18 novum', 'human milk based amino acid')
X('antivegf', 'aflibercept', 'ranibizumab', 'verteporfin'); X('ala', 'alpha lipoic acid', 'epalrestat')
X('immuno', 'anti-thymocyte globulin', 'basiliximab'); X('immuno', 'azathioprine', autoimmune=3)
X('adhd', 'atomoxetine', 'methylphenidate'); X('proteolytic', 'bromelain + trypsin')
X('cal_d', 'calcium carbonate eggshell source + vitamin d3', 'calcium lactate gluconate + coral + vitamin c + vitamin d3')
X('mydriatic', 'homatropine', 'cyclopentolate'); X('botox', 'clostridium botulinum toxin type a neurotoxin')
X('tar', 'coal tar', 'coal tar solution'); X('hair_top', 'biotin + copper peptide + l-arginine + niacinamide + procapil')
X('gram_pos_iv', 'delafloxacin', septicaemia=0); X('nsaid_top', 'diclofenac diethylamine + menthol + mephenesin + methyl salicylate + turpentine oil')
X('nsaid', 'acemetacin', 'flurbiprofen', 'lornoxicam', 'meloxicam', 'nimesulide', 'oxaprozin'); X('coxib', 'parecoxib')
X('antiarr', 'adenosine', 'disopyramide', 'propafenone'); X('antiarr', 'esmolol', 'sotalol')
X('loop', 'torsemide'); X('thiazide', 'metolazone'); X('tetra', 'lymecycline', 'minocycline')
X('mucolytic', 'adhatoda vasica + centella asiatica'); X('decong_nasal', 'chlorobutanol + levomenthol + terpineol + thymol')
X('decong_sys', 'pseudoephedrine'); X('glp1', 'dulaglutide'); X('glp1', 'liraglutide', obesity=3)
X('hbv', 'telbivudine'); X('hbv', 'interferon alfa-2a recombinant'); X('hcv', 'glecaprevir + pibrentasvir')
X('flu', 'oseltamivir'); X('sglt2', 'ertugliflozin'); X('sevelamer', 'lanthanum carbonate', 'sevelamer')
X('biologic_allergy', 'omalizumab'); X('vitk2', 'menaquinone-7'); X('b12', 'hydroxocobalamin'); X('spectinomycin', 'spectinomycin')
X('ery', 'spiramycin'); X('hyponat', 'tolvaptan')
A.pop(None, None)

# Components that only occur inside combination products — lets combos inherit a complete class / indications
X('bb', 'bisoprolol'); X('acei', 'benazepril'); X('laba', 'vilanterol trifenatate', 'formoterol'); X('lama', 'umeclidinium')
X('vitd', 'vitamin d3'); X('iron', 'carbonyl iron', 'elemental iron', 'iron'); X('vitc', 'vitamin c'); X('b12', 'vitamin b12')
X('top_ab', 'neomycin', 'polymixin b', 'framycetin'); X('glaucoma', 'dorzolamide'); X('eye_decong', 'naphazoline')
X('eye_allergy', 'sodium cromoglicate'); X('thiazide', 'triamterene'); X('local_anaes', 'prilocaine', 'lignocaine')
X('decong_nasal', 'phenylephrine'); X('psoriasis', 'dithranol'); X('antispas', 'isopropamide')
X('ics_laba', 'fluticasone + vilanterol trifenatate'); X('ics_laba', 'fluticasone + umeclidinium + vilanterol', copd=3)

# Combinations whose component-wise inheritance would be wrong (kits, local products, multi-purpose mixtures)
C.update({
 'hpylori_kit': T('H. pylori eradication kit (PPI + antibiotics)', 'h-pylori:3 peptic-ulcer:2', ['antibiotic']),
 'piles_local': T('Anorectal preparation', 'haemorrhoids:3'),
 'ear_drops': T('Antibacterial (ear drops)', 'otitis:3', ['antibiotic']),
 'bowel_prep': T('Bowel preparation', 'constipation:3'),
 'scar': T('Scar / skin repair gel', 'burns-wounds:2'),
 'ibs_combo': T('Antispasmodic + anxiolytic', 'ibs:3 spasm:2 anxiety:1', ['sedative']),
})
X('hpylori_kit', 'amoxicillin + clarithromycin + lansoprazole', 'amoxicillin + clarithromycin + esomeprazole', 'amoxicillin + clarithromycin + rabeprazole')
X('eyevit', 'adenosine + cytochrome c + nicotinamide + sodium')
X('vag_antiseptic', 'metronidazole + neomycin + nystatin + polymyxin b', candidiasis=3)
X('antifung_ster', 'betamethasone + clotrimazole + gentamicin', skin_infection=2)
X('piles_local', 'calcium dobesilate + dexamethasone + lidocaine', 'betamethasone + lignocaine + phenylephrine', 'cinchocaine + esculin + framycetin + hydrocortisone')
X('ear_drops', 'chloramphenicol + lidocaine', 'ciprofloxacin + hydrocortisone', 'beclomethasone + chloramphenicol + clotrimazole + lidocaine')
X('acne', 'benzoyl peroxide + clindamycin'); X('eye_ab_ster', 'dexamethasone + neomycin + polymyxin b', 'neomycin + polymixin b + prednisolone', otitis=2)
X('calamine', 'diphenhydramine + zinc'); X('eye_decong', 'naphazoline + zinc'); X('eye_allergy', 'naphazoline + pheniramine')
X('top_ster_ab', 'fluocinolone acetonide + neomycin', 'hydrocortisone + neomycin'); X('eye_ab', 'oxytetracycline + polymixin b')
X('ibs_combo', 'isopropamide + trifluoperazine'); X('bowel_prep', 'citric acid + magnesium oxide + sodium picosulfate')
X('ics_laba', 'formoterol + mometasone'); X('scar', 'allantoin + allium cepa + heparin'); X('local_anaes', 'adrenaline + lidocaine')
X('coc', 'desogestrel + ethinyl estradiol + ferrous', 'dienogest + estradiol valerate'); X('nsaid_top', 'diclofenac + linseed oil + menthol + methyl salicylate')
X('fq', 'sparfloxacin', 'lomefloxacin', 'pefloxacin', uti=2)

# DGDA-registry generics not on the 2024 market list (new approvals and older drugs) — added 2026-10-26
C.update({
 'pcab_kit': T('H. pylori kit (P-CAB + antibiotics)', 'h-pylori:3 peptic-ulcer:2', ['antibiotic']),
 'pcab': T('Potassium-competitive acid blocker', 'gerd:3 peptic-ulcer:3 h-pylori:2 dyspepsia:2'),
 'ubiquinone': T('Coenzyme Q10', 'heart-failure:1 malnutrition:1', ['supplement']),
 'vite': T('Vitamin E', 'malnutrition:1 vit-c:1', ['supplement']),
 'antiepileptic_new': T('Antiepileptic', 'epilepsy:3', ['sedative']),
 'hif': T('HIF-PH inhibitor (renal anaemia)', 'ckd:3 anaemia:1'),
 'imeglimin': T('Oral antidiabetic (glimin)', 'diabetes:2'),
 'antitussive_p2x3': T('Antitussive (P2X3 antagonist)', 'cough:2'),
 'immunostim': T('Immunostimulant', 'rti:1'),
 'opioid_partial': T('Opioid (partial agonist / antagonist)', 'smoking-alcohol:3 pain:1', ['controlled']),
})
X('gabapentinoid', 'mirogabalin')
X('ceph3', 'faropenem', 'cefetamet pivoxil'); X('ceph_inj', 'cefpirome', 'cefoxitin', 'cefotetan', 'ceftaroline fosamil')
X('hif', 'daprodustat'); X('prokinetic', 'itopride'); X('ssri', 'vortioxetine'); X('iron', 'ferric maltol')
X('ubiquinone', 'coenzyme q10'); X('vite', 'vitamin e'); X('imeglimin', 'imeglimin'); X('gram_pos_iv', 'lefamulin', pneumonia=3, skin_infection=0, septicaemia=0)
X('azole_sys', 'oteseconazole', candidiasis=3); X('pcab_kit', 'amoxicillin + clarithromycin + vonoprazan', 'amoxicillin + vonoprazan'); X('pcab', 'vonoprazan')
X('h2_old', 'cimetidine', 'roxatidine'); X('statin', 'lovastatin', 'pravastatin'); X('tb', 'isoniazid', 'pyrazinamide', 'isoniazid + thiacetazone', 'streptomycin')
X('immunostim', 'pidotimod'); X('staphpen', 'dicloxacillin'); X('nitrofur', 'fosfomycin'); X('nitrate', 'isosorbide dinitrate')
X('relaxant', 'methocarbamol', 'orphenadrine', 'pridinol'); X('alginate', 'sodium alginate'); X('htn_central', 'moxonidine')
X('nsaid', 'piroxicam', 'salsalate'); X('nsaid_top', 'felbinac'); X('antacid', 'aluminium hydroxide + magnesium trisilicate')
X('onc', 'enzalutamide', 'apalutamide', 'darolutamide', prostate_cancer=3); X('onc', 'ribociclib', 'alpelisib', breast_cancer=3)
X('onc', 'selpercatinib', 'sotorasib', 'entrectinib', lung_cancer=3); X('onc', 'asciminib', 'gilteritinib', 'azacitidine', 'l-asparaginase', leukaemia=3)
X('onc', 'carfilzomib', 'selinexor', lymphoma=3); X('onc', 'axitinib', 'niraparib', 'pembrolizumab')
X('antitussive_p2x3', 'gefapixant'); X('antipsych', 'cariprazine'); X('dmard', 'deucravacitinib', psoriasis=3, rheumatoid=0, autoimmune=0)
X('opioid_partial', 'naltrexone', 'buprenorphine'); X('aed', 'primidone', 'lacosamide'); X('parkinson', 'safinamide', 'selegiline')
X('dementia', 'galantamine'); X('lama', 'revefenacin'); X('bisphos', 'raloxifene'); X('xo', 'sulfinpyrazone'); X('antimal', 'pyrimethamine')
X('antileish', 'sodium stibogluconate'); X('bismuth', 'bismuth subcitrate', h_pylori=3); X('lax_stim', 'linaclotide', ibs=2)
X('sglt2', 'sotagliflozin'); X('antiarr', 'dofetilide'); X('tetrabenazine', 'deutetrabenazine')
C['anxiolytic'] = T('Anxiolytic (azapirone)', 'anxiety:3'); X('anxiolytic', 'buspirone')
X('oab', 'fesoterodine'); X('mucolytic', 'potassium guaiacol sulphonate'); X('antispas', 'peppermint oil', ibs=3)
X('lipid_other', 'cholestyramine'); X('calcitriol', 'cinacalcet', ckd=3, calcium_vitd=0); X('local_anaes', 'levobupivacaine')
X('gcsf', 'pegfilgrastim'); X('hbv', 'interferon alfa-2a'); X('hiv', 'atazanavir', 'cobicistat + darunavir')
X('oxytocic', 'dinoprostone'); X('broad_iv', 'colistin'); X('fq_resp', 'sitafloxacin'); X('tetra', 'demeclocycline')
X('imidazole', 'furazolidone', diarrhoea=2, leucorrhoea=0); X('scabicide', 'cypermethrin'); X('eye_ster', 'rimexolone')
C['inotrope'] = T('Inotrope (calcium sensitiser)', 'heart-failure:3'); X('inotrope', 'levosimendan')
C['mineralocorticoid'] = T('Mineralocorticoid', 'electrolyte:2'); X('mineralocorticoid', 'fludrocortisone')
X('zinc', 'elemental zinc')
X('hcg', 'gonadotrophin', 'follicle stimulating hormone urofollitropin')
X('insulin', 'insulin n')

# registry spellings that the safe-alias rules (correctly) no longer fold into a market-list variant
C['folinate'] = T('Folate rescue (leucovorin)', 'colorectal-cancer:2 cancer:1')
X('folinate', 'folinic acid', 'calcium folinate folinic acid')
X('antiseptic', 'chlorhexidine gluconate'); X('penv', 'phenoxymethyl penicillin'); X('griseo', 'griseofulvin'); X('epo', 'darbepoetin')
X('asa5', 'mesalazine'); X('hiv', 'lamivudine', hepatitis_b=3); X('bisphos', 'zoledronic acid', cancer=2); X('triptan', 'rizatriptan')
X('laba', 'salmeterol'); X('onc', 'afatinib', lung_cancer=3); X('lipid_other', 'niacin'); X('vaccine', 'hepatitis b vaccine', hepatitis_b=2)
X('insulin', 'insulin'); X('omega3', 'omega-3 acid ethyl esters'); X('tear', 'polyethylene glycol 400 + propylene glycol')
X('tca', 'dosulepin')
# Rickettsial fevers (scrub typhus is common in Bangladesh): doxycycline first-line, azithromycin / chloramphenicol alternatives
for _g in ('doxycycline', 'tetracycline'): A[_g] = ('tetra', {**A[_g][1], 'rickettsia': 3 if _g == 'doxycycline' else 2})
A['azithromycin'] = ('azithro', {**A['azithromycin'][1], 'rickettsia': 2})
A['chloramphenicol'] = ('chloramph', {**A['chloramphenicol'][1], 'rickettsia': 1})
