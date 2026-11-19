import { followUpDate } from '../lib/followUps';
import { useMemo, useState } from 'react';
import { CalendarClock, Check, ClipboardList, FlaskConical, Plus } from 'lucide-react';
import { useRx } from '../store/useRx';
import { commonAdvice, commonInvestigations } from '../db';
import { redFlagTests, wantedTests } from '../lib/autoTests';
import { ALL_TESTS, searchTests } from '../lib/testCatalog';
import { ALL_ADVICE, topicAdviceFor } from '../lib/adviceCatalog';
import { buildAdviceSearch } from '../lib/adviceSearch';
import { fmtDate, toBnDigits, todayISO } from '../lib/format';

const FOLLOW_UPS = ['৩ দিন পর', '৭ দিন পর', '১৪ দিন পর', '১ মাস পর', '৩ মাস পর', 'রিপোর্টসহ দেখা করবেন'];

/** Search box for tests: type to filter the whole test list, pick with the mouse or ↑ ↓ Enter; anything else typed can be added as it is */
function ItemPicker({ id, chosen, onPick, pool, placeholder, bn, find, onQuery }: { id: string; chosen: string[]; onPick: (t: string) => void; pool: string[]; placeholder: string; bn?: boolean; find?: (q: string) => string[]; onQuery?: (q: string) => void }) {
  const [v, setV] = useState('');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const typed = v.trim();
  const hits = find ? find(typed) : searchTests(typed, pool);
  const custom = typed && !pool.some((t) => t.toLowerCase() === typed.toLowerCase()) ? typed : '';
  const rows = [...hits, ...(custom ? [custom] : [])];
  const pick = (t: string) => { if (!chosen.includes(t)) onPick(t); setV(''); onQuery?.(''); setOpen(false); setHi(0); };
  const shown = open && typed !== '' && rows.length > 0;
  return (
    <div className="relative">
      <div className="flex gap-1">
        <input id={id} role="combobox" aria-expanded={shown} aria-controls={`${id}-list`} aria-autocomplete="list" autoComplete="off" className={`field py-1 text-xs ${bn ? 'font-bn' : ''}`}
          placeholder={placeholder} value={v}
          onChange={(e) => { setV(e.target.value); onQuery?.(e.target.value); setOpen(true); setHi(0); }}
          onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(rows.length - 1, h + 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
            else if (e.key === 'Escape') { if (open) { e.stopPropagation(); setOpen(false); } }
            else if (e.key === 'Enter') { e.preventDefault(); if (rows[hi]) pick(rows[hi]); else if (typed) pick(typed); }
          }} />
        <button className="btn-outline px-2 py-1" onMouseDown={(e) => e.preventDefault()} onClick={() => typed && pick(rows[hi] ?? typed)} aria-label="Add"><Plus size={14} /></button>
      </div>
      {shown && (
        <ul id={`${id}-list`} role="listbox" className={`${bn ? 'font-bn ' : ''}absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-slate-200 bg-white py-1 text-xs shadow-lg`}>
          {rows.map((t, i) => (
            <li key={t} role="option" aria-selected={i === hi} onMouseDown={(e) => { e.preventDefault(); pick(t); }} onMouseEnter={() => setHi(i)}
              className={`flex cursor-pointer items-center gap-2 px-2.5 py-1.5 ${i === hi ? 'bg-teal-50 text-teal-900' : 'text-slate-700'}`}>
              <span className="min-w-0 flex-1 truncate">{t === custom && !hits.includes(t) ? <>Add “{t}”</> : t}</span>
              {chosen.includes(t) && <Check size={13} className="shrink-0 text-teal-700" aria-label="already added" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function InvestigationsAdvice({ onMoreTests, onMoreAdvice }: { onMoreTests?: () => void; onMoreAdvice?: () => void }) {
  const { diagnoses, conditionById, patient, autoIx, investigations, advice, followUp, followUpOn, toggleInvestigation, toggleAdvice, setFollowUp, doctor } = useRx();
  const onDate = (iso: string) => {
    if (!iso) return;
    const d = fmtDate(iso);
    setFollowUp(doctor.rxLang === 'bn' ? `${toBnDigits(d)} তারিখে` : `on ${d}`, iso);
  };
  const why = new Map(wantedTests(diagnoses, patient).map((w) => [w.test, w.reason]));
  const conditionAdvice = diagnoses.flatMap((d) => (d.id ? conditionById.get(d.id)?.advice ?? [] : []));
  // tests the red flags of the chosen conditions call for come first, whether or not this patient meets them yet
  const flagged = redFlagTests(diagnoses);
  const ixOptions = unique([...flagged, ...investigations, ...commonInvestigations]);
  // typing a disease or word in the advice box (English, Banglish or Bangla) brings the matching advice to the top of the list below
  const adviceSearch = useMemo(() => buildAdviceSearch([...conditionById.values()]), [conditionById]);
  const [adviceQ, setAdviceQ] = useState('');
  const related = adviceQ.trim() ? adviceSearch(adviceQ, doctor.myAdvice ?? []) : [];
  const topicAdvice = diagnoses.flatMap((d) => (d.id ? topicAdviceFor(d.id) : []));
  const mine = doctor.myAdvice ?? [];
  const adviceOptions = unique([...related, ...advice, ...mine, ...conditionAdvice, ...topicAdvice, ...commonAdvice]);

  return (
    <section className="card grid gap-4 p-4 md:grid-cols-2">
      <div>
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <FlaskConical size={16} className="text-teal-700" /> Investigations <span className="kbd ml-auto">Alt+I</span>
        </h2>
        <ItemPicker id="ix-add" chosen={investigations} onPick={toggleInvestigation} pool={unique([...commonInvestigations, ...ALL_TESTS])} placeholder="Search or add a test… (e.g. cbc, creat, dengue)" />
        {onMoreTests && (
          <button className="mt-1 block text-left text-xs font-medium text-teal-700 hover:underline" onClick={onMoreTests}>All tests by department →</button>
        )}
        <div className="mt-2 grid max-h-56 grid-cols-1 gap-x-3 overflow-y-auto pr-1 sm:grid-cols-2">
          {ixOptions.map((ix) => (
            <label key={ix} className="flex items-center gap-2 py-0.5 text-xs text-slate-700">
              <input type="checkbox" className="size-3.5 accent-teal-700" checked={investigations.includes(ix)} onChange={() => toggleInvestigation(ix)} />
              {ix}
              {flagged.includes(ix) && !(autoIx.includes(ix) && investigations.includes(ix) && why.has(ix)) && (
                <span className="rounded bg-rose-50 px-1 text-[10px] text-rose-700" title="The warning signs of this diagnosis call for this test">warning sign</span>
              )}
              {autoIx.includes(ix) && investigations.includes(ix) && why.has(ix) && (
                <span className="rounded bg-teal-50 px-1 text-[10px] text-teal-700" title="Ticked automatically from the warning signs">auto · {why.get(ix)}</span>
              )}
            </label>
          ))}
        </div>
      </div>
      <div>
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <ClipboardList size={16} className="text-teal-700" /> Advice <span className="kbd ml-auto">Alt+A</span>
        </h2>
        <ItemPicker id="advice-add" bn chosen={advice} onPick={toggleAdvice} pool={unique([...mine, ...conditionAdvice, ...commonAdvice, ...ALL_ADVICE])} find={(q) => adviceSearch(q, mine)} onQuery={setAdviceQ}
          placeholder="রোগ বা শব্দ লিখুন — dengue, sugar, gas, bp, জ্বর… (Enter = যোগ)" />
        {onMoreAdvice && (
          <button className="mt-1 block text-left text-xs font-medium text-teal-700 hover:underline" onClick={onMoreAdvice}>সব উপদেশ বিষয় অনুযায়ী →</button>
        )}
        {related.length > 0 && <p className="mt-1 text-[11px] text-teal-700">“{adviceQ.trim()}” সম্পর্কিত {related.length}টি উপদেশ নিচে সবার উপরে</p>}
        <div className="mt-2 max-h-56 overflow-y-auto pr-1">
          {adviceOptions.map((a) => (
            <label key={a} className={`flex items-start gap-2 py-0.5 font-bn text-xs text-slate-700 ${related.includes(a) ? 'rounded bg-teal-50' : ''}`}>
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
