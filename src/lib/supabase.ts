import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** VITE_EMAIL_LOGIN=off skips email sign-in and subscription gating (testing, until SMTP is set up) */
const loginOff = import.meta.env.VITE_EMAIL_LOGIN === 'off';

/** False when the env vars are missing or login is switched off — the app then keeps working as the local-only build */
export const cloudEnabled = Boolean(url && anonKey) && !loginOff;

export const supabase = cloudEnabled ? createClient(url!, anonKey!, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
