-- Public check behind the QR on a printed prescription: is this BMDC number a doctor registered with Smart Rx?
-- Returns only the name and the join date — no email, phone or subscription state — and only for an exact BMDC match.
create function public.verify_doctor(bmdc_in text) returns table (name text, bmdc text, joined timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.name, p.bmdc, p.created_at from public.profiles p where lower(p.bmdc) = lower(trim(bmdc_in)) limit 1
$$;
revoke all on function public.verify_doctor(text) from public;
grant execute on function public.verify_doctor(text) to anon, authenticated;
