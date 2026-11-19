-- If someone registers with another doctor's BMDC number, the real doctor is locked out (bmdc is unique).
-- The owner frees the number: the squatting account keeps working but its BMDC becomes 'released-<id>', so the
-- real doctor can register. The old value is kept in audit so it can be undone.
create table public.bmdc_audit (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  old_bmdc text not null,
  released_by uuid not null,
  released_at timestamptz not null default now()
);
alter table public.bmdc_audit enable row level security; -- no policies: invisible to clients

create function public.admin_release_bmdc(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare old text;
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  select bmdc into old from public.profiles where id = target;
  if old is null then raise exception 'No such doctor'; end if;
  insert into public.bmdc_audit (user_id, old_bmdc, released_by) values (target, old, auth.uid());
  update public.profiles set bmdc = 'released-' || left(target::text, 8) where id = target;
end $$;
revoke all on function public.admin_release_bmdc(uuid) from public, anon;
grant execute on function public.admin_release_bmdc(uuid) to authenticated;
