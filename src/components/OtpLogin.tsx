import { useState, type FormEvent } from 'react';
import { sendCode, verifyCode } from '../lib/auth';

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

/** Email → 6-digit code. `onVerified` runs once the code is accepted; the email is fixed when `email` is given. */
export default function OtpLogin({ email: fixed, onVerified, submitLabel = 'Verify' }: { email?: string; onVerified: (email: string) => void | Promise<void>; submitLabel?: string }) {
  const [email, setEmail] = useState(fixed ?? '');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    setBusy(true); setError('');
    try { await sendCode(email); setSent(true); } catch (err) { setError(msg(err)); }
    setBusy(false);
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6,8}$/.test(code.trim())) return setError('Enter the code from the email.');
    setBusy(true); setError('');
    try { await verifyCode(email, code); await onVerified(email.trim().toLowerCase()); } catch (err) { setError(msg(err)); setBusy(false); }
  };

  return (
    <form onSubmit={(e) => void (sent ? verify(e) : send(e))} className="space-y-3" noValidate>
      <div>
        <label className="label" htmlFor="otp-email">Email</label>
        <input id="otp-email" type="email" className="field" value={email} disabled={sent || Boolean(fixed)} onChange={(e) => { setEmail(e.target.value); setError(''); }} data-autofocus />
      </div>
      {sent && (
        <div>
          <label className="label" htmlFor="otp-code">Code sent to {email}</label>
          <input id="otp-code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} className="field tracking-widest" value={code} onChange={(e) => { setCode(e.target.value); setError(''); }} data-autofocus />
          <button type="button" className="mt-1 text-xs text-teal-700 underline" onClick={() => void send()} disabled={busy}>Send again</button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
      <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Please wait…' : sent ? submitLabel : 'Send code'}</button>
    </form>
  );
}
