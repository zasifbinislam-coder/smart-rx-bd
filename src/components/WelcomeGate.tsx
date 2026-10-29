import { useState, type FormEvent } from 'react';
import { Eye, LogIn, UserPlus } from 'lucide-react';
import { defaultDoctor, isSampleDoctor, useRx } from '../store/useRx';
import { LEGAL_VERSION } from '../lib/legal';
import OtpLogin from './OtpLogin';
import { cloudEnabled } from '../lib/supabase';
import { fetchProfile, saveProfile } from '../lib/auth';
import FeeFields from './FeeFields';
import DegreesInput from './DegreesInput';
import BanglishInput from './BanglishInput';
import VisitingHoursInput from './VisitingHoursInput';
import type { DoctorProfile } from '../types';

type Form = Pick<DoctorProfile, 'name' | 'nameBn' | 'degrees' | 'specialty' | 'bmdc' | 'chamber' | 'address' | 'visitingHours'> & { phone: string; email: string };

const BD_MOBILE = /^(?:\+?88)?01[3-9]\d{8}$/;

/**
 * First screen until the doctor registers on this device: register (fills the pad) or look around in demo mode,
 * where printing is off.
 */
export default function WelcomeGate({ onOpenLegal }: { onOpenLegal: () => void }) {
  const { access, doctor, register, startDemo } = useRx();
  const [mode, setMode] = useState<'choose' | 'register' | 'verify' | 'signin'>('choose');
  // an earlier version had no registration — keep the pad details the doctor already typed
  const start = isSampleDoctor(doctor) ? { ...defaultDoctor, name: '', nameBn: '', degrees: '', specialty: '', bmdc: '', chamber: '', address: '' } : doctor;
  const [form, setForm] = useState<Form>({ ...start, phone: isSampleDoctor(doctor) ? '' : doctor.phone, email: '' });
  const [fees, setFees] = useState(doctor.fees);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (access !== 'pending') return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const phone = form.phone.replace(/[\s-]/g, '');
    if (!form.name.trim() || !form.degrees.trim()) return setError('Enter your name and degrees.');
    if (!form.bmdc.trim() || form.bmdc.trim() === defaultDoctor.bmdc) return setError('Enter your BMDC registration number.');
    if (phone && !BD_MOBILE.test(phone)) return setError('Enter a valid mobile number (01XXXXXXXXX).');
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('The email address does not look right.');
    if (!agreed) return setError('Please accept the terms to continue.');
    if (cloudEnabled && !form.email.trim()) return setError('Enter your email — you sign in with a code sent to it.');
    if (cloudEnabled) return setMode('verify');
    await finish();
  };

  /** Stores the registration on this device (and, with cloud sign-in on, the account profile) */
  const finish = async () => {
    const phone = form.phone.replace(/[\s-]/g, '');
    const { phone: _p, email, ...pad } = form;
    setSaving(true);
    if (cloudEnabled) {
      try { await saveProfile({ name: pad.name.trim(), bmdc: pad.bmdc.trim(), phone, terms: LEGAL_VERSION }); }
      catch (e) { setSaving(false); setMode('register'); return setError(e instanceof Error ? e.message : 'Could not create the account.'); }
    }
    await register({ ...pad, name: pad.name.trim(), bmdc: pad.bmdc.trim(), phone, fees }, { phone, email: email.trim(), terms: LEGAL_VERSION });
  };

  const field = (key: keyof Form, label: string, opts: { wrap?: string; cls?: string; placeholder?: string; type?: string; required?: boolean } = {}) => (
    <div className={opts.wrap ?? 'col-span-2 sm:col-span-1'}>
      <label className="label" htmlFor={`reg-${key}`}>{label}{opts.required && ' *'}</label>
      <input id={`reg-${key}`} type={opts.type ?? 'text'} className={`field ${opts.cls ?? ''}`} value={form[key]} placeholder={opts.placeholder}
        onChange={(e) => { setForm({ ...form, [key]: e.target.value }); setError(''); }} />
    </div>
  );

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="no-print fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/60 p-4">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col rounded-xl bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <div className="grid size-10 place-items-center rounded-lg bg-teal-700 font-serif text-xl font-bold text-white">℞</div>
          <div>
            <h2 id="welcome-title" className="text-base font-bold text-slate-800">Smart Rx BD</h2>
            <p className="text-xs text-slate-500">Prescription maker for doctors in Bangladesh · <span className="font-bn">ডাক্তারদের জন্য প্রেসক্রিপশন মেকার</span></p>
          </div>
        </div>

        {mode === 'verify' ? (
          <div className="space-y-3 p-5">
            <p className="text-sm text-slate-700">We emailed a code to confirm your address.</p>
            <OtpLogin email={form.email.trim()} submitLabel="Verify & start" onVerified={finish} />
            <button className="btn-ghost" onClick={() => setMode('register')}>Back</button>
          </div>
        ) : mode === 'signin' ? (
          <div className="space-y-3 p-5">
            <OtpLogin submitLabel="Sign in" onVerified={async () => {
              const p = await fetchProfile();
              if (!p) { setMode('register'); return setError('No account for this email yet — please register.'); }
              await register({ name: p.name, bmdc: p.bmdc, phone: p.phone }, { phone: p.phone, email: '', terms: LEGAL_VERSION });
            }} />
            <button className="btn-ghost" onClick={() => setMode('choose')}>Back</button>
          </div>
        ) : mode === 'choose' ? (
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            <button className="rounded-lg border-2 border-teal-700 bg-teal-50 p-4 text-left hover:bg-teal-100" onClick={() => setMode('register')} data-autofocus>
              <UserPlus className="mb-2 text-teal-700" size={22} />
              <span className="block font-semibold text-slate-900">Register as a doctor</span>
              <span className="mt-1 block text-xs text-slate-600">Your name and BMDC number go on the pad. Full access: save and print.</span>
              <span className="font-bn mt-1 block text-xs text-slate-500">রেজিস্টার করুন</span>
            </button>
            {cloudEnabled && (
              <button className="rounded-lg border border-slate-300 p-4 text-left hover:bg-slate-50 sm:col-span-2" onClick={() => setMode('signin')}>
                <LogIn className="mb-2 text-slate-600" size={22} />
                <span className="block font-semibold text-slate-900">Sign in</span>
                <span className="mt-1 block text-xs text-slate-600">Already registered? Sign in with an email code, e.g. on a new computer.</span>
              </button>
            )}
            <button className="rounded-lg border border-slate-300 p-4 text-left hover:bg-slate-50" onClick={startDemo}>
              <Eye className="mb-2 text-slate-600" size={22} />
              <span className="block font-semibold text-slate-900">View demo</span>
              <span className="mt-1 block text-xs text-slate-600">See how it works with a sample doctor. Printing is turned off.</span>
              <span className="font-bn mt-1 block text-xs text-slate-500">ডেমো দেখুন</span>
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="flex min-h-0 flex-col" noValidate>
            <div className="grid grid-cols-2 gap-3 overflow-y-auto p-5">
              {field('name', 'Name (English)', { required: true, placeholder: 'Dr. ...' })}
              <div className="col-span-2 sm:col-span-1">
                <label className="label" htmlFor="reg-nameBn">নাম (বাংলা)</label>
                <BanglishInput id="reg-nameBn" value={form.nameBn} placeholder="ডাঃ ..." onChange={(v) => { setForm({ ...form, nameBn: v }); setError(''); }} />
                <p className="mt-0.5 text-[11px] text-slate-400">Type in English letters: harun → হারুন</p>
              </div>
              <div className="col-span-2">
                <label className="label" htmlFor="reg-degrees">Degrees *</label>
                <DegreesInput id="reg-degrees" value={form.degrees} placeholder="MBBS, FCPS (Medicine)" onChange={(v) => { setForm({ ...form, degrees: v }); setError(''); }} />
              </div>
              {field('specialty', 'Specialty / Designation')}
              {field('bmdc', 'BMDC Reg. No', { required: true, placeholder: 'A-12345' })}
              {field('phone', 'Mobile', { type: 'tel', placeholder: '01XXXXXXXXX' })}
              {field('email', 'Email', { type: 'email', required: cloudEnabled })}
              {field('chamber', 'Chamber name')}
              {field('address', 'Chamber address')}
              <div className="col-span-2">
                <label className="label" htmlFor="reg-visitingHours">Visiting hours · সময়</label>
                <VisitingHoursInput id="reg-visitingHours" value={form.visitingHours} onChange={(v) => setForm({ ...form, visitingHours: v })} />
              </div>
              <fieldset className="col-span-2 rounded-lg border border-slate-200 p-3">
                <legend className="px-1 text-xs font-semibold text-slate-500 uppercase">Visit fee · ভিজিট ফি</legend>
                <FeeFields fees={fees} onChange={setFees} idPrefix="reg-fee" />
                <p className="mt-1 text-[11px] text-slate-400">Picked automatically when you choose the visit type on a prescription. Not printed.</p>
              </fieldset>
              <label className="col-span-2 mt-1 flex items-start gap-2 text-sm text-slate-700">
                <input type="checkbox" className="mt-0.5 size-4 accent-teal-700" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setError(''); }} />
                <span>
                  I am a registered medical practitioner and accept the{' '}
                  <button type="button" className="text-teal-700 underline" onClick={onOpenLegal}>terms &amp; privacy</button>.
                </span>
              </label>
              <p className="col-span-2 text-xs text-slate-400">Pad details are saved on this computer only; only your name, BMDC number and phone go to your account. You can change the pad details later under “Pad”.</p>
            </div>
            <div className="flex items-center gap-2 border-t border-slate-200 px-5 py-3">
              {error && <p role="alert" className="mr-auto text-xs text-rose-700">{error}</p>}
              <button type="button" className="btn-ghost ml-auto" onClick={() => { setMode('choose'); setError(''); }}>Back</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Register & start'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
