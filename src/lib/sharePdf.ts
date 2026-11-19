import type { DoctorProfile } from '../types';
import { sizeFor } from './padTheme';

/** Start offsets (mm) of each sheet when an image `totalMm` tall is cut into sheets `pageMm` tall; a sliver under 1mm does not get a sheet of its own */
export function pageOffsets(totalMm: number, pageMm: number): number[] {
  const pages = Math.max(1, Math.ceil((totalMm - 1) / pageMm));
  return Array.from({ length: pages }, (_, i) => i * pageMm);
}

export const rxFileName = (patientName: string, date: string) => `Rx_${(patientName || 'patient').trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, '_')}_${date}.pdf`;

/** Renders the on-screen pad (not its scaled preview) to a PDF with one A4/A5 sheet per page */
export async function padToPdf(padSize: DoctorProfile['padSize']): Promise<Blob> {
  const node = document.querySelector<HTMLElement>('#print-root .rx-page');
  if (!node) throw new Error('The prescription is not on screen.');
  return nodeToPdf(node, padSize);
}

/**
 * Where the sheets of a pad `totalMm` tall start when a footer `footerMm` tall is repeated at the foot of every sheet:
 * each sheet carries `pageMm - footerMm` of the body, and the footer itself is not part of what is sliced.
 */
export function pagePlan(totalMm: number, footerMm: number, pageMm: number) {
  const bodyMm = Math.max(0, totalMm - footerMm);
  const contentMm = pageMm - footerMm;
  return { bodyMm, contentMm, offsets: pageOffsets(bodyMm, contentMm) };
}

/** Any element, sliced into A4/A5 sheets; a pad's footer bar is repeated on every sheet */
export async function nodeToPdf(node: HTMLElement, padSize: DoctorProfile['padSize']): Promise<Blob> {
  const [{ toPng }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
  const opts = { pixelRatio: 2, backgroundColor: '#ffffff', filter: (n: Node) => !(n instanceof HTMLElement && n.classList.contains('no-print')) };
  const z = sizeFor(padSize);
  const mm = (px: number) => (px / node.offsetWidth) * z.w;
  const heightMm = mm(node.offsetHeight);
  const pdf = new jsPDF({ unit: 'mm', format: [z.w, z.h], orientation: 'portrait', compress: true });
  const png = await toPng(node, opts);

  const footer = node.querySelector<HTMLElement>(':scope > footer');
  const footerMm = footer ? mm(footer.offsetHeight) : 0;
  if (!footer || heightMm <= z.h || footerMm <= 0 || footerMm > z.h / 4) {
    pageOffsets(heightMm, z.h).forEach((y, i) => {
      if (i) pdf.addPage([z.w, z.h]);
      pdf.addImage(png, 'PNG', 0, -y, z.w, heightMm);
    });
    return pdf.output('blob');
  }

  const { bodyMm, contentMm, offsets } = pagePlan(heightMm, footerMm, z.h);
  offsets.forEach((y, i) => {
    if (i) pdf.addPage([z.w, z.h]);
    pdf.addImage(png, 'PNG', 0, -y, z.w, heightMm);
    // below the end of the body the full image shows the footer itself (and any gap): blank it, then draw the footer at the foot of the sheet
    const left = bodyMm - y;
    if (left < contentMm) { pdf.setFillColor(255, 255, 255); pdf.rect(0, Math.max(0, left), z.w, z.h - Math.max(0, left), 'F'); }
    // the footer is cut out of the same capture: clip to the footer strip and place the image so the footer lands in it
    pdf.saveGraphicsState();
    pdf.rect(0, z.h - footerMm, z.w, footerMm, null);
    pdf.clip();
    pdf.discardPath();
    pdf.addImage(png, 'PNG', 0, z.h - footerMm - bodyMm, z.w, heightMm);
    pdf.restoreGraphicsState();
  });
  return pdf.output('blob');
}
