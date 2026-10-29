// bKash tokenized checkout helpers. Secrets are set with `supabase secrets set` and never reach the browser.
const env = (k: string) => {
  const v = Deno.env.get(k);
  if (!v) throw new Error(`Missing secret ${k}`);
  return v;
};

/** Monthly price in taka — decided here, never taken from the client */
export const PRICE_BDT = 2000;
export const PERIOD_DAYS = 30;

async function call(path: string, headers: Record<string, string>, body: unknown) {
  const res = await fetch(`${env('BKASH_BASE_URL')}/tokenized/checkout${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function token(): Promise<string> {
  const r = await call('/token/grant', { username: env('BKASH_USERNAME'), password: env('BKASH_PASSWORD') }, { app_key: env('BKASH_APP_KEY'), app_secret: env('BKASH_APP_SECRET') });
  if (!r.id_token) throw new Error(`bKash token failed: ${r.statusMessage ?? JSON.stringify(r)}`);
  return r.id_token;
}

const authed = async () => ({ Authorization: await token(), 'X-APP-Key': env('BKASH_APP_KEY') });

/** mode 0011 = agree to future charges and pay now; 0001 = pay using a stored agreement */
export async function createPayment(p: { mode: '0011' | '0001'; payerReference: string; invoice: string; callbackURL: string; agreementID?: string }) {
  return call('/create', await authed(), {
    mode: p.mode,
    payerReference: p.payerReference,
    callbackURL: p.callbackURL,
    ...(p.agreementID ? { agreementID: p.agreementID } : {}),
    amount: String(PRICE_BDT),
    currency: 'BDT',
    intent: 'sale',
    merchantInvoiceNumber: p.invoice,
  });
}

export async function executePayment(paymentID: string) {
  return call('/execute', await authed(), { paymentID });
}

/** Asks bKash for the final state — used when the customer returns twice or execute timed out */
export async function queryPayment(paymentID: string) {
  return call('/payment/status', await authed(), { paymentID });
}
