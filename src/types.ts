export type Priority = 'primary' | 'secondary' | 'supportive';

export interface Condition {
  id: string;
  name: string;
  category: string;
  bangla_aliases: string[];
  keywords: string[];
  investigations: string[];
  advice: string[];
  red_flags: string[];
}

export interface Medicine {
  id: string;
  brand_name: string;
  generic_name: string;
  strength: string;
  dosage_form: string;
  company: string;
  drug_class: string;
  default_frequency: string;
  default_duration: string;
  instruction: string;
  /** Dose unit when not "1 tablet": tsf, puff, drop, sachet, application */
  unit?: string;
  /** CDS tags: nsaid, antiplatelet, sedative, beta_blocker, fluoroquinolone, pregnancy_avoid, ... */
  flags: string[];
  /** medex = on the market list; registry = registered with DGDA but not confirmed on the market */
  source: 'seed' | 'custom' | 'import' | 'medex' | 'registry';
}

export interface ConditionMedicine {
  disease_id: string;
  medicine_id: string;
  priority: Priority;
  rank: number;
  frequency?: string;
  duration?: string;
  instruction?: string;
  note?: string;
}


export interface RxItem {
  uid: string;
  medicineId?: string;
  brand: string;
  generic: string;
  strength: string;
  form: string;
  drugClass: string;
  flags: string[];
  unit?: string;
  frequency: string;
  duration: string;
  instruction: string;
}

export interface Diagnosis {
  /** Condition id when picked from the knowledge base; absent for free text */
  id?: string;
  /** Medex indication id when picked from the reverse index */
  indicationId?: string;
  /** WHO ICD-11 code when picked from the ICD-11 list */
  icd?: string;
  name: string;
}

export interface Patient {
  /** Patient ID, kept on every prescription so a returning patient can be found by it */
  pid: string;
  name: string;
  age: string;
  /** Y = years, M = months, D = days (infants) */
  ageUnit: 'Y' | 'M' | 'D';
  gender: '' | 'Male' | 'Female' | 'Other';
  pregnant: boolean;
  date: string;
  phone: string;
  bp: string;
  pulse: string;
  weight: string;
  temp: string;
  spo2: string;
  allergies: string;
  complaints: string;
  /** Past medical / drug history */
  history: string;
  examination: string;
  /** Visit fee in taka, for the doctor's own accounts — never printed */
  fee: string;
  visitType: VisitType;
}

export type VisitType = 'new' | 'followup' | 'report';

/** A further place the doctor sits; the main chamber is the pad's own chamber/address/phone/visiting hours */
export interface Chamber {
  id: string;
  name: string;
  address: string;
  phone: string;
  visitingHours: string;
}

export interface DoctorProfile {
  name: string;
  nameBn: string;
  degrees: string;
  specialty: string;
  bmdc: string;
  chamber: string;
  address: string;
  phone: string;
  visitingHours: string;
  extraChambers: Chamber[];
  /** Hide header/footer for pre-printed pads */
  prePrintedPad: boolean;
  prePrintedTopMm: number;
  rxLang: 'bn' | 'en';
  /** pattern = 1+0+1, words = সকাল-রাতে ১টি করে */
  doseStyle: 'pattern' | 'words';
  showGeneric: boolean;
  /** The doctor's own advice lines, always offered in the Advice box (edited in Pad settings) */
  myAdvice?: string[];
  /** QR on the printed pad that opens the doctor check page; on unless false */
  verifyQr?: boolean;
  /** Order the medicines inside each priority group by how often this doctor prescribes them */
  sortByUse: boolean;
  /** Pad look: header layout and the accent colour (#rrggbb) used for rules, headings and bands */
  padStyle: 'classic' | 'filled' | 'centered' | 'boxed' | 'stripe' | 'minimal' | 'elegant';
  padColor: string;
  /** A4 full page, or A5 (the half-size pad many chambers use) */
  padSize: 'a4' | 'a5';
  /** Chamber logo as a small data URL ('' = none), printed in the header, and its height in mm */
  logo: string;
  logoMm: number;
  /** Visit fee (taka) per visit type, filled in when the type is picked; 0 = none */
  fees: Record<VisitType, number>;
}

/** A saved starting point ("Fever", "Hypertension follow-up"): medicines, tests and advice the doctor reuses */
export interface RxTemplate {
  id?: number;
  name: string;
  createdAt: number;
  diagnoses: Diagnosis[];
  items: Omit<RxItem, 'uid'>[];
  investigations: string[];
  advice: string[];
  followUp: string;
}

export interface SavedPrescription {
  id?: number;
  createdAt: number;
  patientName: string;
  patient: Patient;
  diagnoses: Diagnosis[];
  items: RxItem[];
  investigations: string[];
  advice: string[];
  followUp: string;
  /** ISO date the patient was asked to return, when the follow-up has one */
  followUpOn?: string;
  /** Which chamber the pad showed: '' / absent = the main chamber */
  chamberId?: string;
}

// ---------- Medex reverse index (public/medex-index.json, built by scripts/build_medex_index.js) ----------

export type FormGroup = 'oral' | 'liquid' | 'inhal' | 'eye' | 'ear' | 'nasal' | 'topical' | 'pv-pr' | 'inj';

export interface MedexGeneric {
  id: string;
  name: string;
  cls: string;
  flags: string[];
  /** Class-aware default regimen for oral forms: [frequency, duration, instruction] */
  dose: [string, string, string];
  brandCount: number;
  /** Top-ranked brand ids per dosage-form group */
  top: Partial<Record<FormGroup, string[]>>;
}

export interface MedexBrand {
  id: string;
  name: string;
  gid: string;
  strength: string;
  form: string;
  company: string;
  /** Registered with DGDA but not on the market list */
  registryOnly?: boolean;
}

export interface Indication {
  id: string;
  term: string;
  synonyms: string[];
  bangla: string[];
  condition_id?: string;
  forms?: FormGroup[];
  /** [generic id, score, evidence tier 1–3 (3 = first-line)] — best first */
  generics: [string, number, number?][];
}

export interface MedexIndexFile {
  meta: { version: string; built: string; counts: Record<string, number> };
  generics: MedexGeneric[];
  /** [id, brand, generic id, strength, form, company, 1 when registry-only] */
  brands: [string, string, string, string, string, string, 1?][];
  indications: Indication[];
}
