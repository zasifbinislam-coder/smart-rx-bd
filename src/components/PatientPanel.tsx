import { User } from 'lucide-react';
import { useRx } from '../store/useRx';
import type { Patient } from '../types';

export default function PatientPanel() {
  const patient = useRx((s) => s.patient);
  const setPatient = useRx((s) => s.setPatient);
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
      <div className="grid grid-cols-6 gap-2">
        {input('name', 'Name', 'col-span-6 sm:col-span-3', { placeholder: 'Patient name', autoComplete: 'off' })}
        <div className="col-span-2 sm:col-span-1">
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
        <div className="col-span-2 sm:col-span-1">
          <label className="label" htmlFor="p-gender">Sex</label>
          <select id="p-gender" className="field" value={patient.gender} onChange={(e) => setPatient({ gender: e.target.value as Patient['gender'], pregnant: false })}>
            <option value="">—</option>
            <option>Male</option>
            <option>Female</option>
            <option>Other</option>
          </select>
        </div>
        {input('date', 'Date', 'col-span-2 sm:col-span-1', { type: 'date' })}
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
