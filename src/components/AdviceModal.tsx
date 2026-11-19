import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import Modal from './Modal';
import { useRx } from '../store/useRx';
import { ALL_ADVICE, adviceByTopic } from '../lib/adviceCatalog';

/** Every ready-made advice by topic; ticked lines print under "উপদেশ" on the pad. Anything typed can be added as it is. */
export default function AdviceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const advice = useRx((s) => s.advice);
  const mine = useRx((s) => s.doctor.myAdvice) ?? [];
  const toggle = useRx((s) => s.toggleAdvice);
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState('');
  const needle = q.trim().toLowerCase();
  const groups = useMemo(() => {
    const custom = advice.filter((t) => !ALL_ADVICE.includes(t) && !mine.includes(t));
    const all: [string, string[]][] = [...(mine.length ? [['আমার উপদেশ · My advice', mine] as [string, string[]]] : []), ...(custom.length ? [['নিজের লেখা · Added by you', custom] as [string, string[]]] : []), ...adviceByTopic()];
    return all
      .filter(([c]) => !topic || c === topic)
      .map(([c, list]) => [c, needle ? list.filter((t) => t.toLowerCase().includes(needle)) : list] as [string, string[]])
      .filter(([, list]) => list.length);
  }, [advice, mine, topic, needle]);
  const matches = groups.reduce((n, [, t]) => n + t.length, 0);
  const add = () => { const v = q.trim(); if (v && !advice.includes(v)) toggle(v); setQ(''); };

  return (
    <Modal open={open} onClose={onClose} title="Advice · উপদেশ" width="max-w-3xl">
      <p className="mb-3 text-xs text-slate-500">Tick the advice to print on the pad. {ALL_ADVICE.length} ready-made lines; search, pick a topic, or type your own and press Enter.</p>
      <div className="relative mb-2 flex gap-1">
        <Search size={14} className="pointer-events-none absolute top-2.5 left-2.5 text-slate-400" />
        <input className="field pl-8 font-bn" placeholder="খুঁজুন (সুগার, গ্যাস, শিশু, ডেঙ্গু …) — Enter দিলে নিজের উপদেশ যোগ হবে" value={q} data-autofocus
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (matches === 1 && needle) toggle(groups[0][1][0]); else add(); } }} />
        <button className="btn-outline px-2" onClick={add} aria-label="Add advice"><Plus size={14} /></button>
      </div>
      <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
        {['', ...adviceByTopic().map(([c]) => c)].map((c) => (
          <button key={c || 'all'} onClick={() => setTopic(c)} aria-pressed={topic === c}
            className={`shrink-0 rounded-full px-2.5 py-0.5 font-bn text-xs ring-1 ${topic === c ? 'bg-teal-700 text-white ring-teal-700' : 'bg-white text-slate-600 ring-slate-300 hover:bg-teal-50'}`}>
            {c || 'All'}
          </button>
        ))}
      </div>
      <div className="max-h-[46vh] overflow-y-auto pr-1">
        {groups.map(([c, list]) => (
          <section key={c} className="mb-3">
            <h3 className="sticky top-0 bg-white py-0.5 font-bn text-[12px] font-semibold text-slate-500">{c}</h3>
            {list.map((t) => (
              <label key={t} className="flex items-start gap-2 py-0.5 font-bn text-sm text-slate-700">
                <input type="checkbox" className="mt-1 size-4 shrink-0 accent-teal-700" checked={advice.includes(t)} onChange={() => toggle(t)} />
                {t}
              </label>
            ))}
          </section>
        ))}
        {!matches && needle && <p className="py-2 text-xs text-slate-400">এমন কোনো উপদেশ নেই — Enter চাপলে “{q.trim()}” যোগ হবে।</p>}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">{advice.length} selected</span>
        <button className="btn-primary" onClick={onClose}>Done</button>
      </div>
    </Modal>
  );
}
