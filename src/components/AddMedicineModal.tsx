import { useDeferredValue, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import Modal from './Modal';
import { useRx } from '../store/useRx';
import type { Medicine } from '../types';
import { shortStrength } from '../lib/format';

const FORMS = ['Tablet', 'Capsule', 'Syrup', 'Suspension', 'Paediatric Drops', 'Injection', 'Inhaler', 'Eye Drops', 'Nasal Drops', 'Ear Drops', 'Cream', 'Ointment', 'Gel', 'Lotion', 'Sachet', 'Suppository'];
const UNIT_BY_FORM: Record<string, string> = { Syrup: 'tsf', Suspension: 'tsf', 'Paediatric Drops': 'ml', Inhaler: 'puff', 'Eye Drops': 'drop', 'Nasal Drops': 'drop', 'Ear Drops': 'drop', Cream: 'application', Ointment: 'application', Gel: 'application', Lotion: 'application', Sachet: 'sachet' };

const blank = { brand_name: '', generic_name: '', strength: '', dosage_form: 'Tablet', company: '', drug_class: '', default_frequency: '1+0+1', default_duration: '7 days', instruction: 'খাবারের পর' };

export default function AddMedicineModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { medicineIndex, medicines, items, addMedicine, saveCustomMedicine } = useRx();
  const [tab, setTab] = useState<'search' | 'custom'>('search');
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [form, setForm] = useState(blank);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');

  const deferredQ = useDeferredValue(q.trim());
  const results = useMemo(
    () => (deferredQ ? (medicineIndex?.search(deferredQ, { limit: 30 }) ?? []) : medicines.slice(0, 30)),
    [deferredQ, medicineIndex, medicines],
  );

  const close = () => { setQ(''); setActive(0); setForm(blank); setTab('search'); setError(''); onClose(); };
  const add = (m: Medicine, keepOpen: boolean) => { addMedicine(m); if (!keepOpen) close(); };

  const onSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      // Enter can beat the deferred render ("napa⏎" typed fast): search the text as typed, not the stale list
      const pick = deferredQ === q.trim() ? results[active] : medicineIndex?.search(q.trim(), { limit: 1 })[0];
      if (pick) add(pick, e.shiftKey);
      else { setForm({ ...blank, brand_name: q }); setTab('custom'); }
    }
  };

  const submitCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.brand_name.trim()) return;
    const data = { ...form, unit: UNIT_BY_FORM[form.dosage_form], flags: [] as string[] };
    const temp: Medicine = { ...data, id: `temp-${Date.now()}`, source: 'custom' };
    if (!remember) return add(temp, false);
    try {
      add(await saveCustomMedicine(data), false);
    } catch (err) {
      console.error(err);
      // storage full / blocked: still prescribe it, just not saved to the list
      addMedicine(temp);
      setError('Added to this prescription, but it could not be saved to your medicine list (browser storage unavailable).');
    }
  };

  const f = (key: keyof typeof blank, label: string, wrap = '', extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={wrap}>
      <label className="label" htmlFor={`cm-${key}`}>{label}</label>
      <input id={`cm-${key}`} className="field" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...extra} />
    </div>
  );

  return (
    <Modal open={open} onClose={close} title="Add medicine">
      <div className="mb-4 flex gap-1 rounded-lg bg-slate-100 p-1 text-sm" role="tablist">
        {(['search', 'custom'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`flex-1 rounded-md py-1.5 font-medium ${tab === t ? 'bg-white shadow-sm' : 'text-slate-500'}`}>
            {t === 'search' ? 'Search medicine database' : 'Custom medicine'}
          </button>
        ))}
      </div>

      {tab === 'search' ? (
        <div>
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute top-2.5 left-2.5 text-slate-400" />
            <input data-autofocus className="field py-2 pl-8" placeholder="Brand, generic, class or company…" value={q}
              onChange={(e) => { setQ(e.target.value); setActive(0); }} onKeyDown={onSearchKey} />
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            <span className="kbd">↑↓</span> navigate · <span className="kbd">Enter</span> add &amp; close · <span className="kbd">Shift+Enter</span> add &amp; keep open · no match + Enter → custom
          </p>
          <ul className="mt-2 max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200">
            {results.map((m, i) => {
              const inRx = items.some((x) => x.medicineId === m.id);
              return (
                <li key={m.id}>
                  <button onClick={() => add(m, true)} onMouseEnter={() => setActive(i)}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${i === active ? 'bg-teal-50' : ''}`}>
                    <span className="font-semibold">{m.brand_name}</span>
                    <span className="text-xs text-slate-500" title={m.strength}>{m.dosage_form} · {shortStrength(m.strength)}</span>
                    <span className="truncate text-xs text-slate-400">{m.generic_name} · {m.company}</span>
                    {m.source === 'custom' && <span className="rounded bg-indigo-50 px-1 text-[10px] text-indigo-600">custom</span>}
                    {m.source === 'registry' && <span className="rounded bg-amber-50 px-1 text-[10px] text-amber-700" title="Registered with DGDA but not on the 2024 market list — check availability">registered</span>}
                    <span className={`ml-auto shrink-0 text-[11px] ${inRx ? 'text-teal-700' : 'text-slate-400'}`}>{inRx ? '✓ in Rx' : '+ add'}</span>
                  </button>
                </li>
              );
            })}
            {!results.length && <li className="px-3 py-4 text-center text-sm text-slate-400">No match — press Enter to create “{q}” as a custom medicine.</li>}
          </ul>
        </div>
      ) : (
        <form onSubmit={submitCustom} className="grid grid-cols-6 gap-2">
          {f('brand_name', 'Brand name *', 'col-span-6 sm:col-span-3', { autoFocus: true, required: true })}
          {f('generic_name', 'Generic name', 'col-span-6 sm:col-span-3')}
          {f('strength', 'Strength', 'col-span-3 sm:col-span-2', { placeholder: '500 mg' })}
          <div className="col-span-3 sm:col-span-2">
            <label className="label" htmlFor="cm-form">Form</label>
            <select id="cm-form" className="field" value={form.dosage_form} onChange={(e) => setForm({ ...form, dosage_form: e.target.value })}>
              {FORMS.map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
          {f('company', 'Company', 'col-span-6 sm:col-span-2', { placeholder: 'Square, Beximco…' })}
          {f('drug_class', 'Drug class', 'col-span-6 sm:col-span-2', { placeholder: 'PPI, NSAID…' })}
          {f('default_frequency', 'Dose', 'col-span-2 sm:col-span-1', { list: 'freq-presets' })}
          {f('default_duration', 'Duration', 'col-span-4 sm:col-span-3', { list: 'duration-presets' })}
          {f('instruction', 'Instruction', 'col-span-6', { list: 'instruction-presets', className: 'field font-bn' })}
          <label className="col-span-6 flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" className="size-4 accent-teal-700" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Save to my medicine list for future search
          </label>
          {error && <p role="alert" className="col-span-6 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">{error}</p>}
          <div className="col-span-6 flex justify-end gap-2 pt-1">
            <button type="button" className="btn-ghost" onClick={close}>Cancel</button>
            <button type="submit" className="btn-primary">Add to prescription</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
