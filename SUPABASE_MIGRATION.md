# AdultPulse Supabase migration fix

Run [20261223000000_profiles_dashboard_fix.sql](./supabase/migrations/20261223000000_profiles_dashboard_fix.sql) in the Supabase SQL Editor for the target project.

## Before running

1. Open **Supabase Dashboard → SQL Editor**.
2. Confirm you selected the intended project.
3. Back up the database or use a restore point if this is production data.
4. Do not run earlier destructive migrations such as `20261222000005_attendance.sql` against an existing database; it contains a destructive attendance truncate in its current form.

## Execute

1. Open `20261223000000_profiles_dashboard_fix.sql`.
2. Paste its complete contents into SQL Editor.
3. Run the migration.
4. Open **Database → Replication** and confirm Realtime publication settings separately if required.
5. Open **API / Schema** and refresh/reload if the table/function still is not visible.
6. Restart the Expo app with cache clearing:

   ```powershell
   npx expo start --clear
   ```

## What it creates or reconciles

- `public.profiles` and expected fields:
  - `id`
  - `full_name`
  - `email`
  - `phone`
  - `role`
  - `created_at`
- Non-recursive administrator/trainer helper functions.
- Profile RLS with authenticated own-profile access and administrator management.
- Auth-user-to-profile trigger and a one-time backfill of existing auth users.
- `public.is_email_available(text)` used by registration duplicate checks.
- `public.dashboard_summary()` with the JSON keys expected by the mobile dashboard.

The dashboard function uses existing real tables when present and returns zero/empty values for unavailable optional tables. It does not generate random statistics. For Adult Learners, learner/trainer totals are restricted to 0 and attendance/progress are scoped to the linked learner where possible.

## Verification queries

Run these after migration:

```sql
select to_regclass('public.profiles');
select p.id, p.email, p.role
from public.profiles p
limit 20;

select public.dashboard_summary();
```

`dashboard_summary()` must be executed as an authenticated AdultPulse user, not only from the SQL Editor's privileged session. Check that one profile row exists for that user and that the role is valid:

```sql
select id, email, role
from auth.users u
left join public.profiles p on p.id = u.id
order by u.created_at desc
limit 20;
```

If a profile is missing, create/update it only through an authorized administrator/server process. Public signup metadata must not be used to grant privileged roles.

## Refresh PostgREST

If tables/functions exist but API queries still report missing-schema-cache errors:

1. In Supabase, use **Project Settings → API → Reload schema** if available.
2. Otherwise use **API Docs → Reload schema cache** or restart/redeploy the Supabase API.
3. Re-run the verification queries.

Never place the Supabase service-role key in an Expo `EXPO_PUBLIC_*` variable.
