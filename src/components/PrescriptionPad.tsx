import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlertTriangle, Pencil } from 'lucide-react';
import { isSampleDoctor, useRx } from '../store/useRx';
import { chamberOf } from '../lib/chambers';
import { layoutFor, padVars, sizeFor } from '../lib/padTheme';
import { AGE_UNIT_LABEL, doseLine, fmtDate, formAbbr, shortGeneric, toBnDigits } from '../lib/format';
import { cloudEnabled } from '../lib/supabase';
import { verifyUrl } from '../lib/verifyLink';
import type { RxItem } from '../types';

const mmToPx = (mm: number) => (mm * 96) / 25.4;

/** "Seclo 20" + "20 mg" → "Seclo 20 mg"; "Napa Extend" + "665 mg" → "Napa Extend 665 mg" */
function brandWithStrength({ brand, strength: s }: RxItem) {
  if (!s || s === 'Herbal' || brand.includes(s)) return brand;
  // Combination / per-volume strengths: only spell them out when the brand name carries no number of its own, and
  // never for 4+ ingredient products (multivitamins) where nobody writes the strength on a prescription
  if (s.split('+').length > 3) return brand;
  if (/[+/]/.test(s)) return /\d/.test(brand) ? brand : `${brand} ${s}`;
  const num = s.match(/^[\d.]+/)?.[0];
  const re = num && new RegExp(`\\b${num.replace('.', '\\.')}\\b`);
  return re && re.test(brand) ? brand.replace(re, s) : `${brand} ${s}`;
}

export default function PrescriptionPad({ onEditPad }: { onEditPad: () => void }) {
  const { doctor, patient, diagnoses, items, investigations, advice, followUp, followUpOn, chamberId } = useRx();
  const ch = chamberOf(doctor, chamberId);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [pageH, setPageH] = useState(1123);
  const size = sizeFor(doctor.padSize);
  // QR to the doctor check page; only for a registered doctor and only when cloud sign-in exists to answer it
  const [qr, setQr] = useState('');
  const showQr = cloudEnabled && doctor.verifyQr !== false && !isSampleDoctor(doctor);
  useEffect(() => {
    if (!showQr) return setQr('');
    let live = true;
    void import('qrcode').then(({ default: QR }) => QR.toDataURL(verifyUrl(location.origin, { bmdc: doctor.bmdc, id: patient.pid, date: patient.date }), { margin: 0, width: 220, errorCorrectionLevel: 'M' }))
      .then((u) => { if (live) setQr(u); }).catch(() => { if (live) setQr(''); });
    return () => { live = false; };
  }, [showQr, doctor.bmdc, patient.pid, patient.date]);
  const bn = doctor.rxLang === 'bn';
  const num = (n: number) => (bn ? toBnDigits(String(n)) : String(n));

  useLayoutEffect(() => {
    const wrap = wrapRef.current, page = pageRef.current;
    if (!wrap || !page) return;
    const ro = new ResizeObserver(() => {
      setScale(Math.min(1, (wrap.clientWidth - 2) / mmToPx(size.w)));
      setPageH(page.offsetHeight);
    });
    ro.observe(wrap);
    ro.observe(page);
    return () => ro.disconnect();
  }, [size.w]);

  // the browser's paper size for printing follows the pad size
  useEffect(() => {
    const el = document.getElementById('rx-page-size') ?? Object.assign(document.createElement('style'), { id: 'rx-page-size' });
    el.textContent = `@page { size: ${doctor.padSize === 'a5' ? 'A5' : 'A4'}; margin: 10mm 0; } @page :first { margin-top: 0; }`;
    document.head.appendChild(el);
  }, [doctor.padSize]);

  const vitals = [
    ['BP', patient.bp && `${patient.bp} mmHg`], ['Pulse', patient.pulse && `${patient.pulse}/min`],
    ['Temp', patient.temp && `${patient.temp}°F`], ['Wt', patient.weight && `${patient.weight} kg`], ['SpO₂', patient.spo2 && `${patient.spo2}%`],
  ].filter(([, v]) => v) as [string, string][];
  const complaints = patient.complaints.split('\n').map((s) => s.trim()).filter(Boolean);
  const exam = patient.examination.split('\n').map((s) => s.trim()).filter(Boolean);
  const history = patient.history.split('\n').map((s) => s.trim()).filter(Boolean);
  const sex = patient.gender === 'Female' && patient.pregnant ? 'Female (Pregnant)' : patient.gender;

  const layout = layoutFor(doctor.padStyle);
  return (
    <>
      {isSampleDoctor(doctor) && !doctor.prePrintedPad && (
        <div className="no-print mb-3 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle size={14} className="shrink-0" />
          <span className="flex-1">The pad shows <b>sample</b> doctor details and BMDC number. Enter your own before printing.</span>
          <button className="btn-outline py-1 text-xs" onClick={onEditPad}>Set up pad</button>
        </div>
      )}
      <div ref={wrapRef} className="print-flat w-full">
        <div className="rx-scale origin-top-left" style={{ transform: `scale(${scale})`, height: pageH * scale }}>
          <div id="print-root">
            <div ref={pageRef} className="rx-page relative flex flex-col shadow-lg ring-1 ring-slate-200" style={padVars(doctor)}>
              {doctor.prePrintedPad ? (
                <div style={{ height: `${doctor.prePrintedTopMm}mm` }} />
              ) : (
                <header className={`group relative flex gap-6 ${layout.header} ${layout.filled ? 'rx-header-filled' : ''}`}>
                  <div className={`${layout.left} ${doctor.logo && doctor.padStyle !== 'centered' ? 'flex items-center gap-3' : ''}`}>
                    {doctor.logo && <img src={doctor.logo} alt="" className="mx-auto mb-1 w-auto max-w-[45mm] shrink-0 object-contain" style={{ height: `${doctor.logoMm}mm` }} />}
                    <div>
                      <h1 className={`${layout.names || 'font-sans'} text-[22px] leading-tight font-bold text-(--rx-ink)`}>{doctor.name}</h1>
                      <p className="font-sans text-[12.5px] font-medium text-slate-700">{doctor.degrees}</p>
                      <p className="font-sans text-[12.5px] text-slate-600">{doctor.specialty}</p>
                      <p className="mt-0.5 font-sans text-[11.5px] font-semibold text-slate-700">BMDC Reg. No: {doctor.bmdc}</p>
                    </div>
                  </div>
                  <div className={layout.right}>
                    <h2 className="text-[19px] leading-tight font-bold text-(--rx-ink)">{doctor.nameBn}</h2>
                    <p className="text-[12.5px] font-semibold text-slate-700">{ch.name}</p>
                    <p className={`text-[11.5px] text-slate-600 ${layout.right ? 'max-w-[80mm]' : ''}`}>{ch.address}</p>
                    {ch.phone && <p className="text-[11.5px] text-slate-600">মোবাইল: {ch.phone}</p>}
                  </div>
                  <button onClick={onEditPad} className="no-print absolute top-2 right-2 hidden items-center gap-1 rounded bg-white/90 px-2 py-1 font-sans text-xs text-slate-600 shadow ring-1 ring-slate-200 group-hover:flex">
                    <Pencil size={12} /> Edit pad
                  </button>
                </header>
              )}

              {/* Patient bar */}
              <div className="mx-(--rx-mx) mt-[3mm] grid grid-cols-[1fr_auto_auto_auto_auto] gap-x-6 border-b border-slate-300 pb-[2mm] font-sans text-[12.5px]">
                <Field label="Name" value={patient.name} />
                <Field label="ID" value={patient.pid} />
                <Field label="Age" value={patient.age && `${patient.age} ${AGE_UNIT_LABEL[patient.ageUnit].en}`} />
                <Field label="Sex" value={sex} />
                <Field label="Date" value={fmtDate(patient.date)} />
              </div>

              {/* Body */}
              <div className="mx-(--rx-mx) grid flex-1 grid-cols-[var(--rx-side)_1fr]">
                <aside className="space-y-[4mm] border-r border-slate-300 py-[4mm] pr-[4mm] text-[12px] leading-snug">
                  <Block title="C/C" lines={complaints} />
                  <Block title="H/O" lines={history} />
                  {(vitals.length > 0 || exam.length > 0) && (
                    <div>
                      <h4 className="font-sans text-[12px] font-bold text-(--rx-ink)">O/E</h4>
                      <ul className="mt-0.5 space-y-px">
                        {vitals.map(([k, v]) => <li key={k}><span className="font-sans text-slate-500">{k}:</span> <span className="font-sans">{v}</span></li>)}
                        {exam.map((l, i) => <li key={i}>{l}</li>)}
                      </ul>
                    </div>
                  )}
                  <Block title="Dx" lines={diagnoses.map((d) => (d.icd ? `${d.name} (${d.icd})` : d.name))} bold />
                  <Block title="Ix" lines={investigations} />
                  {patient.allergies && <Block title="Drug allergy" lines={[patient.allergies]} danger />}
                </aside>

                <main className="flex flex-col py-[4mm] pl-[6mm]">
                  <div className="font-serif text-[34px] leading-none font-bold text-(--rx-ink)">℞</div>
                  <ol className="mt-[3mm] space-y-[3.2mm]">
                    {items.map((i, idx) => (
                      <li key={i.uid} className="grid grid-cols-[7mm_1fr] break-inside-avoid">
                        <span className="text-[13.5px] font-semibold">{num(idx + 1)}.</span>
                        <div>
                          <p className="font-sans text-[13.5px] leading-tight">
                            <span className="text-slate-600">{formAbbr(i.form)}</span> <span className="font-bold">{brandWithStrength(i)}</span>
                            {doctor.showGeneric && i.generic && <span className="ml-1.5 text-[10.5px] text-slate-500 italic">({shortGeneric(i.generic)})</span>}
                          </p>
                          <p className="mt-0.5 text-[13px] text-slate-800">{doseLine(i, doctor.rxLang, doctor.doseStyle)}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                  {items.length === 0 && (
                    <p className="no-print mt-8 text-center font-sans text-sm text-slate-300">Medicines you tick will appear here</p>
                  )}

                  {advice.length > 0 && (
                    <section className="mt-[7mm] break-inside-avoid">
                      <h4 className="text-[13.5px] font-bold text-(--rx-ink) underline underline-offset-4">{bn ? 'উপদেশ' : 'Advice'}</h4>
                      <ul className="mt-[1.5mm] list-disc space-y-0.5 pl-5 text-[12.5px]">
                        {advice.map((a) => <li key={a}>{a}</li>)}
                      </ul>
                    </section>
                  )}

                  <div className="mt-auto flex items-end justify-between pt-[10mm]">
                    <p className="text-[13px]">
                      {followUp && (<><span className="font-bold text-(--rx-ink)">{bn ? 'পরবর্তী সাক্ষাৎ:' : 'Follow-up:'}</span> {followUp}{followUpOn && !followUp.includes('/') && ` (${bn ? toBnDigits(fmtDate(followUpOn)) : fmtDate(followUpOn)})`}</>)}
                    </p>
                    {qr && <img src={qr} alt="Verify this doctor" className="mr-auto ml-4 size-[17mm] shrink-0" />}
                    <div className="w-[55mm] border-t border-slate-500 pt-1 text-center font-sans text-[11px] text-slate-600">Signature</div>
                  </div>
                </main>
              </div>

              {!doctor.prePrintedPad && (
                <footer className={`mt-[4mm] flex items-center justify-between px-(--rx-mx) py-[2.5mm] text-[11px] ${layout.footer}`}>
                  <span>চেম্বার: {ch.name}</span>
                  <span>সময়: {ch.visitingHours}</span>
                </footer>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <p className="min-w-0 break-words">
      <span className="text-slate-500">{label}:</span> <span className="font-semibold">{value || ' '.repeat(8)}</span>
    </p>
  );
}

function Block({ title, lines, bold, danger }: { title: string; lines: string[]; bold?: boolean; danger?: boolean }) {
  if (!lines.length) return null;
  return (
    <div>
      <h4 className={`font-sans text-[12px] font-bold ${danger ? 'text-rose-700' : 'text-(--rx-ink)'}`}>{title}</h4>
      <ul className={`mt-0.5 space-y-px ${bold ? 'font-semibold' : ''}`}>
        {lines.map((l, i) => <li key={i}>• {l}</li>)}
      </ul>
    </div>
  );
}
