import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, BellRing, BookmarkPlus, Eye, Share2, FilePlus2, FlaskConical, History, Wallet, Printer, Save, Settings, Wifi, WifiOff } from 'lucide-react';
import { isSampleDoctor, useRx } from './store/useRx';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSetting } from './db';
import { BACKUP_DUE_DAYS } from './lib/backup';
import { DURATION_PRESETS, FREQUENCY_PRESETS, INSTRUCTION_PRESETS, todayISO } from './lib/format';
import PatientPanel from './components/PatientPanel';
import DiagnosisSearch from './components/DiagnosisSearch';
import CdsAlerts from './components/CdsAlerts';
import MedicineChecklist from './components/MedicineChecklist';
import RxList from './components/RxList';
import InvestigationsAdvice from './components/InvestigationsAdvice';
import PrescriptionPad from './components/PrescriptionPad';
import AddMedicineModal from './components/AddMedicineModal';
import DoctorSettingsModal from './components/DoctorSettingsModal';
import ShareModal from './components/ShareModal';
import FollowUpsModal from './components/FollowUpsModal';
import { dueFollowUps } from './lib/followUps';
import TemplatesModal from './components/TemplatesModal';
import HistoryModal from './components/HistoryModal';
import LegalModal from './components/LegalModal';
import { sizeFor } from './lib/padTheme';
import AccountModal from './components/AccountModal';
import AccountsModal from './components/AccountsModal';
import InvestigationsModal from './components/InvestigationsModal';
import AdviceModal from './components/AdviceModal';
import WelcomeGate from './components/WelcomeGate';

type ModalName = 'add' | 'settings' | 'history' | 'legal' | 'accounts' | 'account' | 'tests' | 'advice' | 'templates' | 'followups' | 'share' | null;

const focus = (id: string) => document.getElementById(id)?.focus();
const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export default function App() {
  const { ready, init, demoPrintsLeft, doctor: padDoctor, items, patient, diagnoses, investigations, newPatient, storageError, access, syncAutoIx, ensurePid } = useRx();
  // follow-ups come from the saved prescriptions; the badge counts those due today or already late
  const followUps = useLiveQuery(() => db.prescriptions.toArray().then((all) => dueFollowUps(all, todayISO())).catch(() => []), []) ?? [];
  const dueNow = followUps.filter((r) => r.bucket === 'today' || r.bucket === 'overdue').length;
  const demo = access === 'demo';
  const locked = access === 'locked';
  // demo prints carry a watermark; once the five are used the pad cannot print at all
  const demoOut = demo && demoPrintsLeft <= 0;
  const [modal, setModal] = useState<ModalName>(null);
  const [toast, setToast] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  // amber dot on History when there are saved prescriptions and no backup in the last week
  const backupDue = useLiveQuery(async () => {
    try {
      const [count, last] = await Promise.all([db.prescriptions.count(), getSetting<number>('lastBackupAt')]);
      return count > 0 && (!last || Date.now() - last > BACKUP_DUE_DAYS * 864e5);
    } catch {
      return false; // storage unavailable — reported by the banner instead
    }
  }, []);

  useEffect(() => { void init(); }, [init]);
  // every patient on the pad has an ID from the start, so it prints and a returning patient can quote it
  useEffect(() => {
    if (ready && !patient.pid) void ensurePid();
  }, [ready, patient.pid, ensurePid]);
  // tick the tests the red flags call for, from the diagnoses and what the doctor has entered for this patient
  useEffect(() => {
    if (ready) syncAutoIx();
  }, [ready, diagnoses, patient.age, patient.ageUnit, patient.temp, patient.spo2, patient.pulse, patient.complaints, patient.history, patient.examination, syncAutoIx]);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on); addEventListener('offline', off);
    return () => { removeEventListener('online', on); removeEventListener('offline', off); };
  }, []);

  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flash = useCallback((msg: string, ms = 1800) => {
    clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(''), ms);
  }, []);
  const save = useCallback(async () => {
    // read the store directly: a shortcut pressed right after typing can arrive before this callback is re-created
    const { items, patient, diagnoses, savePrescription } = useRx.getState();
    if (!items.length && !patient.name.trim() && !diagnoses.length) return flash('Nothing to save yet');
    try {
      await savePrescription();
      flash('Prescription saved');
    } catch (e) {
      console.error('Save failed', e);
      flash('Could not save — browser storage is full or blocked. Print / save as PDF instead.', 6000);
    }
  }, [flash]);
  const print = useCallback(() => {
    const { doctor, access } = useRx.getState();
    if (access === 'demo' && useRx.getState().demoPrintsLeft <= 0) return flash('Demo prints used up — register to print', 3000);
    if (access === 'locked') return flash('Subscription inactive — printing is off', 3000);
    if (isSampleDoctor(doctor) && !doctor.prePrintedPad && !confirm('The pad still shows the SAMPLE doctor name and BMDC number. Print anyway?')) return;
    window.print();
  }, [flash]);

  // sharing counts as printing: the same demo allowance and subscription rules apply
  const allowShare = useCallback(() => {
    const s = useRx.getState();
    if (s.access === 'locked') { flash('Subscription inactive — sharing is off', 3000); return false; }
    if (s.access === 'demo') {
      if (s.demoPrintsLeft <= 0) { flash('Demo prints used up — register to share', 3000); return false; }
      s.spendDemoPrint();
    }
    return true;
  }, [flash]);

  // PDF file name for any print path (button, Ctrl+P, browser menu). Printing also saves, so every printed
  // prescription is in History and counted in Accounts; reprinting updates the same record.
  useEffect(() => {
    const before = () => {
      document.title = `Rx_${(patient.name || 'patient').replace(/\s+/g, '_')}_${patient.date}`;
      const s = useRx.getState();
      if (s.access === 'demo') s.spendDemoPrint();
      if (s.access !== 'demo' && s.access !== 'locked' && (s.items.length || s.patient.name.trim())) s.savePrescription().catch((e) => console.error('Save on print failed', e));
    };
    const after = () => { document.title = 'Smart Rx BD'; };
    addEventListener('beforeprint', before); addEventListener('afterprint', after);
    return () => { removeEventListener('beforeprint', before); removeEventListener('afterprint', after); };
  }, [patient.name, patient.date]);
  const exitDemo = useCallback(() => useRx.setState({ access: 'pending' }), []);
  // back from bKash: ?bkash=success|failed|cancel
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const result = q.get('bkash');
    if (!result) return;
    history.replaceState(null, '', location.pathname);
    if (result === 'success') void useRx.getState().refreshSubscription().then(() => flash('Payment received — subscription active', 5000));
    else flash(result === 'cancel' ? 'Payment cancelled' : 'Payment failed — you have not been charged', 5000);
  }, [flash]);
  const reset = useCallback(() => {
    if (!items.length || confirm('Start a new prescription? Unsaved changes will be lost.')) { newPatient(); setTimeout(() => focus('p-name')); }
  }, [items.length, newPatient]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); focus('dx-search'); }
      else if (mod && e.key.toLowerCase() === 'p') { e.preventDefault(); print(); }
      else if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); }
      else if (mod && e.key === 'Enter') { e.preventDefault(); print(); }
      else if (e.key === '/' && !isTyping(e.target) && !modal) { e.preventDefault(); focus('dx-search'); }
      else if (e.altKey && !mod) {
        // e.code, because Option+letter on macOS produces a different e.key
        const map: Record<string, () => void> = {
          KeyM: () => setModal('add'), KeyN: reset, KeyP: () => focus('p-name'), KeyH: () => setModal('history'), KeyT: () => setModal('templates'), KeyU: () => setModal('followups'),
          KeyI: () => focus('ix-add'), KeyA: () => focus('advice-add'), KeyF: () => focus('followup'), KeyD: () => focus('dx-search'),
        };
        const fn = map[e.code];
        if (fn) { e.preventDefault(); fn(); }
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [modal, print, save, reset]);

  if (!ready) {
    return <div className="grid h-full place-items-center text-sm text-slate-500">Loading medicine database…</div>;
  }

  return (
    <div className="print-flat flex h-full flex-col overflow-y-auto lg:overflow-hidden">
      <header className="no-print sticky top-0 z-10 flex items-center gap-1 border-b border-slate-200 bg-white px-2 py-2 sm:gap-2 sm:px-4">
        <div className="grid size-8 place-items-center rounded-lg bg-teal-700 font-serif text-lg font-bold text-white">℞</div>
        <div className="hidden shrink-0 leading-tight sm:block">
          <h1 className="text-sm font-bold whitespace-nowrap text-slate-800">Smart Rx BD</h1>
          <p className="hidden text-[11px] text-slate-500 lg:block">Prescription maker &amp; clinical decision support</p>
        </div>
        <span className={`ml-2 hidden items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium lg:inline-flex ${online ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
          {online ? <Wifi size={12} /> : <WifiOff size={12} />} {online ? 'Online' : 'Offline — all features work'}
        </span>
        <nav className="ml-auto flex shrink-0 items-center gap-0.5 whitespace-nowrap sm:gap-1 [&>button]:px-2 sm:[&>button]:px-3">
          <button className="btn-ghost" onClick={reset} title="New patient (Alt+N)"><FilePlus2 size={16} /><span className="hidden md:inline">New</span></button>
          <button className="btn-ghost relative" onClick={() => setModal('tests')} title="Investigations — advise tests first">
            <FlaskConical size={16} /><span className="hidden md:inline">Tests</span>
            {investigations.length > 0 && <span className="rounded-full bg-teal-700 px-1.5 text-[10px] leading-4 font-semibold text-white">{investigations.length}</span>}
          </button>
          <button className="btn-ghost relative" onClick={() => setModal('history')} title={backupDue ? 'History (Alt+H) — backup due' : 'History (Alt+H)'}>
            <History size={16} /><span className="hidden md:inline">History</span>
            {backupDue && <span className="absolute top-1 right-1 size-2 rounded-full bg-amber-500" aria-label="Backup due" />}
          </button>
          <button className="btn-ghost relative" onClick={() => setModal('followups')} title="Follow-ups (Alt+U) — who is due to come back">
            <BellRing size={16} /><span className="hidden md:inline">Follow-ups</span>
            {dueNow > 0 && <span className="absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{dueNow}</span>}
          </button>
          <button className="btn-ghost" onClick={() => setModal('templates')} title="Templates (Alt+T) — reuse a saved set of medicines"><BookmarkPlus size={16} /><span className="hidden md:inline">Templates</span></button>
          <button className="btn-ghost" onClick={() => setModal('accounts')} title="Accounts — patients and fees"><Wallet size={16} /><span className="hidden md:inline">হিসাব</span></button>
          <button className="btn-ghost" onClick={() => setModal('settings')} title="Pad settings"><Settings size={16} /><span className="hidden md:inline">Pad</span></button>
          <button className="btn-outline" onClick={() => void save()} title="Save (Ctrl+S)"><Save size={16} /><span className="hidden sm:inline">Save</span></button>
          <button className="btn-outline" onClick={() => setModal('share')} title="Send as PDF / WhatsApp"><Share2 size={16} /><span className="hidden lg:inline">Send</span></button>
          {locked ? (
            <button className="btn-primary" onClick={() => setModal('account')} title="Subscription inactive">Activate to print</button>
          ) : demoOut ? (
            <button className="btn-primary" onClick={exitDemo} title="Register to save your own pad and print">Register to print</button>
          ) : (
            <button className="btn-primary" onClick={print} title="Print / Save PDF (Ctrl+P)"><Printer size={16} /> Print<span className="hidden lg:inline"> / PDF</span>{demo && <span className="text-xs opacity-80"> (demo {demoPrintsLeft})</span>}</button>
          )}
        </nav>
      </header>

      <div className="print-flat flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        <main className="no-print space-y-3 p-3 lg:min-h-0 lg:overflow-y-auto lg:w-[48%] lg:p-4 xl:w-[46%]">
          {demo && (
            <div role="status" className="flex items-center gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs text-sky-900">
              <Eye size={14} className="shrink-0" />
              <span className="flex-1">Demo mode — try everything with the sample doctor. You can print {demoPrintsLeft} more time{demoPrintsLeft === 1 ? '' : 's'}. <span className="font-bn">ডেমো মোড — আর {demoPrintsLeft}বার প্রিন্ট করা যাবে।</span></span>
              <button className="btn-outline py-1 text-xs" onClick={exitDemo}>Register</button>
            </div>
          )}
          {locked && (
            <div role="status" className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle size={14} className="shrink-0" />
              <span className="flex-1">Subscription inactive — printing is off. Your records are safe. <span className="font-bn">সাবস্ক্রিপশন সক্রিয় নয় — প্রিন্ট বন্ধ।</span></span>
              <button className="btn-outline py-1 text-xs" onClick={() => setModal('account')}>Activate</button>
            </div>
          )}
          {storageError && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {storageError}
            </div>
          )}
          <PatientPanel />
          <DiagnosisSearch />
          <CdsAlerts />
          <MedicineChecklist />
          <RxList onAdd={() => setModal('add')} />
          <InvestigationsAdvice onMoreTests={() => setModal('tests')} onMoreAdvice={() => setModal('advice')} />
          <footer className="space-y-1 px-1 pb-2 text-[11px] text-slate-400">
            <p>
              <span className="kbd">Ctrl K</span> search · <span className="kbd">Enter</span> pick / tick · <span className="kbd">Tab</span> next field ·{' '}
              <span className="kbd">Alt M</span> add medicine · <span className="kbd">Alt I</span>/<span className="kbd">Alt A</span>/<span className="kbd">Alt F</span> tests / advice / follow-up ·{' '}
              <span className="kbd">Ctrl S</span> save · <span className="kbd">Ctrl P</span> print · <span className="kbd">Alt N</span> new
            </p>
            <p>
              <a className="underline hover:text-slate-600" href={`${import.meta.env.BASE_URL}THIRD_PARTY_NOTICES.txt`} target="_blank" rel="noreferrer">
                Licences
              </a>{' '}·{' '}
              <button className="underline hover:text-slate-600" onClick={() => setModal('legal')}>Terms, privacy &amp; disclaimer</button>
            </p>
          </footer>
        </main>
        {(demoOut || locked) && <p className="hidden p-10 text-center text-lg print:block">{demoOut ? 'Smart Rx BD demo — printing is available after registration.' : 'Printing is off until the subscription is active.'}</p>}
        <aside className={`print-flat ${demoOut || locked ? 'demo-hide ' : ''} flex-1 border-l lg:min-h-0 lg:overflow-y-auto border-slate-200 bg-slate-200/60 p-3 lg:p-5`} aria-label="Prescription preview">
          <div className="print-flat mx-auto" style={{ maxWidth: `${sizeFor(padDoctor.padSize).w}mm` }}>
            <PrescriptionPad onEditPad={() => setModal('settings')} />
          </div>
        </aside>
      </div>

      <datalist id="freq-presets">{FREQUENCY_PRESETS.map((v) => <option key={v} value={v} />)}</datalist>
      <datalist id="duration-presets">{DURATION_PRESETS.map((v) => <option key={v} value={v} />)}</datalist>
      <datalist id="instruction-presets">{INSTRUCTION_PRESETS.map((v) => <option key={v} value={v} />)}</datalist>

      <InvestigationsModal open={modal === 'tests'} onClose={() => setModal(null)} />
      <AdviceModal open={modal === 'advice'} onClose={() => setModal(null)} />
      <AddMedicineModal open={modal === 'add'} onClose={() => setModal(null)} />
      <DoctorSettingsModal open={modal === 'settings'} onClose={() => setModal(null)} />
      <HistoryModal open={modal === 'history'} onClose={() => setModal(null)} />
      <LegalModal open={modal === 'legal'} onClose={() => setModal(null)} />
      <ShareModal open={modal === 'share'} onClose={() => setModal(null)} allow={allowShare} />
      <FollowUpsModal open={modal === 'followups'} onClose={() => setModal(null)} rows={followUps} />
      <TemplatesModal open={modal === 'templates'} onClose={() => setModal(null)} />
      <AccountModal open={modal === 'account'} onClose={() => setModal(null)} />
      <AccountsModal open={modal === 'accounts'} onClose={() => setModal(null)} />
      <WelcomeGate onOpenLegal={() => setModal('legal')} />

      {toast && (
        <div role="status" className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm text-white shadow-lg">{toast}</div>
      )}
    </div>
  );
}
