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

/** Any element, sliced into A4/A5 sheets */
export async function nodeToPdf(node: HTMLElement, padSize: DoctorProfile['padSize']): Promise<Blob> {
  const [{ toPng }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
  const png = await toPng(node, { pixelRatio: 2, backgroundColor: '#ffffff', filter: (n) => !(n instanceof HTMLElement && n.classList.contains('no-print')) });
  const z = sizeFor(padSize);
  const heightMm = (node.offsetHeight / node.offsetWidth) * z.w;
  const pdf = new jsPDF({ unit: 'mm', format: [z.w, z.h], orientation: 'portrait', compress: true });
  pageOffsets(heightMm, z.h).forEach((y, i) => {
    if (i) pdf.addPage([z.w, z.h]);
    pdf.addImage(png, 'PNG', 0, -y, z.w, heightMm);
  });
  return pdf.output('blob');
}
