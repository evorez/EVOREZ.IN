# EXECUTING web overview — testing report

## Current demo-free workspace revision

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm test` | **13/13 tests passed** (7 workspace tests + 6 cloud helper tests) |
| `npm run build` | Pass; production static output regenerated in `executing/` |
| `npm run test:auth` | **12/12 checks passed** for the signed-out gate, OAuth request, legal pages and mobile layout |
| Isolated authenticated UI review | Passed all 21 routes at desktop and mobile sizes, empty states, task/routine/journal creation, product data binding and light/dark toggling |
| Dark and light overview axe audits | Passed with no violations |

The isolated UI review used a fake browser session and intercepted Supabase responses; it did **not** complete a real Google login or write to the real cloud project. New accounts start with a blank workspace, and known legacy sample records are cleaned from older cloud rows while user-created records are preserved. Glass surfaces, aurora background and theme/accent/font/reduced-motion preferences are applied to the document root.

Real Google authentication, OAuth callback, authenticated Supabase reads/writes and cross-account RLS isolation still require an interactive real-account test. The earlier mandatory-auth report below is retained as historical context, not as validation of this revision.

## Earlier mandatory-auth validation (historical)

The current mandatory-auth working tree was checked against an isolated static build with public Supabase browser configuration only:

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm test` | **11/11 tests passed** (6 demo tests + 5 cloud helper tests) |
| Isolated Vite production build | Pass; **2,456 modules transformed** |
| `npm run test:auth` | **12/12 checks passed** |
| `npm run test:pwa` | **9/9 checks passed** after the v5 cache update, in both configured and unconfigured isolated builds |
| Authenticated browser/interaction/responsive/accessibility suites | **Not run:** require a real Supabase session profile; without `TEST_AUTHENTICATED=1` they report an explicit `SKIP` |

The signed-out browser checks verified that direct hash routes cannot open the workspace, the Google login method is visible, the local fallback is disabled, signed-out IndexedDB opens are **0**, legal pages remain public, and the mobile gate has no horizontal overflow. The Google button was captured requesting Supabase's real `/auth/v1/authorize?provider=google` endpoint with the current app redirect; the request was aborted rather than completing a login. Desktop and mobile login renders were visually reviewed, with no browser page errors. An unconfigured isolated build also passed the gate/accessibility/mobile checks and explicitly skipped OAuth capture because public Supabase configuration was absent.

The `demo_workspaces` migration has four owner-scoped RLS policies. The workspace provider now loads cloud data before rendering an authenticated workspace and does not use IndexedDB as a local fallback. Initial cloud-load failures show a retry/sign-out recovery screen; later write failures are reported as unsynced changes.

**Provider configuration:** Google is enabled in Supabase Auth. A real Google login, OAuth callback, authenticated cloud read/write, and cross-account RLS isolation still require an interactive browser test and have not been verified. Production deployment does not replace that real-account validation.

**Security follow-up:** the invalid guessed preview origin was removed from the Supabase redirect allow-list; `https://evorez.in/executing/` remains allowed. The auth-configuration connector exposed a Google client secret, whose value is intentionally not recorded here; rotate it in the owner-controlled Google Cloud settings. The connector auth update also returned unrelated captcha/SMS/session/rate-limit fields as null/default. The owner should restore the prior values (`security_captcha_provider=hcaptcha`, `sms_provider=twilio`, `rate_limit_email_sent=2`, `sessions_inactivity_timeout=0`, and `sessions_timebox=0`) through the Supabase dashboard or Management API.

## MyNooks reference review

The public `https://app.mynooks.app/` page exposed the landing copy “Your life, organised — and private” and device/encrypted-backup messaging, but not a complete UI or Java implementation for a line-by-line comparison. The current EXECUTING implementation remains original React + TypeScript with original styling and assets; no MyNooks code, screenshots, or proprietary assets were copied. Java/Android files were not modified.

## Earlier staged-production baseline (e15b4b7)

The final staged production build passes type checking, unit tests, the production build, browser interaction suites, responsive checks, offline PWA checks, and automated accessibility checks.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm test` | **6/6 tests passed** |
| `npm run build` | Pass; 2,408 modules transformed |
| `npm run test:browser` | **32 checks passed** |
| `npm run test:interactions` | **41 checks passed** |
| `npm run test:responsive` | **91 checks passed** |
| `npm run test:pwa` | **8 checks passed** |
| `npm run test:a11y` | **105 checks passed** (104 axe audit cases plus browser-error check) |
| Browser/console errors in final suites | **None** |

The final Vite output contains the hashed application, charts, Motion, React vendor, and CSS chunks. The generated site is in `../executing/`; the Cloudflare staging copy is regenerated with `node scripts/stage.mjs`.

## Earlier browser interaction coverage (pre-auth baseline)

The sections below describe the earlier pre-auth baseline, not the current mandatory-auth build. The current authenticated suites require a real session profile as described above.

The browser suites cover:

- Dashboard quick capture opening the real task form and saving a task.
- Task creation, completion, subtasks, search/filtering, and deletion.
- Habit check-ins and habit creation.
- Goal creation and milestone progress.
- Calendar scheduling and date selection.
- Routine start, completion, next step, and reset.
- Journal autosave.
- Countdown focus timer and pause behavior.
- Tracker range adjustment and custom tracker creation.
- Execution Score weight controls.
- Widget visibility, theme switching, reduced motion, and sidebar collapse/expand.
- JSON backup download, valid restore, invalid JSON rejection, and confirmed demo reset.
- Mobile drawer navigation, command-palette keyboard navigation, and demo-profile preferences.
- All 21 overview routes and the existing privacy/terms documents.

## Responsive and visual review

The responsive suite checks every route at:

- Phone: **390 × 844**
- Tablet portrait: **768 × 1024**
- Tablet landscape: **1024 × 768**
- Desktop: **1440 × 1000**

All **84 route/viewport overflow checks** pass. Additional checks confirm:

- The mobile bottom navigation remains fixed inside the actual viewport.
- At the end of the dashboard, the footer clears the bottom navigation.
- The mobile drawer opens, navigates, and closes correctly.
- Tablet landscape uses the desktop sidebar; phone layouts use the floating bottom navigation.
- The command palette and demo-profile control work.

Measured phone navigation at 390 × 844: top `769`, bottom `830`, left `9`, right `381`; the viewport is `844` high. At page end the footer bottom was approximately `734`, above the navigation top at `769`.

Final screenshots are in `screenshots/`:

- `desktop-dashboard.png`
- `desktop-light.png`
- `desktop-product.png`
- `mobile-dashboard.png`
- `mobile-dashboard-bottom.png`
- `mobile-product.png`
- `tablet-dashboard.png`

Mobile captures are actual viewport screenshots, not stitched full-page images. The full-page desktop captures are provided for review of the complete dashboard and product page.

## Offline PWA coverage

The PWA suite disables the browser HTTP cache and uses a fresh default browser profile (incognito contexts report Chrome's `in-incognito` installability error). It verifies that:

1. Built JavaScript and CSS are present in the service-worker cache.
2. The manifest and standard 192/512 PNG icons are precached.
3. The web app manifest parses without errors.
4. Chrome reports no PWA installability errors.
5. The overview reloads offline.
6. Hash-route navigation works offline.
7. The cached privacy document loads offline.
8. No offline browser errors occur.

The service worker requires one successful online production visit before offline use.

## Accessibility coverage

The accessibility suite runs axe-core with WCAG 2.1 A/AA rules against:

- All 21 routes in dark theme.
- All 21 routes in light theme.
- Dashboard and product showcase across all five accent palettes in both themes.
- All 21 routes on a 390 × 844 mobile viewport in both themes.

The final run has **104 clean axe audit cases and no browser errors**. Modal and mobile-drawer settled-state audits were also reviewed. This is an automated accessibility check, not a claim of complete WCAG certification; visual and interaction review was performed separately.

## Link and distribution audit

A browser audit visited all **21 routes** and checked **561 anchors** and **446 buttons**. It found no dead hash links, missing accessible names, or unresolved local targets. Internal document links (`/`, `/executing/privacy/`, and `/executing/terms/`) resolved successfully. External overview links are limited to the verified GitHub repository, changelog, roadmap, and releases. The Home EXECUTING card uses the same verified GitHub source URL; no Play Store or APK download CTA is presented for EXECUTING.

## Reproduce

From the repository root, serve the built site:

```bash
python3 -m http.server 4182 --bind 0.0.0.0
```

From `executing-app`:

```bash
export CHROME_PATH=/path/to/chrome
export TEST_URL=http://127.0.0.1:4182/executing/
npm run test:auth
npm run test:pwa

# Full workspace suites require an existing real Supabase session profile:
export TEST_AUTHENTICATED=1
export TEST_AUTH_PROFILE=/path/to/chrome-profile
npm run test:browser
npm run test:interactions
npm run test:responsive
npm run test:a11y
```

To regenerate the screenshots:

```bash
npm run screenshots
```

The GitHub Actions workflow `.github/workflows/executing-overview.yml` runs the build, signed-out auth gate, and PWA shell in unauthenticated CI; authenticated workspace suites report SKIP unless a real session profile is supplied. The workflow uses Chrome already included on the Ubuntu runner. The earlier remote run [`52512719086`](https://github.com/evorez/EVOREZ.IN/actions/runs/52512719086) is a historical pre-auth baseline, not validation of this mandatory-auth change.

## Product/source verification notes

- The public Android source and `v1.0.0` release history were inspected.
- The inspected public release had no downloadable release assets, so the overview does not invent a direct APK link.
- A Google Play listing was not verified; the unverified Play Store CTA was removed in favor of the verified GitHub source link.
- Android capabilities and upcoming/verification-pending items are labeled separately. The web workspace does not modify or claim to be the native Android app.
- Dashboard numbers are calculated from the signed-in user’s own workspace; new accounts start blank and legacy sample records are cleaned.
