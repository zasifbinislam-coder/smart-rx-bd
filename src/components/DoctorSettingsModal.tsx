import Modal from './Modal';
import { useRx } from '../store/useRx';
import type { DoctorProfile } from '../types';

export default function DoctorSettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const doctor = useRx((s) => s.doctor);
  const setDoctor = useRx((s) => s.setDoctor);
  const f = (key: keyof DoctorProfile, label: string, wrap = 'col-span-2 sm:col-span-1', cls = '', placeholder = '') => (
    <div className={wrap}>
      <label className="label" htmlFor={`doc-${key}`}>{label}</label>
      <input id={`doc-${key}`} className={`field ${cls}`} value={doctor[key] as string} placeholder={placeholder} onChange={(e) => setDoctor({ [key]: e.target.value })} />
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} title="Prescription pad settings">
      <div className="grid grid-cols-2 gap-3">
        {f('name', 'Doctor name (English)')}
        {f('nameBn', 'নাম (বাংলা)', undefined, 'font-bn')}
        {f('degrees', 'Degrees', 'col-span-2')}
        {f('specialty', 'Specialty / Designation')}
        {f('bmdc', 'BMDC Reg. No *', undefined, '', 'A-12345')}
        {f('chamber', 'Chamber name')}
        {f('phone', 'Phone (serial)')}
        {f('address', 'Chamber address', 'col-span-2')}
        {f('visitingHours', 'Visiting hours', 'col-span-2', 'font-bn')}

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
            Dose / duration language
            <select className="field w-36" value={doctor.rxLang} onChange={(e) => setDoctor({ rxLang: e.target.value as 'bn' | 'en' })}>
              <option value="bn">বাংলা (১+০+১, ৭ দিন)</option>
              <option value="en">English (1+0+1, 7 days)</option>
            </select>
          </label>
        </fieldset>
      </div>
      <p className="mt-3 text-xs text-slate-400">Saved automatically to this device.</p>
    </Modal>
  );
}
