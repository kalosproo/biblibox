# Biblibox

Biblibox is a Next.js collection for movies, series and anime. Supabase handles identity, storage and access to user data. TMDB supplies title information and artwork.

## Run locally

Use Node 24.

```sh
npm ci
npm run dev
```

Copy [`.env.example`](.env.example) to `.env.local`. Local pages use `http://localhost:3000` by default. Account actions and title browsing require configured services.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical site origin, such as `https://your-biblibox.example` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase key beginning with `sb_publishable_` |
| `SUPABASE_SECRET_KEY` | Server-only Supabase key beginning with `sb_secret_` |
| `TMDB_READ_ACCESS_TOKEN` | Server-only TMDB API Read Access Token |
| `CRON_SECRET` | Random value used by Vercel to authorize title refresh |
| `AUTH_RATE_LIMIT_SECRET` | Server-only random value with at least 32 characters, used to hash login-limit identifiers |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase web app API key for the Biblibox Firebase project |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase web app identifiers from Project Settings |
| `ANILIST_ENABLED` | `false` unless AniList grants written permission for this tracker |

## Set up production services

1. Create a Supabase project. Use the Supabase CLI to run `supabase link --project-ref <ref>` and `supabase db push`. Copy the project URL, publishable key and secret key into the corresponding environment variables. Migrations create the avatar bucket and its policies. [Supabase migrations and deployment](https://supabase.com/docs/guides/deployment/database-migrations)
2. In Firebase project `biblibox-1`, enable Google under Authentication → Sign-in method and add `biblibox.vercel.app` to Authentication → Settings → Authorized domains. Add `localhost` if you test locally. Set the Firebase web configuration in Vercel. Google identity is verified by the server, then the user receives a one-time Biblibox link by email through Firebase. Use Firebase as the Google provider and disable any legacy Google provider in Supabase for this app. [Firebase Google setup](https://firebase.google.com/docs/auth/web/google-signin)
3. Enable email-link sign-in in Firebase Authentication and authorize the Vercel hostname. Biblibox asks Supabase to generate a single-use signup, sign-in or recovery token on the server. Firebase delivers the link, and the user confirms it on Biblibox. Check your Firebase email-link quota before opening registration. [Firebase email limits](https://firebase.google.com/docs/auth/limits)
4. Obtain a TMDB API Read Access Token for non-commercial use and set `TMDB_READ_ACCESS_TOKEN`. [TMDB API FAQ](https://developer.themoviedb.org/docs/faq)
5. Import the repository into Vercel, set the variables and deploy. Use the same canonical origin in Vercel and Supabase. The daily title refresh is declared in `vercel.json` and Vercel sends the `CRON_SECRET` bearer credential. [Vercel cron management](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs)
6. On an Indian mobile network, test TMDB search and posters, then measure LCP and CLS on the deployed URL at 360 px. Targets are under 2.5 seconds and 0.1 respectively. Verify Add to Home Screen and offline fallback on your target mobile browsers.

Keep AniList disabled unless you have written permission. [AniList API terms](https://docs.anilist.co/guide/terms-of-use)

Biblibox accepts up to 30 auth attempts per network address, 8 per normalized account address, and 30 confirmation submissions per network address in each 15-minute window. A separate database counter enforces each limit across app instances. Generate `AUTH_RATE_LIMIT_SECRET` from at least 32 random bytes before deploying. Outside Vercel, network limits use a shared bucket because the app has no trusted proxy header configured. Keep Supabase’s native Auth rate limits active for requests to its API, and Firebase’s native abuse protection active for its sign-in endpoints. [Supabase Auth limits](https://supabase.com/docs/guides/auth/rate-limits) · [Firebase Authentication limits](https://firebase.google.com/docs/auth/limits)

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Vitest runs schema and privacy tests in embedded PostgreSQL with Supabase role and schema fixtures. For the real local Supabase stack, install Docker and the Supabase CLI, then run `supabase db start`, `supabase db reset --local` and `supabase test db`. To regenerate database types against a provisioned project, run `supabase gen types typescript --project-id <ref> --schema public`. The database types checked in here are derived from the migrations.

The browser suite uses a production build at `127.0.0.1:3100`. To run the live smoke test, also set `E2E_EMAIL`, `E2E_PASSWORD` and `E2E_USERNAME` for a disposable confirmed Supabase account with a public profile or an unused username. The live test adds collection entries and creates a shelf, then checks the shelf from a logged-out browser. Run this against a test project.

## Collection data

Import from Settings using a CSV with a `title` column and an optional `year` column. An exported CSV also carries provider IDs and watch fields. Review the suggested matches and select the titles to import. The importer accepts up to 25 rows per batch and skips existing entries.

JSON export includes your profile, entries and shelves. CSV export covers library entries. Private data is included in your own downloads. Share cards use public data at request time. Copies saved outside Biblibox can outlast later visibility changes.

## V2 deployment and data

Apply migrations 20261216000100 and 20261216000200 before deploying V2. They add a nullable original language to cached titles and owner-only tables for notes and monthly goals. Existing title languages populate on metadata refresh. The existing Firebase, Supabase, TMDB and Vercel variables remain sufficient. JSON account exports include notes and goals.

Watch history imports accept 25 rows per batch, including Letterboxd diary CSV, Trakt history arrays and Simkl movie/show/anime lists. Guest import reads the same browser’s local journal and offers batches for explicit title matching. Imports skip existing titles. Annual estimates use completion dates and known runtimes; individual rewatch dates are unavailable.
