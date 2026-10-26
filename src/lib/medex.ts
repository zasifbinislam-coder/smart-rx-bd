import { baseGenericKey, brandKey, formGroup } from '../../scripts/lib/medex_shared.js';
import type { MedexData } from '../db';
import type { ConditionMedicine, FormGroup, Indication, MedexBrand, MedexGeneric, Medicine } from '../types';

export const GROUP_LABEL: Record<FormGroup, string> = {
  oral: 'Tab/Cap', liquid: 'Syrup', inhal: 'Inhaler', eye: 'Eye', ear: 'Ear', nasal: 'Nasal', topical: 'Topical', 'pv-pr': 'Supp.', inj: 'Inj.',
};
const DEFAULT_GROUP_ORDER: FormGroup[] = ['oral', 'liquid', 'inhal', 'topical', 'eye', 'nasal', 'ear', 'pv-pr', 'inj'];

// Non-oral forms get route-appropriate defaults; oral forms use the generic's class-aware regimen.
const FORM_DEFAULTS: Partial<Record<FormGroup, { frequency: string; duration: string; instruction: string; unit?: string }>> = {
  eye: { frequency: '1+1+1+1', duration: '7 days', instruction: 'প্রতি চোখে ১ ফোঁটা করে', unit: 'drop' },
  ear: { frequency: '1+1+1', duration: '7 days', instruction: 'আক্রান্ত কানে ৩ ফোঁটা করে', unit: 'drop' },
  nasal: { frequency: '2+0+2', duration: '5 days', instruction: 'প্রতি নাকে ২ ফোঁটা/স্প্রে', unit: 'drop' },
  inhal: { frequency: '2 puffs SOS', duration: 'As needed', instruction: 'শ্বাসকষ্ট হলে', unit: 'puff' },
  topical: { frequency: '1+0+1', duration: '14 days', instruction: 'আক্রান্ত স্থানে পাতলা করে লাগাবেন', unit: 'application' },
  'pv-pr': { frequency: '0+0+1', duration: '7 days', instruction: 'রাতে ঘুমানোর আগে' },
  inj: { frequency: 'Stat', duration: 'Single dose', instruction: 'ডাক্তারের নির্দেশমতো' },
};

export function brandToMedicine(b: MedexBrand, g: MedexGeneric | undefined): Medicine {
  const group = formGroup(b.form);
  const [frequency, duration, instruction] = g?.dose ?? ['1+0+1', '7 days', 'খাবারের পর'];
  // Paediatric / oral drops are concentrated (paracetamol 80 mg/ml vs 120 mg/5 ml syrup): dosed in ml, never in teaspoons
  const liquidUnit = /drop/i.test(b.form) ? 'ml' : 'tsf';
  const d = FORM_DEFAULTS[group] ?? { frequency, duration, instruction, unit: group === 'liquid' ? liquidUnit : undefined };
  return {
    id: b.id,
    brand_name: b.name,
    generic_name: g?.name ?? b.gid,
    strength: b.strength,
    dosage_form: b.form,
    company: b.company,
    drug_class: g?.cls ?? '',
    default_frequency: d.frequency,
    default_duration: d.duration,
    instruction: d.instruction,
    ...(d.unit ? { unit: d.unit } : {}),
    flags: g?.flags ?? [],
    source: b.registryOnly ? 'registry' : 'medex',
  };
}

/** In-memory view of the Medex index, joined with the curated seed so a brand present in both resolves to the curated record. */
export class MedexCatalog {
  readonly version: string | null;
  readonly genericById = new Map<string, MedexGeneric>();
  readonly brandById = new Map<string, MedexBrand>();
  readonly indications: Indication[];
  readonly indicationById = new Map<string, Indication>();
  readonly indicationsByCondition = new Map<string, Indication[]>();
  /** Medex brands as Medicine records, excluding ones the curated seed already has */
  readonly medicines: Medicine[] = [];
  private readonly resolved = new Map<string, Medicine>();

  constructor(data: MedexData, seedMedicines: Medicine[]) {
    this.version = data.version;
    data.generics.forEach((g) => this.genericById.set(g.id, g));
    this.indications = data.indications;
    for (const i of data.indications) {
      this.indicationById.set(i.id, i);
      if (i.condition_id) this.indicationsByCondition.set(i.condition_id, [...(this.indicationsByCondition.get(i.condition_id) ?? []), i]);
    }
    const productKey = (name: string, strength: string, form: string, generic: string) => `${brandKey(name, strength, form)}|${baseGenericKey(generic)}`;
    const seedByKey = new Map(seedMedicines.map((m) => [productKey(m.brand_name, m.strength, m.dosage_form, m.generic_name), m]));
    for (const b of data.brands) {
      this.brandById.set(b.id, b);
      const g = this.genericById.get(b.gid);
      const seed = seedByKey.get(productKey(b.name, b.strength, b.form, g?.name ?? ''));
      const m = seed ?? brandToMedicine(b, g);
      this.resolved.set(b.id, m);
      if (!seed) this.medicines.push(m);
    }
  }

  get size() {
    return this.brandById.size;
  }

  medicine(brandId: string) {
    return this.resolved.get(brandId);
  }

  /** Form groups a generic is available in, ordered by the indication's preference then the default order */
  groupsFor(g: MedexGeneric, preferred: FormGroup[] = []): FormGroup[] {
    const order = [...preferred, ...DEFAULT_GROUP_ORDER.filter((x) => !preferred.includes(x))];
    return order.filter((grp) => g.top[grp]?.length);
  }

  /** Ranked generics for a set of indications (best score wins), optionally excluding curated generics */
  rankGenerics(indications: Indication[], exclude: Set<string> = new Set()) {
    const best = new Map<string, { score: number; tier: number }>();
    for (const i of indications) {
      for (const [gid, score, tier = 2] of i.generics) {
        const prev = best.get(gid);
        best.set(gid, { score: Math.max(prev?.score ?? 0, score), tier: Math.max(prev?.tier ?? 0, tier) });
      }
    }
    return [...best.entries()]
      .map(([gid, b]) => ({ generic: this.genericById.get(gid)!, ...b }))
      .filter((x) => x.generic && !exclude.has(baseGenericKey(x.generic.name)))
      .sort((a, b) => b.tier - a.tier || b.score - a.score);
  }

  /** Index-only alternatives for a curated condition: generics from its linked indications not already in the curated list */
  alternativesForCondition(conditionId: string, curatedRows: ConditionMedicine[], medicineById: Map<string, Medicine>) {
    const curated = new Set(curatedRows.map((r) => medicineById.get(r.medicine_id)).filter(Boolean).map((m) => baseGenericKey(m!.generic_name)));
    const linked = this.indicationsByCondition.get(conditionId) ?? [];
    return { indications: linked, generics: this.rankGenerics(linked, curated) };
  }
}
