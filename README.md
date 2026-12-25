# ProNet v1 — Front-end

The complete front-end for **ProNet v1**, built page by page from:

1. **ProNet v1 — Instructions for Developers** (approved, Nov 17 2026) — *how the app behaves*
2. **ProNet Wireframes v2 — updated 21 Nov 2026** (108 screens + 10 Phase 2) — *what each screen looks like*

Where the two disagreed, the **approved instructions win**. Every such case is listed in [`docs/DECISIONS.md`](docs/DECISIONS.md); what changed for the 21 Nov wireframes is in [`CHANGELOG.md`](CHANGELOG.md).
No backend yet: the app runs on realistic mock data, and every mutation is a single function you can swap for an API call (see [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)).

---

## Run it

```bash
npm install
npm run dev          # http://localhost:5173  (phone frame + prototype panel on desktop, full screen on phones)
npm run build        # production build → dist/
npm run build:single # one self-contained index.html → dist-single/ (easy to share as a clickable preview)
npm run typecheck    # TypeScript strict
node scripts/check-i18n.mjs   # every text key exists in English AND Arabic
```

Requires Node 22+ (the API uses Node's built-in `.env` loader).

### API and database (local)

The API (`server/`, tRPC + Prisma) runs separately from the Vite dev server, against a Postgres 17 in Docker.
Supabase is only used by deployed environments. Plan: [`docs/BACKEND_PLAN.md`](docs/BACKEND_PLAN.md).

One-time setup (Windows, PowerShell or Git Bash, from the project folder):

```bash
copy server\.env.example server\.env   # Git Bash: cp server/.env.example server/.env
npm install          # also generates the Prisma client
npm run db:up        # starts Postgres in Docker (Docker Desktop must be running), port 55432
npm run db:migrate   # applies the migrations
npm run db:seed      # test data (re-runnable)
```

Every day:

```bash
npm run db:up        # if Docker was restarted
npm run dev:api      # API on http://127.0.0.1:3001
npm run dev          # app on http://localhost:5173; /api is proxied to the API
```

Sign-in, jobs, applying and the recruiter's applicants use the real API (DECISIONS #112). To click through the prototype without the API, start the app with `VITE_MOCK=1` (PowerShell: `$env:VITE_MOCK="1"; npm run dev`). For a local password on the demo accounts: `DEMO_PASSWORD=... npm run demo:passwords`.

| Command | What it does |
|---|---|
| `npm test` | Server tests (Vitest); database tests run when the Docker database is up |
| `npm run typecheck` | Frontend and server |
| `npm run db:reset` | Drops everything, re-applies migrations, seeds. Local database only unless explicitly allowed |
| `npm run test:fresh` | All server tests on a brand-new local database |
| `npm run demo:reset` | Removes the demo students' applications to the demo job and recounts it (test mode only; asks first) |
| `npm run demo:passwords` | Sets `DEMO_PASSWORD` on the three demo accounts (test mode only; asks first) |
| `npm run db:down` | Stops the database (data is kept in the `pronet-db` Docker volume) |
| `curl http://127.0.0.1:3001/api/health` | `{"ok":true,"db":true,"appMode":"test"}` when everything is up |

### Demo logins (prototype only: `VITE_MOCK=1` or the single-file build; with the API, sign-in uses `demo:passwords`)

| What | Value |
|---|---|
| Any SMS / email / 2FA code | `123456` |
| Student sign-in | `khalsa.said` / `Pronet2026` |
| Recruiter sign-in | `noor.kindi` / `Pronet2026` |
| Phone that already has an account | `9900 0000` |
| Access code to join Northstar Digital | `NS7K2Q` |
| Admin panel | `/#/admin` → any password → code `123456` (choose Admin or Moderator) |

These live in one place (`DEMO` in `src/screens/onboarding/Onboarding.tsx`) and must be removed when the backend is connected.

### Prototype panel (desktop, left of the phone)

Switch **language** (English / العربية), **persona** (verified student · new member · recruiter with pending company · recruiter with verified company), **data state** for every screen (normal · loading · empty · error · offline), and jump to **any wireframe screen** by its number and code (e.g. `03-07 EMPTY-HM`) — the panel sets the right persona, data state and language for that screen. On a phone it lives at Settings → *Prototype tools* (`/#/dev`).

---

## What's inside

- **All 5 pillars**: Self-marketing (DOCV), Opportunities, Engagement, Networking, Development.
- **Every wireframe screen** that belongs to v1 — onboarding & auth, Home/ProNode/long posts/composer/notifications, Opportunities (match score, apply, tracker, courses, events), Explore (live, grid, search), Network (web map, circles, connect, invitations, suggestions), Messages (inbox, opportunity invitations, chat with interview slots, restricted new message), Profile/DOCV with all 13 sections, Settings (incl. Language, Blocked accounts, Download my data), Blooms (petals, view-once, polls, Open seat), recruiter verification and workspace, the 10 designed empty states, badge explainer, report/block and the loading / error / offline patterns. Student premium and recruiter plans are built but **hidden at launch**. Full map: [`docs/SCREENS.md`](docs/SCREENS.md).
- **Web admin panel** (required for launch, not in the wireframes): traction dashboard + CSV export, company requests, reports queue, users, settings (university domains, skill list, banned words, match-score weights, feature switches), content tools, audit log. Two-factor sign-in, Admin vs Moderator roles.
- **Business rules from the approved doc**, centralised in `src/lib/rules.ts`: OTP limits, 18+, username/password rules, sign-in lock, vouch rules (connections only, 7-day accounts, 10/day), connection limits (30/day, 100 pending, 30-day cooldown, note 10–300), ProNode 400 chars × 10 nodes, long post 3,000–25,000, video ≤90 s, comment ≤1,250, 24 h edit window, Bloom 24 h × 8/day, view-once only for Connections, job fields + 60-day max, one application per job, new-account limits, auto-hide after 3 reports, scam jobs hidden immediately, quiet hours 23:00–07:00 Oman time…
- **Match score** exactly as specified (skills 60 / availability 15 / location 10 / field 10 / profile 5, vouched skill = full, unvouched = half), every point explained, weights editable in the admin panel — `src/lib/match.ts`.
- **Application statuses**: Applied → In review → Shortlisted → Interview → Accepted → Hired (+ Not selected, Withdrawn). Same names, colours and icons for students and recruiters; status is never shown by colour alone.
- **Arabic + English from day one**: every string comes from language files (`src/i18n/en/*`, `src/i18n/ar/*`, 1,704 keys each — a missing Arabic key is a compile error). Layout flips to RTL automatically (logical CSS properties), directional icons flip, posts render in the direction they're written, search normalises Arabic (hamza/alef/taa-marbuta/diacritics).
- **Four states on every data screen**: loading skeleton, designed empty state, error with *Try again* + *Go back*, offline (dark banner on top, saved content stays readable).
- **Fictional companies** in all mock data (Sila Telecom, Bayan Mobile, Wadi Bank, Qasr Energy, Delta Petroleum, Raha Gas, Falaj Energy, Northstar Digital).
- **Analytics events** from the approved list (`src/lib/analytics.ts`) — user ID, time, user type, university; never message or post text.
- **Accessibility**: ≥44 px tap targets, 50 px main buttons in the thumb zone, AA-contrast teal (`#0D8478`), labels on icon buttons, live regions for errors/toasts, Reduce Motion respected (splash + Bloom petals).

## Tech

React 18 + TypeScript (strict) + Vite + React Router (hash routes, so it works on any static host). No UI framework — a small design system in `src/styles/global.css` and `src/components/`, built on the brand tokens in `tokens.json` (IBM Plex Sans / IBM Plex Sans Arabic, navy + teal, 8-pt grid). After editing `tokens.json`, run `npm run tokens` to regenerate `tokens.css`, `src/styles/media.css` and `src/styles/breakpoints.ts`.

It is a **mobile-first web app**. The approved doc targets iOS + Android: the team can either wrap this build with Capacitor for the stores, or rebuild the screens natively (React Native / Flutter) using this as the working reference — the rules, copy, data shapes and API contract carry over either way. (Platform choice is one of the open questions in the approved doc.)

```
src/
  App.tsx, routes.tsx        app shell, phone frame, every route
  types.ts                   domain types (named as in the approved doc)
  data/mock.ts               seed data — replace with API
  store/store.ts             tiny global store (session + mock server state)
  store/actions.ts           every mutation = one future API call, with the business rules
  lib/                       rules.ts · match.ts · selectors.ts · search.ts · analytics.ts
  i18n/                      en/*, ar/* language files + t() helpers
  components/                ui kit, avatars & petals, layout, post card, sheets, data states
  screens/                   onboarding · home · blooms · opportunities · explore · network · messages · profile · settings · recruiter · workspace
  admin/Admin.tsx            web admin panel (lazy-loaded)
  dev/DevPanel.tsx           prototype tools (not part of the product)
docs/                        SCREENS.md · DECISIONS.md · API_CONTRACT.md
scripts/check-i18n.mjs       language-file checker
```

## Before launch (front-end side)

1. Replace `store/actions.ts` internals and `data/mock.ts` with real API calls (contract in `docs/API_CONTRACT.md`); keep the same function names so screens don't change.
2. Remove `DEMO` values and the prototype panel (`src/dev`).
3. Connect real media upload (banner/pitch/video/CR certificate) with the size/length limits already enforced in the UI.
4. Lazy-load the Arabic language file and split routes to keep the first load small (current main bundle ≈ 198 KB gzipped).
5. Answer the open questions in the approved doc (public web DOCV page, beta universities & domains, who reviews companies/reports, Amplify, course partners).
