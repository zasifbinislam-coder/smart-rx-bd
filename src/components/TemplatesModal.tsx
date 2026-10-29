import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookmarkPlus, Plus, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { db } from '../db';
import { useRx } from '../store/useRx';
import { templateFromDraft } from '../lib/template';
import type { RxTemplate } from '../types';

/** Saved starting points: apply one to fill the medicines, tests and advice in one go, or save the current prescription as one */
export default function TemplatesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, diagnoses, investigations, advice, followUp, applyTemplate } = useRx();
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const needle = q.trim().toLowerCase();
  const rows = useLiveQuery(() => db.templates.orderBy('name').filter((t) => !needle || t.name.toLowerCase().includes(needle)).toArray().catch(() => []), [needle]) ?? [];

  const close = () => { setQ(''); setName(''); setError(''); onClose(); };

  const save = async () => {
    const n = name.trim();
    if (!n) return setError('Give the template a name, e.g. Fever.');
    if (!items.length) return setError('Add at least one medicine first.');
    try {
      const existing = await db.templates.where('name').equalsIgnoreCase(n).first();
      if (existing && !confirm(`A template named "${existing.name}" exists. Replace it?`)) return;
      const t = templateFromDraft(n, { items, diagnoses, investigations, advice, followUp });
      if (existing?.id) await db.templates.put({ ...t, id: existing.id }); else await db.templates.add(t);
      setName(''); setError('');
    } catch (e) {
      console.error('Could not save the template', e);
      setError('Could not save — browser storage is full or blocked.');
    }
  };

  const apply = (t: RxTemplate) => { applyTemplate(t); close(); };

  return (
    <Modal open={open} onClose={close} title="Templates · টেমপ্লেট" width="max-w-xl">
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
        <label className="label" htmlFor="tpl-name">Save this prescription's medicines, tests and advice as a template</label>
        <div className="flex gap-2">
          <input id="tpl-name" className="field" placeholder="e.g. Fever, Hypertension follow-up" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') void save(); }} />
          <button className="btn-primary shrink-0" onClick={() => void save()}><BookmarkPlus size={16} /> Save</button>
        </div>
        {error && <p role="alert" className="mt-1 text-xs text-rose-700">{error}</p>}
        <p className="mt-1 text-[11px] text-slate-400">The patient's details are not saved in a template.</p>
      </div>

      <input className="field mt-3" placeholder="Search templates…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search templates" data-autofocus />
      <ul className="mt-2 space-y-1.5">
        {rows.map((t) => (
          <li key={t.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">{t.name}</p>
              <p className="truncate text-xs text-slate-500">{t.items.length} medicine{t.items.length === 1 ? '' : 's'}: {t.items.map((i) => i.brand).join(', ')}</p>
            </div>
            <button className="btn-outline py-1 text-xs" onClick={() => apply(t)}><Plus size={14} /> Use</button>
            <button className="btn-ghost p-1.5 text-slate-400 hover:text-rose-700" aria-label={`Delete template ${t.name}`}
              onClick={() => { if (confirm(`Delete the template "${t.name}"?`)) void db.templates.delete(t.id!); }}><Trash2 size={15} /></button>
          </li>
        ))}
        {!rows.length && <li className="py-6 text-center text-sm text-slate-400">{needle ? 'No template matches.' : 'No templates yet. Make a prescription, then save it here.'}</li>}
      </ul>
    </Modal>
  );
}
