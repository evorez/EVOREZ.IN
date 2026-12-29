# EXECUTING — interactive web overview

A premium, original React + TypeScript + Vite overview for the EXECUTING Android product by **EVOREZ LABS**. MyNooks was used only as a high-level functional/design reference; no MyNooks code, screenshots, or proprietary assets are included.

This is an interactive web workspace, **not the Android application**. The Android repository is not modified by this work.

## Run locally

From the repository root:

```bash
cd executing-app
npm ci
npm run dev
```

Vite listens on `0.0.0.0:5173`. The production build uses the `/executing/` base path:

```bash
npm run typecheck
npm test
npm run build
```

The build writes the deployable static site to `../executing/`. Existing hand-written files in that directory, including `privacy/index.html` and `terms/index.html`, are preserved. `scripts/clean.mjs` removes only stale hashed bundles and regenerated icons.

## Modules

- **Overview Dashboard** — personalized greeting, daily ring, Execution Score, discipline rank, tasks, habits, weekly chart, heatmap, goals, focus, activity, insights, and configurable widgets.
- **Today / Daily Planner** — date navigation, timeline, habit check-ins, and task creation.
- **Tasks & Subtasks** — filters, search, completion, subtasks, creation, and deletion.
- **Habit Tracker** — check-ins, streaks, history, and new habits.
- **Calendar & Scheduling** — month navigation and day-specific task scheduling.
- **Routines** — create personal routines, run them step by step, and reset progress.
- **Goals & Milestones** — goal creation and milestone progress.
- **Journal & Notebooks** — cloud-synced notebook entries with autosave.
- **Personal Trackers** — adjustable values and custom trackers.
- **Focus Timer** — countdown, Pomodoro, and stopwatch modes with workspace session history.
- **Insights & Statistics** — dynamic charts and range controls.
- **Execution Score** — transparent task/habit/focus weighting.
- **Discipline Ranks** — score-based rank path.
- **Streaks & Heatmaps** — selectable activity days and planner handoff.
- **Achievements** — badges calculated from cloud workspace activity.
- **Widgets Gallery** — dashboard widget visibility controls.
- **Themes & Customization** — dark/light/system appearance, accents, typography, reduced motion, and sidebar preference.
- **Backup & Restore Overview** — JSON export, validated import, and confirmed reset.
- **Privacy & Security** — authentication, cloud storage, and official document links.
- **Upcoming Features / Roadmap** — source-verified capabilities separated from verification-pending items.
- **Product Showcase** — original EXECUTING branding, Android source/release links, walkthrough cards, release notes, FAQ, and EVOREZ LABS links.

After Google sign-in, hash routes are available at `/executing/#/<module>` (for example, `/executing/#/focus`). Signed-out visits, including direct hash links, open the authentication gate instead of a local workspace. The command palette supports `Ctrl/Cmd+K`, `/`, Enter to open the first result, and Escape to close.

## Supabase auth and cloud sync

The web workspace requires **Google sign-in through Supabase Auth** and uses account-scoped cloud sync. It does not implement email/password or magic-link sign-in. Direct workspace routes open the login gate instead of a browser-only workspace.

To configure a deployment, copy `.env.example` to `.env.local` and set only the public browser values:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Never put a service-role or secret API key in a Vite variable. Apply `../supabase/migrations/20261229133617_create_demo_workspaces.sql` to the Supabase project.

Google sign-in also requires OAuth client credentials; they are intentionally not stored in this repository or in chat:

1. In Google Cloud Console, create a **Web application** OAuth client. Add Supabase's callback as an authorized redirect URI: `https://your-project-ref.supabase.co/auth/v1/callback`.
2. In Supabase Dashboard → **Authentication → Sign In / Providers → Google**, enable the provider and paste that client's ID and secret.
3. Confirm the Supabase site URL and redirect allow-list include the deployed app URL (and the local development URL when testing locally).

When signed in, the workspace loads the current user's `demo_workspaces` row, writes changes after a short debounce, and offers **Sync now** in the account dialog. A new account receives a real cloud row containing a blank workspace. Legacy sample records from older previews are cleaned when an older row is opened. Row Level Security policies restrict each row to its owner. If the initial cloud load fails, a recovery screen offers retry/sign-out; no browser-only workspace is shown as a fallback. If a later write fails, the UI reports that changes are not synced.

## Cloud data and PWA

- Workspace state is stored in **Supabase** for the signed-in account. The workspace provider does not read or write a legacy IndexedDB fallback.
- The small `executing-web-theme` preference may be cached in local storage for the login screen; it is not a workspace data fallback.
- No analytics or advertising is used by the web workspace. Cloud upload happens only for the authenticated account.
- Exported JSON files are device downloads. Importing or resetting a validated workspace updates the signed-in cloud copy after the normal sync debounce.
- The production service worker (`public/sw.js`, cache `executing-web-v5`) precaches the HTML, legal pages, manifest, icons, logo, and hashed Vite bundles. The signed-out login shell and legal pages can work offline after the first successful visit. Opening or changing the cloud workspace requires an online Supabase connection.

## Browser and automated tests

Start a static server for the **built** site from the repository root:

```bash
python3 -m http.server 4182 --bind 0.0.0.0
```

Then, from `executing-app`, with a local Chrome/Chromium executable:

```bash
export CHROME_PATH=/path/to/chrome
export TEST_URL=http://127.0.0.1:4182/executing/

npm run test:auth          # signed-out gate, workspace block, and real OAuth request
npm run test:pwa           # offline login shell with the HTTP cache disabled
npm run test:browser       # core interactions and all routes (authenticated only)
npm run test:interactions  # creation, backup/import/reset, and mobile overflow (authenticated only)
npm run test:responsive    # phone/tablet/desktop layouts and navigation (authenticated only)
npm run test:a11y          # WCAG 2.1 A/AA route/theme/accent audits (authenticated only)
```

`CHROME_PATH` is required because this project intentionally uses `puppeteer-core`, not a downloaded browser runtime. The four authenticated workspace suites deliberately print `SKIP` unless `TEST_AUTHENTICATED=1`; they do not substitute a mock login. To run them, use a persistent Chrome profile that already contains a valid Supabase session:

```bash
export TEST_AUTHENTICATED=1
export TEST_AUTH_PROFILE=/path/to/chrome-profile
npm run test:browser
npm run test:interactions
npm run test:responsive
npm run test:a11y
```

Do not put session tokens, passwords, or service-role keys in the repository, test files, or chat. The GitHub Actions workflow runs the signed-out auth gate and PWA shell in unauthenticated CI; when public Supabase configuration is absent, the auth suite explicitly skips OAuth request capture. Full authenticated browser coverage requires the real-session profile above. See `TESTING.md` for the verification report.

## Deployment

The repository already has static Vercel and Cloudflare configuration at its root. The EXECUTING-specific cache and service-worker headers are in:

- `../vercel.json`
- `../_headers`

For the existing static Vercel project, keep the repository root as the project root and commit the generated `executing/` directory. Do not point Vercel at a nonexistent `executing-app/dist` directory: the application intentionally emits `../executing/` so its absolute `/executing/` URLs and legal pages remain valid. A prebuilt deployment can be made from the repository root with the existing Vercel project settings:

```bash
cd ..
npx vercel deploy . --prebuilt
```

For the existing Cloudflare static pipeline:

```bash
node scripts/stage.mjs
npx wrangler deploy
```

`scripts/stage.mjs` copies `executing/` into `_site/executing/` without changing the Home or EZseed source.

## Verified product links

- Android source: <https://github.com/evorez/Executing>
- Release history: <https://github.com/evorez/Executing/releases>
- Changelog: <https://github.com/evorez/Executing/blob/main/CHANGELOG.md>
- Owner roadmap: <https://github.com/evorez/Executing/blob/main/docs/roadmap-v4-owner.md>

The public `v1.0.0` release was inspected and had no downloadable release assets at verification time. Accordingly, the overview and the Home EXECUTING card link to verified source/release history and do not invent a direct APK URL. A Google Play listing was not verified, so no unverified Play Store call to action is shown.

## Source layout

```text
src/App.tsx                 hash router, navigation, palette, themes, PWA registration
src/auth.tsx, src/store.tsx Google session and account-scoped cloud workspace state
src/modules/               dashboard and all feature modules
src/components/            shared UI, authentication gate, task form/list, and heatmap
src/demo.ts                blank workspace defaults, legacy cleanup, and selectors
src/styles.css             original responsive visual system
public/                    manifest, icons, and offline service worker
tests/                     reproducible browser, responsive, PWA, and accessibility suites
screenshots/               final desktop and mobile captures
```
