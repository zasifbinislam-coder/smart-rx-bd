/**
 * The QR on a printed prescription opens a public page that checks the doctor, so a pharmacist or patient can tell
 * a real Smart Rx pad from a made-up one. The link carries only the doctor's BMDC number, the patient ID and the date —
 * never a name or a medicine — and nothing about the prescription is stored on the server.
 */
export interface VerifyParams { bmdc: string; id: string; date: string }

export const verifyUrl = (origin: string, p: VerifyParams) => {
  const u = new URL('/', origin);
  u.searchParams.set('verify', p.bmdc.trim());
  if (p.id.trim()) u.searchParams.set('id', p.id.trim());
  if (/^\d{4}-\d{2}-\d{2}$/.test(p.date)) u.searchParams.set('d', p.date);
  return u.toString();
};

export function parseVerify(search: string): VerifyParams | null {
  const q = new URLSearchParams(search);
  const bmdc = (q.get('verify') ?? '').trim();
  if (!bmdc || bmdc.length > 40) return null;
  const d = q.get('d') ?? '';
  return { bmdc, id: (q.get('id') ?? '').slice(0, 20), date: /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '' };
}

/** A prescription dated before the doctor joined cannot have come from this pad */
export const issuedBeforeJoining = (date: string, joinedMs: number) => !!date && Date.parse(`${date}T23:59:59`) < joinedMs - 864e5;
