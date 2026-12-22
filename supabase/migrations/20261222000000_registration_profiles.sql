create type if not exists public.adultpulse_role as enum (
  'administrator',
  'trainer',
  'adult_learner'
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  role public.adultpulse_role not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
on public.profiles for select
using ((select auth.uid()) = id);

create policy "Users cannot modify profiles directly"
on public.profiles for all
using (false)
with check (false);

create or replace function public.handle_new_adultpulse_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role public.adultpulse_role;
begin
  begin
    requested_role := coalesce(
      (new.raw_user_meta_data->>'role')::public.adultpulse_role,
      'adult_learner'
    );
  exception when invalid_text_representation then
    requested_role := 'adult_learner';
  end;

  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    requested_role
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_adultpulse on auth.users;
create trigger on_auth_user_created_adultpulse
after insert on auth.users
for each row execute function public.handle_new_adultpulse_user();

create or replace function public.is_email_available(requested_email text)
returns boolean
language sql
security definer
set search_path = public, auth
as $$
  select not exists (
    select 1
    from auth.users
    where lower(email) = lower(trim(requested_email))
  );
$$;

revoke all on function public.is_email_available(text) from public;
grant execute on function public.is_email_available(text) to anon, authenticated;
