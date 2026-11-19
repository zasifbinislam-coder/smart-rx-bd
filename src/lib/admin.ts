import { supabase } from './supabase';

export interface AdminDoctor {
  userId: string;
  email: string;
  name: string;
  bmdc: string;
  phone: string;
  joined: number;
  /** epoch ms; 0 when never paid */
  paidUntil: number;
}

const need = () => {
  if (!supabase) throw new Error('Cloud sign-in is not configured');
  return supabase;
};

export async function isAdmin(): Promise<boolean> {
  const { data, error } = await need().rpc('is_admin');
  if (error) throw error;
  return data === true;
}

export async function listDoctors(): Promise<AdminDoctor[]> {
  const { data, error } = await need().rpc('admin_list_doctors');
  if (error) throw error;
  return (data as Record<string, string | null>[]).map((r) => ({
    userId: r.user_id!, email: r.email ?? '', name: r.name ?? '', bmdc: r.bmdc ?? '', phone: r.phone ?? '',
    joined: Date.parse(r.joined!), paidUntil: r.paid_until ? Date.parse(r.paid_until) : 0,
  }));
}

/** Adds 30 days after a manual payment; the TrxID can only be used once */
export async function activateDoctor(userId: string, trxId: string) {
  const { error } = await need().rpc('admin_activate', { target: userId, trx: trxId });
  if (error) throw error;
}

/** Frees a BMDC number that someone else registered first; the account keeps working under a placeholder number */
export async function releaseBmdc(userId: string) {
  const { error } = await need().rpc('admin_release_bmdc', { target: userId });
  if (error) throw error;
}
