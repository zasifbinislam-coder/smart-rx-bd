import { followUpDate } from '../lib/followUps';
import { useState } from 'react';
import { CalendarClock, ClipboardList, FlaskConical, Plus } from 'lucide-react';
import { useRx } from '../store/useRx';
import { commonAdvice, commonInvestigations } from '../db';
import { wantedTests } from '../lib/autoTests';
import { fmtDate, toBnDigits, todayISO } from '../lib/format';

const FOLLOW_UPS = ['৩ দিন পর', '৭ দিন পর', '১৪ দিন পর', '১ মাস পর', '৩ মাস পর', 'রিপোর্টসহ দেখা করবেন'];

function AddInput({ id, placeholder, onAdd }: { id: string; placeholder: string; onAdd: (v: string) => void }) {
  const [v, setV] = useState('');
  const submit = () => { if (v.trim()) { onAdd(v.trim()); setV(''); } };
  return (
    <div className="flex gap-1">
      <input id={id} className="field py-1 font-bn text-xs" placeholder={placeholder} value={v}
        onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }} />
      <button className="btn-outline px-2 py-1" onClick={submit} aria-label="Add"><Plus size={14} /></button>
    </div>
  );
}

export default function InvestigationsAdvice({ onMoreTests }: { onMoreTests?: () => void }) {
  const { diagnoses, conditionById, patient, autoIx, investigations, advice, followUp, followUpOn, toggleInvestigation, toggleAdvice, setFollowUp, doctor } = useRx();
  const onDate = (iso: string) => {
    if (!iso) return;
    const d = fmtDate(iso);
    setFollowUp(doctor.rxLang === 'bn' ? `${toBnDigits(d)} তারিখে` : `on ${d}`, iso);
  };
  const why = new Map(wantedTests(diagnoses, patient).map((w) => [w.test, w.reason]));
  const conditionAdvice = diagnoses.flatMap((d) => (d.id ? conditionById.get(d.id)?.advice ?? [] : []));
  const ixOptions = unique([...investigations, ...commonInvestigations]);
  const adviceOptions = unique([...advice, ...conditionAdvice, ...commonAdvice]);

  return (
    <section className="card grid gap-4 p-4 md:grid-cols-2">
      <div>
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <FlaskConical size={16} className="text-teal-700" /> Investigations <span className="kbd ml-auto">Alt+I</span>
        </h2>
        <AddInput id="ix-add" placeholder="Add test… (Enter)" onAdd={(v) => !investigations.includes(v) && toggleInvestigation(v)} />
        {onMoreTests && (
          <button className="mt-1 block text-left text-xs font-medium text-teal-700 hover:underline" onClick={onMoreTests}>All tests by department →</button>
        )}
        <div className="mt-2 grid max-h-56 grid-cols-1 gap-x-3 overflow-y-auto pr-1 sm:grid-cols-2">
          {ixOptions.map((ix) => (
            <label key={ix} className="flex items-center gap-2 py-0.5 text-xs text-slate-700">
              <input type="checkbox" className="size-3.5 accent-teal-700" checked={investigations.includes(ix)} onChange={() => toggleInvestigation(ix)} />
              {ix}
              {autoIx.includes(ix) && investigations.includes(ix) && why.has(ix) && (
                <span className="rounded bg-teal-50 px-1 text-[10px] text-teal-700" title="Ticked automatically from the red flags">auto · {why.get(ix)}</span>
              )}
            </label>
          ))}
        </div>
      </div>
      <div>
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <ClipboardList size={16} className="text-teal-700" /> Advice <span className="kbd ml-auto">Alt+A</span>
        </h2>
        <AddInput id="advice-add" placeholder="নিজস্ব উপদেশ লিখুন… (Enter)" onAdd={(v) => !advice.includes(v) && toggleAdvice(v)} />
        <div className="mt-2 max-h-56 overflow-y-auto pr-1">
          {adviceOptions.map((a) => (
            <label key={a} className="flex items-start gap-2 py-0.5 font-bn text-xs text-slate-700">
              <input type="checkbox" className="mt-0.5 size-3.5 shrink-0 accent-teal-700" checked={advice.includes(a)} onChange={() => toggleAdvice(a)} />
              {a}
            </label>
          ))}
        </div>
      </div>
      <div className="md:col-span-2">
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <CalendarClock size={16} className="text-teal-700" /> Follow-up
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {FOLLOW_UPS.map((f) => (
            <button key={f} onClick={() => setFollowUp(followUp === f ? '' : f, followUp === f ? '' : followUpDate(f, patient.date) ?? '')} aria-pressed={followUp === f}
              className={`rounded-full px-2.5 py-0.5 font-bn text-xs ring-1 ${followUp === f ? 'bg-teal-700 text-white ring-teal-700' : 'bg-white text-slate-600 ring-slate-300 hover:bg-teal-50'}`}>
              {f}
            </button>
          ))}
          <input id="followup" className="field w-48 py-1 font-bn text-xs" placeholder="অথবা লিখুন" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
          {followUpOn && <span className="text-xs text-slate-500">{fmtDate(followUpOn)}</span>}
          <input type="date" className="field w-auto py-1 text-xs" aria-label="Follow-up date" title="Pick a follow-up date" value=""
            min={todayISO()} onChange={(e) => onDate(e.target.value)} />
        </div>
      </div>
    </section>
  );
}

const unique = (a: string[]) => [...new Set(a)];
