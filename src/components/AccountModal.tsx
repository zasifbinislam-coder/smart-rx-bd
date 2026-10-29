import { useEffect, useState } from 'react';
import Modal from './Modal';
import OtpLogin from './OtpLogin';
import { useRx } from '../store/useRx';
import { hasSession, signOut, startPayment } from '../lib/auth';
import { SUPPORT_CONTACT } from '../lib/legal';
import { getSetting } from '../db';

/** Shown when the subscription is not active: sign in on this device, or see why printing is off */
export default function AccountModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { access, refreshSubscription } = useRx();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [paidUntil, setPaidUntil] = useState(0);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    void hasSession().then(setSignedIn);
    void getSetting<{ paidUntil?: number }>('registration').then((r) => setPaidUntil(r?.paidUntil ?? 0));
  }, [open, access]);

  return (
    <Modal open={open} onClose={onClose} title="Account & subscription" width="max-w-md">
      {access === 'registered' ? (
        <div className="space-y-3 text-sm text-slate-700">
          <p>Subscription active{paidUntil ? ` until ${new Date(paidUntil).toLocaleDateString('en-GB')}` : ''}.</p>
          {signedIn && <button className="btn-outline" disabled={paying} onClick={() => { setPaying(true); startPayment().catch(() => setPaying(false)); }}>Renew now · ৳2,000</button>}
        </div>
      ) : signedIn === false ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-700">Sign in to check your subscription.</p>
          <OtpLogin submitLabel="Sign in" onVerified={async () => { setSignedIn(true); await refreshSubscription(); }} />
        </div>
      ) : (
        <div className="space-y-3 text-sm text-slate-700">
          <p>{paidUntil ? `Your subscription ended on ${new Date(paidUntil).toLocaleDateString('en-GB')}.` : 'No active subscription yet.'} Printing is off; your saved prescriptions stay available.</p>
          <button className="btn-primary" disabled={paying} onClick={() => {
            setPaying(true); setError('');
            startPayment().catch((e) => { setError(e instanceof Error ? e.message : 'Could not start the payment'); setPaying(false); });
          }}>{paying ? 'Opening bKash…' : 'Pay ৳2,000 with bKash · ১ মাস'}</button>
          {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
          {SUPPORT_CONTACT && <p className="text-xs text-slate-500">Payment problem? Contact {SUPPORT_CONTACT}.</p>}
          <div className="flex gap-2">
            <button className="btn-outline" onClick={() => void refreshSubscription()}>Check again</button>
            <button className="btn-ghost" onClick={() => void signOut()?.then(() => setSignedIn(false))}>Sign out</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
