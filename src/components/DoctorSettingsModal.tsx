import { useState } from 'react';
import Modal from './Modal';
import FeeFields from './FeeFields';
import DegreesInput from './DegreesInput';
import BanglishInput from './BanglishInput';
import VisitingHoursInput from './VisitingHoursInput';
import { useRx } from '../store/useRx';
import { newChamber } from '../lib/chambers';
import { uid } from '../lib/format';
import { fileToLogo } from '../lib/logo';
import { PAD_COLORS, PAD_SIZES, PAD_STYLES, onColor, safeColor } from '../lib/padTheme';
import type { DoctorProfile } from '../types';

/** Tiny stand-in for each style's header, so the choice can be seen before picking */
const miniHeader = (style: string, color: string): React.CSSProperties => {
  switch (style) {
    case 'filled': return { background: color };
    case 'boxed': return { margin: 3, border: `2px solid ${color}`, borderRadius: 4, padding: 3 };
    case 'stripe': case 'minimal': return { borderBottom: '1px solid #cbd5e1' };
    case 'elegant': return { borderBottom: `3px double ${color}` };
    default: return { borderBottom: `2px solid ${color}` };
  }
};

/** The doctor's own advice: add one line at a time, change a line in place, or remove it. Saved as you go. */
function MyAdviceEditor({ lines, onChange }: { lines: string[]; onChange: (l: string[]) => void }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (!v) return;
    if (!lines.includes(v)) onChange([...lines, v]);
    setDraft('');
  };
  const edit = (i: number, v: string) => {
    const t = v.trim();
    if (!t) return onChange(lines.filter((_, k) => k !== i));
    if (lines.some((l, k) => k !== i && l === t)) return onChange(lines.filter((_, k) => k !== i));
    onChange(lines.map((l, k) => (k === i ? t : l)));
  };
  return (
    <>
      <p className="mb-1.5 text-[11px] text-slate-400">Your own advice lines. They appear in the Advice box for every patient (and in search); tick the ones you want on each prescription.</p>
      <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input id="doc-myAdvice" className="field font-bn" placeholder="একটি উপদেশ লিখে Add চাপুন (Enter)" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" />
        <button type="submit" className="btn-outline shrink-0" disabled={!draft.trim()}>+ Add</button>
      </form>
      {lines.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {lines.map((l, i) => <AdviceRow key={`${i}-${l}`} value={l} onSave={(v) => edit(i, v)} onDelete={() => onChange(lines.filter((_, k) => k !== i))} />)}
        </ul>
      ) : (
        <p className="mt-2 text-[11px] text-slate-400">No lines yet.</p>
      )}
    </>
  );
}

function AdviceRow({ value, onSave, onDelete }: { value: string; onSave: (v: string) => void; onDelete: () => void }) {
  const [v, setV] = useState(value);
  return (
    <li className="flex items-center gap-1">
      <input className="field font-bn py-1 text-xs" aria-label="Advice line" value={v} onChange={(e) => setV(e.target.value)}
        onBlur={() => v.trim() !== value && onSave(v)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
      <button type="button" className="shrink-0 rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700" aria-label="Delete this advice" onClick={onDelete}>✕</button>
    </li>
  );
}

export default function DoctorSettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const doctor = useRx((s) => s.doctor);
  const setDoctor = useRx((s) => s.setDoctor);
  const f = (key: keyof DoctorProfile, label: string, wrap = 'col-span-2 sm:col-span-1', cls = '', placeholder = '') => (
    <div className={wrap}>
      <label className="label" htmlFor={`doc-${key}`}>{label}</label>
      <input id={`doc-${key}`} className={`field ${cls}`} value={doctor[key] as string} placeholder={placeholder} onChange={(e) => setDoctor({ [key]: e.target.value })} />
    </div>
  );

  const color = safeColor(doctor.padColor);
  const [logoError, setLogoError] = useState('');

  return (
    <Modal open={open} onClose={onClose} title="Prescription pad settings">
      <div className="grid grid-cols-2 gap-3">
        {f('name', 'Doctor name (English)')}
        <div className="col-span-2 sm:col-span-1">
          <label className="label" htmlFor="doc-nameBn">নাম (বাংলা)</label>
          <BanglishInput id="doc-nameBn" value={doctor.nameBn} onChange={(v) => setDoctor({ nameBn: v })} />
        </div>
        <div className="col-span-2">
          <label className="label" htmlFor="doc-degrees">Degrees</label>
          <DegreesInput id="doc-degrees" value={doctor.degrees} onChange={(v) => setDoctor({ degrees: v })} />
        </div>
        {f('specialty', 'Specialty / Designation')}
        {f('bmdc', 'BMDC Reg. No *', undefined, '', 'A-12345')}
        {f('chamber', 'Chamber name')}
        {f('phone', 'Phone (serial)')}
        {f('address', 'Chamber address', 'col-span-2')}
        <div className="col-span-2">
          <label className="label" htmlFor="doc-visitingHours">Visiting hours · সময় (from – to, days you sit)</label>
          <VisitingHoursInput id="doc-visitingHours" value={doctor.visitingHours} onChange={(v) => setDoctor({ visitingHours: v })} />
        </div>

        <fieldset className="col-span-2 mt-2 rounded-lg border border-slate-200 p-3 text-sm">
          <legend className="px-1 text-xs font-semibold text-slate-500 uppercase">Other chambers · অন্য চেম্বার</legend>
          <p className="mb-2 text-[11px] text-slate-400">The chamber above is your main one. Add more here, then pick the chamber for each prescription; its name, address, phone and hours go on the pad.</p>
          {doctor.extraChambers.map((c, i) => {
            const patch = (p: Partial<typeof c>) => setDoctor({ extraChambers: doctor.extraChambers.map((x) => (x.id === c.id ? { ...x, ...p } : x)) });
            return (
              <div key={c.id} className="mb-2 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2">
                <div className="col-span-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">Chamber {i + 2}</span>
                  <button type="button" className="text-xs text-rose-700 hover:underline"
                    onClick={() => { if (confirm(`Remove "${c.name || 'this chamber'}"? Old prescriptions that used it will show the main chamber.`)) setDoctor({ extraChambers: doctor.extraChambers.filter((x) => x.id !== c.id) }); }}>Remove</button>
                </div>
                <input className="field" aria-label="Chamber name" placeholder="Chamber name" value={c.name} onChange={(e) => patch({ name: e.target.value })} />
                <input className="field" aria-label="Chamber phone" placeholder="Phone (serial)" value={c.phone} onChange={(e) => patch({ phone: e.target.value })} />
                <input className="field col-span-2" aria-label="Chamber address" placeholder="Address" value={c.address} onChange={(e) => patch({ address: e.target.value })} />
                <div className="col-span-2"><VisitingHoursInput value={c.visitingHours} onChange={(v) => patch({ visitingHours: v })} /></div>
              </div>
            );
          })}
          <button type="button" className="btn-outline text-xs" onClick={() => setDoctor({ extraChambers: [...doctor.extraChambers, newChamber(uid())] })}>+ Add a chamber</button>
        </fieldset>

        <fieldset className="col-span-2 mt-2 rounded-lg border border-slate-200 p-3 text-sm">
          <legend className="px-1 text-xs font-semibold text-slate-500 uppercase">Visit fee (for your accounts, not printed)</legend>
          <FeeFields fees={doctor.fees} onChange={(fees) => setDoctor({ fees })} />
        </fieldset>

        <fieldset className="col-span-2 mt-2 rounded-lg border border-slate-200 p-3 text-sm">
          <legend className="px-1 text-xs font-semibold text-slate-500 uppercase">Pad design · প্যাড ডিজাইন</legend>
          <div role="radiogroup" aria-label="Header style" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PAD_STYLES.map((st) => (
              <button key={st.id} type="button" role="radio" aria-checked={doctor.padStyle === st.id} onClick={() => setDoctor({ padStyle: st.id })} title={st.hint}
                className={`rounded-lg border-2 p-2 text-left text-xs ${doctor.padStyle === st.id ? 'border-teal-700 bg-teal-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <span aria-hidden className="mb-1.5 block h-12 overflow-hidden rounded border border-slate-200 bg-white">
                  <span className="block px-1.5 pt-1.5 pb-1" style={miniHeader(st.id, color)}>
                    <span className={`flex flex-col gap-0.5 ${st.id === 'centered' ? 'items-center' : ''} ${st.id === 'stripe' ? 'border-l-[3px] pl-1' : ''}`} style={st.id === 'stripe' ? { borderColor: color } : undefined}>
                      <span className="h-1.5 w-8 rounded-sm" style={{ background: st.id === 'filled' ? onColor(color) : color }} />
                      <span className="h-1 w-12 rounded-sm bg-slate-300" />
                    </span>
                  </span>
                </span>
                <span className="block font-semibold text-slate-800">{st.label}</span>
                <span className="font-bn text-slate-500">{st.labelBn}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Pad colour">
            {PAD_COLORS.map((c) => (
              <button key={c.hex} type="button" role="radio" aria-checked={color === c.hex} aria-label={c.name} title={c.name} onClick={() => setDoctor({ padColor: c.hex })}
                className={`size-7 rounded-full ring-offset-2 ${color === c.hex ? 'ring-2 ring-slate-800' : 'ring-1 ring-slate-300'}`} style={{ background: c.hex }} />
            ))}
            <label className="ml-1 flex items-center gap-1.5 text-xs text-slate-600">
              Custom
              <input type="color" value={color} onChange={(e) => setDoctor({ padColor: e.target.value })} className="h-7 w-9 cursor-pointer rounded border border-slate-300 bg-white p-0.5" />
            </label>
          </div>
          <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
            <div>
              <span className="label">Pad size · প্যাডের সাইজ</span>
              <div role="radiogroup" aria-label="Pad size" className="flex gap-2">
                {(Object.keys(PAD_SIZES) as (keyof typeof PAD_SIZES)[]).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={doctor.padSize === k} onClick={() => setDoctor({ padSize: k })}
                    className={`flex-1 rounded-lg border-2 px-2 py-1.5 text-left text-xs ${doctor.padSize === k ? 'border-teal-700 bg-teal-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <span className="block font-semibold text-slate-800">{PAD_SIZES[k].label}</span>
                    <span className="font-bn text-slate-500">{PAD_SIZES[k].labelBn}</span>
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">The print dialog's paper size follows this. Set the printer to the same size.</p>
            </div>
            <div>
              <span className="label">Logo · লোগো</span>
              <div className="flex items-center gap-2">
                {doctor.logo && <img src={doctor.logo} alt="Logo" className="h-10 w-auto max-w-24 rounded border border-slate-200 bg-white object-contain p-0.5" />}
                <label className="btn-outline cursor-pointer text-xs">
                  {doctor.logo ? 'Change' : 'Upload'}
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    setLogoError('');
                    fileToLogo(file).then((logo) => setDoctor({ logo })).catch((err) => setLogoError(err instanceof Error ? err.message : 'Could not use this image.'));
                  }} />
                </label>
                {doctor.logo && <button type="button" className="btn-ghost text-xs" onClick={() => setDoctor({ logo: '' })}>Remove</button>}
              </div>
              {doctor.logo && (
                <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                  Size
                  <input type="range" min={8} max={30} value={doctor.logoMm} onChange={(e) => setDoctor({ logoMm: +e.target.value })} className="flex-1 accent-teal-700" />
                  {doctor.logoMm} mm
                </label>
              )}
              {logoError && <p role="alert" className="mt-1 text-xs text-rose-700">{logoError}</p>}
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Colours headings, the header rule and the footer. Doctor name and details stay as above.</p>
        </fieldset>

        <fieldset className="col-span-2 mt-2 rounded-lg border border-slate-200 p-3 text-sm">
          <legend className="px-1 text-xs font-semibold text-slate-500 uppercase">My advice · আমার উপদেশ</legend>
          <MyAdviceEditor lines={doctor.myAdvice ?? []} onChange={(myAdvice) => setDoctor({ myAdvice })} />
        </fieldset>

        <fieldset className="col-span-2 mt-2 grid gap-2 rounded-lg border border-slate-200 p-3 text-sm">
          <legend className="px-1 text-xs font-semibold text-slate-500 uppercase">Printing</legend>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-teal-700" checked={doctor.prePrintedPad} onChange={(e) => setDoctor({ prePrintedPad: e.target.checked })} />
            I print on pre-printed pads (hide header &amp; footer)
          </label>
          {doctor.prePrintedPad && (
            <label className="flex items-center gap-2 pl-6">
              Top blank space
              <input type="number" min={0} max={120} className="field w-20" value={doctor.prePrintedTopMm} onChange={(e) => setDoctor({ prePrintedTopMm: Math.min(120, Math.max(0, +e.target.value || 0)) })} /> mm
            </label>
          )}
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-teal-700" checked={doctor.showGeneric} onChange={(e) => setDoctor({ showGeneric: e.target.checked })} />
            Print generic name under each brand
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-teal-700" checked={doctor.sortByUse} onChange={(e) => setDoctor({ sortByUse: e.target.checked })} />
            List the medicines I prescribe most first (within Primary / Secondary / Supportive)
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-4 accent-teal-700" checked={doctor.verifyQr !== false} onChange={(e) => setDoctor({ verifyQr: e.target.checked })} />
            Print a QR on the pad so a pharmacist can check I am a registered doctor
          </label>
          <label className="flex items-center gap-2">
            Dose / duration language
            <select className="field w-auto min-w-52" value={doctor.rxLang} onChange={(e) => setDoctor({ rxLang: e.target.value as 'bn' | 'en' })}>
              <option value="bn">বাংলা (১+০+১, ৭ দিন)</option>
              <option value="en">English (1+0+1, 7 days)</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            Dose style
            <select className="field w-auto min-w-52" value={doctor.doseStyle} onChange={(e) => setDoctor({ doseStyle: e.target.value as 'pattern' | 'words' })}>
              <option value="pattern">1+0+1 (compact)</option>
              <option value="words">সকাল-রাতে ১টি করে (spelled out)</option>
            </select>
          </label>
        </fieldset>
      </div>
      <p className="mt-3 text-xs text-slate-400">Saved automatically to this device.</p>
    </Modal>
  );
}
