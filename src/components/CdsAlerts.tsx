import { useMemo, useState } from 'react';
import { AlertOctagon, AlertTriangle, ChevronDown, Info, ShieldCheck } from 'lucide-react';
import { useRx } from '../store/useRx';
import { runCds, type Severity } from '../lib/cds';

const STYLE: Record<Severity, { box: string; Icon: typeof Info }> = {
  danger: { box: 'border-rose-300 bg-rose-50 text-rose-900', Icon: AlertOctagon },
  warning: { box: 'border-amber-300 bg-amber-50 text-amber-900', Icon: AlertTriangle },
  info: { box: 'border-sky-200 bg-sky-50 text-sky-900', Icon: Info },
};

export default function CdsAlerts() {
  const { items, diagnoses, patient } = useRx();
  const alerts = useMemo(() => runCds(items, diagnoses, patient), [items, diagnoses, patient]);
  const [showInfo, setShowInfo] = useState(false);
  const critical = alerts.filter((a) => a.severity !== 'info');
  const info = alerts.filter((a) => a.severity === 'info');

  if (!items.length && !diagnoses.length) return null;
  return (
    <section aria-live="polite" aria-label="Clinical decision support"
      className="sticky top-[49px] z-[5] -mx-3 max-h-[40vh] space-y-1.5 overflow-y-auto bg-slate-100 px-3 py-1 lg:top-0 lg:-mx-4 lg:px-4">
      {critical.length === 0 && items.length > 0 && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">
          <ShieldCheck size={14} /> No alerts from the built-in checks (interactions, duplicates, allergy, pregnancy, age). Not exhaustive — use clinical judgement.
        </div>
      )}
      {critical.map(({ id, severity, message }) => {
        const { box, Icon } = STYLE[severity];
        return (
          <div key={id} role={severity === 'danger' ? 'alert' : undefined} className={`flex items-start gap-2 rounded-md border px-3 py-1.5 text-xs ${box}`}>
            <Icon size={14} className="mt-0.5 shrink-0" /> {message}
          </div>
        );
      })}
      {info.length > 0 && (
        <div className="rounded-md border border-sky-200 bg-sky-50/60 text-xs text-sky-900">
          <button className="flex w-full items-center gap-2 px-3 py-1.5" onClick={() => setShowInfo(!showInfo)} aria-expanded={showInfo}>
            <Info size={14} /> {info.length} clinical note{info.length > 1 ? 's' : ''}
            <ChevronDown size={14} className={`ml-auto transition ${showInfo ? 'rotate-180' : ''}`} />
          </button>
          {showInfo && (
            <ul className="space-y-1 border-t border-sky-200 px-3 py-2">
              {info.map((a) => <li key={a.id}>• {a.message}</li>)}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
