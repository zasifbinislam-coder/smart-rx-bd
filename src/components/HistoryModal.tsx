import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CopyPlus, Download, Trash2, Upload } from 'lucide-react';
import Modal from './Modal';
import { db, getSetting } from '../db';
import { useRx } from '../store/useRx';
import { BACKUP_DUE_DAYS, downloadBackup, restoreBackup } from '../lib/backup';
import type { SavedPrescription } from '../types';

export default function HistoryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const load = useRx((s) => s.loadPrescription);
  const needle = q.trim().toLowerCase();
  // the search runs over every saved prescription, not just the latest page
  const rows = useLiveQuery(
    () => db.prescriptions.orderBy('createdAt').reverse()
      .filter((r) => !needle || r.patientName.toLowerCase().includes(needle) || !!r.patient?.phone?.includes(needle) || r.patient?.pid === needle)
      .limit(200).toArray()
      .catch(() => []),
    [needle],
  );
  const total = useLiveQuery(() => db.prescriptions.count().catch(() => 0), []) ?? 0;
  const filtered = rows ?? [];
  const lastBackup = useLiveQuery(() => getSetting<number>('lastBackupAt').catch(() => undefined), []);
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const overdue = total > 0 && (!lastBackup || Date.now() - lastBackup > BACKUP_DUE_DAYS * 864e5);

  const close = () => { setQ(''); setStatus(null); onClose(); };
  const openRecord = (r: SavedPrescription, asNewVisit: boolean) => { load(r, asNewVisit); close(); };

  const backup = async () => {
    try {
      const n = await downloadBackup(password.trim() || undefined);
      setStatus({ tone: 'ok', text: `Backup saved: ${n.prescriptions} prescriptions, ${n.customMedicines} custom medicines.${n.locked ? ' The file is password-locked — if you forget the password it cannot be opened.' : ' Not locked: set a password to protect patient data.'} Keep the file safe (USB / Google Drive).` });
    } catch (e) {
      setStatus({ tone: 'error', text: `Backup failed: ${(e as Error).message}` });
    }
  };
  const restore = async (file?: File) => {
    if (!file) return;
    try {
      const r = await restoreBackup(file, password.trim() || undefined);
      setStatus({ tone: 'ok', text: `Restored ${r.added} prescriptions (${r.skipped} already here), ${r.customMedicines} custom medicines. Reloading…` });
      setTimeout(() => location.reload(), 1500); // custom medicines and pad settings are read at start-up
    } catch (e) {
      setStatus({ tone: 'error', text: (e as Error).message });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <Modal open={open} onClose={close} title="Saved prescriptions" width="max-w-3xl">
      <div className={`mb-3 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-xs ${overdue ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
        <span className="min-w-0 flex-1">
          {lastBackup ? `Last backup: ${new Date(lastBackup).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : 'No backup yet'}
          {overdue && ' — records live only on this computer; save a backup now. (ব্যাকআপ নিন)'}
        </span>
        <input type="password" autoComplete="off" className="field w-40 py-1 text-xs" placeholder="Password (optional)" aria-label="Backup password (optional)" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn-outline py-1 text-xs" onClick={() => void backup()}><Download size={14} /> Backup to file</button>
        <button className="btn-outline py-1 text-xs" onClick={() => fileRef.current?.click()}><Upload size={14} /> Restore from file</button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void restore(e.target.files?.[0])} />
      </div>
      {status && (
        <p role="status" className={`mb-3 rounded-md px-3 py-2 text-xs ${status.tone === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>{status.text}</p>
      )}
      <input data-autofocus className="field mb-3" placeholder={`Search ${total.toLocaleString()} saved prescriptions by patient name, phone or ID…`} value={q} onChange={(e) => setQ(e.target.value)} />
      {filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">{needle ? `No saved prescription matches “${q.trim()}”.` : 'No saved prescriptions yet. Press Ctrl+S to save the current one.'}</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
          {filtered.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-3 py-2 text-sm">
              <button className="min-w-0 flex-1 text-left" onClick={() => openRecord(r, false)} title="Open this prescription to view, edit or reprint it">
                <span className="font-semibold">{r.patientName}</span>
                {r.patient?.pid && <span className="ml-2 rounded bg-slate-100 px-1.5 text-[11px] text-slate-500">ID {r.patient.pid}</span>}
                <span className="ml-2 text-xs text-slate-500">{r.patient?.age && `${r.patient.age}${(r.patient.ageUnit ?? 'Y').toLowerCase()}`} {r.patient?.gender}</span>
                <span className="block truncate text-xs text-slate-500">
                  {(r.diagnoses ?? []).map((d) => d.name).join(', ') || 'No diagnosis'} · {r.items?.length ?? 0} medicines
                </span>
              </button>
              <span className="shrink-0 text-xs text-slate-400">{new Date(r.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span>
              <button className="btn-outline shrink-0 px-2 py-1 text-xs" onClick={() => openRecord(r, true)} title="Follow-up visit: copy into a new prescription dated today (the old one stays in history)">
                <CopyPlus size={14} /> New visit
              </button>
              <button className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Delete ${r.patientName}`}
                onClick={() => confirm(`Delete prescription for ${r.patientName}?`) && db.prescriptions.delete(r.id!)}>
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
