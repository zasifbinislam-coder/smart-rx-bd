import { useEffect, useState } from 'react';
import Modal from './Modal';
import OtpLogin from './OtpLogin';
import { useRx } from '../store/useRx';
import { hasSession, signOut, startPayment } from '../lib/auth';
import { SUPPORT_CONTACT } from '../lib/legal';
import { getSetting } from '../db';

const BKASH_NUMBER = '01954346606';

/** Two ways to pay: the bKash portal (confirmed automatically) or the merchant's Bangla QR (confirmed by hand) */
function PayOptions({ paying, error, renew, onPortal }: { paying: boolean; error: string; renew?: boolean; onPortal: () => void }) {
  const [qr, setQr] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button className={renew ? 'btn-outline' : 'btn-primary'} disabled={paying} onClick={onPortal}>{paying ? 'Opening bKash…' : `${renew ? 'Renew' : 'Pay'} ৳2,000 · bKash portal`}</button>
        <button className="btn-outline" aria-expanded={qr} onClick={() => setQr((v) => !v)}>Pay with bKash QR</button>
      </div>
      {qr && (
        <div className="space-y-2 rounded border border-slate-200 p-3 text-center">
          <img src="/bkash-qr.png" alt={`bKash Bangla QR, ${BKASH_NUMBER}`} className="mx-auto w-full max-w-xs" />
          <p className="text-xs text-slate-600">Scan with the bKash app and pay <b>৳2,000</b> to {BKASH_NUMBER}.</p>
          <p className="text-xs text-slate-600">QR payments are not confirmed automatically. After paying, send your account email and the bKash TrxID{SUPPORT_CONTACT ? ` to ${SUPPORT_CONTACT}` : ' to support'}; we will activate your month, then press “Check again”.</p>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
    </div>
  );
}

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
          {signedIn && <PayOptions renew paying={paying} error={error} onPortal={() => {
            setPaying(true); setError('');
            startPayment().catch((e) => { setError(e instanceof Error ? e.message : 'Could not start the payment'); setPaying(false); });
          }} />}
        </div>
      ) : signedIn === false ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-700">Sign in to check your subscription.</p>
          <OtpLogin submitLabel="Sign in" onVerified={async () => { setSignedIn(true); await refreshSubscription(); }} />
        </div>
      ) : (
        <div className="space-y-3 text-sm text-slate-700">
          <p>{paidUntil ? `Your subscription ended on ${new Date(paidUntil).toLocaleDateString('en-GB')}.` : 'No active subscription yet.'} Printing is off; your saved prescriptions stay available.</p>
          <PayOptions paying={paying} error={error} onPortal={() => {
            setPaying(true); setError('');
            startPayment().catch((e) => { setError(e instanceof Error ? e.message : 'Could not start the payment'); setPaying(false); });
          }} />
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
