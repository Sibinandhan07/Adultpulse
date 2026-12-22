alter table public.attendance drop constraint if exists attendance_learner_id_fkey;
truncate table public.attendance;

alter table public.attendance
  alter column learner_id type uuid using learner_id::uuid;

alter table public.attendance
  add constraint attendance_learner_id_fkey
  foreign key (learner_id) references public.learners(id) on delete cascade;

alter table public.learning_sessions
  add column if not exists learning_centre_id bigint
  references public.learning_centres(id) on delete set null,
  add column if not exists session_date date,
  add column if not exists status text not null default 'scheduled';

update public.learning_sessions
set session_date = starts_at::date
where session_date is null;

alter table public.learning_sessions
  alter column session_date set not null;

alter table public.attendance
  add column if not exists session_id bigint
  references public.learning_sessions(id) on delete cascade;

alter table public.attendance
  alter column session_id set not null;

create unique index if not exists attendance_learner_session_unique
  on public.attendance (learner_id, session_id);

alter table public.attendance replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'attendance'
  ) then
    alter publication supabase_realtime add table public.attendance;
  end if;
end;
$$;

alter table public.attendance enable row level security;

drop policy if exists "Staff read attendance" on public.attendance;
create policy "Staff read attendance"
on public.attendance for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('administrator', 'trainer')
  )
);

drop policy if exists "Authorized staff manage attendance" on public.attendance;
create policy "Authorized staff manage attendance"
on public.attendance for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('administrator', 'trainer')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('administrator', 'trainer')
  )
);

alter table public.learning_sessions enable row level security;

drop policy if exists "Staff read sessions" on public.learning_sessions;
create policy "Staff read sessions"
on public.learning_sessions for select to authenticated
using (true);

drop policy if exists "Authorized staff manage sessions" on public.learning_sessions;
create policy "Authorized staff manage sessions"
on public.learning_sessions for all to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('administrator', 'trainer')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('administrator', 'trainer')
  )
);

create or replace function public.attendance_percentage(target_learner uuid)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select case
    when count(*) = 0 then 0
    else round(
      (count(*) filter (where status in ('present', 'late'))::numeric /
       count(*)::numeric) * 100,
      1
    )
  end
  from public.attendance
  where learner_id = target_learner;
$$;

revoke all on function public.attendance_percentage(uuid) from public;
grant execute on function public.attendance_percentage(uuid) to authenticated;
