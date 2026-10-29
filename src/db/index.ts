import Dexie, { type Table } from 'dexie';
import seed from '../../seeds/bd_medicines.json';
import type { RxTemplate, Condition, ConditionMedicine, Indication, MedexBrand, MedexGeneric, MedexIndexFile, Medicine, SavedPrescription } from '../types';

const FIRST_PID = 1001;

class RxDB extends Dexie {
  conditions!: Table<Condition, string>;
  medicines!: Table<Medicine, string>;
  conditionMap!: Table<ConditionMedicine, [string, string]>;
  prescriptions!: Table<SavedPrescription, number>;
  settings!: Table<{ key: string; value: unknown }, string>;
  medexGenerics!: Table<MedexGeneric, string>;
  medexBrands!: Table<MedexBrand, string>;
  indications!: Table<Indication, string>;
  templates!: Table<RxTemplate, number>;

  constructor() {
    super('smart-rx-bd');
    this.version(1).stores({
      conditions: 'id, name, category',
      medicines: 'id, brand_name, generic_name, drug_class, company, source',
      conditionMap: '[disease_id+medicine_id], disease_id, medicine_id',
      prescriptions: '++id, createdAt, patientName',
      settings: 'key',
    });
    this.version(2).stores({
      medexGenerics: 'id, name',
      medexBrands: 'id, gid, name',
      indications: 'id, term, condition_id',
    });
    // Patient ID: prescriptions saved before it existed get one each, the same patient (name + phone) sharing one
    this.version(3).stores({ prescriptions: '++id, createdAt, patientName, patient.pid' }).upgrade(async (tx) => {
      const byPerson = new Map<string, string>();
      let next = FIRST_PID;
      await tx.table('prescriptions').orderBy('createdAt').modify((r: SavedPrescription) => {
        const p = (r.patient ??= {} as SavedPrescription['patient']);
        if (p.pid) return;
        const name = (r.patientName ?? '').trim().toLowerCase();
        const key = name && name !== 'unnamed' ? `${name}|${(p.phone ?? '').replace(/\D/g, '')}` : '';
        let pid = key ? byPerson.get(key) : undefined;
        if (!pid) { pid = String(next++); if (key) byPerson.set(key, pid); }
        p.pid = pid;
      });
      await tx.table('settings').put({ key: 'nextPid', value: next });
    });
    this.version(4).stores({ templates: '++id, name' });
    this.version(5).stores({ prescriptions: '++id, createdAt, patientName, patient.pid, followUpOn' });
  }
}

export const db = new RxDB();

export const seedMeta = seed.meta;
/** The short list shown beside the diagnosis; the full list is in the Tests window (see testCatalog) */
export const commonInvestigations: string[] = seed.investigations;
export const commonAdvice: string[] = seed.advice;

/** The seed as shipped in the bundle — used directly when IndexedDB can't be opened */
export const bundledSeed = () => ({
  conditions: seed.conditions as Condition[],
  medicines: seed.medicines.map((m) => ({ ...m, source: 'seed' }) as Medicine),
  map: seed.condition_medicine_map as ConditionMedicine[],
});

/** Loads the bundled seed into IndexedDB when it is new or has a newer version. Custom medicines are never touched. */
export async function ensureSeeded() {
  const current = await db.settings.get('seedVersion');
  if (current?.value === seed.meta.version) return;
  await db.transaction('rw', [db.conditions, db.medicines, db.conditionMap, db.settings], async () => {
    await db.conditions.clear();
    await db.conditionMap.clear();
    await db.medicines.where('source').equals('seed').delete();
    await db.conditions.bulkPut(seed.conditions as Condition[]);
    await db.medicines.bulkPut(seed.medicines.map((m) => ({ ...m, source: 'seed' }) as Medicine));
    await db.conditionMap.bulkPut(seed.condition_medicine_map as ConditionMedicine[]);
    await db.settings.put({ key: 'seedVersion', value: seed.meta.version });
  });
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await db.settings.get(key))?.value as T | undefined;
}

export function putSetting(key: string, value: unknown) {
  return db.settings.put({ key, value });
}

/** The ID the next new patient gets: one past the highest used so far */
export async function nextPatientId(): Promise<string> {
  const stored = await getSetting<number>('nextPid');
  if (stored) return String(stored);
  let max = FIRST_PID - 1;
  await db.prescriptions.each((r) => { const n = parseInt(r.patient?.pid ?? '', 10); if (n > max) max = n; });
  return String(max + 1);
}

/** Keeps the counter ahead of an ID that is now in use */
export async function noteUsedPid(pid: string) {
  const n = parseInt(pid, 10);
  if (!Number.isFinite(n)) return;
  const stored = await getSetting<number>('nextPid');
  if (!stored || n >= stored) await putSetting('nextPid', n + 1);
}

/** A returning patient: the latest saved prescription under this ID and how many visits there are */
export async function findPatient(pid: string): Promise<{ last: SavedPrescription; visits: number } | null> {
  const all = await db.prescriptions.where('patient.pid').equals(pid.trim()).toArray();
  if (!all.length) return null;
  return { last: all.reduce((a, b) => (b.createdAt > a.createdAt ? b : a)), visits: all.length };
}

export interface MedexData {
  version: string | null;
  generics: MedexGeneric[];
  brands: MedexBrand[];
  indications: Indication[];
}

const readMedex = async (version: string | null): Promise<MedexData> => {
  const [generics, brands, indications] = await Promise.all([db.medexGenerics.toArray(), db.medexBrands.toArray(), db.indications.toArray()]);
  return { version, generics, brands, indications };
};

/**
 * Syncs public/medex-index.json into IndexedDB when its version changed, then returns the stored index.
 * Offline (or file missing) it silently falls back to whatever was stored last time.
 */
export async function loadMedexIndex(): Promise<MedexData> {
  const stored = (await getSetting<string>('medexVersion').catch(() => undefined)) ?? null;
  let file: MedexIndexFile | undefined;
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}medex-index.json`);
    if (res.ok) file = await res.json();
  } catch {
    /* offline without a cached copy — use IndexedDB */
  }
  if (!file || file.meta.version === stored) return readMedex(stored);

  const brands: MedexBrand[] = file.brands.map(([id, name, gid, strength, form, company, reg]) => ({ id, name, gid, strength, form, company, ...(reg ? { registryOnly: true } : {}) }));
  try {
    // settings stays out of this long transaction, so the doctor's settings and registration are not held up behind
    // it; if the tab closes before the version is written, the index is simply imported again next time
    await db.transaction('rw', [db.medexGenerics, db.medexBrands, db.indications], async () => {
      await Promise.all([db.medexGenerics.clear(), db.medexBrands.clear(), db.indications.clear()]);
      await db.medexGenerics.bulkPut(file.generics);
      await db.medexBrands.bulkPut(brands);
      await db.indications.bulkPut(file.indications);
    });
    await putSetting('medexVersion', file.meta.version);
  } catch (e) {
    // storage full or unavailable: this session still uses the downloaded index (the transaction rolled back)
    console.error('Could not store the drug index', e);
  }
  return { version: file.meta.version, generics: file.generics, brands, indications: file.indications };
}
