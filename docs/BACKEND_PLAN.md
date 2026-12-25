# ProNet backend plan

Approved 5 Dec 2026. This is the shared reference for building the ProNet v1 backend. It is based on the
current frontend (`src/types.ts`, `src/store/`, `src/lib/`) and on [API_CONTRACT.md](API_CONTRACT.md).
The decisions behind it are logged in [DECISIONS.md](DECISIONS.md) (#44–#71).

**Updated 12 Dec 2026 for the story-by-story phase** (DECISIONS #72–#101):
- **Hosting:** Vercel + Supabase.
- **Placeholder adapters:** for SMS, email, push, error tracking, jobs, rate limits, transcoding and virus scanning.
- **Not in this phase:** chat and real-time.
- **Build order:** set by [STORY_STATUS.md](STORY_STATUS.md); section 9 now points there.

Where this plan and DECISIONS #72–#101 differ, the decisions win.

**Contents:**
1. Stack and architecture
2. Repository layout
3. How the API contract maps to tRPC
4. Database schema, by domain
5. Where each rule is enforced
6. Indexes: feed, search, messages
7. Frontend bugs to fix, and in which step
8. tRPC routers and the frontend calls they replace
9. Build order (now in STORY_STATUS.md)
10. Rules for every story
11. Still open

---

## 1. Stack and architecture

| Part | This phase (test) | Later (launch / ODP) |
|---|---|---|
| Server | Node.js + TypeScript, tRPC + Zod. Framework-agnostic routers with **two entries**: a Vercel function (fetch adapter at `/api/trpc/*`) and Fastify (local dev, later ODP). REST handlers are framework-agnostic too. | Same code, Fastify entry |
| Database | **Supabase Postgres ≥ 15** (two projects: `pronet-test`, `pronet-preview`). Extensions `pg_trgm` and `citext`. Prisma as the ORM and for migrations, with a pooled `DATABASE_URL` + `DIRECT_URL`. | PostgreSQL 16 with an ICU locale |
| Jobs | `jobs` adapter: **inline** in the request, or a Vercel cron | BullMQ + Redis |
| Rate limits and counters | `limits` adapter: **Postgres** (`RateCounter` table) | Redis |
| Real-time | **None** (#81): notifications load when a screen opens; no polling | Socket.io |
| Files | **Real:** Supabase Storage via its S3 API; private bucket; pre-signed uploads; signed URLs | ODP Object Storage (same S3 module) |
| Media processing | **Sharp** for images (real, in the function). `transcode` adapter → status `not_transcoded`; `scan` adapter → status `not_scanned` | FFmpeg and ClamAV workers |
| SMS and email | `sms` / `email` adapters → **`OutboxMessage` table**, read on the Outbox screen | Omantel/Ooredoo SMS; a real email provider |
| Push | `push` adapter: placeholder | Web push (VAPID) |
| Error tracking | `errors` adapter: console | Sentry (self-hosted or EU) |
| Auth | Our own sessions: `Session` table, argon2id password hashes, httpOnly + Secure + SameSite=Lax cookie. Staff use a separate table, login, TOTP and cookie. **No Supabase Auth.** | Same |
| Hosting | **Vercel Pro**: static PWA + functions, same origin, so no CORS. Supabase (projects `pronet-test` and `pronet-preview`) and Vercel functions in the same region (#73). **Demo (26 Dec 2026): Sydney** (`ap-southeast-2` + Vercel `syd1`) with test data only; a new project closer to Oman is created before any real user (#108). Deployments are access-restricted + `noindex`. | Our own Nginx at Oman Data Park |
| Config | Env validated with zod at startup; the server refuses to boot if anything is missing. **`APP_MODE` = `test` or `production`**: production refuses to start if any adapter uses a placeholder driver. `.env.example` only; never commit secrets. | Same |
| Quality | ESLint, Prettier, Vitest, GitHub Actions (lint + typecheck + test + `npm audit --omit=dev`, #102) | Same |

**Supabase security** (#76):
- Supabase provides only Postgres and Storage: no Supabase Auth, no `supabase-js` data client, no Supabase keys in the frontend.
- **RLS is enabled with no policies on every table** (one migration step, checked by a test that lists tables without RLS), and the Data API is turned off.
- The **Prisma database role owns the tables or has BYPASSRLS**, so RLS with no policies doesn't block our own server.
- A test proves both sides: Prisma can read and write, and a non-owner role without BYPASSRLS gets **no rows** and can't insert.

**Migrations** (#75):
- Never run in the Vercel build.
- Locally: `prisma migrate dev` against a local database or `pronet-preview`.
- CI: the migration job:
  - runs on `main` only;
  - sits behind a GitHub Environment with **manual approval**;
  - connects through the Supabase **session pooler** (GitHub runners have no IPv6, so the direct host is unreachable).
- PR builds never touch `pronet-test`.

**Data residency:** all data, search and analytics stay on our own infrastructure in Oman. No Algolia and no external analytics tools.

**Time zone:** daily limits and "today" use **Asia/Muscat**, not UTC, on both server and frontend.

## 2. Repository layout

npm workspaces. The frontend stays where it is; `src/` doesn't move.

```
ProNet/
  src/                 frontend (unchanged location)
  api/trpc/[trpc].ts   Vercel function: imports the router, fetch adapter
  server/
    src/routers/       tRPC routers (framework-agnostic)
    src/services/      business rules, one module per domain
    src/adapters/      sms, email, push, errors, jobs, limits, storage, transcode, scan (one folder each, drivers chosen by env)
    src/entries/       vercel.ts (fetch handler), fastify.ts (local / ODP)
    src/rest/          framework-agnostic REST handlers (/health, /uploads, docv.pdf, exports)
    prisma/            schema, migrations, seed (test-data framework)
    scripts/           db:reset, db:seed, staff:create
  shared/              zod schemas, rules.ts, error codes, pn_normalize test cases, AppRouter type export
  docs/
  docker-compose.yml   optional local Postgres for offline work
```

- The frontend imports types and rules from `shared/`, so every rule exists in one place.
- **Frontend wiring:** each domain gets a data-source switch (`mock` | `api`), so the prototype keeps working while
  domains move to the real API one at a time.
- **Before wiring a domain:** move that domain's direct `update()` calls into `actions.ts`, so `actions.ts` is the only place that talks to the data source.

## 3. How the API contract maps to tRPC

[API_CONTRACT.md](API_CONTRACT.md) is written as REST, but each row is really one named procedure. Its rule is "keep function names when wiring".

| In the contract | In tRPC |
|---|---|
| Domain section (Auth, Network, Messages…) | One router |
| `GET` | `query` |
| `POST` / `PATCH` / `DELETE` | `mutation`, named after the `actions.ts` function |
| Path parameters | Input fields, validated by zod schemas from `shared/` |
| `{ error: "<code>" }` | `TRPCError` with `data.appCode` = the same code (en/ar copy already exists for these codes) |

**Plain Fastify routes, not tRPC:**
- `POST /uploads` (pre-signed URLs)
- `GET /me/docv.pdf`
- `GET /admin/traction.csv`
- the data-export download
- `/health`

## 4. Database schema, by domain

**Conventions:**
- UUID primary keys on every table; `createdAt` / `updatedAt` everywhere.
- Postgres enums for fixed lists; `citext` for usernames and emails.
- Content tables have `deletedAt` (user deletion) and `hiddenAt` (moderation).
- Counters (`likeCount`, `applicantCount`, `followerCount`…) are stored and updated in the same transaction. A nightly job reconciles them.

**Prisma limits:** the Prisma schema covers UUIDs, enums, composite keys and simple/GIN indexes. These go in
**hand-written migration SQL** (`prisma migrate dev --create-only`, then edit the file):
- CHECK constraints;
- partial unique indexes;
- "exactly one of these columns is set" checks;
- generated `searchText` columns and `pn_normalize()`;
- the `user_badges` view;
- the monthly analytics partitions;
- audit-log permissions.

### 4.1 Identity and auth

| Model | Key fields | Keys / notes |
|---|---|---|
| **User** | phone?, email?, username, passwordHash, passwordChangedAt, firstName, lastName, nameAlt?, **birthYear, ageVerifiedAt**, whoYouAre, goals[], lang, accountStatus (active / suspended / banned / deleting / deleted), nameLockedAt?, lockedUntil?, deletedAt?, purgeAfter?, searchText (generated) | unique phone; unique email; unique username. **No full date of birth is stored** (data minimisation under Oman's PDPL): the full date is checked at sign-up, then only the year and the check time are kept. Phone and username are cleared when the account is purged, so the phone can be reused. |
| **ReservedUsername** | username, reservedUntil | Usernames stay reserved for **90 days** after an account is deleted |
| **OtpChallenge** | purpose (signup / reset / university_email / work_email), target, codeHash, expiresAt (10 min), attempts, lockedUntil (**15 min**, own rule value), consumedAt? | index (target, purpose, createdAt) |
| **Session** | userId, tokenHash, device, city, ip, lastActiveAt, expiresAt (30 days), revokedAt?, unusual | unique tokenHash; index (userId) on active sessions |
| **UniversityVerification** | userId, email, universityDomainId, gradYear, verifiedAt, expiresAt | one active row per user |
| **UserPreferences** (1:1) | hideFromSearch, includePhoneOnPdf, readReceipts, thiqaNotify, jobAlerts, viewProfile, careerToggles (jsonb), socialToggles (jsonb), socialPausedUntil | — |
| **AccountRequest** | userId, kind (export / delete), requestedAt, completedAt, downloadExpiresAt | — |
| **TermsConsent** | userId, termsVersion, rulesVersion, acceptedAt | append-only; ONB-10 |

The short-lived sign-up token, issued between OTP verification and sign-up, is a signed token with a 15-minute expiry; no Redis needed. Nothing about an under-18 applicant is ever written to the database.

### 4.2 Profiles (DOCV), skills, vouches, badges, media

| Model | Key fields | Keys / notes |
|---|---|---|
| **Profile** (1:1 User) | headline, signature, specialisation, workStatus, city, field, major, availabilityHours, availabilityDays[], availableFrom, about, sectionOrder[], photoAssetId, pitchAssetId, bannerAssetId, bannerKind, hue | — |
| **DocvItem** | userId, section (11 list sections), position, data (jsonb, shape checked per section by zod) | index (userId, section, position) |
| **MediaAsset** | ownerUserId?, ownerCompanyId?, kind (photo / banner / pitch / post_image / post_video / pdf / voice / chat_file / cr_certificate), originalKey, processedKey?, posterKey?, mime, bytes, durationSec, isPrivate, status (uploading / processing / scanning / not_transcoded / not_scanned / ready / rejected), rejectReason? | size and duration limits per kind; only `ready` assets can be attached, plus `not_transcoded` / `not_scanned` while those adapters are placeholders. A `not_scanned` file is shown (labelled) only when `APP_MODE=test` (#80) |
| **Skill** | slug, name, nameAr?, needsTranslation, normalised names (generated) | unique slug |
| **SkillSuggestion** | name, suggestedById, status, skillId?, decidedById | — |
| **UserSkill** | userId, skillId, source (manual / experience / course), position | unique (userId, skillId) |
| **Vouch** | userSkillId, voucherId, targetUserId | unique (userSkillId, voucherId); CHECK voucher ≠ target; index (voucherId, createdAt) |
| **user_badges** (SQL view) | — | level 1 phone · level 2 active university verification · level 3 member of an approved company · graduate badge from gradYear |

### 4.3 Network

| Model | Key fields | Keys / notes |
|---|---|---|
| **Follow** | followerId, followeeUserId?, followeeCompanyId? | exactly one followee column set; unique per target |
| **ConnectionRequest** | fromId, toId, relationship, note (10–300), status (pending / accepted / ignored / withdrawn / blocked), respondedAt, sourceBloomId? | unique (fromId, toId) on pending rows; index (toId) and (fromId) on pending rows; index (fromId, toId, respondedAt) for cooldowns |
| **Connection** | ownerId, otherId, relationship, circleId, since, requestId | PK (ownerId, otherId). Two directed rows per pair, written in one transaction, so each side keeps its own circle and label. |
| **Circle** | ownerId, defaultKey?, label?, position | unique (ownerId, defaultKey); the six default circles are created at sign-up |
| **Block** | blockerId, blockedId | PK pair; CHECK they differ; index (blockedId) |
| **FeedHide** / **PostDismissal** | userId + hidden author / postId | "Hide author", "Not interested" |

**Cooldowns:**
- **Ignored** request: the sender can't send to the same person again for **30 days**.
- **Withdrawn** request: the sender can't send to the same person again for **7 days** (prevents notification spam).
- A cooldown binds **only the original sender**. The person who ignored the request can still send one.

### 4.4 Content

| Model | Key fields | Keys / notes |
|---|---|---|
| **Post** | authorUserId?, authorCompanyId?, postedById, format, title, body, coverAssetId, videoAssetId, videoSeconds, caption, jobId?, visibility, topic, university (snapshot), studentWork, like/comment/repostCount, editedAt, searchText | exactly one author column set |
| **PostNode** | postId, position, text, docAssetId?, pollId? | unique (postId, position) |
| **PostNodeMedia** | nodeId, assetId, position | — |
| **PostLike / PostSave / PostRepost** | (userId, postId) | composite PK |
| **Comment** | postId, authorId, parentId?, text, likeCount | one reply level |
| **CommentLike** | (userId, commentId) | composite PK |
| **Poll / PollOption / PollVote** | vote: pollId, userId, optionId | vote PK (pollId, userId); one poll model for ProNodes and Blooms |
| **Bloom** | authorUserId?, authorCompanyId?, postedById, type, title, audience, viewOnce, pollId?, jobId?, docvLink, likeCount, expiresAt (+24 h) | CHECK: view-once only with audience = connections |
| **BloomView** | (bloomId, viewerId), firstViewedAt | also "who opened it" for view-once |
| **BloomLike / BloomSave** | (userId, bloomId) | composite PK |
| **BloomReply** | bloomId, authorId (the replier), text, readAt? | Only for repliers who are **connected** to the author: shown in the Replies list on the author's Bloom, with a notification. Never padded (#97) |
| **ReportCase** | targetType + one typed foreign key per target (user, company, post, comment, bloom, bloomReply, message, job, oppInvite, eventQuestion), status, reporterCount, hiddenAt, resolvedById, resolution | exactly one target set; one open case per target |
| **ReportEntry** | caseId, reporterId, reason, note | unique (caseId, reporterId); CHECK note required for "other" |
| **ModerationAction / UserSanction** | action, reason, staffId; sanction kind (warn / suspend / ban), endsAt | — |

**Bloom reply from a non-connection** (#97):
- It becomes a `ConnectionRequest` from the replier with `sourceBloomId` set and the reply text as the note.
- The normal note minimum applies; no padding.
- It counts against the replier's daily and pending limits.
- The author sees it in Invitations with "replied to your Bloom" context; ignoring it stays silent.

**View-once is for Blooms only.** There are no view-once messages in v1: they would complicate reporting and moderation evidence.

### 4.5 Opportunities

| Model | Key fields | Keys / notes |
|---|---|---|
| **Job** | companyId, createdById, title, type, city, workMode (onsite / hybrid / remote), payMin, payMax, unpaid, hoursPerWeek, startMonth, durationMonths, description, requirements, field, autoMatch, status, postedAt, endsAt, applicantCount, searchText | CHECKs: open ≤60 days, payMin ≤ payMax, unpaid means no pay |
| **JobSkill** | (jobId, skillId) | ≤10 per job |
| **ScreeningQuestion** | jobId, position, text, required | ≤3 per job |
| **SavedJob / JobReferral** | (userId, jobId) [+ referrerId] | — |
| **Application** | jobId, applicantId, status, withPitch, includePhone, interviewAt, **matchScoreAtApply**, seenByRecruiterAt, lastStatusAt | **unique (jobId, applicantId)** |
| **ApplicationAnswer** | (applicationId, questionId), answer | — |
| **ApplicationStatusEvent** | applicationId, fromStatus, toStatus, actorId | full status history |
| **MatchWeights** | skills, availability, location, field, profile, setById, effectiveFrom | **CHECK sum = 100**; append-only, the latest row is current |
| **Course / CourseLesson / CourseEnrollment** | enrollment: startedAt, completedAt, completionSource (self_reported / provider), providerConfirmedAt? | enrollment PK (userId, courseId). Seed-only content in this phase; completion is self-reported and labelled (#96) |
| **Event / EventAgendaItem / EventRegistration** | hostCompanyId, streamUrl, featured | — |
| **EventQuestion / EventMute / EventHandRaise** | questions: pinnedAt, removedAt | — |

### 4.6 Messaging (one-to-one only) — chat deferred (#81)

`Chat`, `ChatMember` and `Message` are **not built in this phase**. `InterviewSlotOffer`, `InterviewSlot` and `OpportunityInvite` are built now, without chat (#98, #99).

| Model | Key fields | Keys / notes |
|---|---|---|
| **Chat** | kind, userLowId, userHighId, allowedBy (connection / application / oppInvite) + its source id, lastMessageAt | unique (userLowId, userHighId); CHECK low < high |
| **ChatMember** | (chatId, userId), mutedAt, lastReadAt, unreadCount, lastMessageAt, hiddenAt | index (userId, lastMessageAt desc) |
| **Message** | chatId, senderId, kind, text, assetId?, voiceSeconds, sharedDocvUserId?, hiddenAt, deletedAt | index (chatId, createdAt desc, id). When the sender's account is deleted, the other person sees "Message removed". |
| **InterviewSlotOffer** | **applicationId**, offeredById, minutes, videoLink, messageId? | belongs to an application (#99); `messageId` is optional and filled when chat exists; one open offer per application |
| **InterviewSlot** | offerId, position, startsAt, pickedAt?, pickedById? | at most one picked slot per offer. Picking moves the application to Interview and notifies both sides. Reminder 1 h before via the `jobs` adapter (cron) |
| **OpportunityInvite** | companyId, recruiterId, inviteeId, jobId, payText, durationText, interviewText, requirements[], respondBy, state, chatId? | one pending invite per (jobId, inviteeId). Accept → the opportunity enters the tracker + recruiter notified; Decline → recruiter notified with the polite template (#98) |

### 4.7 Notifications

| Model | Key fields | Keys / notes |
|---|---|---|
| **Notification** | recipientId, companyContextId?, kind, tab, pinned, **key + params (jsonb)**, link, actorUserId?, actorCompanyId?, groupKey, readAt? | index (recipientId, tab, createdAt desc); index on unread rows |
| **PushSubscription** | userId, endpoint, keys, platform | for PWA web push; batch 13 (NOTIF-05) |

The client renders in-app text from key + params. The server renders push text in `User.lang`.

### 4.8 Recruiter

| Model | Key fields | Keys / notes |
|---|---|---|
| **Company** | name, initials, tagline, industry, size, city, website, about, crNumber, workEmailDomain, status, logoAssetId, followerCount, approvedAt, searchText | one page per CR number: unique crNumber, ignoring rejected companies |
| **CompanyMember** | companyId, userId, role (owner / recruiter / marketing), joinedVia | **unique userId**: one company per user in v1, without needing a redesign later; exactly one owner per company |
| **CompanyVerificationRequest** | companyId, submittedById, crNumber, certificateAssetId, workEmail, workEmailVerifiedAt, freeEmailDomain, certUnreadable, status, decidedById, decidedAt, rejectionReason | keeps resubmission history |
| **CompanyJoinRequest** | companyId, userId, via, status, decidedById | — |
| **TeamInvite** | companyId, email, role, invitedById, expiresAt, acceptedAt | — |
| **AccessCode** | companyId, code, role, createdById, expiresAt (7 days), usedAt?, usedById? | unique code; single use |
| **CompanyProduct / CompanyReview** | review: stars 1–5, authorId | reviews behind a feature switch |
| **Campaign / CampaignJob** | targeting (jsonb), placements, startsAt, endsAt | — |

### 4.9 Admin

| Model | Key fields | Keys / notes |
|---|---|---|
| **StaffAccount** | email, name, role (admin / moderator), passwordHash?, totpSecret?, disabledAt | **mandatory TOTP**. Seeded **without** a password; `staff:create` sets the password and TOTP (#94). Login is refused until both are set |
| **StaffSession** | staffId, tokenHash, expiresAt, revokedAt | separate cookie; **a normal user session can never reach admin procedures** |
| **UniversityDomain** | domain, universityName, universityNameAr, active | unique domain |
| **BannedTerm** | term (normalised), kind (word / link) | unique term |
| **FeatureFlag** | key, enabled, updatedById | blooms, liveEvents, customerReviews, payments, thiqa |
| **Announcement / FeaturedItem** | text / textAr, active, dates | — |
| **AuditLog** | staffId, action, targetType, targetId, targetLabel, reason, meta | **append-only** (no UPDATE/DELETE for the app's database role) |
| **AnalyticsEvent** | name, userId?, userType, university, props (no free text) | **partitioned monthly** in Postgres |

| **AppConfig** | key, value (jsonb), updatedById | config values: Networking Strength weights (#91), profile-strength parts (#92) |

The admin traction dashboard is computed live from the tables in v1. Add a nightly summary table only if it gets slow.

### 4.10 Platform tables (adapters)

| Model | Key fields | Keys / notes |
|---|---|---|
| **OutboxMessage** | channel (sms / email / push), to, template, params (jsonb), renderedText, purpose, createdAt | Written by placeholder drivers. Read on the Outbox screen: only when `APP_MODE=test`, behind staff login from batch 5 (#78). Codes appear here in plain text, so this table is never filled in production |
| **RateCounter** | key (e.g. `sms:+9689…:2026-12-12T10`), count, windowEndsAt | unique key; atomic `INSERT … ON CONFLICT DO UPDATE`; expired rows cleaned by cron (#79) |

### 4.11 Deletion and retention (confirm with legal)

- **Days 0–30:** soft delete (`accountStatus = deleting`); the account can't be used.
- **After 30 days:** hard delete or anonymise personal data. The phone number becomes reusable; the username stays reserved for another 90 days.
- **Messages:** the deleted user's messages are removed for the other person too, who sees "Message removed".
- **Reports and audit log entries:** kept for 1 year, with the person shown as "Deleted user".

## 5. Where each rule is enforced

**Legend:**
- **DB** = CHECK constraint or foreign key
- **UQ** = unique or partial-unique index
- **SVC** = service logic, inside a transaction
- **RQ** = rate counter or background job: `RateCounter` in Postgres / inline or cron job in this phase (Redis / BullMQ later)

Every DB and UQ row gets a test that proves the database rejects bad data.

| Rule | Where | How |
|---|---|---|
| Omani mobile `+968` 7/9 + 7 digits | DB + SVC | CHECK on format; zod |
| One account per phone | UQ | unique phone (cleared when the account is purged) |
| Username 3–30, `A–Z a–z 0–9 _ .`; reserved 90 days after deletion | DB + UQ + SVC | CHECK + unique; ReservedUsername lookup |
| OTP: 6 digits, valid 10 min, 5 wrong tries → **15-min lock** | SVC + DB | `expiresAt`, `attempts` (CHECK ≤ 5), `lockedUntil`; code stored hashed |
| ≤5 SMS per number per hour; resend after 60 s | RQ | sliding window per phone |
| Under 18: stop and store nothing | SVC | full date checked in memory; only `birthYear` + `ageVerifiedAt` stored |
| Password ≥8, 1 number, 1 uppercase | SVC | zod; argon2id |
| 5 failed sign-ins → 15-min lock; 30-day sessions | RQ + DB | rate counter per identifier; `lockedUntil`; `expiresAt` |
| Admin access only with a staff session + TOTP | SVC | separate tRPC middleware and cookie |
| Headline ≤120, About ≤2,600, comment ≤1,250, ProNode ≤400, request note 10–300 | DB | CHECK on length |
| Long post 3,000–25,000 chars | DB | CHECK when format = long |
| ≤10 nodes; ≤4 images or 1 video per node; poll 2–4 options | DB + SVC | CHECK position limits; counts in the service |
| Media limits (video 90 s / 100 MB, banner 15 s / 20 MB, pitch 45 s / 50 MB, PDF 20 MB, voice 2 min, certificate 10 MB) | DB + SVC | CHECK per kind; checked again after processing; virus scan before PDFs and certificates become visible |
| Spotlight ≤6, skills ≤30, job skills ≤10, screening ≤3, circles ≤12, slots 1–5 | SVC | count inside the transaction |
| Skills come from the shared list | DB | foreign key |
| Vouch: connections only, voucher ≥7 days old, ≤10/day | SVC + RQ | — |
| No self-vouch; one vouch per person per skill | DB + UQ | CHECK + unique |
| Name locked after university verification | SVC | `nameLockedAt` |
| University domain on the approved list | SVC + DB | foreign key to UniversityDomain |
| Edit a post within 24 h; one reply level | SVC | — |
| Banned words (posts, comments, messages, Bloom replies) | SVC | normalised list cached in memory per function instance |
| New accounts (<24 h): ≤10 posts, ≤20 messages per day | RQ | daily counters, Asia/Muscat day |
| One vote per poll; one like/save/repost per item | UQ | composite PKs |
| Bloom ≤8/day; Open seat for verified recruiters only; 24 h life | RQ + SVC + DB | counter; check; `expiresAt` |
| View-once only for audience = connections | DB | CHECK |
| No duplicate pending request; none to yourself | UQ + DB | partial unique; CHECK |
| ≤30 requests/day; ≤100 pending **per sender** | RQ + SVC | counter; count on the index |
| Cooldowns: 30 days after ignore, 7 days after withdraw, sender only | SVC | latest request row for (fromId, toId) |
| Accept = connection both ways + follow both ways | SVC | one transaction |
| Block: removes connection, follows, pending requests; hides chats; silent | SVC + UQ | one transaction; unique pair |
| Who can message: connections, verified recruiter ↔ their applicants, accepted invitations | SVC | checked when the chat is created; stored in `Chat.allowedBy` |
| One chat per pair; one picked slot per offer; reminder 1 h before | UQ + RQ | — |
| Jobs stay draft until the company is approved | SVC | — |
| Job open ≤60 days; pay min ≤ max; unpaid means no pay | DB | CHECKs |
| One application per person per job | UQ | unique (jobId, applicantId) |
| Required screening answers | SVC | — |
| Status moves forward only; "Not selected" only before Accepted; "Hired" only from Accepted; withdraw only before a final decision | SVC | one transition table in the service + ApplicationStatusEvent |
| One company page per CR; one owner per company; one company per user | UQ | partial unique indexes |
| Role changes by the owner only; Marketing editors can't see applicants | SVC | router middleware |
| Access codes: single use, 7 days | UQ + SVC | unique code; atomic "use if unused and not expired" update |
| Report: note required for "Other"; one report per person per target | DB + UQ | CHECK; unique (caseId, reporterId) |
| Auto-hide at 3 reporters; scam-reported jobs hidden at once | SVC | sets `hiddenAt` in the same transaction |
| Match weights add up to 100 | DB + SVC | CHECK; the admin form enforces it too |
| Push limits: quiet hours 23:00–07:00 Asia/Muscat (except interview reminders), ≤3 grouped social per day, job match ≥70% ≤1 per day, new applicant ≤1 per job per hour | RQ | notification service (push placeholder in this phase) |
| Export within 48 h; deletion after 30 days; username reserved 90 days | RQ | scheduled jobs |
| Audit log append-only | DB | database permissions |

## 6. Indexes: feed, search, messages

**Feed** (DECISIONS #13: network posts from the last 72 h newest first, a job / person / popular item every 5 posts, simple score):
- Post `(authorUserId, createdAt desc)` and `(authorCompanyId, createdAt desc)`, only on visible posts
- Post `(university, createdAt desc)` on visible posts, for "popular from your university"
- Post `(format, createdAt desc)` and `(studentWork, createdAt desc)`, for the feed chips
- PostRepost `(userId, createdAt desc)`
- Join and filter support: Follow `(followerId)`, Connection `(ownerId)`, Block `(blockedId)`, FeedHide `(userId)`, PostDismissal `(userId)`
- Job `(status, endsAt)` on open, unhidden jobs
- Blooms: `(authorUserId, expiresAt)` on live Blooms; BloomView `(viewerId, bloomId)`; streak from `(authorUserId, type, createdAt)`
- Comments: `(postId, createdAt)` and `(postId, likeCount desc)`

v1 builds the feed when it's read. Add caching only if it gets slow.

**Search** (all behind one `search` service module, so OpenSearch or Meilisearch can replace it later):
- `pn_normalize(text)` is an unchangeable (IMMUTABLE) SQL function that reproduces `search.ts` exactly:
  - lowercase, strip accents;
  - remove Arabic diacritics and tatweel;
  - unify إأآٱ→ا, ى→ي, ة→ه, ؤ→و, ئ→ي;
  - turn other symbols into spaces.
- **The test cases live in `shared/` and must pass in both TypeScript and SQL.**
- Generated `searchText` columns on User, Company, Job, Post and Skill, with **pg_trgm GIN** indexes. The frontend matches every query word anywhere in the text; trigram indexes speed up that kind of substring match.
- Queries shorter than 3 characters fall back to a prefix index.
- A partial index skips users who chose "hide from search".
- **The database must use an ICU / non-"C" locale.** Under the "C" locale, pg_trgm treats Arabic letters as non-letters and indexes nothing.

**Locale check on Supabase** (#101; run once per project and report the result).

**Result on 12 Dec 2026:**
- Postgres 17; `datlocprovider = i` (ICU); `datlocale = en-US`; collate and ctype `en_US.UTF-8`.
- `show_trgm` on Arabic text returns trigrams. pg_trgm shows multibyte trigrams as hashed `0x…` values; that is normal, and they are indexed.
- **Decision: the trigram path is used; the fallback below is not needed.**
- DISC-03 adds a test that runs `EXPLAIN` on an Arabic query and checks that the GIN index is used.

The check:

```sql
select version();
select datcollate, datctype, datlocprovider from pg_database where datname = current_database();
select show_trgm('مهندس برمجيات');   -- must return Arabic trigrams, not {}
```

- **Arabic trigrams returned:** use `pn_normalize` + the trigram GIN indexes as above.
- **Empty result:**
  - fallback: `searchText ILIKE '%…%'` on the normalised text without a trigram index, which is fine at test-data scale;
  - or a column with a non-"C" ICU collation if the host allows it.
  - Revisit at launch (Postgres 16 + ICU, #67).

**Messages and badges:**
- Message `(chatId, createdAt desc, id)` for paging a conversation
- ChatMember `(userId, lastMessageAt desc)` for the inbox order
- Chat unique `(userLowId, userHighId)`
- Notification `(recipientId, tab, createdAt desc)`, plus an index on unread rows
- ConnectionRequest `(toId)` on pending rows, for the Network badge

## 7. Frontend bugs to fix, and in which step

The "Fixed in" column below still says B1–B10. In the story phase, each bug is fixed in the story that touches its domain (see STORY_STATUS.md):

| Old step | Batch |
|---|---|
| B1 | 2 |
| B2 | 4 (vouch: 5) |
| B3 | 5 |
| B4 | 5 for reports, 6 for posts, 11 for Blooms |
| B5 | 9 |
| B6 | 9 (CHAT-05 / HIRE-08) |
| B7 | 3 |
| B8 | 7–8 |
| B9 | 5 for sanctions, 7 for company review, Backlog ADMIN-03 for the settings forms |
| B10 | 10 for search, 12 for account jobs |

Bug 7 (copied chats) waits for chat.

| # | Bug or gap | Schema effect | Fixed in |
|---|---|---|---|
| 1 | `maxPending` counts every invitation in the state, not the sender's pending ones | per-sender count on pending rows | B3 |
| 2 | Ignore and withdraw delete the request and set no cooldown | keep the row with its status; 30-day / 7-day cooldowns | B3 |
| 3 | Reporting a message sends the chat id; reporting an invite sends target `job`; live questions are never reported | typed target foreign keys; new target types | B4 |
| 4 | The same person can report a target several times and trigger the auto-hide alone | unique (case, reporter) | B4 |
| 5 | Auto-hide only hides jobs and posts | `hiddenAt` on every reportable table | B4 |
| 6 | `sendOppInvite` sends a chat message instead of creating an invitation; the invite type has no invitee or job | OpportunityInvite with `inviteeId`, `jobId` | B6 |
| 7 | Chats are copied per owner (`ownerId`, `withId`, `fromMe`, fallback `u_khalsa`) | shared Chat + ChatMember; `senderId` | B6 |
| 8 | Per-user flags on shared objects (`liked`, `saved`, `reposted`, `voted`, `seen`, `registered`, `followed`, `started`, `completed`, `referredBy`) | join tables + stored counters | B3–B5, per domain |
| 9 | `withdrawApplication` has no guard | state machine | B5 |
| 10 | `moveApplication` fails silently; `FLOW_` duplicates `FLOW`; the tracker history is hard-coded | one transition table + ApplicationStatusEvent; error codes | B5 |
| 11 | `vouch()` doesn't check its own rules, counts the daily limit even when nothing happens, and fails silently | unique Vouch + server checks | B2 |
| 12 | `replyToBloom` pads short text and disguises replies as connection requests | BloomReply table | B4 |
| 13 | Sign-up overwrites `u_khalsa`; passwords aren't stored; changing the password doesn't check the current one | passwordHash, passwordChangedAt; revoke other sessions | B1 |
| 14 | The OTP lock reuses the 10-minute validity | `RULES.otp.lockMinutes = 15` in `shared/` | B1 |
| 15 | Approving a suggested skill sets `nameAr = name` | `nameAr` empty + `needsTranslation` | B2 (skills), B9 (admin form) |
| 16 | Suspend and ban only write to the audit log | UserSanction + `accountStatus` | B9 |
| 17 | Notifications stored as pre-formatted strings in two lists | key + params; `companyContextId` | B7 |
| 18 | Hard-coded identities (`meId`, `co_northstar` ×11, access code `NS7K2Q`, "SQU" mapping); joining recruiters choose their own role | session user; CompanyMember; AccessCode decides the role | B1 (session), B8 (recruiter) |
| 19 | Daily limits reset at **UTC** midnight; mutual-connection counts are fake | Asia/Muscat day keys; mutual connections from the Connection index | B1 (time zone, frontend too), B3 (mutuals) |
| 20 | Profile media are booleans; Bloom streak hard-coded; data export and deletion only record a date | MediaAsset; streak from Bloom index; AccountRequest jobs | B2, B4, B10 |
| 21 | The admin weights form doesn't require a total of 100 | CHECK + form validation | B9 |

## 8. tRPC routers and the frontend calls they replace

The "Step" column uses the old B steps; see the batch mapping in section 7. The `chat` router is deferred (#81). `chat.slots.*` becomes `application.slots.offer / pick` (#99).

Prototype-only actions are not carried over: `setPersona`, `resetDemo`, the simulate buttons, and the DevPanel's direct `update()` calls.
"Acting as company" becomes an `asCompanyId` input, checked against CompanyMember.

| Router | Procedures | Replaces | Step |
|---|---|---|---|
| `auth` | requestOtp, verifyOtp, checkUsername, signUp, signIn, signOut, reset.*, changePassword | `signIn`, `signOut`, 14 direct `update()` calls in Onboarding, password change in Settings | B1 |
| `session` | list, revoke, revokeOthers | `signOutSession`, `signOutOthers` | B1 |
| `verification` | university.start, university.confirm | `verifyUniversity` | B2 |
| `profile` | get, updateMe, updateAbout, setMedia, docv.upsertItem / deleteItem / moveItem / moveSection | `updateMe`, `updateAbout`, `setDocvFlag`, `upsertSectionItem`, `deleteSectionItem`, `moveSectionItem`, `moveSection` | B2 |
| `prefs` | get, update, setLang | `setPref`, `setLang`, 5 direct `update()` calls in Settings | B2 |
| `skill` | list, setMine, suggest, vouch, unvouch | `setSkills`, `suggestSkill`, `vouch`, `unvouch` | B2 |
| `network` | follow, unfollow, request.send / accept / ignore / withdraw, connections.list, removeConnection, suggestions, circle.*, block, unblock, blocks.list | `follow`, `unfollow`, `sendConnectionRequest`, `acceptInvitation`, `ignoreInvitation`, `withdrawInvitation`, `removeConnection`, `addCircle`, `renameCircle`, `setCircle`, `blockUser`, `unblockUser` | B3 |
| `feed` | get(chip, cursor), hideAuthor, notInterested | `hideAuthor`, `notInterested`, the feed code in Home | B4 |
| `post` | create, editNodes, delete, like, save, repost, votePoll, comment.* | `createPost`, `editPostNode`, `deletePost`, `toggleLike`, `toggleSave`, `repost`, `votePostPoll`, `addComment`, `toggleCommentLike` | B4 |
| `bloom` | tray, create, view, vote, like, save, reply, replies.list, reply.toRequest, viewers | `createBloom`, `markBloomSeen`, `votePoll`, `toggleBloomLike`, `toggleBloomSave`, `replyToBloom` | B4 |
| `report` | submit | `submitReport` | B4 |
| `job` | list, get (with match), save, apply, myApplications, withdraw | `toggleSaveJob`, `applyToJob`, `withdrawApplication`, `matchScore` | B5 |
| `learning` | course.*, event.*, event.questions.* | `startCourse`, `completeCourse`, `registerEvent`, live-question state in Explore | B5 |
| `chat` | list, messages, open, send, markRead, setMuted, slots.offer, slots.pick | `ensureChat`, `sendMessage`, `markChatRead`, `offerSlots`, `pickSlot`, the direct mute `update()` | B6 |
| `oppInvite` | list, send, accept, decline | `sendOppInvite`, `acceptOppInvite`, `declineOppInvite` | B6 |
| `notification` | list, markRead, markAllRead | `markNotifRead`, `markAllRead` | B7 |
| `company` | request.*, update, get, join, team.*, invite, accessCode.create | `setRecruiterFlow`, `submitCompanyRequest`, `inviteTeam`, `createAccessCode`, `setTeamRole`, `removeTeamMember`, 2 direct `update()` calls in Recruiter | B8 |
| `workspace` | jobs.save / close / renew, applicants.list, application.move, campaign.launch, metrics | `saveJob`, `closeJob`, `renewJob`, `moveApplication`, `launchCampaign`, the direct `update()` in Workspace | B8 |
| `admin` | staffAuth.*, traction, companies.decide, reports.*, users.*, settings.*, announcement, featured, audit.list | `decideCompany`, `adminAct`, the 17 direct `update()` calls in Admin; `adminLog` becomes automatic | B9 |
| `account` | requestExport, requestDeletion | the direct `update()` calls in Settings for both | B10 |
| `analytics` | track (batch) | `track()` | B4 (first events), all steps |
| REST | `/health`, `/uploads`, `/me/docv.pdf`, `/admin/traction.csv`, export download | — | B0, B2, B9, B10 |

## 9. Build order

Replaced by the story batches in [STORY_STATUS.md](STORY_STATUS.md) (#72). The old B0–B10 scope is covered as follows:
- B0 → batch 0 (FND-02, 03, 08, 09, 01);
- B1 → batch 2;
- the rest as in the section 7 mapping.

## 10. Rules for every story

- **One story = one branch** `feat/<ID>-<slug>` = one PR, squash-merged as `feat(<ID>): <name>` (#84). Commit only after the user approves.
- **Stop after each story with:**
  - files changed;
  - migrations created;
  - how to run and test it locally on Windows;
  - which acceptance criteria pass;
  - the 390 / 768 / 1280 px checks in English and Arabic.
- **Definition of Done** (#85):
  - acceptance criteria pass on the real backend (tRPC + Zod + authorisation, Postgres, screen wired to the API);
  - tests for the rules, plus tests proving the database constraints reject bad data;
  - seed data covers the edge cases;
  - STORY_STATUS.md updated.
- `pn_normalize`: the shared test cases pass in both TypeScript and SQL.
- **Test data, not demo data** (#82): synthetic personas and edge cases, re-runnable `db:reset` + `db:seed`, same ids as the mock store. `db:reset` is refused against `pronet-test`.
- **Secrets:** never commit secrets; only `.env.example`. Staff passwords and TOTP secrets are only set through `staff:create`.
- **Frontend changes stay limited to:**
  - routing a domain's direct `update()` calls through `actions.ts`;
  - the data-source switch for that domain;
  - the story's screens and their responsive layout;
  - the section 7 bugs that the story owns.

## 11. Still open

- **Legal check of the retention rules (4.11):** 30-day soft delete, then purge or anonymise; messages removed for both sides; reports and audit kept 1 year.
- **SMS provider:** Omantel or Ooredoo adapter, sender ID registration and cost per SMS.
- **Launch host:** ODP. Postgres 16 with ICU and `pg_trgm`, plus S3-compatible object storage.
