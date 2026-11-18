import { createClient } from 'npm:@supabase/supabase-js@2';
import { executePayment, PERIOD_DAYS, PRICE_BDT, queryPayment } from '../_shared/bkash.ts';

const back = (status: string) => Response.redirect(`${Deno.env.get('APP_URL')}/?bkash=${encodeURIComponent(status)}`, 302);

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const paymentID = q.get('paymentID');
  if (!paymentID) return back('failed');
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  try {
    // Only payments this server started are accepted — the callback URL itself proves nothing
    const { data: pay } = await admin.from('payments').select('id,user_id,status,amount_bdt').eq('bkash_payment_id', paymentID).maybeSingle();
    if (!pay) return back('failed');
    if (pay.status === 'completed') return back('success');
    if (q.get('status') !== 'success') {
      await admin.from('payments').update({ status: q.get('status') === 'cancel' ? 'cancelled' : 'failed' }).eq('id', pay.id);
      return back(q.get('status') ?? 'failed');
    }

    let r = await executePayment(paymentID);
    // execute can fail when it was already done (customer refreshed) — ask bKash for the real state
    if (r.transactionStatus !== 'Completed') r = await queryPayment(paymentID);
    const paid = r.transactionStatus === 'Completed' && Number(r.amount) === PRICE_BDT && r.currency === 'BDT';
    if (!paid) {
      await admin.from('payments').update({ status: 'failed' }).eq('id', pay.id);
      return back('failed');
    }

    // Only the callback that flips the row to completed extends the subscription
    const { data: won } = await admin.from('payments').update({ status: 'completed', bkash_trx_id: r.trxID }).eq('id', pay.id).neq('status', 'completed').select('id');
    if (!won?.length) return back('success');

    const { data: sub } = await admin.from('subscriptions').select('paid_until').eq('user_id', pay.user_id).maybeSingle();
    // renewing early adds a month on top of what is left
    const from = Math.max(Date.now(), sub?.paid_until ? Date.parse(sub.paid_until) : 0);
    await admin.from('subscriptions').upsert({
      user_id: pay.user_id,
      paid_until: new Date(from + PERIOD_DAYS * 86400000).toISOString(),
      ...(r.agreementID ? { bkash_agreement_id: r.agreementID } : {}),
      updated_at: new Date().toISOString(),
    });
    return back('success');
  } catch (e) {
    console.error(e);
    return back('failed');
  }
});
