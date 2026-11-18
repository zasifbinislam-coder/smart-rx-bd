import { useEffect, useState } from 'react';
import { BadgeCheck, ShieldAlert } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { issuedBeforeJoining, parseVerify } from '../lib/verifyLink';

type State = { kind: 'loading' } | { kind: 'found'; name: string; bmdc: string; joined: number } | { kind: 'missing' } | { kind: 'error' };

/** Public page opened by the QR on a printed prescription at /?verify=BMDC */
export default function VerifyPage() {
  const p = parseVerify(location.search);
  const [s, setS] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (!p || !supabase) return setS({ kind: p ? 'error' : 'missing' });
    void supabase.rpc('verify_doctor', { bmdc_in: p.bmdc }).then(({ data, error }) => {
      if (error) return setS({ kind: 'error' });
      const row = (data as { name: string; bmdc: string; joined: string }[] | null)?.[0];
      setS(row ? { kind: 'found', name: row.name, bmdc: row.bmdc, joined: Date.parse(row.joined) } : { kind: 'missing' });
    });
  }, [p?.bmdc]); // eslint-disable-line react-hooks/exhaustive-deps

  const early = s.kind === 'found' && p && issuedBeforeJoining(p.date, s.joined);
  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="mb-4 text-lg font-semibold text-slate-800">Prescription check · যাচাই</h1>
      {s.kind === 'loading' && <p className="text-sm text-slate-500">Checking…</p>}
      {s.kind === 'error' && <p role="alert" className="text-sm text-rose-700">Could not check right now. Try again with an internet connection.</p>}
      {s.kind === 'missing' && (
        <div role="alert" className="flex gap-3 rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">
          <ShieldAlert className="shrink-0" />
          <p><b>Not found.</b> No doctor with this BMDC number is registered with Smart Rx. Do not rely on this prescription without calling the doctor. (এই ডাক্তার নিবন্ধিত নন)</p>
        </div>
      )}
      {s.kind === 'found' && (
        <div className={`space-y-2 rounded-lg border p-4 text-sm ${early ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-emerald-300 bg-emerald-50 text-emerald-900'}`}>
          <div className="flex items-center gap-2 text-base font-semibold">{early ? <ShieldAlert /> : <BadgeCheck />}{s.name}</div>
          <p>BMDC Reg. No: <b>{s.bmdc}</b></p>
          <p>Registered with Smart Rx since {new Date(s.joined).toLocaleDateString('en-GB')}.</p>
          {p?.date && <p>This pad: {p.id ? `patient ID ${p.id}, ` : ''}dated {new Date(p.date).toLocaleDateString('en-GB')}.</p>}
          {early && <p><b>Warning:</b> this prescription is dated before the doctor registered. Check with the doctor.</p>}
        </div>
      )}
      <p className="mt-4 text-xs text-slate-500">This confirms who the doctor is. It does not show the prescription — compare the medicines with the printed copy and ask the doctor if anything looks changed.</p>
    </div>
  );
}
