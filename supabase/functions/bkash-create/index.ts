import { createClient } from 'npm:@supabase/supabase-js@2';
import { createPayment, PRICE_BDT } from '../_shared/bkash.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: { user } } = await createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } }).auth.getUser();
    if (!user) return json({ error: 'Sign in first' }, 401);

    // A stored agreement means a renewal; otherwise the first payment also creates the agreement
    const { data: sub } = await admin.from('subscriptions').select('bkash_agreement_id').eq('user_id', user.id).maybeSingle();
    const agreementID = sub?.bkash_agreement_id ?? undefined;
    const mode = agreementID ? '0001' : '0011';
    const invoice = `RX${Date.now()}${user.id.slice(0, 4)}`;

    const r = await createPayment({ mode, payerReference: user.id.slice(0, 20), invoice, agreementID, callbackURL: `${url}/functions/v1/bkash-callback` });
    if (!r.bkashURL || !r.paymentID) return json({ error: r.statusMessage ?? 'bKash did not start the payment' }, 502);

    await admin.from('payments').insert({ user_id: user.id, amount_bdt: PRICE_BDT, status: 'pending', bkash_payment_id: r.paymentID, invoice, mode });
    return json({ bkashURL: r.bkashURL });
  } catch (e) {
    console.error(e);
    return json({ error: 'Could not start the payment' }, 500);
  }
});
