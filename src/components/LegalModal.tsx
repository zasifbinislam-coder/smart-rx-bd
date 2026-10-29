import { useState } from 'react';
import Modal from './Modal';
import { LEGAL, SUPPORT_CONTACT } from '../lib/legal';

type Tab = keyof typeof LEGAL;
const TABS: Tab[] = ['disclaimer', 'terms', 'privacy'];

export function LegalText({ tab }: { tab: Tab }) {
  const { sections } = LEGAL[tab];
  return (
    <div className="space-y-4 text-sm leading-relaxed text-slate-700">
      {sections.map((s) => (
        <section key={s.heading}>
          <h3 className="mb-1 font-semibold text-slate-900">{s.heading}</h3>
          {s.body.map((p) => <p key={p} className="mb-1.5">{p}</p>)}
          {s.bn && <p lang="bn" className="font-bn rounded bg-slate-50 px-2 py-1 text-[13px] text-slate-600">{s.bn}</p>}
        </section>
      ))}
    </div>
  );
}

export default function LegalModal({ open, onClose, initial = 'disclaimer' }: { open: boolean; onClose: () => void; initial?: Tab }) {
  const [tab, setTab] = useState<Tab>(initial);
  return (
    <Modal open={open} onClose={onClose} title="Terms, privacy & disclaimer" width="max-w-2xl">
      <div role="tablist" className="mb-3 flex gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-3 py-1.5 text-sm ${tab === t ? 'border-teal-700 font-semibold text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            {LEGAL[t].title}
          </button>
        ))}
      </div>
      <LegalText tab={tab} />
      {SUPPORT_CONTACT && <p className="mt-4 text-xs text-slate-500">Questions: {SUPPORT_CONTACT}</p>}
    </Modal>
  );
}
