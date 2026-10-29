import { VISIT_TYPES } from '../lib/format';
import type { DoctorProfile } from '../types';

/** The doctor's three visit fees — used at registration and in pad settings */
export default function FeeFields({ fees, onChange, idPrefix = 'fee' }: { fees: DoctorProfile['fees']; onChange: (f: DoctorProfile['fees']) => void; idPrefix?: string }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {VISIT_TYPES.map((v) => (
        <div key={v.id}>
          <label className="label" htmlFor={`${idPrefix}-${v.id}`}>{v.en} ৳</label>
          <input id={`${idPrefix}-${v.id}`} type="number" min={0} inputMode="numeric" className="field" placeholder="0" value={fees[v.id] || ''}
            onChange={(e) => onChange({ ...fees, [v.id]: Math.max(0, Math.round(+e.target.value || 0)) })} />
          <span className="font-bn text-[11px] text-slate-400">{v.bn}</span>
        </div>
      ))}
    </div>
  );
}
