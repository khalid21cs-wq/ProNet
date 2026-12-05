# Screen map — Wireframes v2 (21 Nov 2026) → routes → files

Numbers follow the updated document: **row-position** ("03-07" = row 3, 7th screen) + the screen code.
Legend: ✅ built as drawn · 🔁 built with an approved-doc rule on top (see DECISIONS.md) · 🔒 built but hidden at launch · ⏸ Phase 2, not built · ➕ added (approved doc needs it)

Every row is also in the prototype panel (beside the phone on a computer, or Settings → Prototype tools on a phone); tapping it sets the right persona / data state / language. Routes are hash routes (`/#/home`).

## Row 01 · Sign up — `src/screens/onboarding/Onboarding.tsx`

| No. | Code | Screen | Route | Status |
|---|---|---|---|---|
| 01-01 | ON-01 | Splash (petals bloom, ≤2 s, tap to skip, static with Reduce Motion) | `/` | ✅ |
| — | — | Language picker (first launch) | `/language` | ➕ |
| 01-02 → 01-06 | ON-02 → ON-02E | Pillars carousel, slides 1–5 (auto 4 s, swipe, pause on touch, wide active dot, EN/AR switch) | `/welcome?slide=1…5` | ✅ |
| 01-07 | ON-02F | Slide 6 · national digital ID "coming soon" (generic wording) | `/welcome?slide=6` | ✅ |
| 01-08 | ON-03 | Sign up · contact (Omani phone required, email optional) | `/signup/phone` | ✅ |
| 01-09 | ON-04 | Verify code (6 boxes, paste, auto-submit, countdown, 5 tries) | `/signup/verify` | ✅ |
| 01-10 | ON-05 | Name + date of birth | `/signup/name` | ✅ |
| 01-11 | ON-05A | Under 18 (inline on the name step; nothing stored) | `/signup/underage` | ✅ |
| 01-12 | ON-06 | Username (live check, suggestions, DOCV link preview) | `/signup/username` | ✅ |
| 01-13 | ON-07 | Password (live checklist) | `/signup/password` | ✅ |
| 01-14 | ON-08 | A few important questions | `/signup/questions` | ✅ |
| 01-15 | ON-09 | Congratulations (buttons by user type) | `/welcome-done` | ✅ |
| 01-16 | ON-09U1 | Verify university email | `/verify/university` | ✅ |
| 01-17 | ON-09U2 | Code + "You're a Verified student!" + next level greyed | `/verify/university/code`, `/verify/university/done` | ✅ |

## Row 02 · Sign in & reset

| 02-01 | ON-10 | Sign in | `/signin` | ✅ |
|---|---|---|---|---|
| 02-02 | ON-11 | Sign in · error state (attempts left, 5 → 15-min lock) | `/signin` | 🔁 |
| 02-03 | ON-12 | Reset password | `/reset`, `/reset/verify` | ✅ |
| 02-04 | ON-12B | Reset · new password | `/reset/new` | ✅ |
| 02-05 | ON-12C | Reset · success | `/reset/done` | ✅ |
| 02-06 | ON-13 | Terms & Conditions | `/terms` | ✅ |

## Row 03 · Home — `src/screens/home/Home.tsx`, `src/components/Post.tsx`

| 03-01 | HM-01 | Home feed | `/home` | ✅ |
|---|---|---|---|---|
| 03-02 | HM-02 | ProNode thread | `/post/p_ahmed` | ✅ |
| 03-03 | HM-03 | Create post (ProNode · Long post · Video; Photo, Video, Document, Poll, Event) | `/compose` | ✅ |
| 03-04 | HM-04 | Notifications (+ "A recruiter viewed your DOCV") | `/notifications` | ✅ |
| 03-05 | HM-05 | Long post · reading view | `/post/p_mariam` | ✅ |
| 03-06 | HM-06 | Post menu (⋯) | ⋯ on any post | ✅ |
| 03-07 | EMPTY-HM | Home · new user | `/home` (state: empty) | ✅ |
| 03-08 | EMPTY-NT | Notifications · empty | `/notifications` (empty) | ✅ |

## Row 04 · Opportunities — `src/screens/opportunities/Opportunities.tsx`

| 04-01 | OP-01 | Opportunities (tracker tiles incl. Saved / Referred) | `/opportunities` | ✅ |
|---|---|---|---|---|
| 04-02 | OP-02 | Job detail | `/job/j_sila_smi` | 🔁 Ask follows messaging rules |
| 04-03 | OP-03 | Apply slide-up | `/job/j_bayan_ux?apply=1` | ✅ |
| 04-04 | OP-04 | Applications tracker | `/applications` | 🔁 6-step bar |
| 04-05 | OP-05 | Course detail | `/course/c_ga` | ✅ |
| 04-06 | OP-06 | Event detail | `/event/e_fair` | ✅ |
| 04-07 | EMPTY-OP | Opportunities · no applications | `/opportunities` (empty) | ✅ |

## Row 05 · Explore — `src/screens/explore/Explore.tsx`

| 05-01 | EX-01 | Explore grid (long-press a tile → Report) | `/explore` | ✅ |
|---|---|---|---|---|
| 05-02 | EX-02 | Live event viewer (host tools, Raise hand, external stream) | `/live/e_ai?host=1` | ✅ |
| 05-03 | EX-03 | Search results | `/search?q=…` | ✅ |
| 05-04 | EMPTY-EX | Explore · empty topic | `/explore` (empty) | ✅ |
| 05-05 | EMPTY-SR | Search · no results (Arabic) | `/search?q=مهندس طيران` | ✅ |

## Row 06 · Network — `src/screens/network/Network.tsx`, connect sheet in `src/components/Overlays.tsx`

| 06-01 | NW-01 | Network · web view | `/network` | ✅ |
|---|---|---|---|---|
| 06-02 | NW-02 | List by circle | `/network?view=list` | ✅ |
| 06-03 | NW-03 | Connect request (templates) | Connect on any profile | ✅ |
| 06-04 | NW-04 | Invitations | `/network/invitations` | ✅ |
| 06-05 | NW-05 | Suggested for you | `/network/suggested` | ✅ |
| 06-06 | EMPTY-NW | Network · 0 connections | `/network` (empty) | ✅ |

## Row 07 · Messages — `src/screens/messages/Messages.tsx`

| 07-01 | MS-01 | Inbox | `/messages` | ✅ |
|---|---|---|---|---|
| 07-02 | MS-02 | Invitation preview | `/messages?invite=inv_bayan` | ✅ |
| 07-03 | MS-03 | Chat (interview slots, Mute · Report · Block) | `/chat/c_muna` | 🔁 no E2E claim / no location |
| 07-04 | MS-04 | New message · restricted | `/messages/new` | 🔁 |
| 07-05 | EMPTY-MS | Messages · empty | `/messages` (empty) | ✅ |

## Row 08 · Profile & settings — `src/screens/profile/Profile.tsx`, `src/screens/settings/Settings.tsx`, `src/screens/pay/Pay.tsx`

| 08-01 | PR-01 | My DOCV | `/me` | ✅ |
|---|---|---|---|---|
| 08-02 | PR-02 | Another person | `/u/mariam.ux` | ✅ |
| 08-03 | PR-03 | Settings | `/settings` | ✅ |
| 08-04 | PR-04 | Delete confirmation | Settings → Delete account | ✅ |
| 08-05 | PR-05 | Edit profile | `/me/edit` | ✅ |
| 08-06 | PR-06 | Add experience (same form for every section) | `/me/section/experience/new` | ✅ |
| 08-07 | PR-09 | Career push controls | `/settings/career` | 🔁 |
| 08-08 | PR-10 | Social alerts | `/settings/social` | ✅ |
| 08-09 | PR-11 | Change password | `/settings/password` | ✅ |
| 08-10 | PR-12 | Active sessions | `/settings/sessions` | ✅ |
| 08-11 | PR-13 | Blocked accounts | `/settings/blocked` | ✅ |
| 08-12 | PR-14 | Language | `/settings/language` | ✅ |
| 08-13 | PR-15 | Download my data | `/settings/data` | ✅ |
| 08-14 | EMPTY-PR | DOCV · empty sections | `/me` (empty) | ✅ |
| 08-15 | PAY-01 | Student premium | `/plus` | 🔒 |
| — | — | Skills editor | `/me/skills` | ➕ |

## Row 09 · Blooms — `src/screens/blooms/Blooms.tsx`

| 09-02 | BL-01 | Viewer · Win | `/bloom/u_fatma` | 🔁 Like, not Vouch |
|---|---|---|---|---|
| 09-03 | BL-02 | Viewer · Ask (poll) | `/bloom/u_salim` | ✅ |
| 09-04 | BL-03 | Create a Bloom | `/bloom/new` | ✅ |
| 09-05 | BL-04 | View-once Bloom | `/bloom/u_ahmed_said?start=b6` | ✅ |
| 09-06 | BL-05 | Recruiter · Open seat | `/bloom/co_northstar` | ✅ |

## Row 10 · Recruiter verification — `src/screens/recruiter/Recruiter.tsx`

| 10-01 | RC-01 | How are you joining? | `/recruiter/start` | ✅ |
|---|---|---|---|---|
| 10-02 | RC-02 | Your company + CR certificate | `/recruiter/company` | ✅ |
| 10-03 | RC-02B | Certificate unreadable | `/recruiter/company?unreadable=1` | ✅ |
| 10-04 | RC-03N | Verify work email | `/recruiter/email` | ✅ |
| 10-05 | RC-05 | Build page · Draft mode | `/recruiter/build` | ✅ |
| 10-06 | RC-05B | Draft page preview | `/recruiter/preview` | ✅ |
| 10-07 | RC-06 | Waiting for ProNet review | `/recruiter/status` | ✅ |
| 10-08 | RC-06R | Review not approved | `/recruiter/status` (after a rejection) | ✅ |
| 10-09 | RC-08 | Approved · push notification | `/recruiter/status` (after approval) | ✅ |
| 10-10 | RC-10 | Join my employer | `/recruiter/join` | ✅ |

## Row 11 · Recruiter workspace — `src/screens/workspace/Workspace.tsx`

| 11-01 | RW-01 | Home · posting as company (4 tabs) | `/home` as company | ✅ |
|---|---|---|---|---|
| 11-02 | RW-02 | Post a job (+ Post / Event tabs) | `/compose?tab=job` | ✅ |
| 11-03 | RW-03 | Company workspace (recruiter's default home) | `/workspace` | ✅ |
| 11-04 | RW-04 | Company page | `/company/co_northstar` | ✅ |
| 11-05 | RW-05 | Admins & roles (+ access codes) | `/workspace/team` | 🔁 Owner / Recruiter / Marketing editor |
| 11-06 | RW-06 | Applicants list | `/workspace/jobs/j_ns_fe` | ✅ |
| 11-07 | RW-07 | Candidate review | `/workspace/applicant/r1` | 🔁 forward-only |
| 11-08 | RW-08 | Vertical video post | `/compose/video` | ✅ (captions "soon") |
| 11-09 | RW-09 | Hiring campaign | `/workspace/campaign` | ✅ |
| 11-10 | EMPTY-RW | Workspace · new company | `/workspace` (empty) | ✅ |
| 11-11 | EMPTY-AP | Applicants · none yet | `/workspace/jobs/:id` (empty) | ✅ |
| 11-12 | PAY-02 | Recruiter plans + billing | `/workspace/plans` | 🔒 |
| — | — | Manage jobs (close / renew) | `/workspace/jobs` | ➕ |

## Row 12 · Global — `src/components/Overlays.tsx`, `src/components/DataState.tsx`, `src/components/Layout.tsx`

| 12-02 | BADGE-01 | Badge explainer (tap any badge) | any badge | ✅ |
|---|---|---|---|---|
| 12-03 | SAFE-01 | Report | ⋯ → Report on any person / post / comment / Bloom / message / job | 🔁 approved reasons |
| 12-04 | SAFE-02 | Block confirmation (+ Also report) | ⋯ → Block | ✅ |
| 12-05 | SYS-01 | Loading (skeleton) | any screen (state: loading) | ✅ |
| 12-06 | SYS-02 | Something went wrong | any screen (state: error) | ✅ |
| 12-07 | SYS-03 | Offline (dark banner, saved content readable) | any screen (state: offline) | ✅ |

## Row 13 · Arabic reference

The whole app is translated and mirrored. Reference screens: AR-ON-03 `/signup/phone`, AR-HM-01 `/home`, AR-OP-02 `/job/j_sila_smi`, AR-PR-01 `/me`, AR-MS-03 `/chat/c_muna` (switch language in the panel). Usernames, handles, phone numbers and counters stay left-to-right; numbers use Western digits.

## Part 3 · Phase 2 — not built ⏸

ON-09B/C/D (Thiqa consent, face check, verified) · ON-10B (sign in with Thiqa) · PR-07 (verified attestation) · PR-08 (refresh government token) · RC-03 (registry match + signatory) · RC-04 (approval method) · RC-07 (signatory Thiqa approval) · RC-09 (access denied).

## Admin panel (not in the wireframes) — `src/admin/Admin.tsx`

`/#/admin` → Dashboard · Company requests · Reports queue · Users · Settings (incl. feature switches: Blooms, live events, customer reviews, payments) · Content tools · Audit log ➕
