/**
 * Tests a doctor can advise, by department. The names are what prints under "Ix" on the pad; the ones the
 * condition cards and red-flag rules use ("CBC", "NS1 Ag", "X-ray L/S spine (AP & lateral)" …) are spelled
 * exactly as there so they are never listed twice.
 */
export const TEST_CATALOG: Record<string, string[]> = {
  'Blood · Haematology': [
    'CBC', 'CBC (Eosinophil count)', 'Hb%', 'ESR', 'Peripheral blood film', 'Reticulocyte count', 'Platelet count', 'Total WBC & differential count',
    'PCV / HCT', 'Blood group & Rh factor', 'Bleeding time & clotting time', 'PT / INR', 'APTT', 'D-dimer', 'Fibrinogen', 'S. Ferritin', 'S. Iron',
    'TIBC', 'Serum transferrin saturation', 'Hb electrophoresis', 'G6PD assay', 'Coombs test (direct)', 'Coombs test (indirect)', 'Bone marrow aspiration',
    'MP (malaria parasite) / ICT for malaria', 'Sickling test',
  ],
  'Blood sugar · Diabetes': [
    'RBS', 'FBS', '2HABF', 'HbA1c', 'OGTT (75 g)', 'Urine for sugar & ketone', 'Urine for microalbumin', 'Urine ACR (albumin-creatinine ratio)',
    'S. C-peptide', 'S. Insulin (fasting)', 'GAD antibody', 'Blood ketone (BHB)', 'Fructosamine',
  ],
  'Lipid · Heart': [
    'Lipid profile', 'Total cholesterol', 'S. Triglyceride', 'HDL cholesterol', 'LDL cholesterol', 'Lipoprotein (a)', 'ECG', 'Echocardiogram', 'ETT',
    'Holter monitoring (24 h ECG)', '24 h ambulatory BP monitoring', 'Troponin I', 'Troponin T', 'CK-MB', 'CPK', 'CK', 'NT-proBNP', 'LDH',
    'Coronary angiogram', 'CT coronary angiography', 'Carotid Doppler', 'Doppler USG of lower limb arteries', 'Doppler USG of lower limb veins',
    'Doppler USG of upper limb veins', 'Stress echocardiography', 'Transoesophageal echocardiography (TOE)', 'ASO titre', 'CRP (high sensitivity)', 'BP (lying & standing)',
  ],
  'Liver · Gut · Pancreas': [
    'SGPT (ALT)', 'SGPT', 'SGOT (AST)', 'S. Bilirubin (total, direct)', 'S. Alkaline phosphatase', 'GGT', 'S. Albumin', 'S. Total protein', 'S. Amylase', 'S. Lipase',
    'LFT (liver function tests)', 'HBsAg', 'Anti-HBs', 'Anti-HBc (total / IgM)', 'HBV DNA (viral load)', 'Anti-HCV', 'HCV RNA (viral load)', 'Anti-HAV IgM',
    'Anti-HEV IgM', 'AFP (alpha-fetoprotein)', 'Fibroscan (liver stiffness)', 'Ascitic fluid R/E & C/S', 'Ascitic fluid ADA', 'Endoscopy of upper GIT', 'Colonoscopy',
    'Sigmoidoscopy', 'Proctoscopy', 'ERCP', 'H. pylori stool antigen', 'H. pylori breath test (urea)', 'Rapid urease test (CLO)', 'Biopsy (histopathology)',
    'Faecal calprotectin', 'Anti-tTG IgA (coeliac)', 'Barium meal / follow-through', 'Barium enema', 'Barium swallow', 'CT of abdomen (with contrast)',
    'MRCP', 'HIDA scan',
  ],
  'Kidney · Urine · Urology': [
    'S. Creatinine', 'S. Urea', 'BUN', 'eGFR', 'S. Uric acid', 'S. Electrolytes', 'S. Sodium', 'S. Potassium', 'S. Calcium', 'S. Phosphate', 'S. Magnesium',
    'S. Bicarbonate', 'Blood gas analysis (ABG)', 'Urine R/M/E', 'Urine C/S', '24 h urine protein', '24 h urine creatinine clearance', 'Urine PCR (protein-creatinine ratio)',
    'Urine for Bence Jones protein', 'Urine for pregnancy test (UPT)', 'USG of KUB', 'USG of KUB & prostate', 'Post-void residual urine (USG)', 'IVU', 'MCU (micturating cystourethrogram)',
    'Uroflowmetry', 'Cystoscopy', 'CT KUB (non-contrast)', 'DTPA renal scan', 'DMSA renal scan', 'S. PSA (total)', 'S. PSA (free)', 'Semen analysis',
    'Urethral swab C/S', 'Renal biopsy',
  ],
  'Electrolytes · Vitamins · Minerals': [
    'S. B12', 'S. Folate', 'Vitamin D (25-OH)', 'S. Calcium (ionised)', 'S. PTH (intact)', 'S. Zinc', 'Vitamin A', 'Vitamin B1', 'Vitamin K',
    'S. Copper', 'S. Ceruloplasmin', 'Serum osmolality', 'Urine electrolytes', 'Urine osmolality', 'Lactate',
  ],
  'Thyroid · Hormones': [
    'TSH', 'FT4', 'FT3', 'T3', 'T4', 'Anti-TPO', 'Thyroglobulin', 'Thyroid scan (Tc-99m)', 'USG of thyroid', 'FNAC of thyroid', 'S. Cortisol (morning)',
    'Dexamethasone suppression test', 'S. ACTH', 'S. Prolactin', 'S. Growth hormone', 'IGF-1', 'S. LH', 'S. FSH', 'S. Testosterone (total)', 'S. Oestradiol (E2)',
    'S. Progesterone', 'S. DHEAS', '17-OH progesterone', 'S. AMH', 'S. Aldosterone & renin', 'S. Calcitonin', 'S. Metanephrines (urine / plasma)',
  ],
  'Infection · Serology': [
    'NS1 Ag', 'Dengue IgM/IgG', 'Widal test', 'Typhidot (IgM / IgG)', 'Blood C/S', 'CRP', 'Procalcitonin', 'Malaria parasite (MP) smear', 'Kala-azar rK39',
    'Chikungunya IgM', 'Scrub typhus IgM', 'Leptospira IgM', 'Brucella agglutination', 'HIV (1 & 2) screening', 'VDRL / RPR', 'TPHA', 'Rubella IgM / IgG',
    'CMV IgM / IgG', 'Toxoplasma IgM / IgG', 'HSV IgM / IgG', 'EBV (VCA IgM)', 'COVID-19 RT-PCR', 'COVID-19 rapid antigen', 'Influenza A/B rapid test',
    'RSV antigen', 'Monospot / Paul-Bunnell test', 'Mantoux test (TST)', 'IGRA (QuantiFERON-TB)', 'GeneXpert MTB/RIF', 'Sputum for AFB', 'ADA (pleural / ascitic / CSF)',
    'ANA (antinuclear antibody)', 'ASO titre', 'Stool for cholera (hanging drop / culture)', 'Hepatitis panel',
  ],
  'Culture · Swab · Fluid': [
    'Urine C/S', 'Blood C/S', 'Throat swab C/S', 'Sputum for Gram stain & C/S', 'Stool C/S', 'Wound swab C/S', 'Pus C/S', 'Ear swab C/S', 'Nasal swab C/S',
    'High vaginal swab (HVS) C/S', 'Endocervical swab (chlamydia / gonorrhoea PCR)', 'Eye swab C/S', 'CSF R/E, culture & sensitivity', 'CSF for protein & sugar',
    'Pleural fluid analysis (cytology, biochemistry)', 'Synovial fluid analysis (R/E, C/S, crystals)', 'Ascitic fluid analysis', 'Skin scraping for fungus (KOH)',
    'Nail clipping for fungus (KOH)', 'Slit-skin smear for AFB', 'Tzanck smear', 'Gram stain', 'Catheter tip C/S',
  ],
  'Stool': [
    'Stool R/M/E', 'Stool for occult blood', 'Stool for ova & cysts', 'Stool for reducing substance', 'Stool for fat globules', 'Stool for Giardia antigen',
    'Stool for rotavirus antigen', 'Stool for C. difficile toxin', 'Stool for E. histolytica antigen',
  ],
  'X-ray · Bones · Joints (Orthopaedics)': [
    'X-ray of both knee joints', 'X-ray of knee joint (AP & lateral) — right', 'X-ray of knee joint (AP & lateral) — left', 'X-ray of hip joint (AP) — both', 'X-ray of pelvis (AP)',
    'X-ray of right hip joint', 'X-ray of left hip joint', 'X-ray of shoulder joint (AP) — right', 'X-ray of shoulder joint (AP) — left', 'X-ray of elbow joint (AP & lateral)',
    'X-ray of wrist joint (AP & lateral)', 'X-ray of hand (AP & oblique)', 'X-ray of ankle joint (AP & lateral)', 'X-ray of foot (AP & oblique)', 'X-ray of calcaneum (axial & lateral)',
    'X-ray of forearm (AP & lateral)', 'X-ray of arm / humerus (AP & lateral)', 'X-ray of thigh / femur (AP & lateral)', 'X-ray of leg (tibia-fibula, AP & lateral)',
    'X-ray of clavicle', 'X-ray of scapula', 'X-ray of ribs', 'X-ray of sternum', 'X-ray of C/S spine (AP & lateral)', 'X-ray of C/S spine (flexion-extension)',
    'X-ray of D/S (thoracic) spine (AP & lateral)', 'X-ray L/S spine (AP & lateral)', 'X-ray of L/S spine (flexion-extension)', 'X-ray of sacro-iliac joints', 'X-ray of sacrum & coccyx',
    'X-ray of whole spine (scoliosis view)', 'X-ray of skull (AP & lateral)', 'X-ray of mandible / TMJ', 'X-ray of PNS (paranasal sinuses)', 'X-ray of nasal bone',
    'X-ray of both hands (bone age)', 'Standing X-ray of both lower limbs (alignment)', 'Skeletal survey', 'Bone densitometry (DEXA scan)', 'Bone scan (Tc-99m)',
    'MRI of knee joint', 'MRI of shoulder joint', 'MRI of hip joint', 'MRI of ankle joint', 'MRI of wrist', 'MRI of elbow', 'MRI of C/S spine', 'MRI of L/S spine',
    'MRI of D/S spine', 'MRI of whole spine', 'CT of knee / lower limb', 'CT of spine', 'USG of joint (knee / shoulder)', 'USG of soft tissue / swelling',
    'S. Uric acid', 'S. Calcium', 'S. Alkaline phosphatase', 'S. Vitamin D (25-OH)', 'RA factor', 'Anti-CCP', 'HLA-B27', 'ANA (antinuclear antibody)', 'Anti-dsDNA',
    'ESR & CRP', 'NCS (nerve conduction study)', 'EMG', 'Arthrocentesis (joint aspiration)', 'Bone biopsy',
  ],
  'X-ray · CT · MRI · Others (Imaging)': [
    'Chest X-ray P/A view', 'Chest X-ray lateral view', 'X-ray abdomen (erect & supine)', 'X-ray KUB', 'CT of brain (plain)', 'CT of brain (with contrast)', 'CT of chest (HRCT)',
    'CT of neck', 'CT of PNS', 'CT of abdomen & pelvis', 'CT pulmonary angiography', 'CT of orbit', 'MRI of brain', 'MRI of brain with contrast', 'MR angiography (brain)',
    'MRI of pelvis', 'MRI of abdomen', 'MRI of orbit', 'MRI of pituitary', 'PET-CT', 'Mammography', 'USG of both breasts', 'FNAC of breast lump', 'Contrast CT / MRI (as advised)',
  ],
  'Ultrasonography (USG)': [
    'USG of whole abdomen', 'USG of upper abdomen', 'USG of lower abdomen', 'USG of hepatobiliary system', 'USG of KUB', 'USG of pelvis', 'USG of thyroid',
    'USG of neck', 'USG of scrotum', 'USG of breast', 'USG of chest (pleural)', 'USG of inguinal region', 'USG of anterior abdominal wall', 'USG of obstetrics (pregnancy)',
    'USG of obstetrics with Doppler', 'Anomaly scan (18–20 weeks)', 'NT scan (11–14 weeks)', 'Follicular study (TVS)', 'Transvaginal sonography (TVS)', 'Transrectal USG (TRUS)',
    'Cranial USG (infant)', 'Hip USG (infant)', 'Doppler USG of testis', 'Renal Doppler', 'Portal vein Doppler', 'Echocardiogram',
  ],
  'Nerve · Brain · Neurology': [
    'EEG', 'NCS (nerve conduction study)', 'EMG', 'VEP / BAER', 'CT of brain (plain)', 'MRI of brain', 'MRI of C/S spine', 'MRI of L/S spine', 'MR angiography (brain)',
    'CSF analysis', 'S. B12', 'S. Folate', 'TSH', 'Carotid Doppler', 'Transcranial Doppler', 'Lumbar puncture', 'Anti-acetylcholine receptor antibody',
    'S. Ceruloplasmin', 'Sleep study (polysomnography)', 'Neuropsychological assessment',
  ],
  'Lungs · Chest': [
    'Chest X-ray P/A view', 'Spirometry', 'PEFR', 'Spirometry with bronchodilator reversibility', 'SpO2', 'Blood gas analysis (ABG)', 'CT of chest (HRCT)', 'Bronchoscopy',
    'Sputum for AFB', 'Sputum for Gram stain & C/S', 'Sputum cytology', 'GeneXpert MTB/RIF', 'Mantoux test (TST)', 'Pleural fluid analysis (cytology, biochemistry)',
    'Pleural biopsy', 'Six-minute walk test', 'DLCO', 'Polysomnography', 'D-dimer', 'S. IgE (total)', 'S. IgE', 'Allergen-specific IgE', 'Skin prick test', 'FeNO',
  ],
  'ENT · Eye · Dental': [
    'Pure tone audiometry', 'Tympanometry (impedance audiometry)', 'BERA', 'Video laryngoscopy', 'Nasal endoscopy', 'Diagnostic nasal endoscopy (DNE)', 'X-ray of PNS (paranasal sinuses)',
    'CT of PNS', 'CT of temporal bone', 'Throat swab C/S', 'Ear swab C/S', 'Allergy test (skin prick)', 'FNAC of neck swelling', 'Biopsy (histopathology)',
    'Visual acuity & refraction', 'Intraocular pressure (tonometry)', 'Fundoscopy', 'OCT (optical coherence tomography)', 'Visual field test (perimetry)', 'Fundus photography',
    'Fluorescein angiography', 'USG of eye (B-scan)', 'Schirmer test', 'Colour vision test', 'Orbit CT / MRI', 'OPG (orthopantomogram)', 'IOPA X-ray (dental)', 'Dental CBCT',
  ],
  'Women · Pregnancy · Gynae': [
    'Urine for pregnancy test (UPT)', 'S. β-hCG', 'USG of obstetrics (pregnancy)', 'USG of pelvis', 'Transvaginal sonography (TVS)', 'Anomaly scan (18–20 weeks)', 'NT scan (11–14 weeks)',
    'OGTT (75 g)', 'Blood group & Rh factor', 'Hb%', 'HBsAg', 'HIV (1 & 2) screening', 'VDRL / RPR', 'Rubella IgM / IgG', 'TORCH panel', 'Pap smear', 'HPV DNA test', 'Colposcopy',
    'Cervical biopsy', 'Endometrial biopsy', 'High vaginal swab (HVS) C/S', 'Mammography', 'Hysterosalpingography (HSG)', 'Hysteroscopy', 'Laparoscopy (diagnostic)',
    'S. FSH', 'S. LH', 'S. Prolactin', 'S. AMH', 'S. Testosterone (total)', 'TSH', 'Semen analysis', 'CA-125', 'CTG (cardiotocography)', 'Non-stress test (NST)', 'Biophysical profile (BPP)',
    'Amniocentesis', 'Triple / quadruple test (Down syndrome screening)', 'Non-invasive prenatal test (NIPT)',
  ],
  'Cancer · Biopsy · Markers': [
    'Biopsy (histopathology)', 'FNAC', 'FNAC of lymph node', 'FNAC of breast lump', 'FNAC of thyroid', 'Bone marrow biopsy', 'Immunohistochemistry (IHC)', 'Flow cytometry',
    'Cytology (smear)', 'S. PSA (total)', 'S. PSA (free)', 'CEA', 'CA 19-9', 'CA-125', 'CA 15-3', 'AFP (alpha-fetoprotein)', 'β-hCG (tumour marker)', 'LDH', 'S. Calcitonin',
    'PET-CT', 'CT of chest / abdomen / pelvis (staging)', 'Mammography', 'Colonoscopy', 'Endoscopy of upper GIT', 'Bronchoscopy',
  ],
  'Immunity · Allergy · Rheumatology': [
    'ANA (antinuclear antibody)', 'Anti-dsDNA', 'RA factor', 'Anti-CCP', 'HLA-B27', 'ENA profile', 'ANCA (c-ANCA / p-ANCA)', 'Complement C3 & C4', 'S. IgE (total)', 'Allergen-specific IgE',
    'Skin prick test', 'Immunoglobulin profile (IgG, IgA, IgM)', 'Anti-phospholipid antibodies', 'Lupus anticoagulant', 'Anti-cardiolipin antibody', 'S. ACE', 'Anti-tTG IgA (coeliac)',
    'CRP', 'ESR', 'S. Uric acid', 'Synovial fluid analysis (R/E, C/S, crystals)', 'S. Ferritin',
  ],
  'Skin · Sexual health': [
    'Skin scraping for fungus (KOH)', 'Skin biopsy (histopathology)', 'Patch test', 'Wood\'s lamp examination', 'Tzanck smear', 'Slit-skin smear for AFB', 'Dermoscopy', 'VDRL / RPR',
    'TPHA', 'HIV (1 & 2) screening', 'HBsAg', 'Urethral swab C/S', 'Semen analysis', 'Hair pull test / trichoscopy', 'S. Testosterone (total)',
  ],
  'Poison · Drug levels · Others': [
    'S. Lithium level', 'S. Digoxin level', 'S. Phenytoin level', 'S. Valproate level', 'S. Carbamazepine level', 'S. Paracetamol level', 'Blood alcohol level', 'Urine drug screen',
    'Organophosphorus (cholinesterase) level', 'Blood lead level', 'Fitness certificate tests (routine)', 'Pre-anaesthetic check-up (PAC) tests', 'Pre-employment health check-up',
    'Visa medical check-up tests', 'Executive health check-up (package)',
  ],
};

export const ALL_TESTS = [...new Set(Object.values(TEST_CATALOG).flat())];

/** Departments a test is listed under (a few tests belong to several) */
export const testsByCategory = () => Object.entries(TEST_CATALOG);

/** Tests matching what was typed: names starting with it (or a word of it) first, then names containing every typed word */
export function searchTests(query: string, pool: string[], limit = 8): string[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const starts: string[] = [], rest: string[] = [];
  for (const t of pool) {
    const l = t.toLowerCase();
    if (!words.every((w) => l.includes(w))) continue;
    (l.startsWith(words[0]) || l.split(/[\s/()+,.\-%]+/).some((x) => x.startsWith(words[0])) ? starts : rest).push(t);
  }
  return [...starts, ...rest].slice(0, limit);
}
