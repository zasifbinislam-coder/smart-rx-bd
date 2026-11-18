import { forwardRef } from 'react';
import { useRx } from '../store/useRx';
import { brandWithStrength, doseLine, fmtDate, formAbbr, toBnDigits } from '../lib/format';
import { sizeFor } from '../lib/padTheme';
import { chamberOf } from '../lib/chambers';

/** "1+0+1" → how many at morning / noon / night; null for free-text frequencies */
export function slotsOf(freq: string): [string, string, string] | null {
  const parts = freq.trim().split('+');
  return parts.length === 3 && parts.every((p) => /^[\d½¼.]+$/.test(p)) ? (parts as [string, string, string]) : null;
}

const SLOTS = ['সকাল', 'দুপুর', 'রাত'];

/**
 * A plain Bangla sheet for the patient: when to take each medicine, how long, and the advice. Rendered off-screen and
 * turned into a PDF to send by WhatsApp; it is not part of the printed pad.
 */
const PatientSheet = forwardRef<HTMLDivElement>(function PatientSheet(_, ref) {
  const { doctor, patient, items, advice, followUp, followUpOn, chamberId } = useRx();
  const ch = chamberOf(doctor, chamberId);
  const z = sizeFor(doctor.padSize);
  const date = toBnDigits(fmtDate(patient.date));
  return (
    <div ref={ref} className="bg-white font-bn text-slate-900" style={{ width: `${z.w}mm`, padding: '12mm 10mm', fontSize: 15 }}>
      <div className="border-b-2 pb-2" style={{ borderColor: doctor.padColor }}>
        <h1 className="text-xl font-bold" style={{ color: doctor.padColor }}>ওষুধ খাওয়ার নিয়ম</h1>
        <p className="text-sm text-slate-600">{patient.name ? `রোগী: ${patient.name} · ` : ''}তারিখ: {date} · {doctor.nameBn || doctor.name}, {ch.name}</p>
      </div>
      <table className="mt-3 w-full border-collapse text-left">
        <thead>
          <tr className="text-sm text-slate-600">
            <th className="py-1 pr-2">ওষুধ</th>
            {SLOTS.map((s) => <th key={s} className="w-[14mm] py-1 text-center">{s}</th>)}
          </tr>
        </thead>
        <tbody>
          {items.map((i) => {
            const slots = slotsOf(i.frequency);
            return (
              <tr key={i.uid} className="border-t border-slate-300 align-top break-inside-avoid">
                <td className="py-2 pr-2">
                  <div className="font-bold">{formAbbr(i.form)} {brandWithStrength(i)}</div>
                  <div className="text-[13px] text-slate-700">{doseLine(i, 'bn', 'words')}</div>
                </td>
                {slots
                  ? slots.map((n, k) => <td key={k} className="py-2 text-center text-lg font-bold">{Number(n) > 0 ? toBnDigits(n) : <span className="text-slate-300">–</span>}</td>)
                  : <td colSpan={3} className="py-2 text-center text-xs text-slate-500">{i.frequency}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
      {advice.length > 0 && (
        <section className="mt-4 break-inside-avoid">
          <h2 className="font-bold" style={{ color: doctor.padColor }}>উপদেশ</h2>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[14px]">{advice.map((a) => <li key={a}>{a}</li>)}</ul>
        </section>
      )}
      {followUp && <p className="mt-4 font-bold">পরবর্তী সাক্ষাৎ: <span className="font-normal">{followUp}{followUpOn && !followUp.includes('/') ? ` (${toBnDigits(fmtDate(followUpOn))})` : ''}</span></p>}
      <p className="mt-5 border-t border-slate-300 pt-2 text-[11px] text-slate-500">এটি ডাক্তারের প্রেসক্রিপশনের সহজ রূপ। ডাক্তারের পরামর্শ ছাড়া ওষুধ বন্ধ বা পরিবর্তন করবেন না। কোনো সমস্যা হলে ডাক্তারকে জানান।</p>
    </div>
  );
});

export default PatientSheet;
