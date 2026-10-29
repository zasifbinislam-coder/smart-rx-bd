import { useState } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import Modal from './Modal';
import { useRx } from '../store/useRx';
import { fmtDate } from '../lib/format';
import { whatsappNumber, type FollowUpRow } from '../lib/followUps';

const TABS: { id: 'all' | FollowUpRow['bucket']; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'overdue', label: 'Not come back' }, { id: 'today', label: 'Today' }, { id: 'tomorrow', label: 'Tomorrow' }, { id: 'week', label: 'This week' },
];

/** Patients asked to return soon (and those who did not), from the saved prescriptions */
export default function FollowUpsModal({ open, onClose, rows }: { open: boolean; onClose: () => void; rows: FollowUpRow[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('all');
  const { loadPrescription, doctor } = useRx();
  const shown = rows.filter((r) => tab === 'all' || r.bucket === tab);
  const count = (id: (typeof TABS)[number]['id']) => (id === 'all' ? rows.length : rows.filter((r) => r.bucket === id).length);

  return (
    <Modal open={open} onClose={onClose} title="Follow-ups · ফলো-আপ" width="max-w-2xl">
      <div role="tablist" className="mb-3 flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-3 py-1.5 text-sm ${tab === t.id ? 'border-teal-700 font-semibold text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            {t.label} <span className="text-xs text-slate-400">{count(t.id)}</span>
          </button>
        ))}
      </div>
      <ul className="space-y-1.5">
        {shown.map(({ rx, on, bucket }) => {
          const wa = whatsappNumber(rx.patient?.phone);
          const msg = `আসসালামু আলাইকুম, ${rx.patientName}। ${fmtDate(on)} তারিখে ${doctor.name}-এর সাথে আপনার ফলো-আপের কথা ছিল।`;
          return (
            <li key={rx.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">{rx.patientName} <span className="font-normal text-slate-400">#{rx.patient?.pid}</span></p>
                <p className="truncate text-xs text-slate-500">{rx.diagnoses.map((d) => d.name).join(', ') || 'No diagnosis'}</p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-xs ${bucket === 'overdue' ? 'bg-rose-50 text-rose-700' : bucket === 'today' ? 'bg-teal-50 text-teal-800' : 'bg-slate-100 text-slate-600'}`}>
                {bucket === 'overdue' ? 'Was due ' : ''}{fmtDate(on)}
              </span>
              {rx.patient?.phone && <a className="btn-ghost p-1.5" href={`tel:${rx.patient.phone}`} aria-label={`Call ${rx.patientName}`}><Phone size={15} /></a>}
              {wa && <a className="btn-ghost p-1.5 text-emerald-700" href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${rx.patientName}`}><MessageCircle size={15} /></a>}
              <button className="btn-outline py-1 text-xs" onClick={() => { loadPrescription(rx, true); onClose(); }}>New visit</button>
            </li>
          );
        })}
        {!shown.length && <li className="py-8 text-center text-sm text-slate-400">{rows.length ? 'Nobody in this list.' : 'No follow-ups due. Pick a follow-up date on a prescription and it will show here.'}</li>}
      </ul>
    </Modal>
  );
}
