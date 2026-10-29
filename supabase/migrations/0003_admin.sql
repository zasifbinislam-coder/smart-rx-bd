-- Admin panel: the site owner lists doctors and activates a month after a manual (QR) payment.
-- Admins are added by hand in the SQL editor:
--   insert into public.admins select id from auth.users where email = 'owner@example.com';
create table public.admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security; -- no policies: the table is invisible to clients

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

create function public.admin_list_doctors() returns table (user_id uuid, email text, name text, bmdc text, phone text, joined timestamptz, paid_until timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  return query
    select u.id, u.email::text, p.name, p.bmdc, p.phone, u.created_at, s.paid_until
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.subscriptions s on s.user_id = u.id
    order by u.created_at desc;
end $$;

-- One month for one bKash TrxID. The TrxID is stored in payments (unique), so the same payment cannot be credited twice.
create function public.admin_activate(target uuid, trx text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare until timestamptz;
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  trx := nullif(trim(trx), '');
  if trx is null then raise exception 'Enter the bKash TrxID'; end if;

  begin
    insert into public.payments (user_id, amount_bdt, status, bkash_trx_id, mode) values (target, 2000, 'completed', trx, 'qr');
  exception when unique_violation then
    raise exception 'This TrxID is already recorded';
  end;

  insert into public.subscriptions (user_id, paid_until, updated_at) values (target, now() + interval '30 days', now())
  on conflict (user_id) do update
    set paid_until = greatest(now(), coalesce(public.subscriptions.paid_until, now())) + interval '30 days', updated_at = now()
  returning paid_until into until;
  return until;
end $$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.admin_list_doctors() from public, anon;
revoke all on function public.admin_activate(uuid, text) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_list_doctors() to authenticated;
grant execute on function public.admin_activate(uuid, text) to authenticated;
