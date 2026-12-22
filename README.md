# AdultPulse

AdultPulse is an Expo/React Native adult-literacy learning management application for learners, trainers, and administrators.

## Implemented areas

- Splash and welcome flows
- Supabase registration, login, password reset, sessions, and logout
- Role-aware dashboards
- Learner, trainer, and learning-centre management
- Attendance entry/history and Supabase Realtime updates
- Literacy assessments
- Learning progress and activities
- Goals, achievements, and notifications
- Analytics and PDF report export
- Learner profiles and permission-aware editing
- Android/iOS responsive UI and offline connection banner

## Requirements

- Node.js 22.13.0 or a supported newer LTS (recommended for the current Expo tooling)
- npm
- Expo CLI through `npx expo`
- A Supabase project for live backend functionality
- Android/iOS tooling or an Expo-compatible device/emulator

## Local setup

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Copy the environment template:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Set the public Supabase URL and publishable/anon key in `.env`:

   ```text
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

   Legacy projects may instead set `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

   Never place a Supabase service-role key or other secret in `EXPO_PUBLIC_*` variables or frontend source.

4. Apply the SQL migrations from `supabase/migrations/` to the target Supabase project, in filename order.

5. Start the application:

   ```powershell
   npm start
   ```

   Alternatively:

   ```powershell
   npm run android
   npm run ios
   npm run web
   ```

## Validation

```powershell
npm run typecheck
npm run lint
npm run doctor
```

## Supabase configuration

The frontend cannot demonstrate live registration/auth/database/Realtime behavior until a real Supabase project URL and public key are configured and migrations are applied.

Also verify in the Supabase project:

- Auth email/password settings and redirect URLs
- Realtime is enabled for the `attendance` and `notifications` tables
- RLS policies and table grants match the deployed schema
- Privileged roles are provisioned by an authorized administrator/server process, not public signup metadata
- Storage/backups and database password policies are configured appropriately

The registration migration has a public signup trigger that assigns `adult_learner`; privileged roles must be assigned separately.

## Android build with EAS

The repository includes `eas.json` profiles for development, preview, and production. Native identifiers are configured as:

- Android package: `com.adultpulse.app`
- iOS bundle identifier: `com.adultpulse.app`

To prepare Android builds:

1. Install/use EAS CLI:

   ```powershell
   npx eas-cli@latest login
   npx eas-cli@latest build:configure
   ```

2. Link or create the Expo/EAS project. If `eas.json`/`app.json` prompts for a project ID, use the project ID issued by Expo and add it through `eas build:configure`; do not invent or commit placeholder project credentials.

3. Configure public environment variables/secrets for the selected build profile.

4. Build Android:

   ```powershell
   npx eas-cli@latest build --platform android --profile preview
   ```

   Use `--profile production` for a production build.

Native push notifications require a compatible development build; Expo Go limitations and Android notification credentials must be considered. Run native builds on devices/emulators for permissions, printing/sharing, notifications, keyboard, and safe-area validation.

## Project structure

- `src/components` — reusable UI components
- `src/screens` — application screens
- `src/navigation` — navigation support
- `src/services` — Supabase and domain services
- `src/hooks` — reusable hooks
- `src/theme` — design tokens
- `src/types`, `src/utils`, `src/assets` — supporting code/assets
- `supabase/migrations` — database schema and RLS migrations

## Limitations

This repository may require live Supabase and Expo/EAS credentials for end-to-end verification. Static/bundle success does not prove deployed RLS, Realtime publication, native permissions, store signing, or physical-device behavior.
