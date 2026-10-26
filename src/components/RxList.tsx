import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useRx } from '../store/useRx';
import { formAbbr } from '../lib/format';
import DoseEditor from './DoseEditor';

export default function RxList({ onAdd }: { onAdd: () => void }) {
  const { items, removeItem, moveItem } = useRx();
  return (
    <section className="card p-4" aria-labelledby="rx-h">
      <h2 id="rx-h" className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <span className="font-serif text-lg leading-none text-teal-700">℞</span> Prescription
        <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-500">{items.length}</span>
        <button className="btn-outline ml-auto py-1 text-xs" onClick={onAdd}>
          <Plus size={14} /> Add medicine <span className="kbd">Alt+M</span>
        </button>
      </h2>
      {items.length === 0 ? (
        <p className="rounded-md border border-dashed border-slate-300 py-4 text-center text-xs text-slate-400">
          Tick medicines from a diagnosis above, search a brand in the diagnosis bar, or add a custom medicine.
        </p>
      ) : (
        <ol className="space-y-1.5">
          {items.map((i, idx) => (
            <li key={i.uid} className="rounded-md border border-slate-200 px-2 py-1.5">
              <div className="mb-1 flex items-center gap-1.5">
                <span className="w-4 text-xs font-semibold text-slate-400">{idx + 1}.</span>
                <span className="text-xs text-slate-500">{formAbbr(i.form)}</span>
                <span className="truncate text-sm font-semibold">{i.brand}</span>
                <span className="truncate text-xs text-slate-400">{i.generic}</span>
                <span className="ml-auto flex shrink-0">
                  <button className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30" disabled={idx === 0} onClick={() => moveItem(i.uid, -1)} aria-label={`Move ${i.brand} up`}><ArrowUp size={13} /></button>
                  <button className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30" disabled={idx === items.length - 1} onClick={() => moveItem(i.uid, 1)} aria-label={`Move ${i.brand} down`}><ArrowDown size={13} /></button>
                  <button className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => removeItem(i.uid)} aria-label={`Remove ${i.brand}`}><Trash2 size={13} /></button>
                </span>
              </div>
              <div className="pl-5"><DoseEditor item={i} /></div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
