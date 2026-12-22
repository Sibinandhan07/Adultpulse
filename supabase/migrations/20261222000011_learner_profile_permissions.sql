drop policy if exists "Learners can read own learner record" on public.learners;
create policy "Learners can read own learner record"
on public.learners for select to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and lower(p.email) = lower(public.learners.email)
  )
);

drop policy if exists "Learners can update permitted own learner fields" on public.learners;
create policy "Learners can update permitted own learner fields"
on public.learners for update to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and lower(p.email) = lower(public.learners.email)
  )
)
with check (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and lower(p.email) = lower(public.learners.email)
  )
);
