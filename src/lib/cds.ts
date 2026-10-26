import type { Condition, Diagnosis, Patient, RxItem } from '../types';

export type Severity = 'danger' | 'warning' | 'info';
export interface Alert {
  id: string;
  severity: Severity;
  message: string;
}

const has = (i: RxItem, flag: string) => i.flags.includes(flag);
const names = (items: RxItem[]) => items.map((i) => i.brand).join(' + ');

// Drug classes where two items together are usually intentional (combination therapy / supplements).
const DUP_CLASS_OK = new Set(['Vitamin B complex', 'Calcium + Vitamin D', 'Oral rehydration salt', 'Zinc supplement']);

// Allergy keyword → what it should match on a medicine (generic/class, lower-case substrings).
const ALLERGY_GROUPS: Record<string, string[]> = {
  penicillin: ['penicillin', 'amoxicillin', 'ampicillin', 'flucloxacillin', 'cloxacillin'],
  sulfa: ['sulfa', 'sulpha', 'sulfamethoxazole', 'cotrimoxazole'],
  nsaid: ['nsaid', 'aspirin', 'diclofenac', 'aceclofenac', 'naproxen', 'ibuprofen', 'ketorolac'],
  aspirin: ['aspirin', 'nsaid'],
  quinolone: ['fluoroquinolone', 'ciprofloxacin', 'levofloxacin', 'moxifloxacin'],
  macrolide: ['macrolide', 'azithromycin', 'clarithromycin', 'erythromycin'],
  cephalosporin: ['cephalosporin', 'cef'],
  metronidazole: ['metronidazole', 'nitroimidazole'],
};

export function runCds(
  items: RxItem[],
  diagnoses: Diagnosis[],
  patient: Patient,
  conditions: Map<string, Condition>,
): Alert[] {
  const alerts: Alert[] = [];
  const dx = new Set(diagnoses.map((d) => d.id).filter(Boolean) as string[]);
  const dxText = diagnoses.map((d) => d.name.toLowerCase()).join(' | ');
  const age = parseFloat(patient.age);
  const push = (id: string, severity: Severity, message: string) => alerts.push({ id, severity, message });

  // Duplicate generic / duplicate class
  const byGeneric = groupBy(items, (i) => i.generic.toLowerCase().trim());
  for (const [g, list] of byGeneric) if (g && list.length > 1) push(`dup-gen-${g}`, 'danger', `Duplicate generic (${list[0].generic}): ${names(list)}`);
  const byClass = groupBy(items, (i) => i.drugClass);
  for (const [c, list] of byClass) {
    if (!c || list.length < 2 || DUP_CLASS_OK.has(c)) continue;
    if (new Set(list.map((i) => i.generic.toLowerCase())).size < 2) continue; // already reported as duplicate generic
    const sev: Severity = c === 'NSAID' || c === 'PPI' ? 'danger' : 'warning';
    push(`dup-class-${c}`, sev, `Two drugs from the same class (${c}): ${names(list)}`);
  }

  const nsaids = items.filter((i) => has(i, 'nsaid'));
  // Antiplatelets and anticoagulants share the bleeding-risk rules
  const antithrombotics = items.filter((i) => has(i, 'antiplatelet') || has(i, 'anticoagulant'));
  const anticoagulants = items.filter((i) => has(i, 'anticoagulant'));
  const isDengue = dx.has('dengue') || /dengue|ডেঙ্গ/.test(dxText);

  if (isDengue && (nsaids.length || antithrombotics.length))
    push('dengue-nsaid', 'danger', `NSAID / blood thinner in dengue (bleeding risk): ${names([...nsaids, ...antithrombotics])}. Use paracetamol only.`);
  if (nsaids.length && (dx.has('gerd') || dx.has('pud')))
    push('nsaid-gi', 'warning', `NSAID with GERD / peptic ulcer: ${names(nsaids)}. Prefer paracetamol or add PPI cover.`);
  if (nsaids.length && !items.some((i) => i.drugClass === 'PPI'))
    push('nsaid-ppi', 'info', 'NSAID prescribed without gastroprotection — consider adding a PPI.');
  if (nsaids.length && antithrombotics.length)
    push('nsaid-antiplatelet', 'warning', `NSAID + antiplatelet/anticoagulant increases bleeding risk: ${names([...nsaids, ...antithrombotics])}.`);
  if (anticoagulants.length && items.some((i) => has(i, 'antiplatelet')))
    push('anticoag-antiplatelet', 'warning', `Anticoagulant + antiplatelet — high bleeding risk, confirm the indication: ${names(antithrombotics)}.`);
  if ((nsaids.length || items.some((i) => has(i, 'beta_blocker'))) && dx.has('asthma'))
    push('asthma', 'danger', `Avoid in asthma: ${names(items.filter((i) => has(i, 'nsaid') || has(i, 'beta_blocker')))}.`);
  else if (items.some((i) => has(i, 'beta_blocker')) && /asthma|copd|হাঁপানি/.test(dxText + patient.complaints.toLowerCase()))
    push('bb-asthma', 'danger', 'Beta blocker with asthma / COPD — bronchospasm risk.');

  const fq = items.filter((i) => has(i, 'fluoroquinolone'));
  if (fq.length && !Number.isNaN(age) && age < 18) push('fq-child', 'warning', `Fluoroquinolone in patient under 18: ${names(fq)}.`);

  if (patient.gender === 'Female' && patient.pregnant) {
    const avoid = items.filter((i) => has(i, 'pregnancy_avoid'));
    if (avoid.length) push('preg', 'danger', `Avoid / use with caution in pregnancy: ${names(avoid)}.`);
  }

  const sedatives = items.filter((i) => has(i, 'sedative'));
  if (sedatives.length >= 2) push('sed-multi', 'warning', `Multiple sedating drugs: ${names(sedatives)}. Warn about drowsiness.`);
  if (sedatives.length && !Number.isNaN(age) && age >= 65) push('sed-elderly', 'warning', `Sedating drug in elderly patient (fall risk): ${names(sedatives)}.`);

  if (items.some((i) => has(i, 'no_alcohol'))) push('alcohol', 'info', 'Metronidazole: advise no alcohol during and 48 h after the course.');
  if (items.some((i) => has(i, 'controlled'))) push('controlled', 'info', 'Controlled drug (benzodiazepine): keep course short; record in register.');

  // Allergies
  const allergyText = patient.allergies.toLowerCase();
  if (allergyText.trim()) {
    for (const item of items) {
      const hay = `${item.generic} ${item.drugClass} ${item.brand}`.toLowerCase();
      for (const [key, terms] of Object.entries(ALLERGY_GROUPS)) {
        const allergic = allergyText.includes(key) || terms.some((t) => allergyText.includes(t));
        if (allergic && terms.some((t) => hay.includes(t))) {
          push(`allergy-${item.uid}`, 'danger', `Allergy alert: patient reports "${patient.allergies}" — ${item.brand} (${item.generic}).`);
          break;
        }
      }
      if (key(item.generic).split(/\s*\+\s*/).some((g) => g.length > 3 && allergyText.includes(g)))
        if (!alerts.some((a) => a.id === `allergy-${item.uid}`))
          push(`allergy-${item.uid}`, 'danger', `Allergy alert: ${item.brand} contains ${item.generic}.`);
    }
    if (/penicillin|amoxicillin/.test(allergyText)) {
      const cephs = items.filter((i) => /cephalosporin/i.test(i.drugClass));
      if (cephs.length) push('pen-ceph', 'warning', `Penicillin allergy: possible cross-reactivity with ${names(cephs)}.`);
    }
  }

  // Condition red flags
  for (const d of diagnoses) {
    const c = d.id ? conditions.get(d.id) : undefined;
    c?.red_flags.forEach((f, idx) => push(`rf-${c.id}-${idx}`, 'info', `${c.name}: ${f}`));
  }

  const order: Record<Severity, number> = { danger: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

const key = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, '').trim();

function groupBy<T>(arr: T[], fn: (x: T) => string) {
  const m = new Map<string, T[]>();
  for (const x of arr) {
    const k = fn(x);
    m.set(k, [...(m.get(k) ?? []), x]);
  }
  return m;
}
