import { supabase } from './supabase';
import { SUPPORT_CONTACT } from './legal';

export type SubscriptionStatus = 'none' | 'active' | 'expired';

export interface Subscription {
  status: SubscriptionStatus;
  /** epoch ms; 0 when there has never been a paid period */
  paidUntil: number;
}

const need = () => {
  if (!supabase) throw new Error('Cloud sign-in is not configured');
  return supabase;
};

/** Emails a 6-digit code; creates the account on first use */
export async function sendCode(email: string) {
  const { error } = await need().auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true } });
  if (error) throw error;
}

export async function verifyCode(email: string, token: string) {
  const { data, error } = await need().auth.verifyOtp({ email: email.trim().toLowerCase(), token: token.trim(), type: 'email' });
  if (error) throw error;
  return data.user;
}

/** Sends the doctor to bKash to pay; they come back to the app with ?bkash=success|failed|cancel */
export async function startPayment() {
  const { data, error } = await need().functions.invoke('bkash-create');
  if (error || !data?.bkashURL) throw new Error(data?.error ?? 'Could not start the payment');
  window.location.assign(data.bkashURL);
}

export const signOut = () => supabase?.auth.signOut();

export async function currentUser() {
  return (await supabase?.auth.getUser())?.data.user ?? null;
}

/** Reads the subscription row the server maintains (payments are written only by the bKash edge function) */
export async function fetchSubscription(): Promise<Subscription> {
  const { data, error } = await need().from('subscriptions').select('paid_until').maybeSingle();
  if (error) throw error;
  const paidUntil = data?.paid_until ? Date.parse(data.paid_until) : 0;
  return { paidUntil, status: !paidUntil ? 'none' : paidUntil > Date.now() ? 'active' : 'expired' };
}

export interface CloudProfile { name: string; bmdc: string; phone: string }

export async function fetchProfile(): Promise<CloudProfile | null> {
  const { data, error } = await need().from('profiles').select('name,bmdc,phone').maybeSingle();
  if (error) throw error;
  return data;
}

export async function hasSession() {
  return Boolean((await supabase?.auth.getSession())?.data.session);
}

/** The BMDC number is unique across accounts, so one registration cannot be shared by several people */
export async function saveProfile(p: { name: string; bmdc: string; phone: string; terms: string }) {
  const { data: { user } } = await need().auth.getUser();
  if (!user) throw new Error('Not signed in');
  const { error } = await need().from('profiles').upsert({ id: user.id, name: p.name, bmdc: p.bmdc, phone: p.phone, terms_version: p.terms, terms_at: new Date().toISOString() });
  if (error) throw error.code === '23505' ? new Error(`This BMDC number is already registered to another account. If it is yours, contact us: ${SUPPORT_CONTACT}`) : error;
}
