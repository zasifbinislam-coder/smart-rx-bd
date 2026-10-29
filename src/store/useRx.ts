import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type Fuse from 'fuse.js';
import { cloudEnabled } from '../lib/supabase';
import { fetchSubscription, hasSession } from '../lib/auth';
import { bundledSeed, db, ensureSeeded, getSetting, loadMedexIndex, nextPatientId, noteUsedPid, putSetting } from '../db';
import { buildConditionIndex, buildIndicationIndex, buildMedicineIndex, type MedicineSearch } from '../lib/search';
import { MedexCatalog } from '../lib/medex';
import { Icd11Search, loadIcd11 } from '../lib/icd11';
import { wantedTests } from '../lib/autoTests';
import { feeFor, todayISO, uid } from '../lib/format';
import type { Condition, ConditionMedicine, Diagnosis, DoctorProfile, Indication, Medicine, Patient, RxItem, RxTemplate, SavedPrescription } from '../types';
import { applyTemplateTo } from '../lib/template';

export const emptyPatient = (): Patient => ({
  pid: '', name: '', age: '', ageUnit: 'Y', gender: '', pregnant: false, date: todayISO(), phone: '',
  bp: '', pulse: '', weight: '', temp: '', spo2: '', allergies: '', complaints: '', history: '', examination: '',
  fee: '', visitType: 'new',
});

/** Fills fields added in later versions, so older drafts and saved prescriptions open cleanly */
const normalizePatient = (p?: Partial<Patient>): Patient => ({ ...emptyPatient(), ...p });

/** The sample pad shipped with the app — printing it would put a made-up BMDC number on a prescription */
export const isSampleDoctor = (d: DoctorProfile) => d.bmdc.trim() === defaultDoctor.bmdc || !d.bmdc.trim() || !d.name.trim();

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
  extraChambers: [],
  prePrintedPad: false,
  prePrintedTopMm: 45,
  rxLang: 'bn',
  doseStyle: 'pattern',
  showGeneric: true,
  sortByUse: true,
  padStyle: 'classic',
  padColor: '#0f766e',
  padSize: 'a4',
  logo: '',
  logoMm: 16,
  fees: { new: 0, followup: 0, report: 0 },
};

/** Without cloud sign-in configured the app is the local-only build and every registered doctor has full access */
const accessFor = (reg: Registration): Access => (!cloudEnabled || (reg.paidUntil ?? 0) > Date.now() ? 'registered' : 'locked');

/** Prints a doctor gets in demo mode */
export const DEMO_PRINTS = 5;

const pristine = (d: Pick<Draft, 'patient' | 'items' | 'loadedId'>) => !d.loadedId && !d.items.length && !d.patient.name.trim() && !d.patient.fee;

/** The draft's fee follows a change of the doctor's fees, unless it was typed by hand */
const withNewFees = (p: Patient, before: DoctorProfile['fees'], after: DoctorProfile['fees']) =>
  p.fee === feeFor(before, p.visitType) ? { ...p, fee: feeFor(after, p.visitType) } : p;

/** Stored once the doctor registers on this device */
export interface Registration {
  registeredAt: number;
  phone: string;
  email: string;
  /** LEGAL_VERSION the doctor accepted */
  terms: string;
  /** Last subscription end the server reported (epoch ms) — lets a paid doctor print offline */
  paidUntil?: number;
}

/** pending = welcome screen; demo = look around without registering (printing is off) */
/** locked = registered but the subscription is not active: records stay readable, printing is off */
export type Access = 'pending' | 'demo' | 'registered' | 'locked';

interface Draft {
  patient: Patient;
  diagnoses: Diagnosis[];
  items: RxItem[];
  investigations: string[];
  /** Tests ticked by the red-flag rules (not by the doctor): removed again if the patient stops meeting the flag */
  autoIx: string[];
  advice: string[];
  followUp: string;
  /** ISO date behind the follow-up text, when it has one */
  followUpOn: string;
  /** Chamber printed on this prescription: '' = main, else an id from doctor.extraChambers */
  chamberId: string;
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
  /** Set when IndexedDB is unavailable (private window, blocked or full): the app runs from the bundled seed */
  storageError: string | null;
  /** Prints left in demo mode (kept on this device, so closing the tab does not reset it) */
  demoPrintsLeft: number;
  spendDemoPrint: () => void;
  access: Access;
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
  /** Tick / untick the tests the red flags call for, from the diagnoses and the patient's details */
  syncAutoIx: () => void;
  toggleAdvice: (text: string) => void;
  setFollowUp: (f: string, on?: string) => void;
  setChamber: (id: string) => void;
  /** Adds a saved template onto the current draft (patient untouched, duplicates skipped) */
  applyTemplate: (t: RxTemplate) => void;
  saveCustomMedicine: (m: Omit<Medicine, 'id' | 'source'>) => Promise<Medicine>;
  setDoctor: (d: Partial<DoctorProfile>) => void;
  register: (doctor: Partial<DoctorProfile>, reg: Omit<Registration, 'registeredAt'>) => Promise<void>;
  startDemo: () => void;
  /** Asks the server for the subscription and updates access; offline, the last known state stands */
  refreshSubscription: () => Promise<void>;
  newPatient: () => void;
  /** Gives a patient without an ID the next free one */
  ensurePid: () => Promise<void>;
  savePrescription: () => Promise<number>;
  /** asNewVisit: copy it into a new prescription dated today (follow-up visit) instead of editing the saved one */
  loadPrescription: (p: SavedPrescription, asNewVisit?: boolean) => void;
}

export type RxState = Draft & KB & Actions;

const emptyDraft = (): Draft => ({ patient: emptyPatient(), diagnoses: [], items: [], investigations: [], autoIx: [], advice: [], followUp: '', followUpOn: '', chamberId: '' });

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

/** localStorage that never throws (quota exceeded, storage disabled): losing the draft beats breaking every keystroke */
const safeLocalStorage = {
  getItem: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  setItem: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch (e) { console.warn('Draft not saved', e); } },
  removeItem: (k: string) => { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};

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
      storageError: null,
      demoPrintsLeft: DEMO_PRINTS,
      access: 'pending',

      init: async () => {
        let conditions: Condition[], medicines: Medicine[], map: ConditionMedicine[], doctor: DoctorProfile | undefined;
        let registration: Registration | undefined;
        let demoUsed: number | undefined;
        let storageError: string | null = null;
        try {
          await ensureSeeded();
          [conditions, medicines, map, doctor, registration, demoUsed] = await Promise.all([
            db.conditions.toArray(),
            db.medicines.toArray(),
            db.conditionMap.toArray(),
            getSetting<DoctorProfile>('doctor'),
            getSetting<Registration>('registration'),
            getSetting<number>('demoPrintsUsed'),
          ]);
        } catch (e) {
          // Private window, storage blocked by the browser or disk full: keep working from the bundled seed.
          console.error('IndexedDB unavailable', e);
          storageError = 'Browser storage is unavailable (private window, blocked or disk full). You can write and print prescriptions, but they will not be saved.';
          ({ conditions, medicines, map } = bundledSeed());
        }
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
          // the first draft of the session was made before the pad settings were read
          ...(pristine(get()) ? { patient: { ...get().patient, fee: feeFor(doctor?.fees, get().patient.visitType) } } : {}),
          storageError,
          demoPrintsLeft: Math.max(0, Math.min(DEMO_PRINTS, demoUsed !== undefined ? DEMO_PRINTS - demoUsed : DEMO_PRINTS)),
          access: !registration ? 'pending' : accessFor(registration),
        });
        if (registration) void get().refreshSubscription();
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
          // A known condition pre-selects its advice; its investigations stay as one-click suggestions (the ones its
          // red flags call for, given this patient, are ticked by syncAutoIx).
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

      syncAutoIx: () =>
        set((s) => {
          const wanted = wantedTests(s.diagnoses.filter((d) => d.id && s.conditionById.has(d.id)), s.patient).map((w) => w.test);
          // a test already in autoIx is never ticked again: the doctor may have unticked it
          const add = wanted.filter((t) => !s.autoIx.includes(t) && !s.investigations.includes(t));
          const stale = s.autoIx.filter((t) => !wanted.includes(t));
          if (!add.length && !stale.length) return s;
          return {
            investigations: [...s.investigations.filter((t) => !stale.includes(t)), ...add],
            autoIx: [...s.autoIx.filter((t) => !stale.includes(t)), ...add],
          };
        }),

      toggleInvestigation: (name) => set((s) => ({ investigations: toggleIn(s.investigations, name) })),
      toggleAdvice: (text) => set((s) => ({ advice: toggleIn(s.advice, text) })),
      setFollowUp: (followUp, on = '') => set({ followUp, followUpOn: on }),

      setChamber: (chamberId) => set({ chamberId }),

      applyTemplate: (t) => set((s) => applyTemplateTo(s, t, uid)),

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
        set({ doctor, patient: withNewFees(get().patient, get().doctor.fees, doctor.fees) });
        void putSetting('doctor', doctor);
      },

      register: async (d, reg) => {
        const doctor = { ...get().doctor, ...d };
        // the app opens once the registration is stored, so closing the tab right away cannot lose it; without
        // browser storage it lasts for this session only (the banner already says so)
        await Promise.all([putSetting('doctor', doctor), putSetting('registration', { ...reg, registeredAt: Date.now() })]).catch((e) => console.error('Could not store the registration', e));
        set({ doctor, access: accessFor({ ...reg, registeredAt: 0 }), patient: withNewFees(get().patient, get().doctor.fees, doctor.fees) });
        void get().refreshSubscription();
      },

      refreshSubscription: async () => {
        if (!cloudEnabled || get().access === 'demo' || get().access === 'pending') return;
        try {
          if (!(await hasSession())) { set({ access: 'locked' }); return; }
          const sub = await fetchSubscription();
          const reg = await getSetting<Registration>('registration');
          if (reg) await putSetting('registration', { ...reg, paidUntil: sub.paidUntil }).catch(() => undefined);
          set({ access: sub.status === 'active' ? 'registered' : 'locked' });
        } catch (e) {
          console.warn('Subscription check failed — keeping the last known state', e);
        }
      },

      // The demo uses the sample pad and is not remembered: the welcome screen comes back on the next visit.
      startDemo: () => set({ access: 'demo' }),

      spendDemoPrint: () => {
        const left = Math.max(0, get().demoPrintsLeft - 1);
        set({ demoPrintsLeft: left });
        void putSetting('demoPrintsUsed', DEMO_PRINTS - left).catch(() => undefined);
      },

      newPatient: () => {
        const draft = emptyDraft();
        // the chamber the doctor is sitting in stays selected for the next patient
        set({ ...draft, chamberId: get().chamberId, patient: { ...draft.patient, fee: feeFor(get().doctor.fees, 'new') }, loadedId: undefined });
      },

      ensurePid: async () => {
        if (get().patient.pid) return;
        const pid = await nextPatientId().catch(() => '1001'); // no browser storage: numbering restarts, IDs only last this session
        if (!get().patient.pid) set((s) => ({ patient: { ...s.patient, pid } }));
      },

      savePrescription: async () => {
        const s = get();
        // editing a saved prescription keeps its original date in the history
        const previous = s.loadedId ? await db.prescriptions.get(s.loadedId) : undefined;
        const record: SavedPrescription = {
          createdAt: previous?.createdAt ?? Date.now(),
          patientName: s.patient.name || 'Unnamed',
          patient: s.patient,
          diagnoses: s.diagnoses,
          items: s.items,
          investigations: s.investigations,
          advice: s.advice,
          followUp: s.followUp,
          followUpOn: s.followUp ? s.followUpOn || undefined : undefined,
          chamberId: s.chamberId || undefined,
        };
        const id = previous ? (await db.prescriptions.put({ ...record, id: previous.id }), previous.id!) : await db.prescriptions.add(record);
        set({ loadedId: id });
        await noteUsedPid(record.patient.pid).catch(() => undefined);
        return id;
      },

      loadPrescription: (p, asNewVisit = false) => {
        const loadedIx = p.investigations ?? [];
        const patient = {
          ...normalizePatient(p.patient),
          ...(asNewVisit ? { date: todayISO(), bp: '', pulse: '', temp: '', spo2: '', visitType: 'followup' as const, fee: feeFor(get().doctor.fees, 'followup') } : {}),
        };
        // tests the red flags would call for but the doctor left out of this prescription must not come back
        const skipped = wantedTests((p.diagnoses ?? []).filter((d) => d.id && get().conditionById.has(d.id)), patient).map((w) => w.test).filter((t) => !loadedIx.includes(t));
        set({
          patient,
          diagnoses: p.diagnoses ?? [],
          // fresh uids: the same medicine list may be loaded again into another draft
          items: (p.items ?? []).map((i) => ({ ...i, flags: i.flags ?? [], uid: asNewVisit ? uid() : i.uid })),
          investigations: loadedIx,
          autoIx: skipped,
          advice: p.advice ?? [],
          followUp: asNewVisit ? '' : p.followUp ?? '',
          followUpOn: asNewVisit ? '' : p.followUpOn ?? '',
          chamberId: p.chamberId ?? '',
          loadedId: asNewVisit ? undefined : p.id,
        });
      },
    }),
    {
      name: 'smart-rx-draft',
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Draft>;
        return { ...current, ...p, patient: normalizePatient(p.patient) };
      },
      // Only the in-progress prescription survives a reload; the knowledge base lives in IndexedDB.
      partialize: (s) => ({ patient: s.patient, diagnoses: s.diagnoses, items: s.items, investigations: s.investigations, autoIx: s.autoIx, advice: s.advice, followUp: s.followUp, followUpOn: s.followUpOn, chamberId: s.chamberId, loadedId: s.loadedId }),
    },
  ),
);

