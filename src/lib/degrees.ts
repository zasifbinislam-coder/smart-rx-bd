/** Degrees offered while the doctor types on the pad; free text is still accepted. */
export const DEGREES = [
  'MBBS', 'BDS', 'BCS (Health)', 'MD', 'MS', 'MPH', 'MSc', 'PhD', 'DTM&H', 'DCH', 'DGO', 'DMU', 'DA', 'DO', 'DLO', 'D-Ortho', 'D-Derm', 'DCP',
  'FCPS (Medicine)', 'FCPS (Surgery)', 'FCPS (Gynae & Obs)', 'FCPS (Paediatrics)', 'FCPS (Orthopaedics)', 'FCPS (Ophthalmology)', 'FCPS (ENT)',
  'FCPS (Dermatology)', 'FCPS (Psychiatry)', 'FCPS (Radiology)', 'FCPS (Anaesthesiology)', 'FCPS (Cardiology)', 'FCPS (Neurology)',
  'MCPS', 'MRCP', 'MRCS', 'FRCS', 'FRCP', 'FRCOG', 'MRCOG', 'MRCPCH',
  'MD (Medicine)', 'MD (Cardiology)', 'MD (Neurology)', 'MD (Paediatrics)', 'MD (Dermatology & Venereology)', 'MD (Psychiatry)',
  'MD (Endocrinology)', 'MD (Gastroenterology)', 'MD (Nephrology)', 'MD (Radiology & Imaging)', 'MD (Pulmonology)', 'MD (Haematology)',
  'MD (Rheumatology)', 'MD (Oncology)', 'MD (Critical Care)', 'MD (Neonatology)',
  'MS (Surgery)', 'MS (Orthopaedics)', 'MS (Urology)', 'MS (Ophthalmology)', 'MS (ENT)', 'MS (Neurosurgery)', 'MS (Gynae & Obs)',
  'MPhil', 'FACS', 'FICS', 'CCD', 'BCS (Health) Cadre',
];

/** The part of the text after the last comma — the degree being typed */
export function currentToken(text: string) {
  return text.slice(text.lastIndexOf(',') + 1).trim();
}

export function suggestDegrees(text: string, limit = 8) {
  const q = currentToken(text).toLowerCase();
  if (!q) return [];
  const taken = new Set(text.split(',').slice(0, -1).map((d) => d.trim().toLowerCase()));
  const open = DEGREES.filter((d) => !taken.has(d.toLowerCase()));
  const starts = open.filter((d) => d.toLowerCase().startsWith(q));
  const inside = open.filter((d) => !starts.includes(d) && d.toLowerCase().includes(q));
  return [...starts, ...inside].slice(0, limit);
}

/** Put the picked degree in place of the one being typed, comma-separated */
export function pickDegree(text: string, degree: string) {
  const head = text.slice(0, text.lastIndexOf(',') + 1).trim();
  return (head ? `${head} ` : '') + degree + ', ';
}
