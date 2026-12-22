do $$
begin
  create type public.adultpulse_role as enum (
    'administrator',
    'trainer',
    'adult_learner'
  );
exception
  when duplicate_object then null;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  role public.adultpulse_role not null default 'adult_learner',
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists full_name text not null default '',
  add column if not exists email text not null default '',
  add column if not exists phone text not null default '',
  add column if not exists role public.adultpulse_role not null default 'adult_learner',
  add column if not exists created_at timestamptz not null default now();

create or replace function public.adultpulse_is_administrator()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'administrator'
  );
$$;

create or replace function public.adultpulse_is_trainer()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'trainer'
  );
$$;

revoke all on function public.adultpulse_is_administrator() from public;
revoke all on function public.adultpulse_is_trainer() from public;
grant execute on function public.adultpulse_is_administrator() to authenticated;
grant execute on function public.adultpulse_is_trainer() to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users cannot modify profiles directly" on public.profiles;
drop policy if exists "Administrators can manage profiles" on public.profiles;
drop policy if exists "Staff can view profiles" on public.profiles;

create policy "Users can view own profile"
on public.profiles for select
to authenticated
using (id = auth.uid());

create policy "Administrators can manage profiles"
on public.profiles for all
to authenticated
using (public.adultpulse_is_administrator())
with check (public.adultpulse_is_administrator());

insert into public.profiles (id, full_name, email, phone, role)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  lower(u.email),
  coalesce(u.raw_user_meta_data->>'phone', ''),
  'adult_learner'
from auth.users u
on conflict (id) do update
set
  email = coalesce(nullif(public.profiles.email, ''), excluded.email),
  full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
  phone = coalesce(nullif(public.profiles.phone, ''), excluded.phone);

create or replace function public.handle_new_adultpulse_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'adult_learner'
  )
  on conflict (id) do update
  set
    email = coalesce(nullif(public.profiles.email, ''), excluded.email),
    full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
    phone = coalesce(nullif(public.profiles.phone, ''), excluded.phone);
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

create or replace function public.dashboard_summary()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  requesting_user uuid := auth.uid();
  requesting_role text := 'adult_learner';
  profile_email text;
  learner_uuid text;
  learner_count bigint := 0;
  trainer_count bigint := 0;
  today_attendance bigint := 0;
  overall_attendance numeric := 0;
  progress_average numeric := 0;
  recent_activities jsonb := '[]'::jsonb;
  upcoming_sessions jsonb := '[]'::jsonb;
begin
  if requesting_user is null then
    raise exception 'Authentication required';
  end if;

  select coalesce(role::text, 'adult_learner'), coalesce(email, '')
    into requesting_role, profile_email
  from public.profiles
  where id = requesting_user;

  if requesting_role = 'adult_learner' and to_regclass('public.learners') is not null then
    execute 'select id::text from public.learners where lower(email) = lower($1) limit 1'
      into learner_uuid
      using profile_email;
  end if;

  if requesting_role <> 'adult_learner' then
    if to_regclass('public.learners') is not null then
      execute 'select count(*) from public.learners' into learner_count;
    else
      execute $sql$select count(*) from public.profiles where role::text = 'adult_learner'$sql$ into learner_count;
    end if;

    if to_regclass('public.trainers') is not null then
      execute 'select count(*) from public.trainers' into trainer_count;
    else
      execute $sql$select count(*) from public.profiles where role::text = 'trainer'$sql$ into trainer_count;
    end if;
  end if;

  if to_regclass('public.attendance') is not null then
    if requesting_role = 'adult_learner' then
      if learner_uuid is not null then
        execute $sql$
          select count(*) from public.attendance
          where attendance_date = current_date
            and status = 'present'
            and (
              learner_id::text = $1
              or learner_id::text = $2
            )
        $sql$ into today_attendance using learner_uuid, requesting_user::text;
        execute $sql$
          select case when count(*) = 0 then 0
            else round(count(*) filter (where status in ('present', 'late'))::numeric / count(*)::numeric * 100)
          end
          from public.attendance
          where learner_id::text = $1 or learner_id::text = $2
        $sql$ into overall_attendance using learner_uuid, requesting_user::text;
      else
        execute $sql$
          select count(*) from public.attendance
          where attendance_date = current_date
            and status = 'present'
            and learner_id::text = $1
        $sql$ into today_attendance using requesting_user::text;
        execute $sql$
          select case when count(*) = 0 then 0
            else round(count(*) filter (where status in ('present', 'late'))::numeric / count(*)::numeric * 100)
          end
          from public.attendance
          where learner_id::text = $1
        $sql$ into overall_attendance using requesting_user::text;
      end if;
    else
      execute $sql$
        select count(*) from public.attendance
        where attendance_date = current_date and status = 'present'
      $sql$ into today_attendance;
      execute $sql$
        select case when count(*) = 0 then 0
          else round(count(*) filter (where status in ('present', 'late'))::numeric / count(*)::numeric * 100)
        end
        from public.attendance
      $sql$ into overall_attendance;
    end if;
  end if;

  if to_regclass('public.literacy_assessments') is not null then
    if requesting_role = 'adult_learner' and learner_uuid is not null then
      execute $sql$
        select coalesce(round(avg(
          (reading_score + writing_score + mathematics_score + vocabulary_score + comprehension_score) / 5
        )), 0)
        from public.literacy_assessments
        where learner_id::text = $1
      $sql$ into progress_average using learner_uuid;
    elsif requesting_role <> 'adult_learner' then
      execute $sql$
        select coalesce(round(avg(
          (reading_score + writing_score + mathematics_score + vocabulary_score + comprehension_score) / 5
        )), 0)
        from public.literacy_assessments
      $sql$ into progress_average;
    end if;
  elsif to_regclass('public.learner_progress') is not null then
    if requesting_role = 'adult_learner' then
      execute $sql$
        select coalesce(round(avg(progress_percent)), 0)
        from public.learner_progress
        where learner_id::text = $1 or learner_id::text = $2
      $sql$ into progress_average using learner_uuid, requesting_user::text;
    else
      execute $sql$
        select coalesce(round(avg(progress_percent)), 0)
        from public.learner_progress
      $sql$ into progress_average;
    end if;
  end if;

  if to_regclass('public.activities') is not null then
    if requesting_role = 'adult_learner' then
      execute $sql$
        select coalesce(jsonb_agg(jsonb_build_object('title', title, 'createdAt', created_at) order by created_at desc), '[]'::jsonb)
        from (
          select title, created_at
          from public.activities
          where user_id::text = $1
          order by created_at desc
          limit 8
        ) recent
      $sql$ into recent_activities using requesting_user::text;
    else
      execute $sql$
        select coalesce(jsonb_agg(jsonb_build_object('title', title, 'createdAt', created_at) order by created_at desc), '[]'::jsonb)
        from (
          select title, created_at
          from public.activities
          order by created_at desc
          limit 8
        ) recent
      $sql$ into recent_activities;
    end if;
  elsif to_regclass('public.learning_activities') is not null then
    execute $sql$
      select coalesce(jsonb_agg(jsonb_build_object('title', title, 'createdAt', created_at) order by created_at desc), '[]'::jsonb)
      from (
        select title, created_at
        from public.learning_activities
        where active = true
        order by created_at desc
        limit 8
      ) recent
    $sql$ into recent_activities;
  end if;

  if to_regclass('public.learning_sessions') is not null then
    execute $sql$
      select coalesce(jsonb_agg(jsonb_build_object('title', title, 'startsAt', starts_at) order by starts_at asc), '[]'::jsonb)
      from (
        select title, starts_at
        from public.learning_sessions
        where starts_at >= now()
        order by starts_at asc
        limit 8
      ) upcoming
    $sql$ into upcoming_sessions;
  end if;

  return jsonb_build_object(
    'role', requesting_role,
    'totalLearners', learner_count,
    'totalTrainers', trainer_count,
    'todayAttendance', today_attendance,
    'overallAttendancePercent', coalesce(overall_attendance, 0),
    'learnerProgressPercent', coalesce(progress_average, 0),
    'recentActivities', recent_activities,
    'upcomingSessions', upcoming_sessions
  );
end;
$$;

revoke all on function public.dashboard_summary() from public;
grant execute on function public.dashboard_summary() to authenticated;
