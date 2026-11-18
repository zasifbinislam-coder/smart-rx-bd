import { describe, expect, it } from 'vitest';
import { dosesPerDay, mgPerDoseUnit, runCds } from './cds';
import type { Diagnosis, Patient, RxItem } from '../types';

const patient = (p: Partial<Patient> = {}): Patient => ({
  pid: '', name: '', age: '30', ageUnit: 'Y', gender: 'Male', pregnant: false, date: '2026-01-01', phone: '', bp: '', pulse: '',
  weight: '', temp: '', spo2: '', allergies: '', complaints: '', history: '', examination: '', fee: '', visitType: 'new', ...p,
});

let n = 0;
const item = (brand: string, generic: string, o: Partial<RxItem> = {}): RxItem => ({
  uid: `u${n++}`, brand, generic, strength: '', form: 'Tablet', drugClass: '', flags: [], frequency: '1+0+1', duration: '5 days', instruction: '', ...o,
});
const dx = (id: string, name = id): Diagnosis[] => [{ id, name }];
const ids = (items: RxItem[], d: Diagnosis[] = [], p: Patient = patient()) => runCds(items, d, p).map((a) => a.id);

describe('helpers', () => {
  it('dosesPerDay reads patterns and rejects free text', () => {
    expect(dosesPerDay('1+0+1')).toBe(2);
    expect(dosesPerDay('½+½+½')).toBe(1.5);
    expect(dosesPerDay('SOS')).toBeNull();
  });
  it('mgPerDoseUnit handles tablets, syrups and drops', () => {
    expect(mgPerDoseUnit({ strength: '500 mg', unit: undefined })).toBe(500);
    expect(mgPerDoseUnit({ strength: '120 mg/5 ml', unit: 'tsf' })).toBe(120);
    expect(mgPerDoseUnit({ strength: '80 mg/ml', unit: 'ml' })).toBe(80);
    expect(mgPerDoseUnit({ strength: '80 mg/ml', unit: 'tsf' })).toBe(400);
    expect(mgPerDoseUnit({ strength: 'unknown', unit: undefined })).toBeNull();
  });
});

describe('duplicates', () => {
  it('flags the same generic under two brands', () => {
    expect(ids([item('Napa', 'Paracetamol'), item('Ace', 'Paracetamol')])).toContain('dup-paracetamol-systemic');
  });
  it('does not flag tablet + eye drops of one generic', () => {
    const out = ids([item('Ciprocin', 'Ciprofloxacin'), item('Ciprocin Eye', 'Ciprofloxacin', { form: 'Eye Drop' })]);
    expect(out.some((i) => i.startsWith('dup-ciprofloxacin'))).toBe(false);
  });
  it('flags dual NSAID and two PPIs', () => {
    expect(ids([item('Voltaren', 'Diclofenac'), item('Naprox', 'Naproxen')])).toContain('dup-class-nsaid');
    expect(ids([item('Seclo', 'Omeprazole'), item('Maxpro', 'Esomeprazole')])).toContain('dup-class-ppi');
  });
});

describe('NSAIDs', () => {
  it('NSAID in dengue is a danger', () => {
    const a = runCds([item('Voltaren', 'Diclofenac')], dx('dengue'), patient()).find((x) => x.id === 'dengue-nsaid');
    expect(a?.severity).toBe('danger');
  });
  it('NSAID without PPI gives info, with PPI it does not', () => {
    expect(ids([item('Voltaren', 'Diclofenac')])).toContain('nsaid-ppi');
    expect(ids([item('Voltaren', 'Diclofenac'), item('Seclo', 'Omeprazole')])).not.toContain('nsaid-ppi');
  });
  it('triple whammy', () => {
    expect(ids([item('Voltaren', 'Diclofenac'), item('Ramipril', 'Ramipril'), item('Lasix', 'Furosemide')])).toContain('triple-whammy');
  });
  it('NSAID eye drops are not systemic', () => {
    expect(ids([item('Nevanac', 'Diclofenac', { form: 'Eye Drop' })])).not.toContain('nsaid-ppi');
  });
});

describe('interactions', () => {
  it.each([
    ['acei-arb', [['Ramipril', 'Ramipril'], ['Losartan', 'Losartan']]],
    ['pde5-nitrate', [['Viagra', 'Sildenafil'], ['Angised', 'Glyceryl trinitrate']]],
    ['benzo-opioid', [['Rivotril', 'Clonazepam'], ['Tramal', 'Tramadol']]],
    ['mtx-tmp', [['Methotrex', 'Methotrexate'], ['Bactrim', 'Co-trimoxazole']]],
    ['clopidogrel-ppi', [['Plavix', 'Clopidogrel'], ['Seclo', 'Omeprazole']]],
    ['warfarin-inr', [['Warfarin', 'Warfarin'], ['Flagyl', 'Metronidazole']]],
    ['statin-cyp3a4', [['Simvas', 'Simvastatin'], ['Klaricid', 'Clarithromycin']]],
    ['bb-ccb', [['Betaloc', 'Metoprolol'], ['Cardizem', 'Diltiazem']]],
    ['digoxin-raiser', [['Lanoxin', 'Digoxin'], ['Cordarone', 'Amiodarone']]],
    ['lithium-nsaid', [['Lithosun', 'Lithium carbonate'], ['Voltaren', 'Diclofenac']]],
    ['lithium-raas', [['Lithosun', 'Lithium carbonate'], ['Losartas', 'Losartan']]],
    ['lithium-thiazide', [['Lithosun', 'Lithium carbonate'], ['Esidrex', 'Hydrochlorothiazide']]],
    ['mtx-nsaid', [['Methotrex', 'Methotrexate'], ['Naprox', 'Naproxen']]],
    ['statin-gemfibrozil', [['Atova', 'Atorvastatin'], ['Lopid', 'Gemfibrozil']]],
    ['sulfonylurea-azole', [['Diamicron', 'Gliclazide'], ['Flucon', 'Fluconazole']]],
    ['bb-sulfonylurea', [['Betaloc', 'Metoprolol'], ['Diamicron', 'Gliclazide']]],
    ['ssri-bleed-nsaid', [['Sertra', 'Sertraline'], ['Naprox', 'Naproxen']]],
    ['ssri-bleed-anticoag', [['Sertra', 'Sertraline'], ['Warfarin', 'Warfarin']]],
    ['ssri-bleed-antiplatelet', [['Sertra', 'Sertraline'], ['Plavix', 'Clopidogrel']]],
    ['theo-macrolide', [['Theo', 'Theophylline'], ['Klaricid', 'Clarithromycin']]],
    ['chelation-fq', [['Cipro', 'Ciprofloxacin'], ['Tums', 'Calcium carbonate']]],
    ['chelation-tetra', [['Doxy', 'Doxycycline'], ['Fefol', 'Ferrous fumarate']]],
    ['levothyroxine-cation', [['Thyrox', 'Levothyroxine'], ['Calbo', 'Calcium carbonate']]],
  ] as const)('%s', (id, drugs) => {
    expect(ids(drugs.map(([b, g]) => item(b, g)))).toContain(id);
  });
  it('new rules stay quiet for unrelated pairs and for eye drops', () => {
    expect(ids([item('Lanoxin', 'Digoxin'), item('Napa', 'Paracetamol')])).not.toContain('digoxin-raiser');
    expect(ids([item('Cipro', 'Ciprofloxacin'), item('Napa', 'Paracetamol')])).not.toContain('chelation-fq');
    expect(ids([item('Cipro eye', 'Ciprofloxacin', { form: 'Eye drops' }), item('Tums', 'Calcium carbonate')])).not.toContain('chelation-fq');
    expect(ids([item('Sertra', 'Sertraline'), item('Napa', 'Paracetamol')])).not.toContain('ssri-bleed-nsaid');
  });
  it('quinolone + antacid is only information; lithium + NSAID is a danger', () => {
    const sev = (a: RxItem[], id: string) => runCds(a, [], patient()).find((x) => x.id === id)?.severity;
    expect(sev([item('Cipro', 'Ciprofloxacin'), item('Tums', 'Calcium carbonate')], 'chelation-fq')).toBe('info');
    expect(sev([item('Li', 'Lithium carbonate'), item('Volt', 'Diclofenac')], 'lithium-nsaid')).toBe('danger');
  });
  it('pantoprazole does not trigger the clopidogrel rule', () => {
    expect(ids([item('Plavix', 'Clopidogrel'), item('Pantonix', 'Pantoprazole')])).not.toContain('clopidogrel-ppi');
  });
  it('QT: fluoroquinolone + macrolide', () => {
    expect(ids([item('Cipro', 'Ciprofloxacin'), item('Azith', 'Azithromycin')])).toContain('qt');
  });
  it('beta blocker in asthma', () => {
    expect(ids([item('Betaloc', 'Metoprolol')], dx('asthma'))).toContain('bb-asthma');
  });
});

describe('pregnancy and age', () => {
  const warfarin = item('Warfarin', 'Warfarin');
  it('teratogen in pregnancy is danger', () => {
    const a = runCds([warfarin], [], patient({ gender: 'Female', pregnant: true })).find((x) => x.id === 'preg-terato');
    expect(a?.severity).toBe('danger');
  });
  it('teratogen in a woman of childbearing age is a warning; not for men or children', () => {
    expect(ids([warfarin], [], patient({ gender: 'Female' }))).toContain('childbearing');
    expect(ids([warfarin], [], patient({ gender: 'Male' }))).not.toContain('childbearing');
    expect(ids([warfarin], [], patient({ gender: 'Female', age: '8' }))).not.toContain('childbearing');
  });
  it('age limits', () => {
    expect(ids([item('Cipro', 'Ciprofloxacin')], [], patient({ age: '10' }))).toContain('fq-child');
    expect(ids([item('Disprin', 'Aspirin')], [], patient({ age: '10' }))).toContain('aspirin-child');
    expect(ids([item('Tramal', 'Tramadol')], [], patient({ age: '10' }))).toContain('opioid-child');
    expect(ids([item('Phenergan', 'Promethazine')], [], patient({ age: '18', ageUnit: 'M' }))).toContain('promethazine-child');
    expect(ids([item('Doxy', 'Doxycycline')], [], patient({ age: '6' }))).toContain('tetracycline-child');
    expect(ids([item('Cipro', 'Ciprofloxacin')], [], patient({ age: '30' }))).not.toContain('fq-child');
  });
  it('child under 12 without weight', () => {
    expect(ids([item('Napa', 'Paracetamol', { strength: '500 mg' })], [], patient({ age: '5' }))).toContain('child-weight');
  });
});

describe('paracetamol ceiling', () => {
  const napa = (f: string, o: Partial<RxItem> = {}) => item('Napa', 'Paracetamol', { strength: '500 mg', frequency: f, ...o });
  it('adult: 4 g/day passes, more is flagged', () => {
    expect(ids([napa('2+2+2+2')])).not.toContain('pcm-max');
    expect(ids([napa('3+3+3+3')])).toContain('pcm-max');
  });
  it('child: limited to 60 mg/kg/day', () => {
    const child = patient({ age: '5', weight: '15' }); // 900 mg/day
    expect(ids([napa('1+1+1+1')], [], child)).toContain('pcm-max'); // 2000 mg
    expect(ids([napa('½+½+½')], [], child)).not.toContain('pcm-max'); // 750 mg
  });
  it('sums across brands', () => {
    expect(ids([napa('2+2+2+2'), item('Ace', 'Paracetamol', { strength: '500 mg', frequency: '1+0+0' })])).toContain('pcm-max');
  });
});

describe('allergies', () => {
  it('matches the generic and the class', () => {
    const amox = item('Moxacil', 'Amoxicillin');
    expect(ids([amox], [], patient({ allergies: 'Penicillin' }))).toContain(`allergy-${amox.uid}`);
  });
  it('penicillin allergy warns about cephalosporins', () => {
    expect(ids([item('Cef-3', 'Cefixime', { drugClass: 'Cephalosporin' })], [], patient({ allergies: 'penicillin' }))).toContain('pen-ceph');
  });
  it('no allergy text, no allergy alerts', () => {
    expect(ids([item('Moxacil', 'Amoxicillin')]).some((i) => i.startsWith('allergy'))).toBe(false);
  });
});

describe('ordering', () => {
  it('danger comes before warning and info', () => {
    const out = runCds([item('Voltaren', 'Diclofenac'), item('Naprox', 'Naproxen')], [], patient());
    const sev = out.map((a) => a.severity);
    expect(sev).toEqual([...sev].sort((a, b) => ['danger', 'warning', 'info'].indexOf(a) - ['danger', 'warning', 'info'].indexOf(b)));
  });
});
