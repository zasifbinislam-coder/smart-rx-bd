import { SLOTS, WEEK, formatHours, parseHours, timeLabel } from '../lib/visitingHours';

const DEFAULT = { from: 18 * 60, to: 21 * 60, open: [0, 1, 2, 3, 4, 5] }; // every day but Friday

/** Visiting hours picked from drop-downs and day buttons; stored as the Bangla line printed on the pad. */
export default function VisitingHoursInput({ id, value, onChange }: { id?: string; value: string; onChange: (v: string) => void }) {
  const cur = parseHours(value) ?? DEFAULT;
  const set = (patch: Partial<typeof cur>) => { const n = { ...cur, ...patch }; onChange(formatHours(n.from, n.to, n.open)); };
  const toggleDay = (i: number) => set({ open: cur.open.includes(i) ? cur.open.filter((d) => d !== i) : [...cur.open, i] });
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <select id={id} className="field font-bn" aria-label="From" value={cur.from} onChange={(e) => set({ from: +e.target.value })}>
          {SLOTS.map((s) => <option key={s} value={s}>{timeLabel(s)}</option>)}
        </select>
        <select className="field font-bn" aria-label="To" value={cur.to} onChange={(e) => set({ to: +e.target.value })}>
          {SLOTS.map((s) => <option key={s} value={s}>{timeLabel(s)}</option>)}
        </select>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Days the doctor sits">
        {WEEK.map((d, i) => (
          <button key={d.full} type="button" onClick={() => toggleDay(i)} aria-pressed={cur.open.includes(i)} title={d.full}
            className={`rounded-full px-2.5 py-0.5 font-bn text-xs ring-1 ${cur.open.includes(i) ? 'bg-teal-700 text-white ring-teal-700' : 'bg-white text-slate-500 ring-slate-300 hover:bg-teal-50'}`}>
            {d.short}
          </button>
        ))}
      </div>
      <p className="mt-1 text-[11px] text-slate-400">Pick the days you sit. Prints: <span className="font-bn">{value || formatHours(cur.from, cur.to, cur.open)}</span></p>
    </div>
  );
}
