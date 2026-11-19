import { FlaskConical, Siren, X } from 'lucide-react';
import { useRx } from '../store/useRx';
import type { Condition, ConditionMedicine, Priority } from '../types';
import { orderByUse, useMedicineUsage } from '../lib/usage';
import DoseEditor from './DoseEditor';
import IndicationCard, { MedexAlternatives } from './IndicationCard';

const GROUPS: { key: Priority; label: string; tone: string }[] = [
  { key: 'primary', label: 'Primary', tone: 'bg-teal-700 text-white' },
  { key: 'secondary', label: 'Secondary / Alternative', tone: 'bg-sky-100 text-sky-800' },
  { key: 'supportive', label: 'Supportive', tone: 'bg-amber-100 text-amber-800' },
];

export default function MedicineChecklist() {
  const diagnoses = useRx((s) => s.diagnoses);
  const conditionById = useRx((s) => s.conditionById);
  const medex = useRx((s) => s.medex);
  // one card per condition / indication, even when several diagnoses (e.g. "GERD" and its ICD-11 entry) open the same one
  const shown = new Set<string>();
  const cards = diagnoses.flatMap((d) => {
    const c = d.id ? conditionById.get(d.id) : undefined;
    if (c) return shown.has(`c-${c.id}`) ? [] : (shown.add(`c-${c.id}`), [<ConditionCard key={c.id} condition={c} />]);
    const ind = d.indicationId ? medex?.indicationById.get(d.indicationId) : undefined;
    if (!ind) return [];
    return shown.has(`t-${ind.id}`) ? [] : (shown.add(`t-${ind.id}`), [<IndicationCard key={ind.id} indication={ind} />]);
  });
  return cards.length ? <div className="space-y-3">{cards}</div> : null;
}

function ConditionCard({ condition }: { condition: Condition }) {
  const { mapByCondition, investigations, toggleInvestigation, removeDiagnosis, diagnoses } = useRx();
  const rows = mapByCondition.get(condition.id) ?? [];
  const sortByUse = useRx((s) => s.doctor.sortByUse);
  const usage = useMedicineUsage();

  return (
    <section className="card overflow-hidden" aria-label={`${condition.name} medicines`}>
      <header className="flex items-center gap-2 border-b border-slate-100 bg-gradient-to-r from-teal-50 to-white px-4 py-2">
        <h3 className="text-sm font-semibold text-teal-900">{condition.name}</h3>
        <span className="text-[11px] text-slate-500">{condition.category}</span>
        <button className="ml-auto rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={() => diagnoses.filter((d) => d.id === condition.id).forEach((d) => removeDiagnosis(d.name))} aria-label={`Remove ${condition.name}`}>
          <X size={14} />
        </button>
      </header>
      {condition.red_flags.length > 0 && (
        <div role="note" aria-label={`${condition.name} warning signs`} className="flex gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-900">
          <Siren size={14} className="mt-0.5 shrink-0 text-rose-600" />
          <div>
            <span className="font-semibold">Warning signs &amp; cautions · সতর্কতা:</span>
            <ul className="mt-0.5 space-y-0.5">{condition.red_flags.map((f) => <li key={f}>• {f}</li>)}</ul>
          </div>
        </div>
      )}
      <div className="divide-y divide-slate-100">
        {GROUPS.map((g) => {
          const inGroup = rows.filter((r) => r.priority === g.key);
          const list = sortByUse ? orderByUse(inGroup, usage) : inGroup;
          if (!list.length) return null;
          return (
            <div key={g.key} className="px-4 py-2">
              <span className={`mb-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${g.tone}`}>{g.label}</span>
              <ul className="space-y-1">
                {list.map((r) => <Row key={r.medicine_id} conditionId={condition.id} row={r} used={sortByUse ? usage.get(r.medicine_id) ?? 0 : 0} />)}
              </ul>
            </div>
          );
        })}
      </div>
      {condition.investigations.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 bg-slate-50/60 px-4 py-2">
          <FlaskConical size={13} className="text-slate-400" />
          {condition.investigations.map((ix) => {
            const on = investigations.includes(ix);
            return (
              <button key={ix} onClick={() => toggleInvestigation(ix)} aria-pressed={on}
                className={`rounded-full px-2 py-0.5 text-[11px] ring-1 ${on ? 'bg-teal-700 text-white ring-teal-700' : 'bg-white text-slate-600 ring-slate-300 hover:bg-teal-50'}`}>
                {ix}
              </button>
            );
          })}
        </div>
      )}
      <MedexAlternatives conditionId={condition.id} />
    </section>
  );
}

function Row({ conditionId, row, used }: { conditionId: string; row: ConditionMedicine; used: number }) {
  const m = useRx((s) => s.medicineById.get(row.medicine_id));
  const items = useRx((s) => s.items);
  const toggleMedicine = useRx((s) => s.toggleMedicine);
  if (!m) return null;
  const item = items.find((i) => i.medicineId === m.id);
  const freq = row.frequency ?? m.default_frequency;
  const dur = row.duration ?? m.default_duration;
  const toggle = () => toggleMedicine(m, { frequency: row.frequency, duration: row.duration, instruction: row.instruction });
  const id = `chk-${conditionId}-${m.id}`;
  return (
    <li className={`rounded-md px-2 py-1.5 transition ${item ? 'bg-teal-50/70 ring-1 ring-teal-200' : 'hover:bg-slate-50'}`}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5">
        <input
          id={id}
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-teal-700"
          checked={!!item}
          onChange={toggle}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); toggle(); } }}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-sm font-semibold text-slate-800">{m.brand_name}</span>
            <span className="text-xs text-slate-500">{m.dosage_form} · {m.strength}</span>
            <span className="text-[11px] text-slate-400">{m.company}</span>
            {used > 0 && <span className="rounded bg-slate-100 px-1 text-[10px] text-slate-500" title="Prescribed by you before — listed first within its group">you: {used}×</span>}
          </span>
          <span className="block truncate text-xs text-slate-500">
            {m.generic_name} <span className="text-slate-400">· {m.drug_class}</span>
          </span>
          {!item && (
            <span className="block font-bn text-[11px] text-slate-400">
              <span className="font-mono">{freq}</span> · {dur} · {row.instruction ?? m.instruction}
            </span>
          )}
          {row.note && <span className="block text-[11px] font-medium text-amber-700">{row.note}</span>}
        </span>
      </label>
      {item && <div className="mt-1.5 pl-6.5"><DoseEditor item={item} /></div>}
    </li>
  );
}
