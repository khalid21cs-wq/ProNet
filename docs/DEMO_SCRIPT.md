# Demo script: Saturday 26 Dec 2026

**What the demo shows:** a student applies for a real job, and the recruiter reviews her and moves her forward. Every step reads and writes the real database; nothing is simulated.

**Length:** about 8 minutes, plus questions.

## Before the demo

Do these 30 minutes before you start.

1. Run `npm run demo:reset` against the demo database (DEMO_SETUP.md section 4). It should say "Nothing to reset … The demo is ready."
2. Open **two browser windows** side by side, both on the demo site:
   - a normal window for the **student**;
   - a private/incognito window for the **recruiter**.

   Each window keeps its own sign-in, so you never have to sign out during the demo.
3. Sign in in both windows now (the password comes from DEMO_SETUP section 3):
   - student window: `khalsa.said`
   - recruiter window: `noor.kindi`
4. In the student window, open the **Opportunities** tab once to check it loads.
5. Optional: on a phone, open the site too and sign in as `khalsa.said` to show the mobile layout.

## The journey

### 1. The student finds a job (student window)

1. Tap **Opportunities** in the bottom bar.
   - *Say:* "These are real, open jobs from verified companies. The tiles at the top track Khalsa's applications."
2. On **Junior Front-end Developer** (Northstar Digital), tap **Details**.
   - *Say:* "Pay, hours, start date and the closing date are on every job, and companies can't post jobs that ask candidates for money."
   - Open the **Requirements** tab to show the skills and screening questions, then **Company**.

### 2. The student applies (student window)

1. Tap **Apply with DOCV**.
   - *Say:* "One tap: her DOCV, her living CV, is attached automatically."
2. **Submit application** stays disabled until the required question is answered. Point this out.
3. Under **Why Northstar? \***, type for example: *"Northstar ships real products for real users, and I want to learn that way."*
4. Tap **Submit application**. You land on **My applications** with the status **Applied**.
   - *Say:* "One application per job. The server enforces it, even if she taps twice."

### 3. The recruiter sees it (recruiter window)

1. Noor is on the company **Workspace**. Tap **Manage jobs**.
2. On **Junior Front-end Developer**, tap **Applicants (8)**. Khalsa is at the top, tagged **New**.
   - *Say:* "Only Northstar's owner and recruiters can see these applicants; marketing staff and other companies can't."
3. Tap **Khalsa Said**. The **Answers** tab shows what she just wrote.
   - Show **DOCV** (university, skills) and **History** (Applied, with the time).

### 4. The recruiter moves her forward (recruiter window)

1. Tap **In review**. A message confirms it.
   - *Say:* "Moves only go forward: In review, Shortlist, Interview, Accept, then Hired. Not selected is possible until Accept. Every move is recorded."
2. Optionally also tap **Shortlist**. The **History** tab now shows each step with its time.

### 5. The student sees the change (student window)

1. Tap back, then open **My applications** again (or reload the page): the tracker loads fresh from the server.
2. The status is now **In review** (or **Shortlisted**), and the progress bar has moved.
   - *Say:* "The student always knows where she stands. No more applying into a void."

### 6. Arabic (optional, either window)

- Open **Settings** (from your profile) → **Language** → **العربية**. The whole app switches to Arabic, right to left, with the same data.
- Switch back to English afterwards.

## If something goes wrong

| Problem | What to do |
|---|---|
| Khalsa has already applied (the job shows "Applied" before you start) | Sign the student window in as **shatha.balushi** (same password) and do the same journey. Afterwards, run `demo:reset`. |
| A screen shows "Something went wrong" | Tap **Try again**. If it persists, reload the page; both windows stay signed in. |
| A move says the application changed meanwhile | Someone else moved it. The screen already shows the latest status; carry on from there. |
| The site doesn't load at all | Check the Vercel deployment and `https://<your-domain>/api/health` (DEMO_SETUP section 2, step 4). |

## What is real, and what is still a prototype

If anyone asks, be clear:

- **Real (live database):**
  - sign-in and sign-out (secure sessions);
  - the job list, job details, applying with screening answers;
  - the applications tracker;
  - the recruiter's jobs, applicants list, candidate review and status changes, with their history.
- **Still prototype (sample data, not saved):**
  - everything else: the feed, network, messages, profile editing, the workspace dashboard numbers, courses and events;
  - the match % (hidden on the real screens until the scoring is built on the server);
  - notifications (the student sees changes in her tracker, but gets no notification yet).
- **Test setup:**
  - The demo runs on test data in a Sydney data centre.
  - Before real users join, a new database is created closer to Oman.
  - Sign-in lockout after failed attempts isn't built yet, so the site stays behind an access gate.

## After the demo

- Run `npm run demo:reset` so the next showing starts clean.
- Sign out in both windows (Settings → Sign out).
