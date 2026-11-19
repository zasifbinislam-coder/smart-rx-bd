import { useCallback, useEffect, useState } from 'react';
import OtpLogin from './OtpLogin';
import { hasSession, signOut } from '../lib/auth';
import { adminStats } from '../lib/adminStats';
import { activateDoctor, releaseBmdc, isAdmin, listDoctors, type AdminDoctor } from '../lib/admin';

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
const date = (ms: number) => new Date(ms).toLocaleDateString('en-GB');

function Row({ d, onDone }: { d: AdminDoctor; onDone: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [trx, setTrx] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = d.paidUntil > Date.now();

  const submit = async () => {
    setBusy(true); setError('');
    try { await activateDoctor(d.userId, trx); setOpen(false); setTrx(''); await onDone(); } catch (e) { setError(msg(e)); }
    setBusy(false);
  };

  return (
    <tr className="border-t border-slate-200 align-top">
      <td className="p-2"><div className="font-medium text-slate-800">{d.name || '—'}</div><div className="text-xs text-slate-500">{d.email}</div></td>
      <td className="p-2 text-xs text-slate-600">{d.bmdc || '—'}<br />{d.phone}</td>
      <td className="p-2 text-xs">
        {active ? <span className="text-emerald-700">Active until {date(d.paidUntil)}</span>
          : d.paidUntil ? <span className="text-rose-700">Expired {date(d.paidUntil)}</span>
          : <span className="text-slate-500">Never paid</span>}
        <div className="text-slate-400">Joined {date(d.joined)}</div>
      </td>
      <td className="p-2">
        {open ? (
          <form className="flex flex-wrap items-center gap-1" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
            <input className="field w-36" placeholder="bKash TrxID" value={trx} onChange={(e) => setTrx(e.target.value)} data-autofocus autoFocus />
            <button className="btn-primary" disabled={busy}>{busy ? '…' : '+30 days'}</button>
            <button type="button" className="btn-ghost" onClick={() => { setOpen(false); setError(''); }}>Cancel</button>
            {error && <p role="alert" className="w-full text-xs text-rose-700">{error}</p>}
          </form>
        ) : (
          <div className="flex flex-wrap gap-1">
            <button className="btn-outline" onClick={() => setOpen(true)}>{active ? 'Extend' : 'Activate'}</button>
            {d.bmdc && !d.bmdc.startsWith('released-') && (
              <button className="btn-ghost text-xs" title="Someone registered with another doctor's BMDC number — free it so the real doctor can register"
                onClick={async () => { if (!confirm(`Free BMDC ${d.bmdc} from ${d.name || d.email}? Their account stays, but the number becomes available.`)) return; try { await releaseBmdc(d.userId); await onDone(); } catch (e) { setError(msg(e)); } }}>Release BMDC</button>
            )}
            {error && <p role="alert" className="w-full text-xs text-rose-700">{error}</p>}
          </div>
        )}
      </td>
    </tr>
  );
}

/** Owner-only page at /?admin — lists doctors and activates a month once their bKash TrxID is checked */
export default function AdminPage() {
  const [state, setState] = useState<'checking' | 'login' | 'denied' | 'ok'>('checking');
  const [doctors, setDoctors] = useState<AdminDoctor[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      if (!(await hasSession())) return setState('login');
      if (!(await isAdmin())) return setState('denied');
      setDoctors(await listDoctors());
      setState('ok');
    } catch (e) { setError(msg(e)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const needle = q.trim().toLowerCase();
  const stats = adminStats(doctors);
  const shown = needle ? doctors.filter((d) => [d.name, d.email, d.bmdc, d.phone].some((v) => v.toLowerCase().includes(needle))) : doctors;

  return (
    <div className="mx-auto h-full max-w-4xl overflow-auto p-4">
      <h1 className="mb-3 text-lg font-semibold text-slate-800">Admin · doctors</h1>
      {error && <p role="alert" className="mb-3 text-sm text-rose-700">{error}</p>}
      {state === 'checking' && !error && <p className="text-sm text-slate-500">Loading…</p>}
      {state === 'login' && <div className="max-w-sm"><OtpLogin submitLabel="Sign in" onVerified={load} /></div>}
      {state === 'denied' && (
        <div className="space-y-3 text-sm text-slate-700">
          <p>This account is not an admin.</p>
          <button className="btn-outline" onClick={() => void signOut()?.then(load)}>Sign out</button>
        </div>
      )}
      {state === 'ok' && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input className="field" placeholder="Search name, email, BMDC, phone" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn-outline" onClick={() => void load()}>Refresh</button>
            <button className="btn-ghost" onClick={() => void signOut()?.then(load)}>Sign out</button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {([['Doctors', stats.total], ['Active', stats.active], ['Ending in 7 days', stats.expiringSoon], ['Expired', stats.expired], ['Monthly income', `৳${stats.monthlyBdt.toLocaleString('en-US')}`]] as const).map(([label, value]) => (
              <div key={label} className="rounded border border-slate-200 bg-white p-2"><div className="text-lg font-semibold text-slate-800">{value}</div><div className="text-xs text-slate-500">{label}</div></div>
            ))}
          </div>
          <p className="text-xs text-slate-500">Check the TrxID in your bKash app (amount ৳2,000) before activating. Each TrxID works once.</p>
          <div className="overflow-x-auto rounded border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-2">Doctor</th><th className="p-2">BMDC / phone</th><th className="p-2">Subscription</th><th className="p-2" /></tr></thead>
              <tbody>
                {shown.map((d) => <Row key={d.userId} d={d} onDone={load} />)}
                {!shown.length && <tr><td colSpan={4} className="p-4 text-center text-slate-500">No doctors found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
