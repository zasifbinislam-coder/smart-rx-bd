-- bKash tokenized checkout: one row per payment attempt, written only by the edge functions (service role)
alter table public.payments
  add column bkash_payment_id text unique,
  add column invoice text,
  add column mode text not null default '0011';
alter table public.payments alter column amount_bdt set not null;
