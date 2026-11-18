import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { History, User } from 'lucide-react';
import { useRx } from '../store/useRx';
import { db, findPatient } from '../db';
import PatientHistoryModal from './PatientHistoryModal';
import { allergiesOf, mergeAllergies } from '../lib/patientHistory';
import type { Patient } from '../types';
import { VISIT_TYPES, feeFor } from '../lib/format';

/** Patient ID of this prescription, and a box to bring back a returning patient by the ID they quote */
function PatientId() {
  const pid = useRx((s) => s.patient.pid);
  const hasRx = useRx((s) => s.items.length > 0);
  const load = useRx((s) => s.loadPrescription);
  const [typed, setTyped] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const allergies = useRx((s) => s.patient.allergies);
  const setPatient = useRx((s) => s.setPatient);
  // earlier visits under this patient ID, to browse and to bring the allergies on file back
  const past = useLiveQuery(() => (pid ? db.prescriptions.where('patient.pid').equals(pid).toArray().catch(() => []) : []), [pid]) ?? [];
  const onFile = allergiesOf(past);
  const missing = onFile.length > 0 && mergeAllergies(allergies, onFile) !== allergies.trim();

  const find = async () => {
    const id = typed.trim();
    if (!id) return;
    const found = await findPatient(id).catch(() => null);
    if (!found) return setMsg({ ok: false, text: `No saved patient with ID ${id}.` });
    if (hasRx && !confirm('Replace the prescription you are writing with this patient\'s previous one?')) return;
    load(found.last, true);
    setTyped('');
    const when = new Date(found.last.createdAt).toLocaleDateString('en-GB', { dateStyle: 'medium' });
    setMsg({ ok: true, text: `${found.last.patientName} · ${found.visits} visit${found.visits > 1 ? 's' : ''}, last on ${when}. Previous medicines, tests and advice are filled in — change what is needed.` });
  };

  return (
    <div className="mb-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <p className="text-xs text-slate-500">Patient ID <span id="p-pid" className="ml-1 rounded bg-white px-2 py-0.5 font-mono text-sm font-semibold text-slate-800 ring-1 ring-slate-300">{pid || '…'}</span></p>
        <form className="ml-auto flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); void find(); }}>
          <label className="text-xs text-slate-500" htmlFor="p-pid-find">Returning patient?</label>
          <input id="p-pid-find" className="field w-24 py-1 font-mono text-sm" placeholder="ID" inputMode="numeric" autoComplete="off" value={typed}
            onChange={(e) => { setTyped(e.target.value); setMsg(null); }} />
          <button type="submit" className="btn-outline py-1 text-xs" disabled={!typed.trim()}><History size={13} /> Load</button>
        </form>
      </div>
      {(past.length > 0 || missing) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
          {past.length > 0 && <button type="button" className="btn-outline py-1 text-xs" onClick={() => setShowHistory(true)}><History size={13} /> {past.length} earlier visit{past.length > 1 ? 's' : ''} · trends</button>}
          {missing && <button type="button" className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-amber-900 hover:bg-amber-100" onClick={() => setPatient({ allergies: mergeAllergies(allergies, onFile) })}>Allergy on file: <b>{onFile.join(', ')}</b> — add</button>}
        </div>
      )}
      <PatientHistoryModal open={showHistory} onClose={() => setShowHistory(false)} rows={past} />
      {msg && <p role="status" className={`mt-1.5 text-xs ${msg.ok ? 'text-emerald-700' : 'text-rose-700'}`}>{msg.text}</p>}
    </div>
  );
}

export default function PatientPanel() {
  const patient = useRx((s) => s.patient);
  const setPatient = useRx((s) => s.setPatient);
  const doctor = useRx((s) => s.doctor);
  const chamberId = useRx((s) => s.chamberId);
  const setChamber = useRx((s) => s.setChamber);
  const input = (key: keyof Patient, label: string, wrap: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={wrap}>
      <label className="label" htmlFor={`p-${key}`}>{label}</label>
      <input id={`p-${key}`} className="field" value={patient[key] as string}
        onChange={(e) => setPatient({ [key]: e.target.value })} {...props} />
    </div>
  );

  return (
    <section className="card p-4" aria-labelledby="patient-h">
      <h2 id="patient-h" className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <User size={16} className="text-teal-700" /> Patient <span className="kbd ml-auto">Alt+P</span>
      </h2>
      <PatientId />
      <div className="grid grid-cols-6 gap-2">
        {input('name', 'Name', 'col-span-6 sm:col-span-2', { placeholder: 'Patient name', autoComplete: 'off' })}
        <div className="col-span-3 sm:col-span-1">
          <label className="label" htmlFor="p-age">Age</label>
          <div className="flex">
            <input id="p-age" className="field min-w-0 rounded-r-none" value={patient.age} inputMode="decimal" placeholder="0"
              onChange={(e) => setPatient({ age: e.target.value })} />
            <select aria-label="Age unit" className="field w-auto rounded-l-none border-l-0 px-1" value={patient.ageUnit}
              onChange={(e) => setPatient({ ageUnit: e.target.value as Patient['ageUnit'] })} title="Years / months / days">
              <option value="Y">Y</option>
              <option value="M">M</option>
              <option value="D">D</option>
            </select>
          </div>
        </div>
        <div className="col-span-3 sm:col-span-1">
          <label className="label" htmlFor="p-gender">Sex</label>
          <select id="p-gender" className="field" value={patient.gender} onChange={(e) => setPatient({ gender: e.target.value as Patient['gender'], pregnant: false })}>
            <option value="">—</option>
            <option>Male</option>
            <option>Female</option>
            <option>Other</option>
          </select>
        </div>
        {input('date', 'Date', 'col-span-6 sm:col-span-2', { type: 'date' })}
        {input('bp', 'BP', 'col-span-2', { placeholder: '120/80' })}
        {input('pulse', 'Pulse', 'col-span-2 sm:col-span-1', { placeholder: '/min' })}
        {input('temp', 'Temp', 'col-span-2 sm:col-span-1', { placeholder: '°F' })}
        {input('weight', 'Weight', 'col-span-3 sm:col-span-1', { placeholder: 'kg' })}
        {input('spo2', 'SpO₂', 'col-span-3 sm:col-span-1', { placeholder: '%' })}
        {input('allergies', 'Drug allergy', 'col-span-6 sm:col-span-4', { placeholder: 'e.g. Penicillin, NSAID' })}
        {input('phone', 'Phone', 'col-span-6 sm:col-span-2', { placeholder: '01XXXXXXXXX', inputMode: 'tel' })}
        <div className="col-span-6 sm:col-span-2">
          <label className="label" htmlFor="p-complaints">Chief complaints</label>
          <textarea id="p-complaints" rows={2} className="field resize-y font-bn" placeholder="One per line — e.g. Fever × 3 days"
            value={patient.complaints} onChange={(e) => setPatient({ complaints: e.target.value })} />
        </div>
        <div className="col-span-6 sm:col-span-2">
          <label className="label" htmlFor="p-history">History</label>
          <textarea id="p-history" rows={2} className="field resize-y font-bn" placeholder="DM 5 yrs, HTN, on Amlodipine…"
            value={patient.history} onChange={(e) => setPatient({ history: e.target.value })} />
        </div>
        <div className="col-span-6 sm:col-span-2">
          <label className="label" htmlFor="p-examination">On examination</label>
          <textarea id="p-examination" rows={2} className="field resize-y font-bn" placeholder="Anaemia –, Jaundice –, Chest: clear"
            value={patient.examination} onChange={(e) => setPatient({ examination: e.target.value })} />
        </div>
        {(doctor.extraChambers ?? []).length > 0 && (
          <div className="col-span-6">
            <label className="label" htmlFor="p-chamber">Chamber · চেম্বার</label>
            <select id="p-chamber" className="field" value={chamberId} onChange={(e) => setChamber(e.target.value)}>
              <option value="">{doctor.chamber || 'Main chamber'}</option>
              {doctor.extraChambers.map((c) => <option key={c.id} value={c.id}>{c.name || 'Unnamed chamber'}</option>)}
            </select>
          </div>
        )}
        <div className="col-span-6 sm:col-span-4">
          <span className="label" id="p-visitType">Visit</span>
          <div role="radiogroup" aria-labelledby="p-visitType" className="grid grid-cols-3 gap-1">
            {VISIT_TYPES.map((v) => (
              <button key={v.id} type="button" role="radio" aria-checked={patient.visitType === v.id}
                onClick={() => setPatient({
                  visitType: v.id,
                  // switch the fee too, unless the doctor typed a different amount
                  ...(patient.fee === feeFor(doctor.fees, patient.visitType) ? { fee: feeFor(doctor.fees, v.id) } : {}),
                })}
                className={`rounded-md border px-2 py-1.5 text-left text-xs leading-tight ${patient.visitType === v.id ? 'border-teal-700 bg-teal-50 font-semibold text-teal-900' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
                {v.en}
                <span className="block font-normal text-slate-500">{doctor.fees?.[v.id] ? `৳ ${doctor.fees[v.id]}` : v.bn}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="col-span-3 sm:col-span-2">
          <label className="label" htmlFor="p-fee">Fee ৳ <span className="font-normal normal-case text-slate-400">(not printed)</span></label>
          <input id="p-fee" className="field" inputMode="numeric" placeholder="0" value={patient.fee}
            onChange={(e) => setPatient({ fee: e.target.value.replace(/\D/g, '') })} />
        </div>
        {patient.gender === 'Female' && (
          <label className="col-span-6 flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="size-4 accent-teal-700" checked={patient.pregnant}
              onChange={(e) => setPatient({ pregnant: e.target.checked })} />
            Pregnant / possibly pregnant
          </label>
        )}
      </div>
    </section>
  );
}
