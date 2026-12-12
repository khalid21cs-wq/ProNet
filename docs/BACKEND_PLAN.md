# ProNet backend plan

Approved 5 Dec 2026. This is the shared reference for building the ProNet v1 backend. It is based on the
current frontend (`src/types.ts`, `src/store/`, `src/lib/`) and on [API_CONTRACT.md](API_CONTRACT.md).
The decisions behind it are logged in [DECISIONS.md](DECISIONS.md) (#44–#71).

**Contents:**
1. Stack and architecture
2. Repository layout
3. How the API contract maps to tRPC
4. Database schema, by domain
5. Where each rule is enforced
6. Indexes: feed, search, messages
7. Frontend bugs to fix, and in which step
8. tRPC routers and the frontend calls they replace
9. Build order (B0–B10)
10. Rules for every step
11. Still open

---

## 1. Stack and architecture

| Part | Choice |
|---|---|
| Server | Node.js + TypeScript, Fastify, tRPC |
| Database | PostgreSQL 16, created with an **ICU UTF-8 locale**, extensions `pg_trgm` and `citext`. Prisma as the ORM and for migrations. |
| Jobs and limits | Redis 7 + BullMQ (rate limits, daily counters, media processing, reminders, push, export/deletion jobs) |
| Realtime | Socket.io (new messages, unread counts, notifications, slot picks) |
| Files | S3-compatible API behind a storage module. Dev: MinIO in Docker. Production: ODP Object Storage. |
| Media processing | BullMQ workers: **Sharp** for images (resize, strip EXIF/GPS); **FFmpeg** for videos (transcode to H.264 MP4 + poster image); **ClamAV** scan for PDFs and CR certificates before they become visible |
| Email in dev | Mailpit |
| SMS | `SmsProvider` interface: console stub in dev, Omantel/Ooredoo adapter later |
| Auth | Our own sessions: `Session` table, argon2id password hashes, httpOnly + Secure + SameSite=Lax cookie. Staff use a separate table, login, TOTP and cookie. |
| Hosting | Nginx serves the PWA and proxies `/api` and `/socket.io` to the server (same origin, so no CORS). Our own Nginx at Oman Data Park; POC host not chosen yet. |
| Config | Environment variables validated with zod at startup. The server refuses to boot if anything is missing. `.env.example` only; never commit secrets. |
| Quality | ESLint, Prettier, Vitest, GitHub Actions (lint + typecheck + test) |

**Data residency:** all data, search and analytics stay on our own infrastructure in Oman. No Algolia and no external analytics tools.

**Time zone:** daily limits and "today" use **Asia/Muscat**, not UTC, on both server and frontend.

## 2. Repository layout

npm workspaces. The frontend stays where it is during the responsive work; `src/` doesn't move.

```
ProNet/
  src/            frontend (unchanged location)
  server/         Fastify + tRPC + Prisma + Socket.io + BullMQ workers
  shared/         zod schemas, rules.ts, error codes, pn_normalize test cases, AppRouter type export
  docs/
  docker-compose.yml   Postgres 16 (ICU), Redis 7, MinIO, Mailpit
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

The short-lived sign-up token, issued between OTP verification and sign-up, lives in **Redis**. Nothing about an under-18 applicant is ever written to the database.

### 4.2 Profiles (DOCV), skills, vouches, badges, media

| Model | Key fields | Keys / notes |
|---|---|---|
| **Profile** (1:1 User) | headline, signature, specialisation, workStatus, city, field, major, availabilityHours, availabilityDays[], availableFrom, about, sectionOrder[], photoAssetId, pitchAssetId, bannerAssetId, bannerKind, hue | — |
| **DocvItem** | userId, section (11 list sections), position, data (jsonb, shape checked per section by zod) | index (userId, section, position) |
| **MediaAsset** | ownerUserId?, ownerCompanyId?, kind (photo / banner / pitch / post_image / post_video / pdf / voice / chat_file / cr_certificate), originalKey, processedKey?, posterKey?, mime, bytes, durationSec, isPrivate, status (uploading / processing / scanning / ready / rejected), rejectReason? | size and duration limits per kind; only `ready` assets can be attached |
| **Skill** | slug, name, nameAr?, needsTranslation, normalised names (generated) | unique slug |
| **SkillSuggestion** | name, suggestedById, status, skillId?, decidedById | — |
| **UserSkill** | userId, skillId, source (manual / experience / course), position | unique (userId, skillId) |
| **Vouch** | userSkillId, voucherId, targetUserId | unique (userSkillId, voucherId); CHECK voucher ≠ target; index (voucherId, createdAt) |
| **user_badges** (SQL view) | — | level 1 phone · level 2 active university verification · level 3 member of an approved company · graduate badge from gradYear |

### 4.3 Network

| Model | Key fields | Keys / notes |
|---|---|---|
| **Follow** | followerId, followeeUserId?, followeeCompanyId? | exactly one followee column set; unique per target |
| **ConnectionRequest** | fromId, toId, relationship, note (10–300), status (pending / accepted / ignored / withdrawn / blocked), respondedAt, sourceBloomReplyId? | unique (fromId, toId) on pending rows; index (toId) and (fromId) on pending rows; index (fromId, toId, respondedAt) for cooldowns |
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
| **BloomReply** | bloomId, authorId (the replier), text, readAt?, connectionRequestId? | Real replies, never padded and never disguised as connection requests. The Bloom author can turn a reply into a connection request. |
| **ReportCase** | targetType + one typed foreign key per target (user, company, post, comment, bloom, bloomReply, message, job, oppInvite, eventQuestion), status, reporterCount, hiddenAt, resolvedById, resolution | exactly one target set; one open case per target |
| **ReportEntry** | caseId, reporterId, reason, note | unique (caseId, reporterId); CHECK note required for "other" |
| **ModerationAction / UserSanction** | action, reason, staffId; sanction kind (warn / suspend / ban), endsAt | — |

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
| **Course / CourseLesson / CourseEnrollment** | enrollment: startedAt, completedAt, providerConfirmedAt | enrollment PK (userId, courseId) |
| **Event / EventAgendaItem / EventRegistration** | hostCompanyId, streamUrl, featured | — |
| **EventQuestion / EventMute / EventHandRaise** | questions: pinnedAt, removedAt | — |

### 4.6 Messaging (one-to-one only)

| Model | Key fields | Keys / notes |
|---|---|---|
| **Chat** | kind, userLowId, userHighId, allowedBy (connection / application / oppInvite) + its source id, lastMessageAt | unique (userLowId, userHighId); CHECK low < high |
| **ChatMember** | (chatId, userId), mutedAt, lastReadAt, unreadCount, lastMessageAt, hiddenAt | index (userId, lastMessageAt desc) |
| **Message** | chatId, senderId, kind, text, assetId?, voiceSeconds, sharedDocvUserId?, hiddenAt, deletedAt | index (chatId, createdAt desc, id). When the sender's account is deleted, the other person sees "Message removed". |
| **InterviewSlotOffer** | messageId, applicationId?, jobId?, minutes, videoLink | unique messageId |
| **InterviewSlot** | offerId, position, startsAt, pickedAt?, pickedById?, reminderJobId | at most one picked slot per offer; reminder 1 h before (BullMQ) |
| **OpportunityInvite** | companyId, recruiterId, inviteeId, jobId, payText, durationText, interviewText, requirements[], respondBy, state, chatId? | one pending invite per (jobId, inviteeId) |

### 4.7 Notifications

| Model | Key fields | Keys / notes |
|---|---|---|
| **Notification** | recipientId, companyContextId?, kind, tab, pinned, **key + params (jsonb)**, link, actorUserId?, actorCompanyId?, groupKey, readAt? | index (recipientId, tab, createdAt desc); index on unread rows |
| **PushSubscription** | userId, endpoint, keys, platform | for PWA web push |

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
| **StaffAccount** | email, name, role (admin / moderator), passwordHash, totpSecret, disabledAt | **mandatory TOTP** |
| **StaffSession** | staffId, tokenHash, expiresAt, revokedAt | separate cookie; **a normal user session can never reach admin procedures** |
| **UniversityDomain** | domain, universityName, universityNameAr, active | unique domain |
| **BannedTerm** | term (normalised), kind (word / link) | unique term |
| **FeatureFlag** | key, enabled, updatedById | blooms, liveEvents, customerReviews, payments |
| **Announcement / FeaturedItem** | text / textAr, active, dates | — |
| **AuditLog** | staffId, action, targetType, targetId, targetLabel, reason, meta | **append-only** (no UPDATE/DELETE for the app's database role) |
| **AnalyticsEvent** | name, userId?, userType, university, props (no free text) | **partitioned monthly** in Postgres |

The admin traction dashboard is computed live from the tables in v1. Add a nightly summary table only if it gets slow.

### 4.10 Deletion and retention (confirm with legal)

- **Days 0–30:** soft delete (`accountStatus = deleting`); the account can't be used.
- **After 30 days:** hard delete or anonymise personal data. The phone number becomes reusable; the username stays reserved for another 90 days.
- **Messages:** the deleted user's messages are removed for the other person too, who sees "Message removed".
- **Reports and audit log entries:** kept for 1 year, with the person shown as "Deleted user".

## 5. Where each rule is enforced

**Legend:**
- **DB** = CHECK constraint or foreign key
- **UQ** = unique or partial-unique index
- **SVC** = service logic, inside a transaction
- **RQ** = Redis counter or BullMQ job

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
| 5 failed sign-ins → 15-min lock; 30-day sessions | RQ + DB | Redis counter per identifier; `lockedUntil`; `expiresAt` |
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
| Banned words (posts, comments, messages, Bloom replies) | SVC | normalised list cached in Redis |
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
| Push limits: quiet hours 23:00–07:00 Asia/Muscat (except interview reminders), ≤3 grouped social per day, job match ≥70% ≤1 per day, new applicant ≤1 per job per hour | RQ | BullMQ notification worker |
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

**Messages and badges:**
- Message `(chatId, createdAt desc, id)` for paging a conversation
- ChatMember `(userId, lastMessageAt desc)` for the inbox order
- Chat unique `(userLowId, userHighId)`
- Notification `(recipientId, tab, createdAt desc)`, plus an index on unread rows
- ConnectionRequest `(toId)` on pending rows, for the Network badge

## 7. Frontend bugs to fix, and in which step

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

## 9. Build order (B0–B10)

One step at a time; stop after each.

| Step | Scope |
|---|---|
| **B0 Foundation** | npm workspaces; `docker-compose.yml` (Postgres 16 with ICU, Redis 7, MinIO, Mailpit); Fastify + tRPC skeleton; `/health`; zod env; error-code mapping (`TRPCError.data.appCode`); ESLint, Prettier, Vitest; GitHub Actions (lint + typecheck + test). **No domain tables yet.** |
| **B1 Identity + auth** | Schema 4.1; migrations including hand-written CHECKs; OTP through the `SmsProvider` interface (console stub in dev); sessions; Redis rate limits; Asia/Muscat day handling. Then wire Onboarding and sign-in to the API behind the data-source switch. |
| **B2 Profiles** | Profiles, DOCV items, skills, vouches, `user_badges` view; media upload flow (pre-signed URLs + Sharp / FFmpeg / ClamAV workers); university verification; preferences. |
| **B3 Network** | Follows, requests (with cooldowns), connections, circles, blocks. |
| **B4 Content** | Posts, nodes, comments, polls, reports and moderation, feed query, Blooms, BloomReply. |
| **B5 Opportunities** | Jobs, applications + status state machine, match scoring on the server, courses, events. |
| **B6 Messaging** | Chats over Socket.io, interview slots + reminders, opportunity invitations. |
| **B7 Notifications** | Notification table, BullMQ worker with push limits and quiet hours, web-push subscriptions. |
| **B8 Recruiter** | Companies, verification requests, team, access codes, join requests, workspace, campaigns. |
| **B9 Admin** | Staff auth with TOTP, settings (domains, skills, banned words, weights, flags), moderation actions and sanctions, audit-log permissions, traction. |
| **B10 Search and account jobs** | `pn_normalize` + trigram indexes + the search module; data export and account deletion / anonymisation jobs. |

## 10. Rules for every step

- **Stop after each step with:**
  - files changed;
  - migrations created;
  - how to run and test it locally on Windows.
- **Tests in every step:**
  - Vitest for services and rules;
  - tests proving the database constraints reject bad data (duplicate application, self-vouch, weights ≠ 100, etc.).
- `pn_normalize`: the shared test cases pass in both TypeScript and SQL.
- **Seed data:** realistic Omani demo data per domain, matching the current mock store.
- **Commits:**
  - after approval, as `feat(api): B<N> - <name>`;
  - never commit secrets; only `.env.example`.
- **Frontend changes stay limited to:**
  - routing a domain's direct `update()` calls through `actions.ts`;
  - adding the data-source switch for that domain;
  - fixing the section 7 bugs that step owns.

## 11. Still open

- **Legal check of the retention rules (4.10):** 30-day soft delete, then purge or anonymise; messages removed for both sides; reports and audit kept 1 year.
- **POC host:**
  - not chosen yet;
  - before choosing, confirm it supports **ICU locales and the pg_trgm extension**, because Arabic search depends on both;
  - also confirm S3-compatible object storage (ODP Object Storage).
- **Bloom reply → connection request:** decide the exact flow in B4. Who is the sender? Does it count against daily and pending limits? Does the reply text become the note?
- **SMS provider:** Omantel or Ooredoo adapter, sender ID registration and cost per SMS.
