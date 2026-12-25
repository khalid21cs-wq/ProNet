# ProNet v1: story status

The living tracker for building ProNet story by story.

- **Official reference:** [ProNet_v1_Sprint_Plan.docx](ProNet_v1_Sprint_Plan.docx). Don't edit the Word file; this file records every change to it.
- **Background:** decisions in [DECISIONS.md](DECISIONS.md) (#72–#101 cover this phase); architecture and schema in [BACKEND_PLAN.md](BACKEND_PLAN.md).
- **Update this file in every story PR:** set the Status column, and add a line to the change log at the end.

**This phase** (DECISIONS #72–#86):
- Vercel + Supabase hosting.
- Placeholder adapters for SMS, email, push, error tracking, jobs, rate limits, transcoding and virus scanning.
- No chat or real-time.
- Synthetic test data only.

## How to read this file

**Category** (what can be built now):

| Category | Meaning |
|---|---|
| READY | Can be fully completed now |
| PLACEHOLDER | Can be completed now with a placeholder adapter; final status "Done – integration pending" |
| PARTIAL | Can be completed except a chat / real-time part, named in Notes |
| DEFERRED | Needs chat or real-time; waits for that phase |
| LAUNCH | Decided to wait until launch |
| BACKLOG | Not in this phase |

**Status:** To do · In progress · In review · Done · Done – integration pending · Partial · Deferred · Decision – deferred to launch.

**Definition of Done** (DECISIONS #85), all of these:
- acceptance criteria pass on the real backend (tRPC + Zod + authorisation, data in Postgres, screen wired to the API);
- checked at 390 / 768 / 1280 px in English and Arabic;
- tests for the story's rules and its database constraints;
- seed data covers the story's edge cases;
- this file updated.

**⚠️** marks a provisional decision that must be confirmed before the story can be marked Done.

## Changes to the sprint plan's acceptance criteria

These override the Word document:

| Story | Change | Decision |
|---|---|---|
| FND-02 | "Next.js 14" → **Vite + React SPA** with tRPC served by Vercel functions (fetch adapter) and Fastify (local / ODP) | #88 |
| FND-05 | "50px full-width primary button, 16px body" → **brand guide: 44px buttons, 15px body** | #87 |
| FND-07 | "Offline banner with queued actions" → offline banner; **writes are disabled with a clear message**, no queue | #100 |
| FND-10 | "Desktop shows a centred column" → responsive layouts for phone, tablet and laptop (responsive steps 3–5 + per-screen layouts) | #83 |
| ONB-09 | Domain allowlist = placeholder list `squ.edu.om`, `gutech.edu.om`, `utas.edu.om`, `du.edu.om`, `unizwa.edu.om`, **subdomains accepted**. Test phase: placeholders stay; final status "Done – integration pending (real domain list)" | #89 |
| DOCV-08 | Moved from Backlog into batch 4 (the meter already exists). ⚠️ Formula to be approved | #92 |
| DOCV-10 | Deferred to launch (conflicts with the access gate and noindex in this phase) | #90 |
| NET-04 | Networking Strength = v1 provisional formula with configurable weights. ⚠️ To be approved | #91 |
| TRUST-02 | Done only once the reports queue (ADMIN-01) exists | #95 |
| ADMIN-01 | Moved to batch 5, right after TRUST-02; includes staff login + TOTP and the `staff:create` CLI | #94, #95 |
| VERIFY-06 | Reviewers for the test phase: Khalid (admin) and Akram (moderator). 48 h timer in calendar hours. ⚠️ | #94 |
| JOBS-05 | Match formula v1 = the implemented formula (closes the sprint plan's open question 4) | #93 |
| JOBS-06 / JOBS-07 | Seed-only content with external links. Course completion is self-reported and labelled "self-reported". ⚠️ | #96 |
| BLOOM-03 | "Vouch + Save" → **Like + Save**. Reply from a connection = BloomReply (Replies list + notification). Reply from a non-connection = a connection request with the reply as the note | #97 |
| CHAT-05 | Without chat: invitations pinned in Notifications (career tab, Respond) + a card on Opportunities. **Accept** → opportunity enters the tracker, recruiter notified. **Decline** → recruiter notified with the polite template | #98 |
| HIRE-08 | Interview slots on the **application**, not in chat: the recruiter offers slots on candidate review, the candidate picks on the tracker, both are notified, and the status moves to Interview | #99 |
| All chat-dependent buttons | Shown **disabled with "Coming soon"** (one i18n key), not hidden | #81 |

## Batches (completion order)

One story = one branch (`feat/<ID>-<slug>`) = one squash-merged PR. Before a domain is wired to the API, its direct `update()` calls move into `actions.ts`.

| Batch | Stories | Notes |
|---|---|---|
| **0 · Foundation** | FND-02 → FND-03 → FND-08 → FND-09 → FND-01 | Server skeleton (Vercel + Fastify entries), core schema with RLS, test-data framework, adapters + Outbox, CI |
| **1 · Cross-device UI** | FND-04 (responsive step 3, navigation), UI-04 (step 4, sheets and dialogs), UI-05 (step 5, keyboard and accessibility basics), FND-05, FND-06, FND-07 | Every later story is tested at 390 / 768 / 1280 px |
| **2 · Sign-up & sign-in** | ONB-01, ONB-02, ONB-03, ONB-04, ONB-05, ONB-06, ONB-07, ONB-08, ONB-10, AUTH-01, AUTH-02, AUTH-03 | + Outbox screen for testers (`APP_MODE=test` only) |
| **3 · Notifications core** | NOTIF-02, NOTIF-01, NOTIF-04 | Earlier than the sprint plan: later stories' criteria need stored notifications |
| **4 · Profile** | DOCV-13 → DOCV-01, DOCV-02, DOCV-03, DOCV-04, DOCV-06, DOCV-08, DOCV-09, AUTH-04, TRUST-03, ONB-09 | — |
| **5 · Network & safety** | NET-01, NET-02, NET-03, NET-05, NET-07, NET-08, NET-04, DOCV-07, DOCV-05, TRUST-01, TRUST-02, **ADMIN-01** | ADMIN-01 brings staff login + TOTP; the Outbox screen moves behind staff login here |
| **6 · Feed** | FEED-02, FEED-03, FEED-04, FEED-01, FEED-05, FEED-06, FEED-07, FEED-09 | — |
| **7 · Recruiter verification** | VERIFY-01, VERIFY-02, VERIFY-03, VERIFY-04, VERIFY-05, VERIFY-06 | — |
| **8 · Workspace & company page** | HIRE-01, HIRE-02, HIRE-03, HIRE-04, HIRE-05, VERIFY-07, FEED-08 | — |
| **9 · Opportunities & hiring** | JOBS-01, JOBS-02, JOBS-05, JOBS-03, JOBS-04, HIRE-06, HIRE-07, HIRE-08, CHAT-05 | — |
| **10 · Discover** | DISC-01, DISC-03, JOBS-06, JOBS-07, DISC-02, NET-06 | Search after every domain has its search text |
| **11 · Blooms** | BLOOM-01, BLOOM-02, BLOOM-04, BLOOM-05, BLOOM-06, BLOOM-03 | — |
| **12 · Account & controls** | NOTIF-03, AUTH-05, DOCV-11, DOCV-12 | Export and delete need every domain |
| **13 · PWA** | UI-07 (code splitting), PWA steps 8–10 = FND-10, NOTIF-05 | — |
| **14 · Launch quality** | I18N-01, QA-01, QA-02, QA-03, QA-04 | — |
| **Deferred** | FND-11, CHAT-01, CHAT-02, CHAT-03, CHAT-04, CHAT-06 | Waits for the real-time phase |
| **Launch** | DOCV-10 | — |
| **Backlog** | HIRE-09, HIRE-10, ADMIN-02 (proposed), ADMIN-03 (proposed) | See "Proposed new stories" |

**Totals (109 stories):**

| READY | PLACEHOLDER | PARTIAL | DEFERRED | LAUNCH | Total |
|---|---|---|---|---|---|
| 77 | 15 | 10 | 6 | 1 | 109 |

- HIRE-09 and HIRE-10 are Backlog stories, counted under their category.
- UI-04, UI-05 and UI-07 are responsive steps without a sprint-plan ID; they aren't counted in the 109.

## Story matrix

### E0 · Foundation

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| FND-01 | Protected repo, CI, preview deploys | READY | To do | 0 | FND-02 | GitHub remote + Vercel project | — | Protection: PR + CI green, **no required review** until Akram reviews (#84). CI: lint, typecheck, tests, `npm audit --omit=dev` with recorded exceptions (#102). Migration job on main only, behind a GitHub Environment with manual approval, using the session pooler (#75) |
| FND-02 | Base stack wired | READY | Done | 0 | — | — | — | Vite + React (#88). tRPC + Zod; Vercel fetch entry + Fastify entry; zod env; `APP_MODE`; adapter skeleton; auth middleware stub |
| FND-03 | v1 data model + seed | READY | Done | 0 | FND-02 | Supabase projects | — | Core tables + **RLS on every table**; Prisma role owns tables or has BYPASSRLS, **with a test** that a non-owner role gets nothing (#76). Re-runnable `db:reset` / `db:seed`, test-data framework (#82) |
| FND-04 | Same top bar + tabs everywhere | READY | To do | 1 | — | — | HM-01, RW-01 | Responsive step 3: bottom tabs / rail / white sidebar; 5 tabs, 4 for recruiters |
| FND-05 | Design tokens + base components | READY | To do | 1 | — | — | All | Acceptance criteria updated: 44px buttons, 15px body (#87). Tokens already wired (step 1) |
| FND-06 | RTL-ready from day one | READY | To do | 1 | — | — | 13-01 | Mostly in place; the 18 hand-typed arrows are fixed in UI-05 |
| FND-07 | Loading, error, offline states | READY | To do | 1 | — | — | SYS-01/02/03 | Acceptance criteria updated: offline writes disabled with a message (#100) |
| FND-08 | Error tracking + analytics | PLACEHOLDER | To do | 0 | FND-02 | — | — | Analytics real (Postgres, monthly partitions); error tracking via adapter (console now, Sentry later) |
| FND-09 | Feature flags | READY | To do | 0 | FND-03 | — | PAY-01, PAY-02 | Flags: payments, thiqa, liveEvents, customerReviews, blooms |
| FND-10 | Installable, full-screen PWA | READY | To do | 13 | FND-04 | PWA steps 8–10 | All, SYS-03 | Acceptance criteria updated (#83) |
| FND-11 | Socket.io service | DEFERRED | Deferred | — | — | No real-time this phase (#81) | MS-03, HM-04 | — |

### E1 · Onboarding & sign-up

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| ONB-01 | Splash + carousel + language | READY | To do | 2 | FND-06 | — | ON-01, ON-02…02F | Splash ≤2 s, auto-advance, Reduce Motion |
| ONB-02 | Sign up with Omani phone | READY | To do | 2 | FND-03 | — | ON-03 | Unique phone |
| ONB-03 | 6-digit SMS code | PLACEHOLDER | To do | 2 | ONB-02 | — | ON-04 | SMS adapter → Outbox; rate limits in Postgres; OTP lock 15 min; WebOTP / one-time-code autofill |
| ONB-04 | Real name + date of birth, 18+ | READY | To do | 2 | ONB-03 | — | ON-05, ON-05A | Only `birthYear` + `ageVerifiedAt` stored (#45) |
| ONB-05 | Unique username, live check | READY | To do | 2 | ONB-04 | — | ON-06 | Reserved-words list; 90-day reservation after deletion |
| ONB-06 | Live password checklist | READY | To do | 2 | ONB-05 | — | ON-07 | argon2id; passwords actually stored (fixes bug 13) |
| ONB-07 | Two quick questions | READY | To do | 2 | ONB-06 | — | ON-08 | — |
| ONB-08 | Congratulations + next step | READY | To do | 2 | ONB-07 | — | ON-09 | Uses the profile-strength meter (DOCV-08, #92) |
| ONB-09 | Verify university email | PLACEHOLDER | To do | 4 | ONB-08, DOCV-01 | — | ON-09U1, 01-17 | Email code via the Outbox; subdomains accepted |
| ONB-10 | Terms + community rules | READY | To do | 2 | — | — | ON-13 | New `TermsConsent` table (version + timestamp) |

### E2 · Sign in & account security

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| AUTH-01 | Sign in with phone, email or username | READY | Partial (demo slice) | 2 | ONB-06 | — | ON-10 | httpOnly session cookie. **Built:** `auth.signIn` / `signOut` / `me`, `Session` table (token hash only, 30 days), argon2id, sign-in screen wired. **Missing for Done:** accounts get passwords only from `demo:passwords` until sign-up (ONB-06) exists; lockout is AUTH-02 |
| AUTH-02 | Field errors + lockout | READY | To do | 2 | AUTH-01 | — | ON-11 | 5 failures → 15 min |
| AUTH-03 | Reset password with a code | PLACEHOLDER | To do | 2 | AUTH-01, ONB-03 | — | ON-12, 12B, 12C | Code via the Outbox; "sign out other devices" ticked by default |
| AUTH-04 | Change password | READY | To do | 4 | AUTH-01 | — | PR-11 | Current password checked (fixes bug 13) |
| AUTH-05 | See + end sessions | READY | To do | 12 | AUTH-01 | — | PR-12 | City from Vercel geo headers |

### E3 · Profile (DOCV) & settings

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| DOCV-01 | My DOCV page | PLACEHOLDER | To do | 4 | DOCV-13 | — | PR-01 | Video banner stays `not_transcoded` |
| DOCV-02 | Edit my profile | READY | To do | 4 | DOCV-01 | — | PR-05 | Name locked after university verification |
| DOCV-03 | CV sections, one form pattern | READY | To do | 4 | DOCV-01 | — | PR-06 | Company search suggests verified pages |
| DOCV-04 | List my skills | READY | To do | 4 | DOCV-01 | — | PR-01 | Max 30; shared skill list |
| DOCV-05 | Vouch for a skill | READY | To do | 5 | DOCV-04, NET-02, NOTIF-02 | — | PR-01 | Fixes bug 11; vouch notification |
| DOCV-06 | "Add your first…" empty cards | READY | To do | 4 | DOCV-03 | — | EMPTY-PR | — |
| DOCV-07 | View another person's DOCV | PARTIAL | To do | 5 | DOCV-01, NET-01 | — | PR-02 | **Missing:** Message opening a chat (button disabled, "Coming soon") |
| DOCV-08 | Profile-strength meter | READY | To do | 4 | DOCV-03 | ⚠️ Formula approval (#92) | PR-01 | Moved from Backlog |
| DOCV-09 | Privacy + language settings | READY | To do | 4 | AUTH-01 | — | PR-03, PR-14 | "Prototype tools" link stays dev-server only |
| DOCV-10 | Public DOCV link | LAUNCH | Decision – deferred to launch | — | DOCV-01 | #90 | ON-06, PR-01 | Needs a server-rendered `/u/:username` route for OpenGraph |
| DOCV-11 | Download my data | PLACEHOLDER | To do | 12 | most domains | — | PR-15 | Job runs inline; link via the Outbox |
| DOCV-12 | Delete my account | PLACEHOLDER | To do | 12 | DOCV-11 | Legal check of retention (#56) | PR-04 | Purge via cron / manual command |
| DOCV-13 | Secure media upload pipeline | PLACEHOLDER | To do | 4 | FND-02 | Supabase Storage | PR-05, HM-03, RC-02 | Pre-signed uploads, Sharp, private bucket + signed URLs are real; transcode + virus scan placeholders. `not_scanned` files visible with a label **in test mode only** (#80) |

### E4 · Network, badges & safety

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| NET-01 | Follow in one tap | READY | To do | 5 | DOCV-07 | — | PR-02, NW-05 | Stored follower counters |
| NET-02 | Connection request with relationship + note | READY | To do | 5 | NET-01 | — | NW-03 | Fixes bug 1; 30-day / 7-day cooldowns (#49) |
| NET-03 | Invitations with context | READY | To do | 5 | NET-02 | — | NW-04 | Fixes bug 2; shows "replied to your Bloom" context (#97) |
| NET-04 | Network dashboard | READY | To do | 5 | NET-03, DOCV-05 | ⚠️ Formula approval (#91) | NW-01 | Weights from config, not hard-coded |
| NET-05 | Connections grouped by circles | PARTIAL | To do | 5 | NET-03 | — | NW-02 | **Missing:** the Chat button on each row (disabled, "Coming soon") |
| NET-06 | Network web map | READY | To do | 10 | NET-05 | — | NW-01 | Should; first to cut if time runs short |
| NET-07 | Suggestions that say why | READY | To do | 5 | NET-01 | — | NW-05 | Real mutual connections (fixes bug 19) |
| NET-08 | Find classmates + professors | READY | To do | 5 | NET-07 | — | EMPTY-NW | — |
| TRUST-01 | Block from anywhere | PARTIAL | To do | 5 | NET-03 | — | SAFE-02, PR-13 | **Missing:** blocking from a message |
| TRUST-02 | Report content or people | PARTIAL | To do | 5 | ADMIN-01 | — | SAFE-01 | **Missing:** reporting a message. Done only once ADMIN-01 exists (#95). Fixes bugs 3–5 |
| TRUST-03 | Badge explainer | READY | To do | 4 | DOCV-01 | — | BADGE-01 | `user_badges` view |

### E5 · Home & posting

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| FEED-01 | Home feed | READY | To do | 6 | FEED-02 | — | HM-01 | Paginated by cursor; DECISIONS #13 order |
| FEED-02 | ProNode threads | READY | To do | 6 | FND-03 | — | HM-03, HM-02 | Hard stop at 400 chars per node |
| FEED-03 | Long posts | READY | To do | 6 | FEED-02 | — | HM-03, HM-05 | — |
| FEED-04 | Media + files on posts | PLACEHOLDER | To do | 6 | DOCV-13 | — | HM-03 | Transcode + PDF scan are placeholders |
| FEED-05 | Like, comment, repost, send, save | PARTIAL | To do | 6 | FEED-01 | — | HM-01, HM-02 | **Missing:** Send into a chat (disabled, "Coming soon") |
| FEED-06 | Filter chips + For you | READY | To do | 6 | FEED-01 | — | HM-01 | — |
| FEED-07 | Useful empty feed | READY | To do | 6 | FEED-06, NET-07 | — | EMPTY-HM | — |
| FEED-08 | Post as my company | READY | To do | 8 | HIRE-01 | — | HM-03, RW-01 | `asCompanyId` checked against `CompanyMember` |
| FEED-09 | Post-quality nudge | READY | To do | 6 | FEED-02 | — | HM-03 | Could |

### E6 · Notifications

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| NOTIF-01 | Two-tier notifications centre | READY | To do | 3 | NOTIF-02 | — | HM-04 | Loaded when the screen opens |
| NOTIF-02 | One notification pipeline | PARTIAL | To do | 3 | FND-03 | — | HM-04 | **Missing:** live delivery over Socket.io. Stored as key + params; optional email via the Outbox |
| NOTIF-03 | Notification controls | READY | To do | 12 | NOTIF-01 | — | PR-09, PR-10 | — |
| NOTIF-04 | Empty notifications screen | READY | To do | 3 | NOTIF-01 | — | EMPTY-NT | — |
| NOTIF-05 | Push notifications | PLACEHOLDER | To do | 13 | NOTIF-03 | PWA steps 8–10 | HM-04, PR-09 | Push adapter: placeholder now |

### E7 · Messages

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| CHAT-01 | Secure real-time chat | DEFERRED | Deferred | — | FND-11 | #81 | MS-03 | — |
| CHAT-02 | Inbox with filters | DEFERRED | Deferred | — | CHAT-01 | #81 | MS-01 | — |
| CHAT-03 | New-message picker | DEFERRED | Deferred | — | CHAT-01 | #81 | MS-04 | — |
| CHAT-04 | Attach DOCV / files | DEFERRED | Deferred | — | CHAT-01 | #81 | MS-03 | — |
| CHAT-05 | Opportunity invitation preview | PARTIAL | To do | 9 | JOBS-04, HIRE-07 | — | MS-01, MS-02 | Flow per #98. **Missing:** the inbox ribbon, Accept opening a chat, and Decline as a chat message. Fixes bug 6 |
| CHAT-06 | Empty inbox | DEFERRED | Deferred | — | CHAT-02 | #81 | EMPTY-MS | — |

### E8 · Recruiter verification & admin tools

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| ADMIN-01 | Reports queue | READY | To do | 5 | TRUST-02 (reports exist) | — | (built by developers) | Includes staff login + TOTP + `staff:create` CLI; staff seeded without passwords (#94). Suspend/ban really apply (fixes bug 16). The Outbox screen moves behind staff login |
| VERIFY-01 | Open recruiter account | READY | To do | 7 | DOCV-09 | — | RC-01 | — |
| VERIFY-02 | Submit name, CR number, certificate | PLACEHOLDER | To do | 7 | VERIFY-01, DOCV-13 | — | RC-02, RC-02B | Private bucket; virus scan placeholder |
| VERIFY-03 | Verify work email | PLACEHOLDER | To do | 7 | VERIFY-02 | — | RC-03N | Code via the Outbox; free domains flagged |
| VERIFY-04 | Company page in Draft mode | READY | To do | 7 | VERIFY-03 | — | RC-05, RC-05B | — |
| VERIFY-05 | Track review + outcome | READY | To do | 7 | VERIFY-04, NOTIF-02 | — | RC-06, RC-06R, RC-08 | — |
| VERIFY-06 | Admin company review tool | READY | To do | 7 | ADMIN-01 | ⚠️ Reviewer setup (#94) | (built by developers) | 48 h in calendar hours; certificate via signed URL; audit log |
| VERIFY-07 | Join my employer's page | PLACEHOLDER | To do | 8 | VERIFY-05 | — | RC-10 | Work-email code via the Outbox; role decided by the code or invite (fixes bug 18) |

### E9 · Recruiter workspace & company page

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| HIRE-01 | Land on company workspace | READY | To do | 8 | VERIFY-05 | — | RW-03, RW-01 | KPIs from real data (replaces hard-coded ones) |
| HIRE-02 | Post a job | READY | To do | 8 | HIRE-01 | — | RW-02 | Publishes only when verified; 60-day limit in the database |
| HIRE-03 | Company page | READY | To do | 8 | VERIFY-04 | — | RW-04 | Customer reviews behind a flag |
| HIRE-04 | Manage admins + roles | PLACEHOLDER | To do | 8 | HIRE-01 | — | RW-05 | Email invites via the Outbox; one owner per company |
| HIRE-05 | Setup checklist | READY | To do | 8 | HIRE-01 | — | EMPTY-RW | — |
| HIRE-06 | Applicants list with match % | READY | Partial (demo slice) | 9 | JOBS-03, JOBS-05 | — | RW-06, EMPTY-AP | Same score as JOBS-05 (#93). **Built:** `workspace.jobs`, `workspace.applicants` (owner / recruiter of the job's company only; marketing, other companies and candidates get not_found), New tag from `seenByRecruiterAt`, filters. **Missing:** the match % column and "best match" sort (hidden until JOBS-05, #114), share-job / open-seat empty actions |
| HIRE-07 | Review a candidate in one place | READY | Partial (demo slice) | 9 | HIRE-06 | — | RW-07 | Status state machine + history (fixes bugs 9–10). **Built:** `workspace.application` (answers, DOCV basics, history; marks seen; phone only if shared), `workspace.moveApplication` (server-side state machine, history event, conflict-safe), live candidate screen. **Missing:** notification to the candidate (NOTIF-02), messaging / interview slots (chat, HIRE-08), pitch video, "why they match" (JOBS-05) |
| HIRE-08 | Interview slots | READY | To do | 9 | HIRE-07, JOBS-04, NOTIF-02 | — | MS-03 (later), RW-07, OP-04 | Moved from Deferred. Slots on the application (#99) |
| HIRE-09 | Vertical video posts | PLACEHOLDER | To do | Backlog | FEED-04 | — | RW-08 | Transcode placeholder |
| HIRE-10 | Hiring campaigns | READY | To do | Backlog | HIRE-02 | — | RW-09 | — |

### E10 · Opportunities

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| JOBS-01 | Opportunities tab + tracker | READY | Partial (demo slice) | 9 | HIRE-02 | — | OP-01, EMPTY-OP | Shows opportunity-invitation cards (#98). **Built:** `job.list` (open jobs of approved companies, not yet applied), `job.myApplications`, tracker tiles; one batched request. **Missing:** match ranking (JOBS-05; no match % shown), saved/referred tiles, opportunity-invitation cards, courses/events on real data |
| JOBS-02 | Job detail page | PARTIAL | Partial (demo slice) | 9 | JOBS-01 | — | OP-02 | **Built:** `job.get` (visible to candidates when open; to applicants after it closes; to company members as drafts), detail screen with overview / requirements / company. **Missing:** Ask opening a chat (disabled, "Coming soon"), save, report, "why you match" (JOBS-05) |
| JOBS-03 | One-tap apply | READY | Partial (demo slice) | 9 | JOBS-02 | — | OP-03 | **Built:** `job.applyFor` in one transaction (application + answers + first status event + applicant count), required answers, one per job (also under double taps), no applying to your own company's jobs. **Missing:** `matchScoreAtApply` (stored as null until JOBS-05), pitch video (no media yet) |
| JOBS-04 | Applications tracker | READY | Partial (demo slice) | 9 | JOBS-03 | — | OP-04 | History from `ApplicationStatusEvent`; interview slot picking (#99). **Built:** live tracker from `job.myApplications` (status filters, status pill, 6-step bar from the real history); after applying, the student lands here. **Missing:** withdraw, saved / referred tabs, "no response" hint, interview slot picking (HIRE-08) |
| JOBS-05 | Match score + upskill nudge | READY | To do | 9 | JOBS-01 | — | OP-01 | Formula v1 (#93), computed on the server |
| JOBS-06 | Course pages | READY | To do | 10 | JOBS-01 | ⚠️ Content source (#96) | OP-05 | Seed-only; completion self-reported and labelled |
| JOBS-07 | Event pages | READY | To do | 10 | JOBS-01 | ⚠️ Content source (#96) | OP-06 | Seed-only with external links |

### E11 · Explore & search

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| DISC-01 | Explore grid by topic | READY | To do | 10 | FEED-01 | — | EX-01, EMPTY-EX | — |
| DISC-02 | Watch live events | PARTIAL | To do | 10 | JOBS-07 | — | EX-02 | **Missing:** live viewer counts and Q&A updates (refresh on open only, no polling) |
| DISC-03 | Global search, en + ar | READY | To do | 10 | most domains | — | EX-03, EMPTY-SR | `pn_normalize` + trigram GIN (locale check passed, #101); test that `EXPLAIN` uses the index for Arabic queries |

### E12 · Blooms

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| BLOOM-01 | Create a Bloom | READY | To do | 11 | FEED-02 | — | BL-03 | — |
| BLOOM-02 | Bloom tray with petals | READY | To do | 11 | BLOOM-01 | — | 09-01, HM-01 | Real streak |
| BLOOM-03 | Watch + reply to Blooms | READY | To do | 11 | BLOOM-02, NET-02, NOTIF-02 | — | BL-01 | Acceptance criteria updated (#97) |
| BLOOM-04 | Vote on Ask polls | READY | To do | 11 | BLOOM-01 | — | BL-02 | — |
| BLOOM-05 | View-once Blooms | READY | To do | 11 | BLOOM-02 | — | BL-04 | — |
| BLOOM-06 | Open seat Blooms | READY | To do | 11 | BLOOM-01, JOBS-03 | — | BL-05 | — |

### E13 · Arabic, quality & launch

| ID | Story | Category | Status | Batch | Depends on | Blocked by | Screens | Notes |
|---|---|---|---|---|---|---|---|---|
| I18N-01 | Full app in Arabic | READY | To do | 14 | all screens | — | AR-ON-03, AR-HM-01, AR-OP-02, AR-PR-01, AR-MS-03 | AR-MS-03 is checked when chat returns |
| QA-01 | WCAG 2.1 AA | READY | To do | 14 | all screens | — | All | — |
| QA-02 | Security hardening | READY | To do | 14 | all | — | — | Includes RLS + Data API review and a backup/restore test |
| QA-03 | Performance + load check | PARTIAL | To do | 14 | all | — | — | **Missing:** the chat load test |
| QA-04 | Fix beta findings | READY | To do | 14 | all | Beta testers | — | — |

## Responsive steps without a sprint-plan ID

| ID | Step | Batch | Notes |
|---|---|---|---|
| UI-04 | Sheets → dialogs / side panels; focus trap; Escape for Modal; toast position | 1 | — |
| UI-05 | Hover / keyboard / focus ring; skip link; arrows → flipping icons | 1 | — |
| UI-07 | Route-level code splitting | 13 | — |

Per-screen layouts (old steps 6a–6h) are done inside the story that completes each screen. 6a (Messages) waits for chat.

## Proposed new stories (Backlog)

| ID | Story | Why |
|---|---|---|
| ADMIN-02 | Admin entry screens for courses and events | Content is seed-only this phase (#96) |
| ADMIN-03 | Admin settings screen: university domains, skills + suggestions, banned words, match weights (total 100), feature flags | No sprint-plan story covers it; needed for bugs 15 and 21 |

## Change log

| Date | Change |
|---|---|
| 12 Dec 2026 | Created from the sprint plan with the decisions of 12 Dec (#72–#101) |
| 12 Dec 2026 | Supabase check: Postgres 17, ICU `en-US`, Arabic trigrams work; DISC-03 no longer blocked |
| 12 Dec 2026 | Region: Supabase `ap-southeast-2` + Vercel `syd1` (Sydney) (#73) |
| 19 Dec 2026 | Sydney project deleted; Supabase projects are `pronet-test` and `pronet-preview`, region to confirm. ONB-09 can end as "Done – integration pending (real domain list)". CI audit policy #102 |
| 12 Dec 2026 | FND-02 in review: server workspace, tRPC (Vercel + Fastify entries), Zod env, Prisma 7 + Docker Postgres 17, Outbox adapters. TypeScript 5.6 → 5.9 (tRPC needs ≥ 5.7.2) |
| 25 Dec 2026 | FND-02 merged (PR #1). FND-03 done: 19 core models, CHECK rules + RLS on every table, re-runnable seed (60 users), 50 tests on a fresh database (#103–#106) |
| 25 Dec 2026 | Demo (26 Dec) on Sydney, test data only (#108). noindex (#107). AUTH-01 Partial (demo slice): real sessions, sign-in screen on the API, demo passwords from an env var (#112, #113) |
| 25 Dec 2026 | Demo slice merged: JOBS-01/02/03/04, HIRE-06/07, `demo:reset` (#114–#115). Whole journey checked in a browser at 390 / 768 / 1280 px in English and Arabic (22/22 each). Audit exceptions recorded (#116). DEMO_SCRIPT.md written |
