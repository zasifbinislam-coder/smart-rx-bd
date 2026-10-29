import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download } from 'lucide-react';
import Modal from './Modal';
import { db } from '../db';
import { VISIT_TYPES, todayISO, visitLabel } from '../lib/format';
import type { SavedPrescription } from '../types';

type Period = 'today' | 'week' | 'month' | 'lastMonth' | 'year' | 'all' | 'custom';
const PERIODS: [Period, string][] = [
  ['today', 'Today'], ['week', 'Last 7 days'], ['month', 'This month'], ['lastMonth', 'Last month'], ['year', 'This year'], ['all', 'All time'], ['custom', 'Custom'],
];

const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const taka = (n: number) => `৳ ${n.toLocaleString('en-IN')}`;
/** The visit date written on the prescription; the save time for records without one */
const visitDate = (r: SavedPrescription) => r.patient?.date || iso(new Date(r.createdAt));
const feeOf = (r: SavedPrescription) => parseInt(r.patient?.fee ?? '', 10) || 0;
/** Same person on another visit: the patient ID, else phone when known, otherwise the name */
const patientKey = (r: SavedPrescription) => (r.patient?.pid || r.patient?.phone?.replace(/\D/g, '') || r.patientName.trim().toLowerCase());

function range(p: Period, from: string, to: string): [string, string] {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), today = todayISO();
  switch (p) {
    case 'today': return [today, today];
    case 'week': return [iso(new Date(y, m, now.getDate() - 6)), today];
    case 'month': return [iso(new Date(y, m, 1)), today];
    case 'lastMonth': return [iso(new Date(y, m - 1, 1)), iso(new Date(y, m, 0))];
    case 'year': return [iso(new Date(y, 0, 1)), today];
    case 'all': return ['0000-00-00', '9999-99-99'];
    case 'custom': return [from || '0000-00-00', to || '9999-99-99'];
  }
}

const fmtDate = (d: string) => new Date(`${d}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtMonth = (m: string) => new Date(`${m}-01T00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

export default function AccountsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [period, setPeriod] = useState<Period>('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const all = useLiveQuery(() => (open ? db.prescriptions.toArray().catch(() => []) : []), [open]) ?? [];
  const [start, end] = range(period, from, to);

  const stats = useMemo(() => {
    const rows = all.filter((r) => { const d = visitDate(r); return d >= start && d <= end; }).sort((a, b) => visitDate(b).localeCompare(visitDate(a)) || b.createdAt - a.createdAt);
    const fee = rows.reduce((s, r) => s + feeOf(r), 0);
    const byType = VISIT_TYPES.map((v) => {
      const list = rows.filter((r) => (r.patient?.visitType ?? 'new') === v.id);
      return { ...v, visits: list.length, fee: list.reduce((s, r) => s + feeOf(r), 0) };
    });
    // by day for short ranges, by month for long ones
    const days = rows.length ? (Date.parse(visitDate(rows[0])) - Date.parse(visitDate(rows[rows.length - 1]))) / 864e5 : 0;
    const byMonth = days > 62;
    const groups = new Map<string, { visits: number; fee: number }>();
    for (const r of rows) {
      const k = byMonth ? visitDate(r).slice(0, 7) : visitDate(r);
      const g = groups.get(k) ?? { visits: 0, fee: 0 };
      g.visits++; g.fee += feeOf(r);
      groups.set(k, g);
    }
    return { rows, fee, byType, patients: new Set(rows.map(patientKey)).size, unpaid: rows.filter((r) => !feeOf(r)).length, byMonth, groups: [...groups] };
  }, [all, start, end]);

  const exportCsv = () => {
    const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [['Date', 'Patient', 'Phone', 'Visit', 'Fee (BDT)', 'Diagnosis'].map(cell).join(',')];
    for (const r of stats.rows) {
      lines.push([visitDate(r), r.patientName, r.patient?.phone ?? '', visitLabel(r.patient?.visitType), feeOf(r), (r.diagnoses ?? []).map((d) => d.name).join('; ')].map(cell).join(','));
    }
    // BOM so Excel opens Bangla names correctly
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `smart-rx-accounts-${period === 'all' ? 'all' : `${start}_${end}`}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const card = (label: string, value: string, sub?: string) => (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} title="Accounts · হিসাব" width="max-w-3xl">
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {PERIODS.map(([p, label]) => (
          <button key={p} onClick={() => setPeriod(p)}
            className={`rounded-full border px-3 py-1 text-xs ${period === p ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
            {label}
          </button>
        ))}
        <button className="btn-outline ml-auto py-1 text-xs" onClick={exportCsv} disabled={!stats.rows.length}><Download size={14} /> Export (Excel)</button>
      </div>
      {period === 'custom' && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <input type="date" className="field w-auto" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From" />
          to
          <input type="date" className="field w-auto" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To" />
        </div>
      )}

      <div className="mb-2 grid grid-cols-3 gap-2">
        {card('Fee collected', taka(stats.fee), stats.unpaid ? `${stats.unpaid} visit${stats.unpaid > 1 ? 's' : ''} without a fee` : stats.rows.length ? `avg ${taka(Math.round(stats.fee / stats.rows.length))} per visit` : undefined)}
        {card('Prescriptions', stats.rows.length.toLocaleString('en-IN'), 'visits')}
        {card('Patients', stats.patients.toLocaleString('en-IN'), 'different people')}
      </div>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {stats.byType.map((t) => (
          <div key={t.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-xs text-slate-500">{t.en} <span className="font-bn">· {t.bn}</span></p>
            <p className="text-sm tabular-nums"><span className="font-bold text-slate-900">{t.visits}</span> <span className="text-slate-500">visits ·</span> <span className="font-semibold">{taka(t.fee)}</span></p>
          </div>
        ))}
      </div>

      {stats.rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">No saved prescriptions in this period.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
          <div>
            <h3 className="mb-1.5 text-xs font-semibold text-slate-500 uppercase">{stats.byMonth ? 'By month' : 'By day'}</h3>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {stats.groups.map(([k, g]) => (
                  <tr key={k}>
                    <td className="py-1.5">{stats.byMonth ? fmtMonth(k) : fmtDate(k)}</td>
                    <td className="py-1.5 text-right text-slate-500 tabular-nums">{g.visits}</td>
                    <td className="py-1.5 text-right font-medium tabular-nums">{taka(g.fee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="mb-1.5 text-xs font-semibold text-slate-500 uppercase">Visits</h3>
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200">
              {stats.rows.slice(0, 300).map((r) => (
                <li key={r.id} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{r.patientName}</span>
                    {r.patient?.visitType && r.patient.visitType !== 'new' && <span className="ml-1.5 rounded bg-slate-100 px-1 text-[11px] text-slate-500">{visitLabel(r.patient.visitType).toLowerCase()}</span>}
                    <span className="block truncate text-xs text-slate-500">{fmtDate(visitDate(r))}{r.diagnoses?.length ? ` · ${r.diagnoses.map((d) => d.name).join(', ')}` : ''}</span>
                  </span>
                  <span className={`shrink-0 tabular-nums ${feeOf(r) ? 'font-medium' : 'text-slate-400'}`}>{feeOf(r) ? taka(feeOf(r)) : '—'}</span>
                </li>
              ))}
            </ul>
            {stats.rows.length > 300 && <p className="mt-1 text-xs text-slate-400">Showing the latest 300 — export for the full list.</p>}
          </div>
        </div>
      )}
      <p className="mt-4 text-xs text-slate-400">Counts saved prescriptions on this computer (printing saves automatically). To change a fee, open the prescription from History, edit it and save.</p>
    </Modal>
  );
}
