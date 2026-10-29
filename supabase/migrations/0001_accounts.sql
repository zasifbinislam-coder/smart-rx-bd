-- Accounts and subscriptions only. Patient and prescription data never leave the doctor's device.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  bmdc text not null unique,
  phone text not null default '',
  terms_version text not null,
  terms_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  user_id uuid primary key references auth.users on delete cascade,
  paid_until timestamptz,
  bkash_agreement_id text,
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  bkash_trx_id text unique,
  amount_bdt integer not null,
  status text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;

-- Doctors manage their own profile; subscriptions and payments are read-only to them.
-- Only the service role (bKash edge function) writes those two tables.
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "own subscription read" on public.subscriptions for select using (auth.uid() = user_id);
create policy "own payments read" on public.payments for select using (auth.uid() = user_id);

-- Every new account gets an empty subscription row (no trial: paid_until stays null until a payment)
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.subscriptions (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
