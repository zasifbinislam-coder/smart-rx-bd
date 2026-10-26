import { useMemo, useState } from 'react';
import { useRx } from '../store/useRx';
import { GROUP_LABEL } from '../lib/medex';
import { shortGeneric, shortStrength } from '../lib/format';
import type { FormGroup, MedexGeneric } from '../types';
import DoseEditor from './DoseEditor';

/** One generic from the drug database: tick to prescribe, pick which top brand (and form) goes on the pad. */
export default function MedexGenericRow({ generic, preferred, idPrefix }: { generic: MedexGeneric; preferred?: FormGroup[]; idPrefix: string }) {
  const medex = useRx((s) => s.medex)!;
  const items = useRx((s) => s.items);
  const { addMedicine, removeItem, swapItemMedicine } = useRx();
  const groups = useMemo(() => medex.groupsFor(generic, preferred), [medex, generic, preferred]);
  const allIds = useMemo(() => new Set(groups.flatMap((g) => generic.top[g]!).map((id) => medex.medicine(id)?.id)), [groups, generic, medex]);
  const inRx = items.find((i) => i.medicineId && allIds.has(i.medicineId));
  const [group, setGroup] = useState<FormGroup | undefined>(groups[0]);
  const [picked, setPicked] = useState(0);
  if (!group) return null;

  const brands = (generic.top[group] ?? []).map((id) => ({ id, b: medex.brandById.get(id)!, m: medex.medicine(id)! })).filter((x) => x.b && x.m);
  const selected = brands[Math.min(picked, brands.length - 1)];
  const toggle = () => (inRx ? removeItem(inRx.uid) : selected && addMedicine(selected.m));
  const pick = (idx: number) => {
    setPicked(idx);
    if (inRx && brands[idx].m.id !== inRx.medicineId) swapItemMedicine(inRx.uid, brands[idx].m);
  };
  const id = `${idPrefix}-${generic.id}`;

  return (
    <li className={`rounded-md px-2 py-1.5 transition ${inRx ? 'bg-teal-50/70 ring-1 ring-teal-200' : 'hover:bg-slate-50'}`}>
      <div className="flex items-start gap-2.5">
        <input id={id} type="checkbox" className="mt-0.5 size-4 shrink-0 accent-teal-700" checked={!!inRx} onChange={toggle}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); toggle(); } }}
          aria-label={`${generic.name} — prescribe ${selected?.b.name ?? ''}`} />
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="flex cursor-pointer flex-wrap items-baseline gap-x-1.5">
            <span className="text-sm font-semibold text-slate-800" title={generic.name}>{shortGeneric(generic.name)}</span>
            <span className="text-[11px] text-slate-400">{generic.cls}{generic.brandCount > 1 && ` · ${generic.brandCount} brands`}</span>
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {groups.length > 1 && groups.map((g) => (
              <button key={g} onClick={() => { setGroup(g); setPicked(0); }} aria-pressed={g === group}
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${g === group ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                {GROUP_LABEL[g]}
              </button>
            ))}
            {groups.length > 1 && <span className="mx-0.5 h-3 w-px bg-slate-200" />}
            {brands.map(({ b, m }, idx) => {
              const on = inRx ? inRx.medicineId === m.id : idx === picked;
              return (
                <button key={b.id} onClick={() => pick(idx)} aria-pressed={on}
                  title={`${b.strength} · ${b.form} · ${b.company}${b.registryOnly ? ' · Registered with DGDA but not on the 2024 market list — check availability' : ''}`}
                  className={`rounded-full px-2 py-0.5 text-[11px] ring-1 ${on ? 'bg-teal-700 text-white ring-teal-700' : 'bg-white text-slate-600 ring-slate-300 hover:bg-teal-50'} ${b.registryOnly && !on ? 'border border-dashed border-amber-400 ring-0' : ''}`}>
                  <span className="font-semibold">{b.name}</span> {shortStrength(b.strength)} <span className={on ? 'text-teal-100' : 'text-slate-400'}>· {b.company}</span>
                </button>
              );
            })}
          </div>
          {inRx && <div className="mt-1.5"><DoseEditor item={inRx} /></div>}
        </div>
      </div>
    </li>
  );
}
