# EXECUTING — interactive web overview

A premium, original React + TypeScript + Vite overview for the EXECUTING Android product by **EVOREZ LABS**. MyNooks was used only as a high-level functional/design reference; no MyNooks code, screenshots, or proprietary assets are included.

This is an interactive web demo, **not the Android application**. The Android repository is not modified by this work.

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
- **Routines** — sequential routine runner and reset.
- **Goals & Milestones** — goal creation and milestone progress.
- **Journal & Notebooks** — local notebook entries with autosave.
- **Personal Trackers** — adjustable values and custom trackers.
- **Focus Timer** — countdown, Pomodoro, and stopwatch modes with local session history.
- **Insights & Statistics** — dynamic charts and range controls.
- **Execution Score** — transparent task/habit/focus weighting.
- **Discipline Ranks** — score-based rank path.
- **Streaks & Heatmaps** — selectable activity days and planner handoff.
- **Achievements** — badges calculated from local demo activity.
- **Widgets Gallery** — dashboard widget visibility controls.
- **Themes & Customization** — dark/light/system appearance, accents, typography, reduced motion, and sidebar preference.
- **Backup & Restore Overview** — JSON export, validated import, and confirmed reset.
- **Privacy & Security** — local-storage explanation and official document links.
- **Upcoming Features / Roadmap** — source-verified capabilities separated from verification-pending items.
- **Product Showcase** — original EXECUTING branding, Android source/release links, walkthrough cards, release notes, FAQ, and EVOREZ LABS links.

Hash routes are available at `/executing/#/<module>` (for example, `/executing/#/focus`). The command palette supports `Ctrl/Cmd+K`, `/`, Enter to open the first result, and Escape to close.

## Local data and PWA

- Demo state is stored in **IndexedDB** (`executing-web-overview`); theme preferences also use local storage.
- No account, analytics, advertising, or automatic upload is used by the web demo.
- JSON backups stay on the device unless the user explicitly downloads or imports a file.
- The production service worker (`public/sw.js`, cache `executing-web-v2`) precaches the HTML, legal pages, manifest, icons, logo, and hashed Vite bundles. After the first successful online production visit, the overview and hash routes work offline. An online first visit is required to install the PWA shell.

## Browser and automated tests

Start a static server for the **built** site from the repository root:

```bash
python3 -m http.server 4182 --bind 0.0.0.0
```

Then, from `executing-app`, with a local Chrome/Chromium executable:

```bash
export CHROME_PATH=/path/to/chrome
export TEST_URL=http://127.0.0.1:4182/executing/

npm run test:browser       # core interactions and all routes
npm run test:interactions  # creation, backup/import/reset, and mobile overflow
npm run test:responsive    # phone/tablet/desktop layouts and navigation
npm run test:pwa           # offline shell with the HTTP cache disabled
npm run test:a11y          # WCAG 2.1 A/AA route/theme/accent audits
```

`CHROME_PATH` is required because this project intentionally uses `puppeteer-core`, not a downloaded browser runtime. The GitHub Actions workflow uses the Chrome already included on its Ubuntu runner and runs the same suites against the production build. See `TESTING.md` for the verification report.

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
src/modules/               dashboard and all feature modules
src/components/            shared UI, task form/list, and heatmap
src/demo.ts, src/db.ts     realistic seed data, selectors, and IndexedDB persistence
src/styles.css             original responsive visual system
public/                    manifest, icons, and offline service worker
tests/                     reproducible browser, responsive, PWA, and accessibility suites
screenshots/               final desktop and mobile captures
```
