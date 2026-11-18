import { useMemo } from 'react';
import { CopyPlus } from 'lucide-react';
import Modal from './Modal';
import { useRx } from '../store/useRx';
import { TRENDS, trendOf, visitsOf } from '../lib/patientHistory';
import type { SavedPrescription } from '../types';

function Spark({ points, unit }: { points: { date: string; value: number }[]; unit: string }) {
  const w = 160, h = 40;
  const vals = points.map((p) => p.value);
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const xy = points.map((p, i) => [4 + (i * (w - 8)) / Math.max(1, points.length - 1), h - 5 - ((p.value - lo) / span) * (h - 10)] as const);
  return (
    <svg width={w} height={h} role="img" aria-label={`${points.map((p) => `${p.date}: ${p.value}${unit}`).join(', ')}`}>
      <polyline points={xy.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.5" />
      {xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.5" fill="currentColor"><title>{`${points[i].date}: ${points[i].value} ${unit}`}</title></circle>)}
    </svg>
  );
}

/** Every saved visit of the patient on the pad, with how their numbers have moved */
export default function PatientHistoryModal({ open, onClose, rows }: { open: boolean; onClose: () => void; rows: SavedPrescription[] }) {
  const load = useRx((s) => s.loadPrescription);
  const name = useRx((s) => s.patient.name);
  const visits = useMemo(() => visitsOf(rows), [rows]);
  const trends = useMemo(() => TRENDS.map((t) => ({ ...t, points: trendOf(visits, t.key) })).filter((t) => t.points.length >= 2), [visits]);
  const byId = new Map(rows.map((r) => [r.id, r]));

  return (
    <Modal open={open} onClose={onClose} title={`${name || 'Patient'} · ${visits.length} visit${visits.length === 1 ? '' : 's'}`} width="max-w-3xl">
      {trends.length > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {trends.map((t) => {
            const last = t.points[t.points.length - 1], first = t.points[0];
            return (
              <div key={t.key} className="rounded-md border border-slate-200 p-2 text-teal-700">
                <div className="flex items-baseline justify-between text-xs text-slate-500"><span>{t.label}</span><b className="text-sm text-slate-800">{last.value} {t.unit}</b></div>
                <Spark points={t.points} unit={t.unit} />
                <div className="text-[11px] text-slate-400">{first.value} → {last.value} over {t.points.length} readings</div>
              </div>
            );
          })}
        </div>
      )}
      <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
        {visits.map((v) => (
          <li key={v.at} className="px-3 py-2 text-sm">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{new Date(v.date).toLocaleDateString('en-GB', { dateStyle: 'medium' })}</span>
              <span className="min-w-0 flex-1 truncate text-slate-600">{v.diagnoses.join(', ') || 'No diagnosis'}</span>
              <button className="btn-outline py-1 text-xs" title="Start a new visit with these medicines, tests and advice" onClick={() => { const r = byId.get(v.id); if (r) { load(r, true); onClose(); } }}>
                <CopyPlus size={13} /> New visit from this
              </button>
            </div>
            {v.medicines.length > 0 && <p className="mt-0.5 text-xs text-slate-500">{v.medicines.join(' · ')}</p>}
            <p className="mt-0.5 text-[11px] text-slate-400">{[v.vitals.bp && `BP ${v.vitals.bp}`, v.vitals.pulse && `Pulse ${v.vitals.pulse}`, v.vitals.temp && `Temp ${v.vitals.temp}`, v.vitals.weight && `Wt ${v.vitals.weight}`, v.vitals.spo2 && `SpO₂ ${v.vitals.spo2}`].filter(Boolean).join(' · ')}</p>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
