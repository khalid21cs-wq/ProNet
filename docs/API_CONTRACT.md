# API contract the front-end expects (draft for the backend team)

Every mutation in `src/store/actions.ts` maps to one endpoint below; every read in the screens maps to a GET. Keep function names when wiring so screens don't change. All endpoints are JSON over HTTPS, authenticated with a session token (30-day device sessions). Errors return `{ error: "<code>" }` — the codes below are already translated in the language files.

Shapes = the TypeScript types in `src/types.ts`.

## Auth & sign-up
| Method | Path | Body → Response | Rules / error codes |
|---|---|---|---|
| POST | `/auth/otp` | `{ phone }` → `{ sentAt }` | Omani +968 only; one account per number (`phone_taken`); 5 SMS/number/hour (`sms_limit`) |
| POST | `/auth/otp/verify` | `{ phone, code }` → `{ signupToken }` | 6 digits, valid 10 min, 5 wrong tries (`code_locked`) |
| GET | `/auth/username/:name` | → `{ available, suggestions[] }` | 3–30, letters/numbers/_/. |
| POST | `/auth/signup` | `{ signupToken, firstName, lastName, dob, username, password, whoYouAre, goals[], lang }` → `{ session, user }` | Under 18 → `underage` and **store nothing**; password ≥8, 1 number, 1 uppercase, hashed |
| POST | `/auth/signin` | `{ identifier, password }` → `{ session, user }` | identifier = phone/email/username; 5 failures → 15-min lock (`locked`, `attemptsLeft`) |
| POST | `/auth/reset` · `/auth/reset/verify` · `/auth/reset/password` | contact → code → `{ password, signOutOthers }` | |
| POST | `/verify/university` · `/verify/university/code` | `{ email }` → `{ code }` | domain must be on the approved list (`domain_not_listed`); locks first/last name |
| GET/DELETE | `/sessions`, `/sessions/:id`, `/sessions/others` | | current device can't sign itself out here |

## Profile (DOCV) & skills
| Method | Path | Notes |
|---|---|---|
| GET | `/users/:username` | respects blocks and "hide from search" |
| PATCH | `/me` | header fields, availability, status, university; name locked after university verification |
| PATCH | `/me/docv` | about (≤2,600), section order, banner kind, pitch flag |
| POST/PATCH/DELETE | `/me/docv/:section/:itemId` | `upsertSectionItem`, `deleteSectionItem`, `moveSectionItem`; skills used become Capability Assets |
| PUT | `/me/skills` | ≤30, ids from the shared list |
| POST | `/skills/suggestions` | admin approves |
| POST/DELETE | `/users/:id/skills/:skillId/vouch` | connections only, voucher ≥7 days, ≤10/day (`not_connected`, `too_new`, `daily_limit`) |
| GET | `/me/docv.pdf?phone=0|1` | phone left out unless switched on |
| POST | `/uploads` | banner (≤15 s, 20 MB), pitch (≤45 s, 50 MB), video (≤90 s, 100 MB), CR cert (≤10 MB, private) → expiring URLs |

## Feed, posts, comments
| Method | Path | Notes |
|---|---|---|
| GET | `/feed?chip=forYou|following|studentWork|jobAlerts|longReads|videos&cursor=` | v1 order described in DECISIONS #13; mixed items `{ kind: 'job'|'people'|'popular' }` every 5 posts |
| POST | `/posts` | ProNode (≤400 × ≤10, ≤4 images or 1 video per node; optional `doc` PDF and `poll` 2–4 options per node) · long (3,000–25,000) · video (≤90 s, jobId optional); banned-word filter (`banned`); new accounts ≤10 posts/day (`new_limit`) |
| PATCH/DELETE | `/posts/:id` | edit ≤24 h → `editedAt` |
| POST/DELETE | `/posts/:id/like` · `/save` · `/repost` | |
| POST | `/posts/:id/nodes/:i/vote` | `{ option }` one vote per person; results returned after voting (`votePostPoll`) |
| GET/POST | `/posts/:id/comments?sort=top|latest` | ≤1,250 chars, one reply level |
| POST | `/posts/:id/hide-author`, `/posts/:id/not-interested` | |

## Blooms
| Method | Path | Notes |
|---|---|---|
| GET | `/blooms/tray` | grouped by author, last 24 h, seen/unseen counts, streak, live |
| POST | `/blooms` | type, audience, viewOnce (only if audience = connections), poll, jobId (Open seat: verified recruiters only); ≤8/day |
| POST | `/blooms/:id/view` · `/vote` · `/like` · `/save` · `/reply` | reply → DM if connected, else connection request |
| GET | `/blooms/:id/viewers` | author only |

## Network
| Method | Path | Notes |
|---|---|---|
| POST/DELETE | `/follow/:id` | one-way, no approval |
| POST | `/connections/requests` | `{ toId, relationship, note }` note 10–300; ≤30/day, ≤100 pending, 30-day cooldown after ignore (`daily`, `pending`, `cooldown`) |
| POST | `/connections/requests/:id/accept|ignore|withdraw` | ignore doesn't notify |
| GET | `/connections?circle=` · `/suggestions?filter=` | |
| PATCH | `/circles/:id`, POST `/circles` | ≤12 circles |
| POST/DELETE | `/blocks/:userId` | removes connection, hides both, stops messages, silent. `GET /blocks` returns `{ userId, blockedAt }` |

## Messages
| Method | Path | Notes |
|---|---|---|
| GET | `/chats?filter=all|opportunity|peer|other` · `/chats/:id/messages` | |
| POST | `/chats` | allowed only: connections; verified recruiter ↔ their applicants; accepted invitations (`connect_to_message`) |
| POST | `/chats/:id/messages` | text, image, PDF ≤20 MB, voice ≤2 min, DOCV, slots; banned words; new accounts ≤20/day |
| POST | `/chats/:id/slots` · `/slots/:msgId/pick` | 1–5 slots + pasted video link; reminders 1 h before |
| GET/POST | `/opportunity-invitations`, `/:id/accept|decline` | recruiter → anyone not hiding DOCV; chat opens after accept |
| PATCH | `/chats/:id` | `{ muted }` |
| PATCH | `/me/prefs` | read receipts, privacy, notifications, language |

## Opportunities
| Method | Path | Notes |
|---|---|---|
| GET | `/jobs?type=&q=` · `/jobs/:id` | includes `match: { score, lines[] }` computed with the admin weights |
| POST/DELETE | `/jobs/:id/save` | |
| POST | `/jobs/:id/apply` | `{ answers, withPitch, includePhone }`; one per person per job (`already`); required screening answers |
| GET | `/me/applications?status=` | `noResponse` after 30 days |
| POST | `/applications/:id/withdraw` | before a final decision |
| GET | `/courses/:id`, POST `/courses/:id/start|complete` | completion confirmed by provider → certificate + skill on DOCV |
| GET | `/events/:id`, POST `/events/:id/register` | reminder in Notifications |

## Recruiters & companies
| Method | Path | Notes |
|---|---|---|
| POST | `/companies/requests` | `{ name, crNumber, certificateUploadId, workEmail }`; one page per CR (`page_exists`); free domains flagged. Upload check returns `cert_unreadable` for tiny/blurry images (RC-02B) |
| GET | `/companies/requests/mine` | status timeline + `rejectionReason`, `decidedAt` (RC-06 / RC-06R) |
| POST | `/companies/requests/work-email/verify` | 6-digit code |
| PATCH | `/companies/:id` | page fields (draft until approved) |
| GET | `/companies/:id` | public page; sections About · Spotlight · Products · Jobs · Employees · Reviews |
| POST/PATCH | `/companies/:id/jobs` | draft only until approved; ≤60 days, renew. Fields added 21 Nov: `hybrid`, `requirements` (text), `autoMatch` (suggest top DOCVs) |
| GET | `/companies/:id/jobs/:jobId/applicants?status=&sort=match|newest` | by team role (Marketing editors: 403) |
| POST | `/applications/:id/status` | `{ status }` forward only; `not_selected` only before Accepted; `hired` only from Accepted (counts in traction); notifies the student |
| POST | `/companies/:id/join` | work email (auto), access code (single use, 7 days) or Owner approval |
| GET/POST/PATCH/DELETE | `/companies/:id/team`, `/invites`, `/access-codes` | Owner only for role changes |
| POST | `/companies/:id/campaigns` | jobs, targeting, placements, dates → estimated reach |

## Live events (host tools)
`POST /events/:id/questions` · `POST /events/:id/questions/:qid/pin|remove` (host team only) · `POST /events/:id/mute/:userId` (host) · `POST /events/:id/raise-hand`. The stream itself is the organiser's YouTube / Zoom link in v1.

## Account
`POST /me/export` → `{ requestedAt }` — ZIP prepared within 48 h, emailed as a secure link valid 7 days (profile + DOCV PDF, posts / ProNodes / Blooms, messages, connections + circles, applications + statuses). `DELETE /me` — completed within 30 days.

## Hidden at launch (PAY-01 / PAY-02)
No endpoints needed for v1. When billing is switched on: `GET /plans?audience=student|company`, `POST /subscriptions`. Admin feature switch `payments` controls visibility.

## Notifications
`GET /notifications?tab=career|social` · `POST /notifications/:id/read` · `POST /notifications/read-all`. Notification kinds include `docv_views` as a single view ("A recruiter at {company} viewed your DOCV") and as the weekly summary. Push rules per the approved table (quiet hours 23:00–07:00 Oman time except interview reminders; grouped social pushes ≤3/day; job match ≥70% ≤1/day; new applicant ≤1/job/hour). Each notification carries a `link` = in-app route.

## Safety
`POST /reports` `{ target, targetId, reason, note? }` — reasons: fake · scam · harassment · hate · sexual · spam · other (note required). Auto-hide at 3+ reporters; jobs reported as scam hidden immediately.

## Admin (2FA, roles Admin / Moderator)
`GET /admin/traction` (+ `?format=csv`) · `GET/POST /admin/companies/:id/approve|reject` · `GET /admin/reports`, `POST /admin/reports/:id/action` (dismiss · remove · warn · suspend_7d · ban, reason required) · `GET /admin/users?q=` + suspend · ban · reset-verification · change-name · `GET/PUT /admin/settings` (domains, skills, banned words, weights, feature switches) · `POST /admin/announcement`, `/admin/featured` · `GET /admin/audit`.

## Analytics
`POST /events` `{ event, at }` — server attaches userId, userType, university. Events: sign_up_started, sign_up_completed, university_verified, profile_section_added, post_created, bloom_created, like, comment, vouch_given, connection_requested, connection_accepted, message_sent, job_viewed, job_applied, status_changed, hired, company_requested, company_approved, report_created, thiqa_notify_optin. Never send message or post text.
