import type { RxItem } from '../types';
import { useRx } from '../store/useRx';
import { AFTER_MEAL, BEFORE_MEAL, UNIT_LABEL } from '../lib/format';

/** Inline dose / duration / timing modifier bound to a prescription item. */
export default function DoseEditor({ item }: { item: RxItem }) {
  const updateItem = useRx((s) => s.updateItem);
  const set = (patch: Partial<RxItem>) => updateItem(item.uid, patch);
  const chip = (label: string, value: string) => (
    <button
      type="button"
      onClick={() => set({ instruction: value })}
      className={`rounded px-1.5 py-0.5 font-bn text-[11px] font-medium ring-1 transition ${
        item.instruction === value ? 'bg-teal-700 text-white ring-teal-700' : 'bg-white text-slate-600 ring-slate-300 hover:bg-teal-50'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="grid grid-cols-3 items-center gap-1.5 sm:grid-cols-[5.5rem_4.5rem_6rem_1fr]">
      <input
        className="field py-1 font-mono text-xs"
        list="freq-presets"
        value={item.frequency}
        onChange={(e) => set({ frequency: e.target.value })}
        onFocus={(e) => e.target.select()}
        aria-label={`Dose for ${item.brand}`}
        title="Dose pattern (morning+noon+night)"
      />
      <select
        className="field px-1 py-1 text-xs"
        value={item.unit ?? ''}
        onChange={(e) => set({ unit: e.target.value || undefined })}
        aria-label={`Dose unit for ${item.brand}`}
        title="What one dose is: a tablet, a teaspoon (5 ml), ml, drops…"
      >
        <option value="">tab/cap</option>
        {Object.entries(UNIT_LABEL).map(([k, v]) => <option key={k} value={k}>{v.en}</option>)}
      </select>
      <input
        className="field py-1 text-xs"
        list="duration-presets"
        value={item.duration}
        onChange={(e) => set({ duration: e.target.value })}
        onFocus={(e) => e.target.select()}
        aria-label={`Duration for ${item.brand}`}
      />
      <div className="col-span-3 flex min-w-0 items-center gap-1 sm:col-span-1">
        <input
          className="field min-w-0 py-1 font-bn text-xs"
          list="instruction-presets"
          value={item.instruction}
          onChange={(e) => set({ instruction: e.target.value })}
          aria-label={`Instruction for ${item.brand}`}
        />
        {chip('আগে', BEFORE_MEAL)}
        {chip('পরে', AFTER_MEAL)}
      </div>
    </div>
  );
}
