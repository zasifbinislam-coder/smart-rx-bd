import { useRef, useState } from 'react';
import { Download, FileText, MessageCircle } from 'lucide-react';
import PatientSheet from './PatientSheet';
import Modal from './Modal';
import { useRx } from '../store/useRx';
import { nodeToPdf, padToPdf, rxFileName } from '../lib/sharePdf';
import { whatsappNumber } from '../lib/followUps';

/** Sends the prescription to the patient as a PDF: download it, or hand it to WhatsApp */
export default function ShareModal({ open, onClose, allow }: { open: boolean; onClose: () => void; allow: () => boolean }) {
  const { patient, doctor, items } = useRx();
  const [busy, setBusy] = useState<'pdf' | 'wa' | 'sheet' | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const wa = whatsappNumber(patient.phone);
  const name = rxFileName(patient.name, patient.date);

  const download = (blob: Blob, sheet = false) => {
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href: url, download: sheet ? name.replace(/^Rx_/, 'Instructions_') : name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const run = async (kind: 'pdf' | 'wa' | 'sheet') => {
    if (!allow()) return;
    setBusy(kind); setNote(null);
    try {
      let blob: Blob;
      if (kind === 'sheet') {
        // the sheet is mounted off-screen only while it is being made — wait for it to paint
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (!sheetRef.current) throw new Error('The sheet is not ready.');
        blob = await nodeToPdf(sheetRef.current, doctor.padSize);
      } else blob = await padToPdf(doctor.padSize);
      const text = `আপনার প্রেসক্রিপশন — ${doctor.name}`;
      if (kind === 'pdf' || kind === 'sheet') { download(blob, kind === 'sheet'); return setNote({ tone: 'ok', text: 'PDF saved to your Downloads.' }); }
      const file = new File([blob], name, { type: 'application/pdf' });
      // phones and some browsers can hand the file straight to WhatsApp
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text }).catch((e) => { if (e?.name !== 'AbortError') throw e; });
        return;
      }
      download(blob);
      window.open(`https://wa.me/${wa ?? ''}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      setNote({ tone: 'ok', text: 'PDF saved. In the WhatsApp chat that opened, attach it from your Downloads and send.' });
    } catch (e) {
      console.error('Share failed', e);
      setNote({ tone: 'error', text: 'Could not make the PDF. Use Print → Save as PDF instead.' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal open={open} onClose={() => { setNote(null); onClose(); }} title="Send to patient · পাঠান" width="max-w-md">
      <div className="space-y-3 text-sm text-slate-700">
        <p>The prescription as it appears on the pad{patient.name ? <> for <b>{patient.name}</b></> : ''}, as a PDF.</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={!!busy} onClick={() => void run('pdf')}><Download size={16} /> {busy === 'pdf' ? 'Making PDF…' : 'Download PDF'}</button>
          <button className="btn-outline" disabled={!!busy || !items.length} onClick={() => void run('sheet')} title="A simple Bangla sheet: which medicine, when, for how long"><FileText size={16} /> {busy === 'sheet' ? 'Making sheet…' : 'Patient sheet (বাংলা)'}</button>
          <button className="btn-outline" disabled={!!busy} onClick={() => void run('wa')}><MessageCircle size={16} /> {busy === 'wa' ? 'Making PDF…' : 'WhatsApp'}</button>
        </div>
        <p className="text-xs text-slate-500">{wa ? `WhatsApp opens for ${patient.phone}.` : 'No valid mobile number on the patient — WhatsApp opens without a chat, pick the patient there.'}</p>
        <p className="text-xs text-slate-400">The PDF carries the patient's details. Send it only to the patient or their guardian.</p>
        {note && <p role={note.tone === 'error' ? 'alert' : 'status'} className={`text-xs ${note.tone === 'error' ? 'text-rose-700' : 'text-emerald-700'}`}>{note.text}</p>}
      </div>
      {busy === 'sheet' && <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0 }}><PatientSheet ref={sheetRef} /></div>}
    </Modal>
  );
}
