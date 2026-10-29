import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import Modal from './Modal';
import { useRx } from '../store/useRx';
import { ALL_TESTS, testsByCategory } from '../lib/testCatalog';

// Common sets a doctor orders before any diagnosis; only names that exist in the test list are used
const PANELS: { name: string; tests: string[] }[] = [
  { name: 'Routine', tests: ['CBC', 'RBS', 'Urine R/M/E'] },
  { name: 'Fever', tests: ['CBC', 'ESR', 'CRP', 'NS1 Ag', 'Urine R/M/E'] },
  { name: 'Diabetes', tests: ['FBS', '2HABF', 'HbA1c', 'S. Creatinine', 'Lipid profile'] },
  { name: 'Heart', tests: ['ECG', 'Lipid profile', 'FBS', 'S. Creatinine'] },
  { name: 'Thyroid', tests: ['TSH', 'FT4'] },
];

/**
 * Order tests before (or without) any medicine — the patient goes for the tests and comes back with the reports.
 * The list is the same one the pad prints under "Ix".
 */
export default function InvestigationsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const investigations = useRx((s) => s.investigations);
  const toggle = useRx((s) => s.toggleInvestigation);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const needle = q.trim().toLowerCase();
  const groups = useMemo(() => {
    const custom = investigations.filter((t) => !ALL_TESTS.includes(t));
    const all: [string, string[]][] = [...(custom.length ? [['Added by you', custom] as [string, string[]]] : []), ...testsByCategory()];
    return all
      .filter(([c]) => !cat || c === cat)
      .map(([c, tests]) => [c, needle ? tests.filter((t) => t.toLowerCase().includes(needle)) : tests] as [string, string[]])
      .filter(([, tests]) => tests.length);
  }, [investigations, cat, needle]);
  const matches = groups.reduce((n, [, t]) => n + t.length, 0);
  const add = () => { const v = q.trim(); if (v && !investigations.includes(v)) toggle(v); setQ(''); };

  return (
    <Modal open={open} onClose={onClose} title="Investigations · আগে টেস্ট দিন" width="max-w-3xl">
      <p className="mb-3 text-xs text-slate-500">
        Tick the tests to advise now — they print on the pad even with no medicines, so the patient can go for the tests first and return with the reports.
        {' '}{ALL_TESTS.length} tests; search by name, or pick a department.
      </p>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {PANELS.map((p) => (
          <button key={p.name} className="rounded-full bg-white px-2.5 py-0.5 text-xs text-slate-600 ring-1 ring-slate-300 hover:bg-teal-50"
            onClick={() => p.tests.filter((t) => !investigations.includes(t)).forEach(toggle)}>
            + {p.name}
          </button>
        ))}
        {investigations.length > 0 && (
          <button className="ml-auto text-xs text-rose-700 hover:underline" onClick={() => [...investigations].forEach(toggle)}>Clear all</button>
        )}
      </div>
      <div className="relative mb-2 flex gap-1">
        <Search size={14} className="pointer-events-none absolute top-2.5 left-2.5 text-slate-400" />
        <input className="field pl-8" placeholder="Search a test (knee, MRI, TSH …) — Enter adds your own" value={q} data-autofocus
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (matches === 1 && needle) toggle(groups[0][1][0]); else add(); } }} />
        <button className="btn-outline px-2" onClick={add} aria-label="Add test"><Plus size={14} /></button>
      </div>
      <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
        {['', ...testsByCategory().map(([c]) => c)].map((c) => (
          <button key={c || 'all'} onClick={() => setCat(c)} aria-pressed={cat === c}
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs ring-1 ${cat === c ? 'bg-teal-700 text-white ring-teal-700' : 'bg-white text-slate-600 ring-slate-300 hover:bg-teal-50'}`}>
            {c || 'All'}
          </button>
        ))}
      </div>
      <div className="max-h-[46vh] overflow-y-auto pr-1">
        {groups.map(([c, tests]) => (
          <section key={c} className="mb-3">
            <h3 className="sticky top-0 bg-white py-0.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{c}</h3>
            <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
              {tests.map((t) => (
                <label key={t} className="flex items-start gap-2 py-0.5 text-sm text-slate-700">
                  <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-teal-700" checked={investigations.includes(t)} onChange={() => toggle(t)} />
                  {t}
                </label>
              ))}
            </div>
          </section>
        ))}
        {!matches && needle && <p className="py-2 text-xs text-slate-400">No test named like that — press Enter to add “{q.trim()}” yourself.</p>}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">{investigations.length} selected</span>
        <button className="btn-primary" onClick={onClose}>Done</button>
      </div>
    </Modal>
  );
}
