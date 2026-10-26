import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type Fuse from 'fuse.js';
import { db, ensureSeeded, getSetting, loadMedexIndex, putSetting } from '../db';
import { buildConditionIndex, buildIndicationIndex, buildMedicineIndex, type MedicineSearch } from '../lib/search';
import { MedexCatalog } from '../lib/medex';
import { Icd11Search, loadIcd11 } from '../lib/icd11';
import { todayISO, uid } from '../lib/format';
import type { Condition, ConditionMedicine, Diagnosis, DoctorProfile, Indication, Medicine, Patient, RxItem, SavedPrescription } from '../types';

export const emptyPatient = (): Patient => ({
  name: '', age: '', gender: '', pregnant: false, date: todayISO(), phone: '',
  bp: '', pulse: '', weight: '', temp: '', spo2: '', allergies: '', complaints: '', examination: '',
});

export const defaultDoctor: DoctorProfile = {
  name: 'Dr. Md. Rahim Uddin',
  nameBn: 'ডাঃ মোঃ রহিম উদ্দিন',
  degrees: 'MBBS (DMC), FCPS (Medicine)',
  specialty: 'Medicine Specialist',
  bmdc: 'A-00000',
  chamber: 'Popular Diagnostic Centre',
  address: 'House 16, Road 2, Dhanmondi, Dhaka-1205',
  phone: '01XXX-XXXXXX',
  visitingHours: 'সন্ধ্যা ৬টা – রাত ৯টা (শুক্রবার বন্ধ)',
  prePrintedPad: false,
  prePrintedTopMm: 45,
  rxLang: 'bn',
  showGeneric: true,
};

interface Draft {
  patient: Patient;
  diagnoses: Diagnosis[];
  items: RxItem[];
  investigations: string[];
  advice: string[];
  followUp: string;
  loadedId?: number;
}

interface KB {
  ready: boolean;
  conditions: Condition[];
  conditionById: Map<string, Condition>;
  medicines: Medicine[];
  medicineById: Map<string, Medicine>;
  mapByCondition: Map<string, ConditionMedicine[]>;
  conditionIndex?: Fuse<Condition>;
  /** Searches curated + custom + Medex brands */
  medicineIndex?: MedicineSearch;
  doctor: DoctorProfile;
  medex: MedexCatalog | null;
  medexStatus: 'loading' | 'ready' | 'unavailable';
  indicationIndex?: Fuse<Indication>;
  icd11: Icd11Search | null;
}

interface Actions {
  init: () => Promise<void>;
  setPatient: (p: Partial<Patient>) => void;
  addDiagnosis: (d: Diagnosis) => void;
  removeDiagnosis: (name: string) => void;
  addMedicine: (m: Medicine, override?: Partial<Pick<RxItem, 'frequency' | 'duration' | 'instruction'>>) => void;
  toggleMedicine: (m: Medicine, override?: Partial<Pick<RxItem, 'frequency' | 'duration' | 'instruction'>>) => void;
  updateItem: (uid: string, patch: Partial<RxItem>) => void;
  /** Swap the brand of an Rx item, keeping the doctor's dose edits */
  swapItemMedicine: (uid: string, m: Medicine) => void;
  removeItem: (uid: string) => void;
  moveItem: (uid: string, dir: -1 | 1) => void;
  toggleInvestigation: (name: string) => void;
  toggleAdvice: (text: string) => void;
  setFollowUp: (f: string) => void;
  saveCustomMedicine: (m: Omit<Medicine, 'id' | 'source'>) => Promise<Medicine>;
  setDoctor: (d: Partial<DoctorProfile>) => void;
  newPatient: () => void;
  savePrescription: () => Promise<number>;
  loadPrescription: (p: SavedPrescription) => void;
}

export type RxState = Draft & KB & Actions;

const emptyDraft = (): Draft => ({ patient: emptyPatient(), diagnoses: [], items: [], investigations: [], advice: [], followUp: '' });

export const toRxItem = (m: Medicine, o: Partial<Pick<RxItem, 'frequency' | 'duration' | 'instruction'>> = {}): RxItem => ({
  uid: uid(),
  medicineId: m.id,
  brand: m.brand_name,
  generic: m.generic_name,
  strength: m.strength,
  form: m.dosage_form,
  drugClass: m.drug_class,
  flags: m.flags ?? [],
  unit: m.unit,
  frequency: o.frequency ?? m.default_frequency,
  duration: o.duration ?? m.default_duration,
  instruction: o.instruction ?? m.instruction,
});

const toggleIn = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export const useRx = create<RxState>()(
  persist(
    (set, get) => ({
      ...emptyDraft(),
      ready: false,
      conditions: [],
      conditionById: new Map(),
      medicines: [],
      medicineById: new Map(),
      mapByCondition: new Map(),
      doctor: defaultDoctor,
      medex: null,
      medexStatus: 'loading',
      icd11: null,

      init: async () => {
        await ensureSeeded();
        const [conditions, medicines, map, doctor] = await Promise.all([
          db.conditions.toArray(),
          db.medicines.toArray(),
          db.conditionMap.toArray(),
          getSetting<DoctorProfile>('doctor'),
        ]);
        const mapByCondition = new Map<string, ConditionMedicine[]>();
        for (const row of map.sort((a, b) => a.rank - b.rank)) {
          mapByCondition.set(row.disease_id, [...(mapByCondition.get(row.disease_id) ?? []), row]);
        }
        set({
          ready: true,
          conditions,
          conditionById: new Map(conditions.map((c) => [c.id, c])),
          medicines,
          medicineById: new Map(medicines.map((m) => [m.id, m])),
          mapByCondition,
          conditionIndex: buildConditionIndex(conditions),
          medicineIndex: buildMedicineIndex(medicines),
          doctor: { ...defaultDoctor, ...doctor },
        });
        void loadIcd11().then((icd11) => set({ icd11 }));
        // The Medex index can be tens of thousands of brands — load it after the UI is interactive.
        void loadMedexIndex()
          .then((data) => {
            if (!data.brands.length) return set({ medexStatus: 'unavailable' });
            const medex = new MedexCatalog(data, get().medicines);
            set({
              medex,
              medexStatus: 'ready',
              indicationIndex: buildIndicationIndex(medex.indications),
              medicineIndex: buildMedicineIndex([...get().medicines, ...medex.medicines]),
            });
          })
          .catch((e) => {
            console.error('Medex index failed to load', e);
            set({ medexStatus: 'unavailable' });
          });
      },

      setPatient: (p) => set((s) => ({ patient: { ...s.patient, ...p } })),

      addDiagnosis: (d) =>
        set((s) => {
          if (s.diagnoses.some((x) => x.name === d.name)) return s;
          // A known condition pre-selects its advice; its investigations stay as one-click suggestions.
          const c = d.id ? s.conditionById.get(d.id) : undefined;
          const advice = c ? [...s.advice, ...c.advice.filter((a) => !s.advice.includes(a))] : s.advice;
          return { diagnoses: [...s.diagnoses, d], advice };
        }),

      removeDiagnosis: (name) =>
        set((s) => {
          const removed = s.diagnoses.find((d) => d.name === name);
          const c = removed?.id ? s.conditionById.get(removed.id) : undefined;
          // Drop advice lines that only this condition contributed
          const stillWanted = new Set(
            s.diagnoses.filter((d) => d.name !== name && d.id).flatMap((d) => s.conditionById.get(d.id!)?.advice ?? []),
          );
          const advice = c ? s.advice.filter((a) => !c.advice.includes(a) || stillWanted.has(a)) : s.advice;
          return { diagnoses: s.diagnoses.filter((d) => d.name !== name), advice };
        }),

      addMedicine: (m, o) => set((s) => ({ items: [...s.items, toRxItem(m, o)] })),

      toggleMedicine: (m, o) =>
        set((s) =>
          s.items.some((i) => i.medicineId === m.id)
            ? { items: s.items.filter((i) => i.medicineId !== m.id) }
            : { items: [...s.items, toRxItem(m, o)] },
        ),

      updateItem: (id, patch) => set((s) => ({ items: s.items.map((i) => (i.uid === id ? { ...i, ...patch } : i)) })),
      swapItemMedicine: (id, m) =>
        set((s) => ({
          items: s.items.map((i) => (i.uid === id ? { ...toRxItem(m), uid: i.uid, frequency: i.frequency, duration: i.duration, instruction: i.instruction } : i)),
        })),
      removeItem: (id) => set((s) => ({ items: s.items.filter((i) => i.uid !== id) })),
      moveItem: (id, dir) =>
        set((s) => {
          const idx = s.items.findIndex((i) => i.uid === id);
          const to = idx + dir;
          if (idx < 0 || to < 0 || to >= s.items.length) return s;
          const items = [...s.items];
          [items[idx], items[to]] = [items[to], items[idx]];
          return { items };
        }),

      toggleInvestigation: (name) => set((s) => ({ investigations: toggleIn(s.investigations, name) })),
      toggleAdvice: (text) => set((s) => ({ advice: toggleIn(s.advice, text) })),
      setFollowUp: (followUp) => set({ followUp }),

      saveCustomMedicine: async (data) => {
        const m: Medicine = { ...data, id: `custom-${uid()}`, source: 'custom' };
        await db.medicines.put(m);
        const medicines = [...get().medicines, m];
        const searchable = [...medicines, ...(get().medex?.medicines ?? [])];
        set({ medicines, medicineById: new Map(medicines.map((x) => [x.id, x])), medicineIndex: buildMedicineIndex(searchable) });
        return m;
      },

      setDoctor: (d) => {
        const doctor = { ...get().doctor, ...d };
        set({ doctor });
        void putSetting('doctor', doctor);
      },

      newPatient: () => set({ ...emptyDraft(), loadedId: undefined }),

      savePrescription: async () => {
        const s = get();
        const record: SavedPrescription = {
          createdAt: Date.now(),
          patientName: s.patient.name || 'Unnamed',
          patient: s.patient,
          diagnoses: s.diagnoses,
          items: s.items,
          investigations: s.investigations,
          advice: s.advice,
          followUp: s.followUp,
        };
        const id = s.loadedId ? (await db.prescriptions.put({ ...record, id: s.loadedId }), s.loadedId) : await db.prescriptions.add(record);
        set({ loadedId: id });
        return id;
      },

      loadPrescription: (p) =>
        set({ patient: p.patient, diagnoses: p.diagnoses, items: p.items, investigations: p.investigations, advice: p.advice, followUp: p.followUp, loadedId: p.id }),
    }),
    {
      name: 'smart-rx-draft',
      version: 1,
      // Only the in-progress prescription survives a reload; the knowledge base lives in IndexedDB.
      partialize: (s) => ({ patient: s.patient, diagnoses: s.diagnoses, items: s.items, investigations: s.investigations, advice: s.advice, followUp: s.followUp, loadedId: s.loadedId }),
    },
  ),
);
