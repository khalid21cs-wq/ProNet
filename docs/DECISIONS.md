# Decisions log — where Wireframes v2 and the approved instructions differ

Rule used everywhere: **the approved "ProNet v1 — Instructions for Developers" wins**; the wireframes decide layout and look.
Each line says what the wireframe shows, what was built, and why.

## Update · Wireframes v2 of 21 Nov 2026 (108 screens + 10 Phase 2)

The updated wireframes now follow the approved document on almost everything (no Thiqa, phone sign-up, 18+, manual company review, 6 statuses, Amplify removed). This build was brought in line with them. What changed:

| Area | Updated wireframe | What changed in the app |
|---|---|---|
| Wording | No Thiqa name until ProNet has permission | Every "Thiqa" in the app now says **"National digital ID verification — coming soon"** (greyed, no checkmark). The admin dashboard still counts "Notify me" sign-ups |
| Mock-ups | Fictional companies (Decided 8) | Real company names replaced with fictional ones: Sila Telecom, Bayan Mobile, Wadi Bank, Qasr Energy, Delta Petroleum, Raha Gas, Falaj Energy (Northstar Digital kept). Universities stay real (as in the wireframes) |
| ON-02F | 6th carousel slide "The most trusted profile · coming soon" | Added; the old "coming soon" pill on every slide removed |
| ON-03 | "Required. This gives you the Phone verified badge" + "Email is optional" | Added |
| ON-05A | Under-18 shown on the name step (red field + blue card, Continue disabled) | Inline instead of a separate screen; the draft is cleared, nothing stored |
| ON-09 | Students: Verify university email · Start exploring · Complete my DOCV first. Others: Complete your DOCV | Built per type |
| ON-09U1/U2 | "Verified student" flow; code and success on one screen; next level greyed | Rebuilt to match |
| ON-13 | Section 2 "Age & community rules" | Renamed; data-protection text moved into "Privacy & visibility" |
| HM-04 | "A recruiter at Wadi Bank viewed your DOCV" | Added (alongside the weekly summary in the approved table) |
| HM-03 | Attachments Photo · Video · Document · Poll · Event | **Document** (PDF on a node) and **Poll** (2–4 options, results after voting) added to ProNodes. **Event** appears for verified recruiters (opens the event composer). Not in the approved post-format table, but not in conflict — flagged for the backend in API_CONTRACT |
| EMPTY-* | 10 designed empty states | Home (new user), Notifications, Opportunities (no applications), Explore topic, Search (Arabic, "Try instead"), Network (0 connections), Messages, DOCV sections ("Add your first …"), Workspace (new company + 3-step checklist), Applicants |
| EX-02 | Host tools (pin, remove question, mute) + Raise hand | Built (host tools for the hosting company; `?host=1` previews them). Raise hand built as a request to the host; the stream stays external |
| EX-03 | Result chips incl. Companies | Already built |
| NW-03 | "Make Aisha a connection?" + template chips above the note | Rebuilt to match |
| MS-03 | ⋯ → Mute · Report · Block | Mute added |
| PR-01 | "Skills · vouched by others" (CATs renamed), verify-university card, next-level card | Built; "Capability assets (CATs)" removed from all copy |
| PR-03 | Verification · Privacy & safety · Language · Active view · Notification throttles · Recruiter · Account | Settings regrouped to match |
| PR-13 / 14 / 15 | Blocked accounts (with date) · Language · Download my data | Built (Language and Download my data are new screens) |
| PAY-01 / PAY-02 | Student premium + recruiter plans, **hidden at launch**, [PRICE] placeholders | Built, reachable only from the prototype panel or when the admin turns on the "payments" switch. No billing connected |
| RC-02 | Uploaded state: file name · size · Replace | Built |
| RC-02B | Certificate unreadable (blurry / cut off) + tips + Upload again / Contact support | Built (tiny/blurry photos are caught on upload). The old "this CR already has a page" check is kept |
| RC-03N | Domain match message, resend timer, Gmail/Hotmail note | Built |
| RC-05 / RC-06 | Submit for ProNet review · Draft your first job · Save draft; status actions | Buttons re-ordered to match |
| RC-06R | Specific reason + numbered "How to fix it" + Upload a new certificate / Contact support; draft kept | Built |
| RC-08 | Verified company badge = navy rounded square | Level-3 badge is now a navy rounded square everywhere |
| RW-01 / RW-03 | Recruiters open on the workspace (Decided 6); "Posting as company · Feed ›"; Home tab = workspace | Built: verified recruiters sign in to the workspace; the feed is one tap away |
| RW-02 | On-site / Hybrid / Remote, Requirements, Auto-match toggle | Added (requirements also show on the job page) |
| RW-07 | Not selected · In review · Shortlist · Invite to interview · Accept · Mark as hired | Built as a button grid. Rule from the approved doc enforced: forward only, "Not selected" before Accepted, "Mark as hired" only after Accepted |
| BADGE-01 | Opens from any badge; shows this person's level + 4th level greyed | Built (tap any badge) |
| SAFE-01 | Toast "Thanks, we'll review it"; note optional | Built. **Reasons kept from the approved doc** (Fake profile or company · Scam or fake job · Harassment · Hate or violence · Sexual content · Spam · Other — note required for Other) instead of the wireframe's 6 reasons |
| SAFE-02 | What blocking does + optional "Also report" | Built |
| SYS-01/02/03 | Skeleton · "It's not you" error with Try again + Go back · dark offline banner on top with saved content readable | Built as one pattern for every screen |

**Still following the approved doc where the updated wireframes differ:**
- **OP-02 "Ask — recruiters are always messageable"** and MS-04 "Connections and Recruiters can be messaged": the approved table says members message **connections only**; recruiters message their applicants and people who accepted an invitation. Kept as before (Ask explains "apply or connect").
- **MS-03 "End-to-end encrypted" line and "location" attachment**: not in the approved message list; the chat says "Private between you and [name]" and has no location.
- **OP-04 4-segment bar**: the approved flow has 6 steps; the tracker shows 6.
- **BL-01 "Vouch" on a Bloom**: Decided 1 keeps vouches for skills only; Blooms use Like.

## Onboarding & verification

| # | Wireframe | Built in v1 | Source |
|---|---|---|---|
| 1 | ON-03 Phone / Email switch; ON-04B "Check your inbox" magic link | Omani phone (+968) is required, one account per number. The email-code screen is reused for **university email verification** (6-digit code) | Approved: Sign-up step 1; Verification level 2 |
| 2 | ON-05 name only | Name **+ date of birth**; under 18 → polite stop, nothing stored | Approved: Sign-up step 2 |
| 3 | ON-08 Q1 includes "School student" | University student · **Fresh graduate** · Job seeker · Employee · Retired (no under-18 users in v1) | Approved: Sign-up step 5 |
| 4 | Thiqa sign-in, face check, attestation, government token (ON-09B/C/D, ON-10B, PR-07, PR-08) | **Not built (Phase 2).** National digital ID only appears greyed "coming soon", never with a checkmark, in the 5 places: carousel (slide 6), Congratulations, badge explainer, profile-strength card, Settings (+ "Notify me" switch, counted on the admin dashboard) | Approved: Verification; Not in v1 |
| 5 | ✓ "Thiqa badge" and "Gold Integrity Badge" | Three badge levels: **Phone verified · Verified student · Verified company**; "Graduate of [university]" one year after graduation year; first/last name locked after university verification | Approved: Verification levels |
| 6 | ON-11 "2 attempts left before a short lock" | 5 failed tries → 15-minute lock + reset offered; sessions last 30 days | Approved: Sign-in |
| 7 | ON-13 section "Thiqa identity data" | Section renamed "Verification & personal data" (phone + university email, PDPL) and a payment-for-jobs rule added | Approved: no Thiqa in v1; Safety |
| 8 | Name field "must match your Thiqa ID" | Copy explains why real names matter, without Thiqa | Approved: Thiqa only in 5 places |

## Home, posts, Blooms

| # | Wireframe | Built in v1 | Source |
|---|---|---|---|
| 9 | Actions: Like · Comment · Repost · Send + **Amplify** · Save (open decision 1) | Like · Comment · Repost · Send · Save. **Amplify removed.** "Like" not renamed — "Vouch" stays reserved for skills | Approved: Posts |
| 10 | ProNode 280 or 400 chars (open decision 2) | **400** characters per node, max **10** nodes, up to 4 images or 1 video per node | Approved: Post formats |
| 11 | Composer attachments: Photo · Video · Document · Poll · Event | Formats: ProNode thread · Long post (3,000–25,000, title + optional cover, images in text) · **Vertical video** (≤90 s, 100 MB) for everyone. *(21 Nov update: Document and Poll now added to ProNodes; Event for verified recruiters.)* | Approved: Post formats |
| 12 | — | Edit within 24 h (marked "Edited"), delete any time; comments ≤1,250 chars, one reply level, "Top" = most liked + from connections | Approved: Posts |
| 13 | Feed order not specified | v1 order: network posts from the last 72 h newest first → every 5 posts an opportunity / person / popular post from your university → simple score (newer + likes/comments + same university). No ML | Approved: Feed order |
| 14 | Bloom reply when not connected (open decision 4) | Reply is sent as a **connection request**; ignoring doesn't notify | Approved: Blooms |
| 15 | BL-04 "will be told if you take a screenshot" | View-once only when audience = Connections; author sees **who opened it**; Report visible the whole time | Approved: Blooms |
| 16 | BL-01 "Vouch" button on a Bloom | Bloom reaction is **Like** (vouch = skill confirmation only) | Approved: Skills and vouches |
| 17 | Gold petals "streak" | Bloom streak = Build log on 5+ days in a row | Approved: Blooms |
| 18 | EX-02 "Raise hand" to join on stage | v1 embeds the organiser's YouTube/Zoom stream; questions, host tools and Raise hand (a request the host sees) are built; ProNet's own streaming stays Phase 2 | Approved: Not in v1 |

## Opportunities

| # | Wireframe | Built in v1 | Source |
|---|---|---|---|
| 19 | Statuses Accepted · Questioned · Thinking · Passed; 4-step bar | **Applied → In review → Shortlisted → Interview → Accepted → Hired** + Not selected / Withdrawn; 6-step bar; same names/colours/icons for students and recruiters; "No response yet" after 30 days; Saved and Referred are filters | Approved: Statuses |
| 20 | OP-03 "Mask Civil ID on my PDF" | "**Include my phone number on the PDF**" (off by default) | Approved: DOCV PDF export |
| 21 | OP-02 "Ask — recruiters are always messageable" | Messaging rules applied: Ask opens the chat if the recruiter already contacted you; otherwise it explains "apply first or connect" | Approved: Messaging rules |
| 22 | Match score ring | Exact v1 formula with every point explained on "Why you match", upskill nudge shows points gained; weights editable by admins | Approved: Match score |
| 23 | Job post fields | Title, type (Gig/Internship/Part-time/Full-time/Freelance), location or remote, pay range or **Unpaid** (shown clearly), hours/week, start, duration, description, ≤10 skills, ≤3 screening questions (each can be required), ≤60 days then renew | Approved: Job posts |

## Network & messages

| # | Wireframe | Built in v1 | Source |
|---|---|---|---|
| 24 | NW-02 "You can message connections and recruiters only" | "You can message your connections. Recruiters can message you about jobs you applied to." | Approved: Messaging rules |
| 25 | — | Connect limits: 30/day, 100 pending, ignored → no resend for 30 days, note 10–300 chars with quick templates; up to 12 circles, renameable | Approved: Connections |
| 26 | MS-03 "End-to-end secured · Thiqa-verified" | "Private between you and [name]" — no end-to-end or Thiqa claim | Approved: no Thiqa; nothing promises E2E |
| 27 | MS-03 attach: DOCV, file, voice, **location** | DOCV, image, PDF ≤20 MB, voice ≤2 min (location not in v1 list); recruiters can offer **1–5 interview slots + pasted video link**; reminder 1 h before | Approved: Messages, Interview slot card |
| 28 | — | Blocking removes the connection, hides both profiles, stops messages, without telling them | Approved: Blocking |

## Profile & settings

| # | Wireframe | Built in v1 | Source |
|---|---|---|---|
| 29 | Status "Open to internships" | Status options: Open to work · Hiring · Not looking; availability = hours/week + days + from | Approved: DOCV header |
| 30 | PR-03 "Mask Civil ID on PDF exports", Thiqa block | Privacy: Hide DOCV from search · Include phone on PDF · Read receipts · Blocked accounts. Verification block shows phone, university email, company, Thiqa coming soon + Notify me | Approved: Visibility, Messages, Verification |
| 31 | PR-03 Active view profile includes "Recruiter" | Student · Job seeker · Employee (changes default feed/filters only). Recruiters switch identity with "Acting as" | Approved: User types |
| 32 | PR-09 quiet hours 22:00–07:00 editable | Fixed 23:00–07:00 Oman time (interview reminders still arrive); non-switchable items locked per the notification table | Approved: Notifications |
| 33 | PR-10 "Blooms from close circles" | Removed (not in the notification table); New followers is in-app only | Approved: Notifications |
| 34 | PR-07 / PR-08 | Not built (Thiqa, Phase 2) | Approved: Not in v1 |

## Recruiter

| # | Wireframe | Built in v1 | Source |
|---|---|---|---|
| 35 | RC-02→RC-09: registry lookup, signatory, Thiqa push / magic link, face match, access denied | **Manual v1 flow**: company name + CR number + CR certificate (PDF/JPG/PNG ≤10 MB) → work-email code (free domains allowed but flagged) → build page + draft jobs in Draft mode → ProNet admin review (≤48 h, may call) → approved (push, Owner) or rejected with reason + resubmit. Open decision 5 no longer applies | Approved: Recruiter verification; Not in v1 |
| 36 | RC-02B (old: "CR not found") | Now "Certificate unreadable" (21 Nov). The one-page-per-CR check is kept as an inline message with a link to Join my employer | Approved: one page per CR |
| 37 | Roles: Super admin · Signatory owner · Recruiter · Marketing editor | **Owner · Recruiter · Marketing editor**; Owner = person whose company was verified; access codes are single-use, 7 days | Approved: Company team roles; Join my employer |
| 38 | Recruiter bottom nav: 4 tabs | 4 tabs when **acting as the company**; 5 tabs when personal (recruiters can still apply as a person) | Approved: permissions table |
| 39 | Recruiter Home (Decided 6) | Verified recruiters open on the **workspace**; Home tab = workspace; "Feed ›" opens the feed | Wireframes 21 Nov |
| 40 | RW-07 actions | Not selected · In review · Shortlist · Invite to interview · Accept · Mark as hired (forward only) + Offer interview slots · Message candidate | Approved: Statuses |
| 41 | RW-04 Customer reviews | Built, behind an admin feature switch (Phase 2 unless simple) | Approved: Company page |
| 42 | RW-08 auto-captions | Shown as "soon" | Approved: Auto-captions Phase 2 unless cheap |
| 43 | PAY-01 / PAY-02 | Designed screens built but hidden (admin "payments" switch off); everything free | Approved: Not in v1 |

## Added because the approved doc requires it (not in the wireframes)

- **Language picker** at first launch (and in Settings).
- **University email verification** screens.
- **Underage stop** (now inline on the name step, as in the updated wireframes).
- **Report sheet** on every person, company, post, comment, Bloom, message and job, with the 7 reasons ("Other" needs a note) and the "Thanks, we'll review it" confirmation.
- **Block** confirmation and Blocked accounts list.
- **Skills editor** (max 30, shared list, suggest a new skill) and vouch rules.
- **Manage circles**, **jobs list** for recruiters (close / renew after 60 days), **access codes**.
- **Admin panel** (dashboard, company requests, reports, users, settings, content tools, audit log; 2FA; Admin/Moderator).
- **Four data states** and the prototype panel to review them.

## Backend (decided 5 Dec 2026)

Full plan: [BACKEND_PLAN.md](BACKEND_PLAN.md).

| # | Decision | Reason |
|---|---|---|
| 44 | One company per user in v1, stored in a `CompanyMember` table with a unique `userId` | Matches the app today, and several companies per user can be allowed later without a redesign |
| 45 | The full date of birth is checked at sign-up but never stored: only `birthYear` + `ageVerifiedAt` | Data minimisation under Oman's PDPL |
| 46 | Staff use a separate `StaffAccount` table with mandatory TOTP 2FA, their own login and their own session cookie | A normal user session must never reach admin procedures |
| 47 | A deleted account's phone number can be reused after the 30-day deletion window; its username stays reserved for 90 days | Carriers recycle numbers; the username reservation stops impersonation of a recently deleted user |
| 48 | Daily limits reset at midnight Asia/Muscat, on the server and in the frontend (which used UTC) | Users' "day" is Oman time |
| 49 | Withdrawing a connection request starts a 7-day cooldown; ignoring starts 30 days; both bind only the original sender | Prevents notification spam without stopping the other person from connecting |
| 50 | Bloom replies are stored in their own `BloomReply` table, never padded or disguised as connection requests; the Bloom author can turn a reply into a request | Replies stay honest, and the author keeps control |
| 51 | View-once exists for Blooms only, not messages | View-once messages would complicate reporting and moderation evidence on a professional network |
| 52 | Counters (likes, applicants, followers…) are stored and updated in the same transaction, with a nightly reconcile job | Fast reads without drifting numbers |
| 53 | Search uses Postgres `pg_trgm` in v1, behind one search module; no Algolia | Data must stay in Oman, and the module lets us move to OpenSearch / Meilisearch later |
| 54 | Media go through an S3-compatible storage module (MinIO in dev, ODP Object Storage in production). Workers process every upload: Sharp resizes images and strips EXIF/GPS; FFmpeg converts videos to H.264 MP4 + poster; ClamAV scans PDFs and CR certificates before they are visible | iOS uploads HEVC/MOV and Chrome records WebM, so playback breaks without conversion; metadata stripping protects location privacy; scanning blocks malware |
| 55 | Analytics events go in a monthly-partitioned Postgres table; no external tool | Data residency |
| 56 | Deleted accounts: soft delete for 30 days, then hard delete or anonymise. Their messages are removed for the other person too ("Message removed"). Report cases and audit entries are kept 1 year, shown as "Deleted user". **To confirm with legal.** | Honours deletion while keeping moderation evidence for a limited time |
| 57 | Notifications store a key + params. The app renders in-app text; the server renders push text in the user's language | Text follows the user's language, and copy changes don't need data migrations |
| 58 | The OTP lock lasts 15 minutes, as its own rule value, separate from the 10-minute code validity | The frontend reused the validity time by mistake |
| 59 | Match weights must add up to 100, enforced in the database and in the admin form; applications store `matchScoreAtApply` | Stops broken scores, and recruiters see the score as it was when the person applied |
| 60 | The admin traction dashboard is computed live from the tables in v1; a nightly summary table only if it gets slow | Simplest correct option at launch scale |
| 61 | Server stack: Node.js + TypeScript, Fastify + tRPC, Prisma, PostgreSQL 16, Redis + BullMQ, Socket.io; UUID primary keys on every table | Decided by the team; typed end to end with the React frontend |
| 62 | npm workspaces with `server/` and `shared/` added; the frontend stays in `src/` | No disruption to the paused responsive work |
| 63 | `shared/` holds the zod schemas, `rules.ts`, error codes, `pn_normalize` test cases and the `AppRouter` type, and the frontend imports from it | Every rule exists in one place |
| 64 | Our own session auth (`Session` table, argon2id, httpOnly + Secure + SameSite=Lax cookie); no NextAuth | We aren't on Next.js, and the session design is already specified |
| 65 | Nginx serves the PWA and proxies `/api` and `/socket.io` to the server | Same origin, so no CORS and simpler cookies |
| 66 | Environment config is validated with zod at startup; the server refuses to boot if anything is missing | Fails fast instead of failing at runtime |
| 67 | Postgres 16 is created with an ICU UTF-8 locale; any POC host must support ICU locales and `pg_trgm` | Arabic search depends on both |
| 68 | Frontend wiring uses a data-source switch per domain (`mock` / `api`). Before a domain is wired, its direct `update()` calls move into `actions.ts` | The prototype keeps working while domains move to the real API one by one |
| 69 | Each frontend bug from the backend audit (BACKEND_PLAN.md section 7) is fixed in the build step that touches its domain | Fixes land with the code they depend on |
| 70 | Build order B0–B10 (foundation, identity, profiles, network, content, opportunities, messaging, notifications, recruiter, admin, search + account jobs), one step at a time | Small, reviewable steps; each can be rolled back on its own |
| 71 | Every step ships with Vitest tests, including tests proving the database constraints reject bad data, plus realistic Omani seed data; no secrets in git (`.env.example` only) | Rules are proven, not assumed |

## Story-by-story phase (decided 12 Dec 2026)

- Tracker: [STORY_STATUS.md](STORY_STATUS.md). Official reference: [ProNet_v1_Sprint_Plan.docx](ProNet_v1_Sprint_Plan.docx).
- These decisions change some earlier ones:
  - #50 → #97 (Bloom replies)
  - #54 → #80 (media placeholders)
  - #61 → #73, #78 and #81 (no Redis, BullMQ, Socket.io, FFmpeg or ClamAV for now; they come later behind adapters)
  - #65 → #73 (Vercel instead of Nginx in this phase)
  - #67 → #101 (Postgres version and locale)
  - #70 → #72 (story order replaces B0–B10)

### How we work

| # | Decision | Reason |
|---|---|---|
| 72 | Build by sprint-plan story, in the batch order of STORY_STATUS.md; this replaces build order B0–B10 | Each story is a whole, testable slice a user can check |
| 73 | Hosting for this phase: Vercel Pro (frontend + API as Vercel functions) + Supabase (Postgres + Storage only). Both in the same region. ⚠️ **Region to confirm** (19 Dec 2026): the first Sydney project was deleted; Vercel functions go in the same region as the two projects below. Two Supabase projects: **pronet-test** for the main deployment, **pronet-preview** shared by preview deployments (reset + seed allowed there only) | Fast to set up and cheap at test scale; same region keeps latency low; previews can never damage test data |
| 74 | tRPC and REST handlers are framework-agnostic: one Vercel entry (fetch adapter at `/api/trpc/*`) and one Fastify entry (local + a later move to ODP) | We can leave Vercel without rewriting the API |
| 75 | Prisma uses a pooled `DATABASE_URL` + `DIRECT_URL`. Migrations never run in the Vercel build. In CI, the migration job: runs on `main` only; sits behind a GitHub Environment with manual approval; connects through the **session pooler** (GitHub runners have no IPv6, so the direct host is unreachable). PR migrations never touch pronet-test | A bad preview build can never change the test database |
| 76 | Supabase is only Postgres + Storage: no Supabase Auth, no `supabase-js`, no Supabase keys in the frontend. RLS is enabled with no policies on every table, and the Data API is turned off. The Prisma role owns the tables or has BYPASSRLS. A test proves that Prisma can read and write, and that a non-owner role without BYPASSRLS gets nothing | Supabase's auto-generated REST API then exposes nothing, while our own server keeps working |
| 77 | Test deployments are access-restricted (Vercel deployment protection) and `noindex` | Test data and unfinished screens stay private |
| 78 | External services go behind adapters in `server/src/adapters/`, and env chooses the driver: SMS, email, push, error tracking, jobs (inline now, BullMQ later), rate limits + counters (Postgres now, Redis later), transcoding, virus scan. The SMS and email placeholders write to an `OutboxMessage` table. Testers read it on an Outbox screen: only when `APP_MODE=test`, and behind staff login once ADMIN-01 exists (batch 5). `APP_MODE=production` refuses to start while any placeholder driver is set | Stories can be completed now; switching to real services is a config change, never a code change |
| 79 | Rate limits and counters live in Postgres (`RateCounter`); jobs run inline in the request or by cron | No Redis needed at test scale |
| 80 | Storage is real (Supabase Storage, S3 API, private bucket, signed URLs). Transcoding and virus scanning are placeholders: media get the status `not_transcoded` / `not_scanned`. A `not_scanned` file is visible with a "not scanned" label only when `APP_MODE=test`; in production it stays hidden until scanned (#54 unchanged) | Testers can use uploads without weakening the production rule |
| 81 | No chat and no real-time in this phase: no Socket.io and no polling; notifications load when a screen opens. Chat-dependent buttons are shown **disabled with a "Coming soon" label** (one i18n key), not hidden. Chat-touching stories are PARTIAL and say what is missing | Clear scope; users can see what is coming |
| 82 | Test data, not demo data. About 60 synthetic users across personas (student, graduate, job seeker, employee, recruiter, staff) with Arabic-only, English-only and bilingual names. Edge cases: max and min lengths, mixed text, empty and complete accounts. Every status of every entity, dense and sparse networks, reports, blocks. A re-runnable reset + seed that keeps the mock store's ids | Every acceptance criterion can be tested against real data |
| 83 | Cross-device first: responsive steps 3–5 in batch 1; each screen's layout is finished in the story that completes it; PWA steps 8–10 in batch 13 | Every story is accepted on phone, tablet and laptop |
| 84 | Branching: `main` is the only long-lived branch; one branch per story, `feat/<ID>-<slug>`. Squash-merge with the commit message `feat(<ID>): <name>`. Branch protection for now: PR required + CI green, **no required review** (the owner can't approve their own PRs). Add "1 review required" when Akram starts reviewing | Simple history with one commit per story, and protection that works with one active reviewer |
| 85 | Definition of Done: the acceptance criteria pass on the real backend (tRPC + Zod + authorisation, Postgres, screen wired to the API); checked at 390 / 768 / 1280 px in English and Arabic; tests for the rules and database constraints; seed data covers the edge cases; STORY_STATUS updated. Placeholder stories end as "Done – integration pending" | One shared meaning of "done" |
| 86 | The sprint plan is copied into `docs/` as the official reference and is never edited. STORY_STATUS.md is the living tracker and records every change to the acceptance criteria | A single source of truth that shows every change |

### Answers to the open questions

| # | Decision | Reason |
|---|---|---|
| 87 | FND-05: the brand guide wins: 44px buttons and 15px body (the sprint plan said 50px and 16px) | The brand guide is the newer design authority, and the tokens already follow it |
| 88 | FND-02: keep the Vite + React SPA; no move to Next.js | The prototype works, and server rendering isn't needed until a public DOCV page (#90) |
| 89 | ONB-09: the seed domains `squ.edu.om`, `gutech.edu.om`, `utas.edu.om`, `du.edu.om` and `unizwa.edu.om` are **placeholders**, and subdomains are accepted (e.g. `student.squ.edu.om`). For the test phase the placeholders stay, and ONB-09 can be marked "Done – integration pending (real domain list)" (19 Dec 2026) | Students often have faculty subdomains; the real beta universities aren't final |
| 90 | DOCV-10 (public DOCV link) waits until launch; status "Decision – deferred to launch" | It conflicts with the access gate and noindex of the test phase (#77) |
| 91 | NET-04 Networking Strength, **v1 provisional** ⚠️ (must be approved before NET-04 is Done): `strength = min(100, round(connections × 3 + usedCircles × 5 + min(vouches, 40) × 0.5))`. `connections` = number of my connections. `usedCircles` = number of distinct circles among my connections. `vouches` = total vouches on my skills. The weights (3, 5, 0.5) and the vouch cap (40) are config values, not hard-coded | This is the formula the prototype uses today (`Network.tsx`); config lets it be tuned without a release |
| 92 | DOCV-08 profile-strength meter moves from Backlog into batch 4. ⚠️ Formula to approve: 7 equal parts. The parts are header (headline + city + specialisation), About, photo, ≥1 experience or project, ≥3 skills, education and pitch. `pct = round(done / 7 × 100)` | The meter already exists, and onboarding (ONB-08) and the match score (5 %) both use it |
| 93 | JOBS-05 / HIRE-06 match formula v1 = the implemented one. Skills 60, split equally between the job's required skills: vouched = full share, unvouched = half, missing = 0. Availability 15: full if hours and start date fit, half if close. Location 10: same city or remote. Field 10: same field. Profile 5: profile strength % × 5. Weights add up to 100 (#59). This closes the sprint plan's open question 4 | Simple and explainable; matches the "Why you match" screen |
| 94 | Reviewers for the test phase: Khalid (admin) and Akram (moderator). The 48 h review timer counts **calendar hours**. The two staff accounts are seeded **without passwords**; the CLI command `staff:create` sets the password and TOTP | No staff passwords in seed files or git |
| 95 | TRUST-02 is Done only when the reports queue exists. The reports-queue part of ADMIN-01 (with staff login + TOTP) moves into batch 5, right after TRUST-02. The Outbox screen moves behind staff login then. The company review tool (VERIFY-06) stays in batch 7 | A report nobody can read isn't a finished feature |
| 96 | JOBS-06 / JOBS-07: courses and events are seed-only in this phase (realistic test content with external links). Course completion is self-reported and labelled "self-reported"; confirmation from the provider comes later. Admin entry screens go to the Backlog (ADMIN-02) | No course partners yet; the label keeps the skill evidence honest |
| 97 | BLOOM-03: the actions are **Like + Save** (#16 wins over "Vouch"). A reply from a connection is a `BloomReply`, shown in a Replies list on the author's Bloom, with a notification. A reply from a non-connection becomes a connection request from the replier, with the reply text as the note. The normal note minimum applies, with no padding, and it counts against the replier's limits. The author sees it in Invitations with "replied to your Bloom" context; ignoring it stays silent | Replies work without chat, and strangers can't bypass connection limits |
| 98 | CHAT-05 without chat: opportunity invitations appear pinned in the Notifications career tab (with Respond) and as a card on Opportunities. **Accept** → the invitation is accepted, the opportunity enters the tracker, and the recruiter is notified. **Decline** → the recruiter is notified, with the polite template as the message | The story's value (fixing bug 6) doesn't need chat |
| 99 | HIRE-08 interview slots are built on the application now. The recruiter offers slots from candidate review, the candidate picks one in the tracker, both are notified, and the status moves to Interview. Model change: `InterviewSlotOffer` belongs to an application (`applicationId`), and `messageId` becomes optional. HIRE-08 moves from Deferred into batch 9 | Scheduling interviews is core to hiring, and doesn't need chat |
| 100 | FND-07: when offline, write actions are disabled with a clear message; there is no queue of offline actions | Queued writes would conflict with limits and server rules |
| 101 | Any Postgres ≥ 15 is accepted. A SQL locale check on the real database decides the Arabic search path: `pn_normalize` + trigram if `pg_trgm` produces Arabic trigrams, otherwise the fallback in BACKEND_PLAN section 6. **Result (12 Dec 2026):** Postgres 17, ICU provider, locale `en-US`, collate/ctype `en_US.UTF-8`; `show_trgm` returns Arabic trigrams, so search uses `pn_normalize` + trigram GIN indexes and the fallback is not needed | Supabase controls the version and locale, so we test instead of assuming |
| 102 | CI's `npm audit` fails only on **production** dependencies (`npm audit --omit=dev --audit-level=high`). Known findings that can't be fixed yet are recorded as exceptions with an expiry date in `docs/AUDIT_EXCEPTIONS.md`, starting with react-router 6 (FND-01) | Dev tools never ship to users; production findings still block merges |
| 103 | Seeded companies use made-up `.test` email domains and websites; the frontend mock still lists real companies' domains (`omantel.om`, `ooredoo.om`…) and must be changed before anything is shown outside the team | The names are fictional, but the domains belong to real companies |
| 104 | Seed ids are version-5 UUIDs derived from the mock ids (`seedId('user', 'u_khalsa')`), and the seed only inserts missing rows | Re-running never duplicates or overwrites, and mock and database stay in step |
| 105 | Error responses never include stack traces, not even in development; unexpected errors are logged on the server | A test showed internal messages reaching the client when `NODE_ENV=development` |
| 106 | `npm run test:fresh` runs the tests on a newly created local `pronet_test` database with all migrations; it refuses any non-local database | Tests don't depend on leftover dev data; this is what CI will run |
| 107 | `noindex`: every page carries `<meta name="robots" content="noindex, nofollow">`, and the Vercel config adds an `X-Robots-Tag: noindex, nofollow` header to every response, API included. No `robots.txt` `Disallow`, because it would stop crawlers from reading the noindex | A link shared by mistake never lands in search results (#77) |
| 108 | Demo hosting (25 Dec 2026): Supabase project **ProNet** (ref `uklaqmmajenzknlbzzfm`, Sydney `ap-southeast-2`) acts as pronet-test, and Vercel functions run in `syd1` (`vercel.json`). **Sydney is for the demo, with test data only**: before any real user, a new project is created in the region closest to Oman and the data is not moved. Node 24 (`engines`). The API is served from the frontend's own domain (`/api`) | Same region as the database keeps round trips short; real users' data must sit closer to Oman (#64) |
| 109 | `DIRECT_URL` is only needed by the Prisma CLI (migrations, seed, `db:reset`), so the server's env treats it as optional and it is **not** set on Vercel. The Vercel build only runs `prisma generate`, which doesn't connect | The deployed app holds only the pooled runtime connection |
| 110 | The Vercel CLI can't build on this Windows machine (symlink permission). The deployment build is checked locally by running `vercel build` inside a `node:24` Docker container on a copy of the repo, and then calling the built tRPC function against the local database | We verify the real bundle before the first deploy, without touching Vercel |
| 111 | Supabase connections from node-postgres use `sslmode=no-verify` for the demo: encrypted, but the server certificate isn't checked against Supabase's CA. Prisma's migration tool uses `sslmode=require`. ⚠️ Before real users: ship Supabase's CA certificate and use `verify-full` | node-postgres treats `require` as `verify-full`, which fails on Supabase's own CA; bundling the CA is not worth the risk the day before the demo |
| 112 | "Live" screens: with the backend on, the demo-journey screens (sign-in, jobs, apply, applicants) call the API, and every other screen keeps the mock store. Live is on in the deployed build and the dev server, off in the single-file prototype build, and off with `VITE_MOCK=1` (dev server without the API). After sign-in, the mock persona follows the real account (company member → recruiter), so the mock screens show the right side of the app | A working demo on real data without rewriting every screen first |
| 113 | AUTH-01 demo slice: one answer (`auth.invalid`) for an unknown account and a wrong password, with the same timing. "Account unavailable" only after the right password. Signing in again revokes the device's old session. Passwords for the three demo accounts come from `npm run demo:passwords` with `DEMO_PASSWORD` in the terminal (test mode only, shows the target and asks first); the seed never holds passwords. **No lockout yet** (AUTH-02): the test deployment stays behind Vercel Deployment Protection | No account enumeration; no secret in git; the risk of guessing is covered by the access gate until AUTH-02 |
| 114 | The apply procedure is `job.applyFor` (BACKEND_PLAN said `job.apply`): tRPC reserves `apply`. Until JOBS-05 scores matches on the server, `matchScoreAtApply` is stored as null and **no match % is shown anywhere on live screens** (candidate or recruiter) | No made-up numbers on real data |
| 115 | `npm run demo:reset` (test mode only; shows the target and each row, asks for `yes`) deletes only the demo students' (khalsa.said, shatha.balushi) applications to the demo job, with their answers and status events (cascade), and sets the job's `applicantCount` to the real count. Viewing other candidates during the demo ("seen") is not undone | The smallest change that makes the demo repeatable; nothing else is ever touched |
| 116 | react-router 6 audit findings are recorded as exceptions (advisory IDs, reasons and the 31 Jan 2027 expiry in [AUDIT_EXCEPTIONS.md](AUDIT_EXCEPTIONS.md)); no react-router or Vite upgrade before the demo. Same for effect and mysql2, which come in through Prisma's tooling | None of them reaches how we use the package; upgrading the day before the demo is the bigger risk |

Commit format and squash merges are in #84; the regions and the two Supabase projects are in #73; the Outbox visibility is in #78.

## Still open

- Legal confirmation of the retention rules (#56).
- The real beta universities and their email domains (#89), needed before launch.
- The final region for real users, closer to Oman (#108); Sydney is demo-only.
- Verified TLS to Supabase (`verify-full` with Supabase's CA) before real users (#111).
- ⚠️ Approval of the Networking Strength (#91) and profile-strength (#92) formulas, before batch 4.
- Course partners and confirmation of completion by providers (#96).
- What "Amplify" would do.
- Public DOCV page: decided for launch (#90).
