alter table public.learning_centres
  add column if not exists address text,
  add column if not exists contact_phone text,
  add column if not exists status text not null default 'active'
    check (status in ('active', 'inactive')),
  add column if not exists updated_at timestamptz not null default now();

alter table public.attendance
  add column if not exists learning_centre_id bigint
  references public.learning_centres(id) on delete set null;

create index if not exists attendance_centre_date_idx
  on public.attendance (learning_centre_id, attendance_date);

create or replace function public.learning_centre_summary()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('administrator', 'trainer')
  ) then
    raise exception 'Not authorized';
  end if;

  return (
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'address', c.address,
        'contactPhone', c.contact_phone,
        'status', c.status,
        'learnerCount', (
          select count(*) from public.learners l
          where l.learning_centre_id = c.id
        ),
        'trainerCount', (
          select count(*) from public.trainers t
          where t.learning_centre_id = c.id
        ),
        'todayAttendancePercent', (
          select case
            when count(*) = 0 then 0
            else round(
              count(*) filter (where status = 'present')::numeric /
              count(*)::numeric * 100
            )
          end
          from public.attendance a
          where a.learning_centre_id = c.id
            and a.attendance_date = current_date
        )
      ) order by c.name
    ), '[]'::jsonb)
    from public.learning_centres c
  );
end;
$$;

revoke all on function public.learning_centre_summary() from public;
grant execute on function public.learning_centre_summary() to authenticated;
