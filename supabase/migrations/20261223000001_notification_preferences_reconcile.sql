-- Reconciles notification preferences for databases where the notifications
-- migration was not applied or where PostgREST's schema cache is stale.
create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  attendance boolean not null default true,
  session boolean not null default true,
  assessment boolean not null default true,
  progress boolean not null default true,
  goal boolean not null default true,
  push_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences
  add column if not exists attendance boolean not null default true,
  add column if not exists session boolean not null default true,
  add column if not exists assessment boolean not null default true,
  add column if not exists progress boolean not null default true,
  add column if not exists goal boolean not null default true,
  add column if not exists push_enabled boolean not null default true,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.notification_preferences enable row level security;

create or replace function public.set_notification_preferences_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_notification_preferences_updated_at
  on public.notification_preferences;
create trigger set_notification_preferences_updated_at
before update on public.notification_preferences
for each row execute function public.set_notification_preferences_updated_at();

drop policy if exists "Users manage own preferences" on public.notification_preferences;
drop policy if exists "Users read own preferences" on public.notification_preferences;
drop policy if exists "Users insert own preferences" on public.notification_preferences;
drop policy if exists "Users update own preferences" on public.notification_preferences;

create policy "Users read own preferences"
on public.notification_preferences
for select
to authenticated
using (user_id = auth.uid());

create policy "Users insert own preferences"
on public.notification_preferences
for insert
to authenticated
with check (user_id = auth.uid());

create policy "Users update own preferences"
on public.notification_preferences
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

grant select, insert, update on public.notification_preferences to authenticated;

notify pgrst, 'reload schema';
